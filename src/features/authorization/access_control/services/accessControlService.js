import api from '../../../../api/api';

export const accessControlService = {
  getUsers: () => api.get('/access-control/users').then((res) => res.data),
  createUser: (payload) => api.post('/access-control/users', payload).then((res) => res.data),
  updateUserInfo: (userId, payload) =>
    api.put(`/access-control/users/${userId}`, payload).then((res) => res.data),
  deleteUser: (userId) =>
    api.delete(`/access-control/users/${userId}`).then((res) => res.data),
  updateUserRoles: (userId, roleIds) =>
    api.put(`/access-control/users/${userId}/roles`, roleIds).then((res) => res.data),
  updateUserPermissions: (userId, permissionCodes) =>
    api.put(`/access-control/users/${userId}/permissions`, permissionCodes).then((res) => res.data),
  updateUserStatus: (userId, status) =>
    api.patch(`/access-control/users/${userId}/status`, { status }).then((res) => res.data),
  getRoles: () => api.get('/access-control/roles').then((res) => res.data),
  updateRolePermissions: (roleId, permissionCodes) =>
    api.put(`/access-control/roles/${roleId}/permissions`, permissionCodes).then((res) => res.data),
  getPermissions: () => api.get('/access-control/permissions').then((res) => res.data),
  updatePermissionMapping: (permissionId, payload) =>
    api.put(`/access-control/permissions/${permissionId}/mapping`, payload).then((res) => res.data),
};

