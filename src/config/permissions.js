/**
 * Single source of truth for FleetFlow role definitions and module access.
 */

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  FLEET_MANAGER: 'FLEET_MANAGER',
  DRIVER: 'DRIVER',
  ACCOUNTANT: 'ACCOUNTANT',
  MAINTENANCE_STAFF: 'MAINTENANCE_STAFF',
  VIEWER: 'VIEWER',
};

export const ROLE_VALUES = Object.values(ROLES);

export const MODULE_ACCESS = {
  [ROLES.SUPER_ADMIN]: [
    'dashboard',
    'companies',
    'users',
    'vehicles',
    'drivers',
    'trips',
    'fuel',
    'maintenance',
    'expenses',
    'documents',
    'reports',
    'settings',
  ],
  [ROLES.ADMIN]: [
    'dashboard',
    'users',
    'vehicles',
    'drivers',
    'trips',
    'fuel',
    'maintenance',
    'expenses',
    'documents',
    'reports',
    'settings',
  ],
  [ROLES.FLEET_MANAGER]: [
    'dashboard',
    'vehicles',
    'drivers',
    'trips',
    'fuel',
    'maintenance',
    'documents',
    'reports',
    'settings',
  ],
  [ROLES.DRIVER]: ['dashboard', 'trips', 'documents', 'settings'],
  [ROLES.ACCOUNTANT]: ['dashboard', 'expenses', 'fuel', 'documents', 'reports', 'settings'],
  [ROLES.MAINTENANCE_STAFF]: ['dashboard', 'maintenance', 'vehicles', 'documents', 'settings'],
  [ROLES.VIEWER]: ['dashboard', 'reports', 'settings'],
};

export const NAV_SECTIONS = [
  {
    title: 'Core',
    items: [{ key: 'dashboard', name: 'Dashboard', path: '/dashboard' }],
  },
  {
    title: 'Operations',
    items: [
      { key: 'vehicles', name: 'Vehicles', path: '/vehicles' },
      { key: 'drivers', name: 'Drivers', path: '/drivers' },
      { key: 'trips', name: 'Trips', path: '/trips' },
    ],
  },
  {
    title: 'Fleet Cost',
    items: [
      { key: 'fuel', name: 'Fuel', path: '/fuel' },
      { key: 'maintenance', name: 'Maintenance', path: '/maintenance' },
      { key: 'expenses', name: 'Expenses', path: '/expenses' },
    ],
  },
  {
    title: 'Compliance',
    items: [
      { key: 'documents', name: 'Documents', path: '/documents' },
      { key: 'reports', name: 'Reports', path: '/reports' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { key: 'companies', name: 'Companies', path: '/companies' },
      { key: 'users', name: 'Users', path: '/users' },
      { key: 'settings', name: 'Settings', path: '/settings' },
    ],
  },
];

function normalizeRole(role) {
  if (!role || typeof role !== 'string') return '';
  return role.trim().toUpperCase();
}

export function canAccessModule(role, moduleKey) {
  const normalizedRole = normalizeRole(role);
  const allowedModules = MODULE_ACCESS[normalizedRole];
  if (!allowedModules || !moduleKey) return false;
  return allowedModules.includes(String(moduleKey).trim().toLowerCase());
}

export function getAllowedRoles(moduleKey) {
  if (!moduleKey) return [];
  const normalizedKey = String(moduleKey).trim().toLowerCase();
  return ROLE_VALUES.filter((role) => MODULE_ACCESS[role].includes(normalizedKey));
}

export function getPermittedNavSections(role) {
  return NAV_SECTIONS.map((section) => ({
    title: section.title,
    items: section.items.filter((item) => canAccessModule(role, item.key)),
  })).filter((section) => section.items.length > 0);
}
