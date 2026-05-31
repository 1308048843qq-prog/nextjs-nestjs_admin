import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { sysNoticeApi, getNotice } from '@/lib/api'
import { useStatus } from '@/hooks/use-status'

export function useNotifications() {
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'notice' | 'announcements'>('notice')

  // 检测是否已登录以防止401报错
  const hasToken = typeof window !== 'undefined' ? !!window.localStorage.getItem('token') : false

  // 1. 获取全局广播（选项卡 1 "Notice"）
  const {
    data: noticeResponse,
    isLoading: noticeLoading,
    refetch: refetchNotice,
  } = useQuery({
    queryKey: ['notice'],
    queryFn: getNotice,
    staleTime: 1000 * 60 * 5,
  })

  // 2. 获取个人收件箱列表（选项卡 2 "Timeline"）
  const {
    data: myNoticeRes,
    isLoading: myNoticeLoading,
    refetch: refetchMyNotices,
  } = useQuery({
    queryKey: ['my-notices'],
    queryFn: () => sysNoticeApi.myList({ page: 1, pageSize: 20 }),
    enabled: hasToken,
  })

  // 3. 轮询未读数（实现红点伪实时更新）
  const {
    data: unreadRes,
    refetch: refetchUnreadCount,
  } = useQuery({
    queryKey: ['unread-notice-count'],
    queryFn: () => sysNoticeApi.unreadCount(),
    enabled: hasToken,
    refetchInterval: 15000, // 每15秒轮询一次
  })

  const { status, loading: statusLoading } = useStatus()
  
  const noticeContent = noticeResponse?.success
    ? (noticeResponse.data || '').trim()
    : ''

  // 转换站内信列表为 Timeline 格式数据
  const announcements = useMemo(() => {
    const list = myNoticeRes?.list || myNoticeRes?.data?.list || []
    return list.map((item: any) => ({
      id: item.id,
      type: item.noticeType === 2 ? 'warning' : 'info',
      content: `**${item.title}**`,
      extra: item.content || '',
      publishDate: item.createdAt,
      isRead: item.isRead,
    }))
  }, [myNoticeRes])

  const unreadCount = unreadRes?.count ?? 0

  const markAnnouncementsAsRead = async () => {
    if (unreadCount > 0) {
      try {
        await sysNoticeApi.readAll()
        refetchUnreadCount()
        refetchMyNotices()
      } catch {
        /* empty */
      }
    }
  }

  const handleOpenPopover = (tab?: 'notice' | 'announcements') => {
    const nextTab = tab || activeTab
    if (nextTab === 'announcements') {
      markAnnouncementsAsRead()
    }
    setActiveTab(nextTab)
    setPopoverOpen(true)
  }

  const handlePopoverOpenChange = (open: boolean) => {
    if (open) {
      handleOpenPopover(activeTab)
      return
    }
    setPopoverOpen(false)
  }

  const handleTabChange = (tab: 'notice' | 'announcements') => {
    setActiveTab(tab)
    if (tab === 'announcements') {
      markAnnouncementsAsRead()
    }
  }

  return {
    notice: noticeContent,
    announcements,
    loading: noticeLoading || myNoticeLoading || statusLoading,
    unreadCount,
    popoverOpen,
    setPopoverOpen: handlePopoverOpenChange,
    activeTab,
    setActiveTab: handleTabChange,
    openPopover: handleOpenPopover,
    closePopover: () => setPopoverOpen(false),
    refetchNotice,
    refetchMyNotices,
  }
}
