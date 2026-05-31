export interface LoginLogData {
  id: number;
  username: string;
  ipaddr: string;
  loginLocation: string | null;
  browser: string | null;
  os: string | null;
  status: number; // 0-成功 1-失败
  msg: string | null;
  loginTime: string;
}

export interface OperLogData {
  id: number;
  title: string;
  businessType: number;
  method: string;
  requestMethod: string;
  operatorType: number;
  operName: string;
  operUrl: string;
  operIp: string;
  operParam: string | null;
  jsonResult: string | null;
  status: number; // 0-成功 1-失败
  errorMsg: string | null;
  operTime: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
}
