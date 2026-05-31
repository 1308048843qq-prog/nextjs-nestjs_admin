"use client"

import { useCallback, useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysOnlineApi } from "@/lib/api"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { OnlineSearch } from "./components/online-search"
import { OnlineTable, type OnlineUser } from "./components/online-table"

export default function OnlineUsersPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  const [searchForm, setSearchForm] = useState({ username: "", ipaddr: "" })
  const [query, setQuery] = useState({ username: "", ipaddr: "" })
  const [logoutTarget, setLogoutTarget] = useState<OnlineUser | null>(null)

  const { data: items = [], isLoading } = useQuery<OnlineUser[]>({
    queryKey: ["sys-online", query],
    queryFn: () => {
      const params: Record<string, unknown> = {}
      if (query.username) params.username = query.username
      if (query.ipaddr) params.ipaddr = query.ipaddr
      return sysOnlineApi.list(params)
    },
  })

  const logoutMutation = useMutation({
    mutationFn: (jti: string) => sysOnlineApi.forceLogout(jti),
    onSuccess: () => {
      toast.success(t("monitor.online.forceLogoutSuccess"))
      setLogoutTarget(null)
      queryClient.invalidateQueries({ queryKey: ["sys-online"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  const handleSearch = useCallback(() => setQuery(searchForm), [searchForm])
  const handleReset = useCallback(() => {
    setSearchForm({ username: "", ipaddr: "" })
    setQuery({ username: "", ipaddr: "" })
  }, [])

  return (
    <div className="space-y-6">
      <OnlineSearch
        searchForm={searchForm}
        setSearchForm={setSearchForm}
        onSearch={handleSearch}
        onReset={handleReset}
      />
      <OnlineTable
        items={items}
        isLoading={isLoading}
        onForceLogout={setLogoutTarget}
      />

      <AlertDialog
        open={!!logoutTarget}
        onOpenChange={(open) => !open && setLogoutTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("monitor.online.forceLogout")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.online.forceLogoutConfirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() =>
                logoutTarget && logoutMutation.mutate(logoutTarget.jti)
              }
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending
                ? t("common.loading")
                : t("common.actions.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
