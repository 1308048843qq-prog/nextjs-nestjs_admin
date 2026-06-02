import { useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { sysNoticeApi } from '@/lib/api'
import { useSystemConfigStore } from '@/stores/system-config-store'

export function useNotifications() {
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'notice' | 'announcements'>('notice')

  const [hasToken, setHasToken] = useState(false)

  useEffect(() => {
    setHasToken(!!window.localStorage.getItem('token'))
  }, [])

  const noticeText = useSystemConfigStore((s) => s.config.noticeText ?? '')

  const {
    data: myNoticeRes,
    isLoading: myNoticeLoading,
    refetch: refetchMyNotices,
  } = useQuery({
    queryKey: ['my-notices'],
    queryFn: () => sysNoticeApi.myList({ page: 1, pageSize: 20 }),
    enabled: hasToken,
  })

  const {
    data: unreadRes,
    refetch: refetchUnreadCount,
  } = useQuery({
    queryKey: ['unread-notice-count'],
    queryFn: () => sysNoticeApi.unreadCount(),
    enabled: hasToken,
    refetchInterval: 15000,
  })

  const announcements = useMemo(() => {
    const list = myNoticeRes?.items || myNoticeRes?.data?.items || []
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
    notice: noticeText,
    announcements,
    loading: myNoticeLoading,
    unreadCount,
    popoverOpen,
    setPopoverOpen: handlePopoverOpenChange,
    activeTab,
    setActiveTab: handleTabChange,
    openPopover: handleOpenPopover,
    closePopover: () => setPopoverOpen(false),
    refetchMyNotices,
  }
}
