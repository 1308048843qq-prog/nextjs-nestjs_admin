import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useTranslation } from "react-i18next";

export interface DictData {
  id: number;
  sort: number;
  dictLabel: string;
  dictValue: string;
  dictTypeId: number;
  status: number;
  remark: string | null;
}

// In-memory cache to avoid duplicate API requests
const dictCache: Record<string, DictData[]> = {};
const pendingRequests: Record<string, Promise<any> | null> = {};

export function useDict(dictType: string) {
  const { t } = useTranslation();
  const [dict, setDict] = useState<DictData[]>(dictCache[dictType] || []);
  const [loading, setLoading] = useState(!dictCache[dictType]);

  useEffect(() => {
    if (dictCache[dictType]) {
      setDict(dictCache[dictType]);
      setLoading(false);
      return;
    }

    let active = true;

    const fetchDict = async () => {
      try {
        if (!pendingRequests[dictType]) {
          pendingRequests[dictType] = api.get(`/api/sys/dict/data/type/${dictType}`);
        }
        
        const res = await pendingRequests[dictType];
        
        if (res.data.success && active) {
          dictCache[dictType] = res.data.data;
          setDict(res.data.data);
        }
      } catch (err) {
        console.error(`Failed to fetch dictionary data for: ${dictType}`, err);
      } finally {
        if (active) {
          setLoading(false);
        }
        pendingRequests[dictType] = null;
      }
    };

    fetchDict();

    return () => {
      active = false;
    };
  }, [dictType]);

  const getLabel = (value: string | number | undefined | null) => {
    if (value === undefined || value === null) return "-";
    const stringVal = String(value);
    const item = dict.find((d) => d.dictValue === stringVal);
    // Support translation for dictionary labels dynamically without manual keys
    return item ? t(item.dictLabel) : stringVal;
  };

  return { dict, getLabel, loading };
}
