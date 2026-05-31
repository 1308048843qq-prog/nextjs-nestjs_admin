import { api } from "@/lib/api";

export async function logout() {
  // 调用 /api/auth/logout 删除服务端 Redis 会话（在线用户列表即时下线）
  const res = await api.post("/api/auth/logout");
  return res.data;
}

export async function getOAuthState() {
  const res = await api.get("/api/oauth/state");
  return res.data;
}
