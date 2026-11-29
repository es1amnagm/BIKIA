const ALL_ROLES = [
  'SELLER',
  'BUYER',
  'SELLER_BUYER',
  'OWNER_COMPANY',
  'COMPANY_OWNER',
  'ADMIN_COMPANY',
  'COMPANY_ADMIN',
  'ADMIN_WEBSITE',
  'PLATFORM_ADMIN',
  'SUPPORT',
  'DRIVER',
];

const PLATFORM_ROLES = ['ADMIN_WEBSITE', 'PLATFORM_ADMIN', 'SUPPORT'];

const SELLER_ROLES = ['SELLER', 'SELLER_BUYER', 'OWNER_COMPANY', 'COMPANY_OWNER', 'ADMIN_COMPANY', 'COMPANY_ADMIN'];

const BUYER_ROLES = ['BUYER', 'SELLER_BUYER', 'OWNER_COMPANY', 'COMPANY_OWNER', 'ADMIN_COMPANY', 'COMPANY_ADMIN'];
const BUYER_MENU_ROLES = [...BUYER_ROLES, 'DRIVER'];

function section(id, labelKey, icon, roles) {
  return { id, labelKey, icon, roles, abilities: [] };
}

const DASHBOARD_GROUPS = [
  {
    id: 'main',
    labelKey: 'dash.group.main',
    sections: [
      section('overview', 'dash.nav.overview', 'overview', ALL_ROLES),
      section('favourites', 'dash.nav.favourites', 'favourites', ALL_ROLES),
      section('listings', 'dash.nav.listings', 'listings', SELLER_ROLES),
      section('auctions', 'dash.nav.auctions', 'auctions', SELLER_ROLES),
      section('sales', 'dash.nav.sales', 'sales', [...SELLER_ROLES, ...PLATFORM_ROLES]),
      section('orders', 'dash.nav.orders', 'orders', [...BUYER_MENU_ROLES, ...SELLER_ROLES]),
      section('delivery', 'bd.nav.delivery', 'delivery', [...BUYER_MENU_ROLES, ...SELLER_ROLES]),
    ],
  },
  {
    id: 'account',
    labelKey: 'dash.group.account',
    sections: [
      section('messages', 'dash.nav.messages', 'messages', ALL_ROLES),
      section('notifications', 'dash.nav.notifications', 'notifications', ALL_ROLES),
      section('wallet', 'dash.nav.wallet', 'wallet', BUYER_MENU_ROLES),
      section('profile', 'dash.nav.profile', 'profile', ALL_ROLES),
      section('settings', 'dash.nav.settings', 'settings', ALL_ROLES),
    ],
  },
];

function normalizeRoles(role) {
  const roles = Array.isArray(role) ? role : [role];
  const result = [];

  for (const item of roles) {
    const name = String(item ?? '')
      .trim()
      .toUpperCase();

    if (name) result.push(name);
  }

  return result;
}

export function visibleDashboardGroups(role) {
  const userRoles = normalizeRoles(role);

  return DASHBOARD_GROUPS.map((group) => ({
    ...group,
    sections: group.sections.filter((section) => section.roles.some((item) => userRoles.includes(item))),
  })).filter((group) => group.sections.length > 0);
}

export function findDashboardSection(sectionId) {
  return DASHBOARD_GROUPS.flatMap((group) => group.sections).find((section) => section.id === sectionId);
}

export { DASHBOARD_GROUPS };
