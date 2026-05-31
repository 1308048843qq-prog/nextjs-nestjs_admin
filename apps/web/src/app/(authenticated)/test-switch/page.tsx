"use client"

import { useState } from "react"
import { Switch } from "@/components/ui/switch"

export default function TestSwitchPage() {
  const [dialogStatus, setDialogStatus] = useState(1)
  const [tableStatus, setTableStatus] = useState(1)

  return (
    <div className="p-8 space-y-8">
      <div>
        <h2 className="text-lg font-bold mb-4">对话框风格 Switch（模拟）</h2>
        <div className="flex items-center gap-3">
          <Switch
            checked={dialogStatus === 1}
            onCheckedChange={(c) => setDialogStatus(c ? 1 : 0)}
          />
          <span>状态: {dialogStatus === 1 ? "正常" : "停用"}</span>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold mb-4">表格风格 Switch（当前实现）</h2>
        <div className="flex items-center gap-3">
          <Switch
            checked={tableStatus === 1}
            onCheckedChange={(c) => {
              setTableStatus(c ? 1 : 0)
              // 模拟 API 调用
              console.log("API call:", c ? 1 : 0)
            }}
          />
          <span>状态: {tableStatus === 1 ? "正常" : "停用"}</span>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold mb-4">纯 CSS 测试</h2>
        <div className="relative inline-flex w-[32px] h-[18.4px] rounded-full bg-input transition-all duration-200 ease-in-out cursor-pointer"
             onClick={(e) => e.currentTarget.classList.toggle('bg-primary')}>
          <div className="block w-4 h-4 rounded-full bg-white transition-transform duration-200 ease-in-out translate-x-0"
               style={{transform: 'translateX(0)'}}
               onClick={(e) => {
                 const thumb = e.currentTarget
                 const current = thumb.style.transform
                 thumb.style.transform = current === 'translateX(0px)' ? 'translateX(14px)' : 'translateX(0px)'
               }}
          />
        </div>
      </div>
    </div>
  )
}
