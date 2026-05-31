import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "../../prisma/prisma.service";
import { SessionService } from "../../sys/monitor/session.service";

/**
 * 注入到 req.user 的认证主体。
 * 角色码与权限码在登录态校验阶段一次性解析，供 PermissionsGuard 直接复用，
 * 避免守卫层再次查库。
 */
export interface AuthUser {
  id: number;
  username: string;
  roles: string[];
  permissions: string[];
  isSuperAdmin: boolean;
  tenantId?: number | null;
  deptId?: number | null;
  dataScope?: number;
  authorizedDeptIds?: number[];
  jti?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private prisma: PrismaService,
    private sessionService: SessionService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET as string,
    });
  }

  /**
   * 单次嵌套查询加载 用户 → 角色 → 角色菜单，并把角色码 / 权限码预解析后挂到
   * req.user。原先「strategy 查用户 + guard 查用户角色 + guard 查角色菜单」的
   * 每请求 3 次 DB 查询，由此收敛为 1 次。
   */
  async validate(payload: {
    sub: number;
    username: string;
    jti?: string;
  }): Promise<AuthUser> {
    const user = await this.prisma.sysUser.findUnique({
      where: { id: payload.sub },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                roleMenus: {
                  where: { menu: { status: 1 } },
                  include: { menu: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user || user.status !== 1) {
      throw new UnauthorizedException("User not found or disabled");
    }

    // 会话闸门：令牌必须携带 jti 且对应一个仍然有效的在线会话，
    // 否则一律拒绝（封堵无 jti 令牌绕过会话校验的漏洞）。
    if (!payload.jti || !(await this.sessionService.exists(payload.jti))) {
      throw new UnauthorizedException("会话已失效，请重新登录");
    }

    const roles = user.userRoles.map((ur) => ur.role.code);
    const roleIds = user.userRoles.map((ur) => ur.roleId);
    const isSuperAdmin = roles.includes("super_admin");

    // 获取最高的 dataScope，1全部 > 2自定义 > 4本部门及以下 > 3本部门 > 5仅本人
    let dataScope = 5;
    const scopes = user.userRoles.map((ur) => ur.role.dataScope);
    if (scopes.includes(1)) {
      dataScope = 1;
    } else if (scopes.includes(2)) {
      dataScope = 2;
    } else if (scopes.includes(4)) {
      dataScope = 4;
    } else if (scopes.includes(3)) {
      dataScope = 3;
    }

    // 如果是自定义权限，去 sysRoleDept 捞取绑定的部门 ID 列表
    let authorizedDeptIds: number[] = [];
    if (dataScope === 2 && roleIds.length > 0) {
      const roleDepts = await this.prisma.sysRoleDept.findMany({
        where: { roleId: { in: roleIds } },
        select: { deptId: true },
      });
      authorizedDeptIds = roleDepts.map((rd) => rd.deptId);
    }

    const permissions = new Set<string>();
    for (const ur of user.userRoles) {
      for (const rm of ur.role.roleMenus) {
        if (rm.menu.permission) permissions.add(rm.menu.permission);
      }
    }

    return {
      id: user.id,
      username: user.username,
      roles,
      permissions: [...permissions],
      isSuperAdmin,
      tenantId: user.tenantId,
      deptId: user.deptId,
      dataScope,
      authorizedDeptIds,
      jti: payload.jti,
    };
  }
}
