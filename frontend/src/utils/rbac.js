export function normalizeRole(role = '') {
  const value = String(role).trim().toLowerCase();
  if (value === 'owner' || value === 'admin') return 'Owner';
  if (value === 'manager' || value === 'sales manager') return 'Manager';
  return 'Employee';
}

export function getPermissions(role) {
  const normalized = normalizeRole(role);

  if (normalized === 'Owner') {
    return {
      role: 'Owner',
      canViewAnalytics: true,
      canManageMaster: true,
      canManageTeam: true,
      canCreateLead: true,
      canEditLead: true,
      canDeleteLead: true,
      summary: 'Full Access',
    };
  }

  if (normalized === 'Manager') {
    return {
      role: 'Manager',
      canViewAnalytics: true,
      canManageMaster: true,
      canManageTeam: true,
      canCreateLead: true,
      canEditLead: true,
      canDeleteLead: false,
      summary: 'Limited (No Delete)',
    };
  }

  return {
    role: 'Employee',
    canViewAnalytics: false,
    canManageMaster: false,
    canManageTeam: false,
    canCreateLead: true,
    canEditLead: true,
    canDeleteLead: false,
    summary: 'Limited Access',
  };
}

export function canAccessPage(user, pageId) {
  if (!user) return false;
  if (pageId === 'tasks' || pageId === 'task-management') return true;
  const role = normalizeRole(user.role);
  if (role === 'Owner') return true;

  if (Array.isArray(user.pagePermissions) && user.pagePermissions.length > 0) {
    return user.pagePermissions.includes(pageId);
  }

  const perms = getPermissions(role);
  if (pageId === 'analytics') return perms.canViewAnalytics;
  if (pageId === 'master') return perms.canManageMaster;
  if (pageId === 'team') return perms.canManageTeam;
  return true;
}

export function canToggleStage(
  user,
  projectType,
  stageTitle,
  hasClientAssignment = false
) {
  if (!user) return false;
  const role = normalizeRole(user.role);
  if (role === 'Owner' || hasClientAssignment) return true;

  const stagePerms = user.stagePermissions;
  if (!stagePerms || typeof stagePerms !== 'object') return true;

  const typeKey = projectType || 'Website';
  if (!Object.prototype.hasOwnProperty.call(stagePerms, typeKey)) {
    return true;
  }

  const allowed = stagePerms[typeKey];
  if (!Array.isArray(allowed)) return false;
  return allowed.includes(stageTitle);
}
