"use client"

import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysDictTypeApi, sysDictDataApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysDictType, SysDictData } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Plus, ArrowLeft } from "lucide-react"

import { DictTypeSearch } from "./components/dict-type-search"
import { DictTypeTable } from "./components/dict-type-table"
import { DictDataTable } from "./components/dict-data-table"
import { DictDialogs } from "./components/dict-dialogs"

const defaultTypeForm = { dictName: "", dictType: "", status: 1, remark: "" }
const defaultDataForm = (dictTypeId: number) => ({
  sort: 0,
  dictLabel: "",
  dictValue: "",
  dictTypeId,
  status: 1,
  remark: "",
})

export default function DictManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [view, setView] = useState<"type" | "data">("type")
  const [currentDictType, setCurrentDictType] = useState<SysDictType | null>(null)

  // Page title & actions via context
  const { icon: PageIcon, title: basePageTitle } = useCurrentPageMeta()

  // 字典类型状态
  const [typeSearchForm, setTypeSearchForm] = useState({ name: "", type: "", status: "" })
  const [typeFormOpen, setTypeFormOpen] = useState(false)
  const [editingType, setEditingType] = useState<SysDictType | null>(null)
  const [typeFormData, setTypeFormData] = useState(defaultTypeForm)
  const [typeDeleteOpen, setTypeDeleteOpen] = useState(false)
  const [deletingType, setDeletingType] = useState<SysDictType | null>(null)

  // 字典数据状态
  const [dataFormOpen, setDataFormOpen] = useState(false)
  const [editingData, setEditingData] = useState<SysDictData | null>(null)
  const [dataFormData, setDataFormData] = useState(defaultDataForm(0))
  const [dataDeleteOpen, setDataDeleteOpen] = useState(false)
  const [deletingData, setDeletingData] = useState<SysDictData | null>(null)

  // 查询数据
  const { data: typesData, isLoading: typesLoading, refetch: refetchTypes } = useQuery({
    queryKey: ["sys-dict-types", typeSearchForm],
    queryFn: () => {
      const params: Record<string, unknown> = {}
      if (typeSearchForm.name) params.name = typeSearchForm.name
      if (typeSearchForm.type) params.type = typeSearchForm.type
      if (typeSearchForm.status && typeSearchForm.status !== "all") {
        params.status = Number(typeSearchForm.status)
      }
      return sysDictTypeApi.list(params)
    },
  })
  const dictTypes: SysDictType[] = typesData?.data || typesData || []

  const { data: dictDataResult, isLoading: dataLoading } = useQuery({
    queryKey: ["sys-dict-data", currentDictType?.id],
    queryFn: () => sysDictDataApi.list({ dictTypeId: currentDictType?.id }),
    enabled: view === "data" && !!currentDictType,
  })
  const dictDataList: SysDictData[] = dictDataResult?.data || dictDataResult || []

  // Mutation 定义
  const createTypeMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysDictTypeApi.create(data),
    onSuccess: () => {
      toast.success(t("system.dict.type.msg.createSuccess"))
      setTypeFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-dict-types"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysDictTypeApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.dict.type.msg.updateSuccess"))
      setTypeFormOpen(false)
      setEditingType(null)
      queryClient.invalidateQueries({ queryKey: ["sys-dict-types"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteTypeMutation = useMutation({
    mutationFn: (id: number) => sysDictTypeApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.dict.type.msg.deleteSuccess"))
      setTypeDeleteOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-dict-types"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const createDataMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysDictDataApi.create(data),
    onSuccess: () => {
      toast.success(t("system.dict.data.msg.createSuccess"))
      setDataFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-dict-data"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateDataMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysDictDataApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.dict.data.msg.updateSuccess"))
      setDataFormOpen(false)
      setEditingData(null)
      queryClient.invalidateQueries({ queryKey: ["sys-dict-data"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteDataMutation = useMutation({
    mutationFn: (id: number) => sysDictDataApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.dict.data.msg.deleteSuccess"))
      setDataDeleteOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-dict-data"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  // 动作逻辑
  const handleViewData = useCallback((dt: SysDictType) => {
    setCurrentDictType(dt)
    setView("data")
  }, [])

  const handleBackToTypes = useCallback(() => {
    setView("type")
    setCurrentDictType(null)
  }, [])

  const handleSaveType = () => {
    if (!typeFormData.dictName || !typeFormData.dictType) {
      toast.error(t("system.dict.type.validation.required"))
      return
    }
    if (editingType) {
      updateTypeMutation.mutate({ id: editingType.id, data: typeFormData })
    } else {
      createTypeMutation.mutate(typeFormData)
    }
  }

  const handleSaveData = () => {
    if (!dataFormData.dictLabel || !dataFormData.dictValue) {
      toast.error(t("system.dict.data.validation.required"))
      return
    }
    if (editingData) {
      updateDataMutation.mutate({ id: editingData.id, data: dataFormData })
    } else {
      createDataMutation.mutate(dataFormData)
    }
  }

  // Compute dynamic title based on current view
  const dictPageTitle = view === "data" && currentDictType
    ? t("system.dict.data.titleWithType", {
        name: currentDictType.dictName,
        type: currentDictType.dictType,
      })
    : t("system.dict.type.title")

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{dictPageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        {view === "data" && currentDictType ? (
          <>
            <Button variant="outline" size="sm" onClick={handleBackToTypes}>
              <ArrowLeft className="mr-1.5 h-4 w-4" />{t("system.dict.backToTypes")}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditingData(null)
                setDataFormData(defaultDataForm(currentDictType.id))
                setDataFormOpen(true)
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />{t("system.dict.data.add")}
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            onClick={() => {
              setEditingType(null)
              setTypeFormData(defaultTypeForm)
              setTypeFormOpen(true)
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />{t("system.dict.type.add")}
          </Button>
        )}
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        {view === "data" && currentDictType ? (
          <DictDataTable
          dictDataList={dictDataList}
          isLoading={dataLoading}
          onEdit={(item) => {
            setEditingData(item)
            setDataFormData({
              sort: item.sort,
              dictLabel: item.dictLabel,
              dictValue: item.dictValue,
              dictTypeId: item.dictTypeId,
              status: item.status,
              remark: item.remark || "",
            })
            setDataFormOpen(true)
          }}
          onDelete={(item) => {
            setDeletingData(item)
            setDataDeleteOpen(true)
          }}
        />
      ) : (
        <div className="space-y-4">
          <DictTypeSearch
            searchForm={typeSearchForm}
            setSearchForm={setTypeSearchForm}
            onSearch={refetchTypes}
            onReset={() => setTypeSearchForm({ name: "", type: "", status: "" })}
          />
          <DictTypeTable
            dictTypes={dictTypes}
            isLoading={typesLoading}
            onEdit={(item) => {
              setEditingType(item)
              setTypeFormData({
                dictName: item.dictName,
                dictType: item.dictType,
                status: item.status,
                remark: item.remark || "",
              })
              setTypeFormOpen(true)
            }}
            onViewData={handleViewData}
            onDelete={(item) => {
              setDeletingType(item)
              setTypeDeleteOpen(true)
            }}
          />
        </div>
      )}
      <DictDialogs
        typeFormOpen={typeFormOpen}
        setTypeFormOpen={setTypeFormOpen}
        editingType={editingType}
        typeFormData={typeFormData}
        setTypeFormData={setTypeFormData}
        onSaveType={handleSaveType}
        isSavingType={createTypeMutation.isPending || updateTypeMutation.isPending}
        typeDeleteOpen={typeDeleteOpen}
        setTypeDeleteOpen={setTypeDeleteOpen}
        deletingType={deletingType}
        onConfirmDeleteType={() => deletingType && deleteTypeMutation.mutate(deletingType.id)}
        isDeletingType={deleteTypeMutation.isPending}
        dataFormOpen={dataFormOpen}
        setDataFormOpen={setDataFormOpen}
        editingData={editingData}
        dataFormData={dataFormData}
        setDataFormData={setDataFormData}
        onSaveData={handleSaveData}
        isSavingData={createDataMutation.isPending || updateDataMutation.isPending}
        currentDictType={currentDictType}
        dataDeleteOpen={dataDeleteOpen}
        setDataDeleteOpen={setDataDeleteOpen}
        deletingData={deletingData}
        onConfirmDeleteData={() => deletingData && deleteDataMutation.mutate(deletingData.id)}
        isDeletingData={deleteDataMutation.isPending}
      />
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
