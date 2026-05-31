export interface JobData {
  id: number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  cronExpression: string;
  concurrent: number;
  status: number; // 0-暂停 1-正常
  remark: string | null;
  createdAt: string;
}

export interface JobLogData {
  id: number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  jobMessage: string | null;
  status: number; // 0-正常 1-失败
  exceptionInfo: string | null;
  startTime: string;
  stopTime: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
}

export interface JobFormData {
  id?: number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  cronExpression: string;
  concurrent: number;
  status: number;
  remark: string;
}
