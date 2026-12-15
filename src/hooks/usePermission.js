import { useSelector } from 'react-redux';

export function usePermission() {
  const roles = useSelector((state) => state.auth?.roles || []);
  const permissions = useSelector((state) => state.auth?.permissions || []);

  const isAdmin = roles.some((r) => r === 'SUPER_ADMIN' || r === 'ROLE_SUPER_ADMIN');

  const hasRole = (roleName) => roles.includes(roleName) || roles.includes(`ROLE_${roleName}`);

  const hasPermission = (permissionCode) => {
    if (!permissionCode) return true;
    if (isAdmin) return true;
    return permissions.includes(permissionCode);
  };

  const hasAnyPermission = (permissionCodes = []) => {
    if (!permissionCodes || permissionCodes.length === 0) return true;
    if (isAdmin) return true;
    return permissionCodes.some((code) => permissions.includes(code));
  };

  return { roles, permissions, isAdmin, hasRole, hasPermission, hasAnyPermission };
}

