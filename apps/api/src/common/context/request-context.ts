import { AsyncLocalStorage } from 'async_hooks';

export interface UserContext {
  userId: number;
  deptId: number;
  tenantId: number;
  dataScope: number; // 1-5 级别
  authorizedDeptIds: number[]; // 自定义数据权限所授权的部门 ID 数组
  isSuperAdmin: boolean; // 超级管理员：跨租户、跳过数据权限隔离
}

export class RequestContext {
  private static storage = new AsyncLocalStorage<UserContext>();

  static run(context: UserContext, fn: () => any) {
    return this.storage.run(context, fn);
  }

  static get(): UserContext | undefined {
    return this.storage.getStore();
  }
}
