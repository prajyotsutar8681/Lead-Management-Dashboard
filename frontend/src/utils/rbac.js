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
    canCreateLead: true,
    canEditLead: true,
    canDeleteLead: false,
    summary: 'Limited (No Delete / Analytics)',
  };
}
