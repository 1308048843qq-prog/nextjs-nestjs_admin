import { api, unwrap } from '@/lib/api-client'

export const wechatApi = {
  // 发布公众号自定义菜单（需 sys:wechat:menu 权限）。
  publishMenu: () =>
    api.post('/api/sys/wechat/menu/publish').then(unwrap) as Promise<{
      success: boolean
      message: string
    }>,
}
