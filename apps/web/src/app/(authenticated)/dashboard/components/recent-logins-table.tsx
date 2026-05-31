"use client"

import { useTranslation } from "react-i18next"
import dayjs from "@/lib/dayjs"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { RecentLogin } from "./types"

export function RecentLoginsTable({ items }: { items: RecentLogin[] }) {
  const { t } = useTranslation()

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.recentLogins")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("monitor.loginLog.fields.username")}</TableHead>
                <TableHead>{t("monitor.loginLog.fields.ipaddr")}</TableHead>
                <TableHead>{t("monitor.loginLog.fields.location")}</TableHead>
                <TableHead>{t("monitor.loginLog.fields.browser")}</TableHead>
                <TableHead>{t("monitor.loginLog.fields.os")}</TableHead>
                <TableHead className="text-center">
                  {t("monitor.loginLog.fields.status")}
                </TableHead>
                <TableHead>{t("monitor.loginLog.fields.loginTime")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-muted-foreground h-24 text-center"
                  >
                    {t("common.noData")}
                  </TableCell>
                </TableRow>
              ) : (
                items.map((row) => (
                  <TableRow key={row.id} className="hover:bg-muted/50">
                    <TableCell>{row.username}</TableCell>
                    <TableCell>{row.ipaddr || "-"}</TableCell>
                    <TableCell>{row.loginLocation || "-"}</TableCell>
                    <TableCell>{row.browser || "-"}</TableCell>
                    <TableCell>{row.os || "-"}</TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={row.status === 0 ? "default" : "destructive"}
                        className={
                          row.status === 0
                            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
                            : ""
                        }
                      >
                        {t(
                          row.status === 0
                            ? "monitor.loginLog.statusOk"
                            : "monitor.loginLog.statusFail"
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.loginTime
                        ? dayjs(row.loginTime).format("YYYY-MM-DD HH:mm:ss")
                        : "-"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
