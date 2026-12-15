import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

/**
 * Component bảo vệ các Route nội bộ (cần đăng nhập).
 * Nếu chưa đăng nhập (không có jwtToken), tự động chuyển hướng về trang /login.
 * @param {string} redirectPath - Đường dẫn chuyển hướng khi chưa login (mặc định: /login).
 */

export default function ProtectedRoute({ redirectPath = '/login', requiredPermissions = [], requiredRoles = [] }) {
  const location = useLocation();
  const isAuthenticated = useSelector((state) => Boolean(state.auth?.jwtToken));
  const roles = useSelector((state) => state.auth?.roles || []);
  const permissions = useSelector((state) => state.auth?.permissions || []);

  if (!isAuthenticated) {
    return <Navigate to={redirectPath} state={{ from: location }} replace />;
  }

  const isSuperAdmin = roles.some((r) => r === 'SUPER_ADMIN' || r === 'ROLE_SUPER_ADMIN');
  if (!isSuperAdmin) {
    if (requiredRoles.length > 0) {
      const hasRoleAccess = requiredRoles.some(
        (r) => roles.includes(r) || roles.includes(`ROLE_${r}`)
      );
      if (!hasRoleAccess) {
        return <Navigate to="/403" replace />;
      }
    }
    if (requiredPermissions.length > 0) {
      const hasPermAccess = requiredPermissions.some((p) => permissions.includes(p));
      if (!hasPermAccess) {
        return <Navigate to="/403" replace />;
      }
    }
  }

  return <Outlet />;
}
