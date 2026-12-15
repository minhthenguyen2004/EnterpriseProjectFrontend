import { usePermission } from '../../hooks/usePermission';

/**
 * Component bọc các nút bấm / khu vực giao diện cần kiểm tra quyền.
 * @param {string} permission - Mã quyền đơn lẻ (VD: "CARRIER:UNLOCK")
 * @param {string[]} anyOf - Danh sách quyền (chỉ cần có ít nhất 1 quyền)
 * @param {React.ReactNode} fallback - Hiển thị thay thế nếu không có quyền (mặc định: null)
 */
export default function PermissionGate({ permission, anyOf, fallback = null, children }) {
  const { hasPermission, hasAnyPermission } = usePermission();

  const allowed = permission
    ? hasPermission(permission)
    : anyOf
      ? hasAnyPermission(anyOf)
      : true;

  if (!allowed) {
    return fallback;
  }

  return children;
}

