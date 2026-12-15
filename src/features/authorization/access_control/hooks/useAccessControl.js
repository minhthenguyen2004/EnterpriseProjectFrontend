import { useEffect, useState } from 'react';
import { accessControlService } from '../services/accessControlService';

const filterPermissionsByGeneralRole = (allPermissions, generalRole) => {
  if (generalRole === 'ROLE_USER') {
    return allPermissions.filter((p) => p.code.endsWith(':VIEW'));
  }
  if (generalRole === 'ROLE_ADMIN') {
    return allPermissions.filter((p) => !p.code.startsWith('USER:') && !p.code.startsWith('ROLE:'));
  }
  return allPermissions;
};

export function useAccessControl(text) {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [viewUser, setViewUser] = useState(null);
  const [editUser, setEditUser] = useState(null);
  const [assignUser, setAssignUser] = useState(null);
  const [selectedGeneralRole, setSelectedGeneralRole] = useState('ROLE_USER');
  const [selectedPerms, setSelectedPerms] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [u, r, p] = await Promise.all([
        accessControlService.getUsers(),
        accessControlService.getRoles(),
        accessControlService.getPermissions(),
      ]);
      setUsers(u || []);
      setRoles(r || []);
      setPermissions(p || []);
    } catch {
      setMessage(text.loadError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (u.cardId || '').toLowerCase().includes(q) ||
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.username || '').toLowerCase().includes(q);
    const matchRole = !roleFilter || (u.roles || []).includes(roleFilter);
    return matchSearch && matchRole;
  });

  const openAssignModal = (user) => {
    const currentRole = user.roles?.[0] || 'ROLE_USER';
    setAssignUser(user);
    setSelectedGeneralRole(currentRole);
    const roleObj = roles.find((r) => r.roleName === currentRole);
    setSelectedPerms(user.permissions?.length ? user.permissions : (roleObj?.permissions || []));
  };

  const handleGeneralRoleChange = (roleName) => {
    setSelectedGeneralRole(roleName);
    const roleObj = roles.find((r) => r.roleName === roleName);
    setSelectedPerms(roleObj?.permissions || []);
  };

  const togglePerm = (code) => {
    setSelectedPerms((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSaveEditUser = async (e) => {
    e.preventDefault();
    try {
      await accessControlService.updateUserInfo(editUser.id, {
        fullName: editUser.fullName,
        department: editUser.department,
        status: editUser.status,
      });
      setMessage(text.savedSuccess);
      setEditUser(null);
      loadData();
    } catch {
      setMessage(text.savedError);
    }
  };

  const handleSaveAssign = async () => {
    try {
      const roleObj = roles.find((r) => r.roleName === selectedGeneralRole);
      if (roleObj) {
        await accessControlService.updateUserRoles(assignUser.id, [roleObj.id]);
        await accessControlService.updateUserPermissions(assignUser.id, selectedPerms);
      }
      setMessage(text.savedSuccess);
      setAssignUser(null);
      loadData();
    } catch {
      setMessage(text.savedError);
    }
  };

  const visiblePermissions = filterPermissionsByGeneralRole(permissions, selectedGeneralRole);

  return {
    loading,
    message,
    search,
    setSearch,
    roleFilter,
    setRoleFilter,
    filteredUsers,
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
  };
}

