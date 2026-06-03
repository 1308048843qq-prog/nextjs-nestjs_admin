import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma";
import { RequestContext } from "../common/context/request-context";

// 包含逻辑删除(deleted 字段)的业务模型
const ModelsWithDeleted = [
  'SysUser', 'SysRole', 'SysMenu', 'SysDept', 'SysPost',
  'SysDictType', 'SysDictData', 'SysJob', 'SysNotice', 'SysServer',
  // 项目管理模块（ProjectActivity 为不可变动态流水，无 deleted 列，故不在此列）
  'ProjectGroup',
  'Project', 'ProjectMember', 'ProjectStage', 'ProjectTask', 'ProjectTaskDependency',
  'ProjectTaskComment', 'ProjectAttachment',
  // Phase 3 过程管控
  'ProjectRisk', 'ProjectIssue', 'ProjectChange', 'ProjectApproval', 'ProjectAcceptance',
  // Phase 4 经营管理
  'ProjectTimelog', 'ProjectResource', 'ProjectBudget', 'ProjectCost'
];

// 包含租户隔离(tenantId 字段)的业务模型。
// 必须与 schema.prisma 中真实存在 tenantId 列的模型严格一致：
// 向无该列的模型注入 where.tenantId / data.tenantId 会触发运行期
// "Unknown argument tenantId" 错误。SysDictData(经 dictType 关联隔离)、
// SysUserNotice(经 userId + notice 关联隔离) 没有 tenantId 列，故不在此列表。
const ModelsWithTenant = [
  'SysUser', 'SysRole', 'SysDept', 'SysPost', 'SysDictType',
  'SysLoginLog', 'SysOperLog',
  'SysJob', 'SysJobLog', 'SysFileConfig', 'SysFileGroup', 'SysFile',
  'SysNotice', 'SysServer',
  'SysChatGroup', 'SysChatGroupMember', 'SysChatGroupMessage', 'SysChatMessage',
  'SysConfigGroup',
  // 项目管理模块（均含 tenantId 列）
  'ProjectGroup',
  'Project', 'ProjectMember', 'ProjectStage', 'ProjectTask', 'ProjectTaskDependency', 'ProjectActivity',
  'ProjectTaskComment', 'ProjectAttachment',
  // Phase 3 过程管控
  'ProjectRisk', 'ProjectIssue', 'ProjectChange', 'ProjectApproval', 'ProjectAcceptance',
  // Phase 4 经营管理
  'ProjectTimelog', 'ProjectResource', 'ProjectBudget', 'ProjectCost'
];

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly extendedClient: any;

  constructor() {
    // 初始化 PrismaPg 适配器连接
    super({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });

    // 构造 Prisma 7 的 $extends 扩展实例
    const extendedClient = this.$extends({
      query: {
        $allModels: {
          $allOperations: async ({ model, operation, args, query }) => {
            const ctx = RequestContext.get();
            // 不在 Web 请求上下文（Seed、CLI、未初始化上下文的定时任务）时直接放行
            if (!ctx) {
              return query(args);
            }

            const qArgs = args as any;

            // __skipDataScope 仅跳过【数据权限(DataScope)】注入，
            // 仍保留租户隔离与逻辑删除过滤（用于递归子部门、公告分发等需越过本人数据权限但不可越租户的场景）
            const skipDataScope = qArgs.__skipDataScope === true;
            if (skipDataScope) {
              delete qArgs.__skipDataScope;
            }

            const isFind = operation.startsWith('find');
            const isReadWhere =
              isFind ||
              operation === 'count' ||
              operation === 'aggregate' ||
              operation === 'groupBy';
            const isConditionalWrite =
              operation === 'update' ||
              operation === 'updateMany' ||
              operation === 'delete' ||
              operation === 'deleteMany';

            const hasTenant = ModelsWithTenant.includes(model);
            const hasDeleted = ModelsWithDeleted.includes(model);

            // 是否对本次操作执行租户隔离：
            // - 超级管理员(平台级跨租户管理) 跳过
            // - 未认证/登录流程(userId===0) 跳过（否则会把登录查询强行限制到 tenantId=0）
            // 其余已认证非超管用户一律按其 tenantId 隔离（含 tenantId=0，避免跨租户泄漏）
            const enforceTenant =
              hasTenant && !ctx.isSuperAdmin && ctx.userId !== 0;

            // 1. 读操作 / 带条件写操作：统一注入 where 过滤
            if (isReadWhere || isConditionalWrite) {
              qArgs.where = qArgs.where || {};

              // 1a. 租户隔离（读 + 改/删，封堵跨租户读取与跨租户写）
              if (enforceTenant) {
                qArgs.where.tenantId = ctx.tenantId;
              }

              // 1b. 逻辑删除过滤（仅读操作默认排除已删除数据）
              if (hasDeleted && isReadWhere && !('deleted' in qArgs.where)) {
                qArgs.where.deleted = 0;
              }
            }

            // 2. 透明接管 delete / deleteMany → 逻辑删除（where 已含租户隔离）。
            //    通过【基础(未扩展)委托】执行，避免重复触发本扩展与递归。
            if (hasDeleted && (operation === 'delete' || operation === 'deleteMany')) {
              const modelKey = model.charAt(0).toLowerCase() + model.slice(1);
              const baseClient = this as any;
              const softData: any = { deleted: 1 };
              if (modelHasUpdateBy(model)) {
                softData.updateBy = ctx.userId;
              }
              if (operation === 'delete') {
                return baseClient[modelKey].update({ ...qArgs, where: qArgs.where, data: { ...(qArgs.data || {}), ...softData } });
              }
              return baseClient[modelKey].updateMany({ where: qArgs.where, data: softData });
            }

            // 3. 数据权限范围(DataScope)隔离：仅读操作，跳过超级管理员/登录流程/显式跳过
            if (
              isReadWhere &&
              !skipDataScope &&
              !ctx.isSuperAdmin &&
              ctx.userId !== 0 &&
              ctx.dataScope
            ) {
              // 模型含部门关联 (SysUser 关联 deptId，SysDept 本身是树)
              const hasDeptField = model === 'SysUser' || model === 'SysDept';
              if (hasDeptField) {
                if (ctx.dataScope === 2) {
                  // 自定义数据权限：只查询角色关联的授权部门
                  qArgs.where.deptId = { in: ctx.authorizedDeptIds };
                } else if (ctx.dataScope === 3) {
                  // 本部门数据
                  qArgs.where.deptId = ctx.deptId;
                } else if (ctx.dataScope === 4) {
                  // 本部门及以下数据
                  const subDeptIds = await this.getAllSubDeptIds(ctx.deptId);
                  qArgs.where.deptId = { in: subDeptIds };
                } else if (ctx.dataScope === 5) {
                  // 仅本人数据
                  if (model === 'SysUser') {
                    qArgs.where.id = ctx.userId;
                  } else if (modelHasCreateBy(model)) {
                    qArgs.where.createBy = ctx.userId;
                  }
                }
              } else if (ctx.dataScope === 5 && isCreateByScopedModel(model)) {
                // 模型不含 deptId，仅本人数据时按创建人过滤（排除全局共享目录模型）
                qArgs.where.createBy = ctx.userId;
              }
            }

            // 4. 写操作注入租户字段与审计字段
            if (operation === 'create') {
              qArgs.data = qArgs.data || {};
              if (enforceTenant) {
                qArgs.data.tenantId = ctx.tenantId;
              }
              if (modelHasCreateBy(model)) {
                qArgs.data.createBy = ctx.userId;
              }
            } else if (operation.startsWith('createMany')) {
              // createMany / createManyAndReturn：data 可能是数组或单对象
              const inject = (row: any) => {
                if (enforceTenant) row.tenantId = ctx.tenantId;
                if (modelHasCreateBy(model)) row.createBy = ctx.userId;
                return row;
              };
              if (Array.isArray(qArgs.data)) {
                qArgs.data = qArgs.data.map((row: any) => inject({ ...row }));
              } else if (qArgs.data) {
                qArgs.data = inject({ ...qArgs.data });
              }
            } else if (operation === 'update' || operation === 'updateMany') {
              qArgs.data = qArgs.data || {};
              if (modelHasUpdateBy(model)) {
                qArgs.data.updateBy = ctx.userId;
              }
            }

            return query(args);
          }
        }
      }
    });
    this.extendedClient = extendedClient;

    // 通过 Proxy 代理，将对 PrismaService 本身的方法和属性访问透明路由给 extendedClient
    // 使得外部业务层无感知，仍然调用 this.prisma.sysUser.findMany
    return new Proxy(this, {
      get(target, prop, receiver) {
        if (prop in extendedClient) {
          return Reflect.get(extendedClient, prop, receiver);
        }
        return Reflect.get(target, prop, receiver);
      }
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  // 递归获取指定部门及其所有的子部门 ID 集合。
  // 经【扩展委托】执行并带 __skipDataScope：跳过数据权限(避免无限递归)，但仍保留租户隔离与逻辑删除过滤。
  private async getAllSubDeptIds(parentDeptId: number): Promise<number[]> {
    const ids: number[] = [parentDeptId];

    const depts = await (this.extendedClient as any).sysDept.findMany({
      where: { parentId: parentDeptId },
      select: { id: true },
      __skipDataScope: true,
    });

    for (const dept of depts) {
      const childIds = await this.getAllSubDeptIds(dept.id);
      ids.push(...childIds);
    }

    return ids;
  }
}

// 辅助检测模型是否拥有 createBy 审计字段(数值类型)。
// 注意：SysFile/SysFileGroup/SysFileConfig 的 createBy 为 String 类型，由各自 Service 显式写入，不在此自动注入。
function modelHasCreateBy(modelName: string): boolean {
  return ['SysUser', 'SysRole', 'SysMenu', 'SysDept', 'SysPost', 'SysDictType', 'SysDictData', 'SysJob', 'SysNotice', 'SysServer',
    // 项目管理模块（ProjectActivity 用 operatorId 记录操作人，不走 createBy 自动注入）
    'ProjectGroup',
    'Project', 'ProjectMember', 'ProjectStage', 'ProjectTask', 'ProjectTaskDependency',
    'ProjectTaskComment', 'ProjectAttachment',
    // Phase 3 过程管控
    'ProjectRisk', 'ProjectIssue', 'ProjectChange', 'ProjectApproval', 'ProjectAcceptance',
    // Phase 4 经营管理
    'ProjectTimelog', 'ProjectResource', 'ProjectBudget', 'ProjectCost'].includes(modelName);
}

// dataScope=5 时按 createBy 过滤的白名单模型。
// 仅包含【用户真正拥有记录】的业务模型，排除全局共享目录/配置模型：
// - SysMenu/SysDictType/SysDictData 为全局共享目录，createBy 为空或 seed 管理员，不应按当前用户过滤
// - SysUser/SysRole/SysDept/SysPost/SysServer 为系统/组织结构模型，数据权限由 dept 链路覆盖
const CreateByScopedModels = ['SysJob', 'SysNotice', 'SysJobLog', 'SysOperLog', 'SysLoginLog'];
function isCreateByScopedModel(modelName: string): boolean {
  return CreateByScopedModels.includes(modelName);
}

// 辅助检测模型是否拥有 updateBy 审计字段。
// 注意：SysNotice 无 updateBy 列，故不在此列表(仅有 createBy)。
function modelHasUpdateBy(modelName: string): boolean {
  return ['SysUser', 'SysRole', 'SysMenu', 'SysDept', 'SysPost', 'SysDictType', 'SysDictData', 'SysJob', 'SysServer',
    'ProjectGroup',
    'Project', 'ProjectMember', 'ProjectStage', 'ProjectTask', 'ProjectTaskDependency',
    // ProjectAttachment 无 updateBy 列，故不在此列
    'ProjectTaskComment',
    // Phase 3 过程管控（均含 updateBy 列）
    'ProjectRisk', 'ProjectIssue', 'ProjectChange', 'ProjectApproval', 'ProjectAcceptance',
    // Phase 4 经营管理（均含 updateBy 列）
    'ProjectTimelog', 'ProjectResource', 'ProjectBudget', 'ProjectCost'].includes(modelName);
}
