import { useTranslation } from 'react-i18next';
import useTheme from '../../../hooks/useTheme';
import { usePermission } from '../../../hooks/usePermission';
import PageHeaderBar from '../../../components/common/PageHeaderBar';
import Pagination from '../../../components/common/Pagination';
import { ACCESS_CONTROL_LABELS, GENERAL_ROLES } from '../constants/authorizationLabels';
import { useAccessControl } from './hooks/useAccessControl';
import UserListPage from './UserListPage';
import UserDetailPage from './UserDetailPage';
import UserEditPage from './UserEditPage';
import UserAuthorizationPage from './UserAuthorizationPage';

const formatRole = (role) => (role || '').replace(/^ROLE_/, '').replaceAll('_', ' ');

export default function AccessControlPage() {
  const { i18n } = useTranslation();
  const { brand } = useTheme();
  const { hasRole } = usePermission();
  //const isSuperAdmin = hasRole('SUPER_ADMIN');
  const isFoxconn = brand === 'foxconn';
  const lang = (i18n.language || 'vi').slice(0, 2);
  const text = ACCESS_CONTROL_LABELS[lang] || ACCESS_CONTROL_LABELS.vi;

  const {
    loading,
    message,
    search,
    setSearch,
    roleFilter,
    setRoleFilter,
    filteredUsers,
    paginatedUsers,
    currentPage,
    pageSize,
    totalItems,
    totalPages,
    handlePageChange,
    handlePageSizeChange,
    viewUser,
    setViewUser,
    editUser,
    setEditUser,
    assignUser,
    setAssignUser,
    selectedGeneralRole,
    selectedPerms,
    visiblePermissions,
    loadData,
    openAssignModal,
    handleGeneralRoleChange,
    togglePerm,
    handleSaveEditUser,
    handleSaveAssign,
    handleDeleteUser,
  } = useAccessControl(text);

  return (
    <div className="p-6 space-y-4">
      <PageHeaderBar
        breadcrumbs={[
          { label: { vi: 'HỆ THỐNG', en: 'SYSTEM', zh: '系统管理' } },
          { label: { vi: 'PHÂN QUYỀN HỆ THỐNG', en: 'ACCESS CONTROL', zh: '权限管理' }, isCurrent: true },
        ]}
        title={text.title}
        subtitle={text.subtitle}
        onRefresh={loadData}
        isRefreshing={loading}
      />

      <div className="flex flex-wrap gap-3 items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={text.searchPlaceholder}
          className={`px-3 py-2 text-sm rounded-lg border min-w-65 ${
            isFoxconn
              ? 'border-slate-300 bg-white text-slate-900'
              : 'border-zinc-700 bg-zinc-950 text-zinc-100'
          }`}
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className={`px-3 py-2 text-sm rounded-lg border ${
            isFoxconn
              ? 'border-slate-300 bg-white text-slate-900'
              : 'border-zinc-700 bg-zinc-950 text-zinc-100'
          }`}
        >
          <option value="">{text.allRoles}</option>
          {GENERAL_ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* Bảng duy nhất hiển thị danh sách người dùng */}
      <UserListPage
        isFoxconn={isFoxconn}
        filteredUsers={paginatedUsers}
        formatRole={formatRole}
        text={text}
        setViewUser={setViewUser}
        setEditUser={setEditUser}
        openAssignModal={openAssignModal}
        handleDeleteUser={handleDeleteUser}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />

      {/* Modal Xem chi tiết */}
      {viewUser && (
        <UserDetailPage
          text={text}
          viewUser={viewUser}
          setViewUser={setViewUser}
          isFoxconn={isFoxconn}
          formatRole={formatRole}
        />
      )}

      {/* Modal Sửa thông tin */}
      {editUser && (
        <UserEditPage
          text={text}
          editUser={editUser}
          setEditUser={setEditUser}
          isFoxconn={isFoxconn}
          handleSaveEditUser={handleSaveEditUser}
        />
      )}

      {/* Modal Phân quyền (2 bước) */}
      {assignUser && (
        <UserAuthorizationPage
          assignUser={assignUser}
          setAssignUser={setAssignUser}
          text={text}
          isFoxconn={isFoxconn}
          GENERAL_ROLES={GENERAL_ROLES}
          selectedGeneralRole={selectedGeneralRole}
          handleGeneralRoleChange={handleGeneralRoleChange}
          visiblePermissions={visiblePermissions}
          selectedPerms={selectedPerms}
          togglePerm={togglePerm}
          handleSaveAssign={handleSaveAssign}
        />
      )}
    </div>
  );
}
