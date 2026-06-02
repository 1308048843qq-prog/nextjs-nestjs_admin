import { useAuthStore } from "@/stores/auth-store";

export function usePermissions() {
  const permissions = useAuthStore((s) => s.auth.permissions);
  const roles = useAuthStore((s) => s.auth.roles);

  const hasPermission = (code: string): boolean => {
    if (roles.includes("super_admin")) return true;
    return permissions.includes(code);
  };

  const hasAnyPermission = (codes: string[]): boolean => {
    if (roles.includes("super_admin")) return true;
    return codes.some((code) => permissions.includes(code));
  };

  const isAdmin = roles.includes("super_admin");

  return { permissions, roles, hasPermission, hasAnyPermission, isAdmin };
}
