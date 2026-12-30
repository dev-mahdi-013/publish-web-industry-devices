import type { ReactNode } from "react";

export type NavItem = {
  to: string;
  label: string;
  icon: ReactNode;
};

const iconProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function HomeIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3.5 10.4 12 3.2l8.5 7.2V20a1 1 0 0 1-1 1h-4.7v-6.1H9.2V21H4.5a1 1 0 0 1-1-1z" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="9.6" cy="8.2" r="3.4" />
      <path d="M3.6 19.6c.6-3 3.1-4.8 6-4.8s5.4 1.8 6 4.8" />
      <path d="M16.4 5.2a3.1 3.1 0 0 1 0 6" />
      <path d="M17.6 14.9c2 .6 3.3 2.2 3.7 4.4" />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3.2" y="5.6" width="17.6" height="13.2" rx="3" />
      <path d="M3.2 10h17.6" />
      <path d="M16.4 14.4h1.6" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.3 14.2a1.6 1.6 0 0 0 .3 1.8l.1.1a1.9 1.9 0 1 1-2.7 2.7l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5v.2a1.9 1.9 0 1 1-3.7 0v-.1a1.6 1.6 0 0 0-1.1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a1.9 1.9 0 1 1-2.7-2.7l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3.5a1.9 1.9 0 1 1 0-3.7h.1a1.6 1.6 0 0 0 1.5-1.1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a1.9 1.9 0 1 1 2.7-2.7l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3.5a1.9 1.9 0 1 1 3.7 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a1.9 1.9 0 1 1 2.7 2.7l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1h.2a1.9 1.9 0 1 1 0 3.7h-.1a1.6 1.6 0 0 0-1.5 1z" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5.6 3.4h12.8a1 1 0 0 1 1 1v16.2l-2.6-1.6-2.5 1.6-2.4-1.6-2.5 1.6-2.5-1.6-2.3 1.6V4.4a1 1 0 0 1 1-1z" />
      <path d="M8.6 8h6.8M8.6 12h6.8" />
    </svg>
  );
}

export function FactoryIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3.4 20.6V9.8l5.2 3.1V9.8l5.2 3.1V9.8l5.2 3.1v7.7" />
      <path d="M3.4 20.6h17.2" />
      <path d="M17.4 9.8V4.2h2.6v5.6" />
    </svg>
  );
}

function AutomationIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3.4" y="4.2" width="12.4" height="9.4" rx="2" />
      <path d="M9.6 17.4h9.4a1.6 1.6 0 0 0 1.6-1.6v-4.4" />
      <path d="M15.8 13.6h4.6v4.2" />
      <path d="M7.2 8v2.2M12 8v2.2" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 10.8v5.4" />
      <path d="M12 7.7h.01" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 3.2 4.6 6v5.4c0 4.5 3.1 8.2 7.4 9.4 4.3-1.2 7.4-4.9 7.4-9.4V6z" />
      <path d="m9 12.1 2.1 2.1 3.9-3.9" />
    </svg>
  );
}

function OperationContractsIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.4 19c.5-3 2.8-4.8 5.6-4.8 1.3 0 2.5.4 3.4 1.1" />
      <circle cx="17" cy="16.5" r="2.6" />
      <path d="M17 13.9v-.4M17 19.5v.4M14.4 16.5h.4M19.2 16.5h.4" />
    </svg>
  );
}

function ElectionsIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="9.2" cy="8.4" r="3" />
      <path d="M3.6 19.4c.5-2.9 2.7-4.6 5.6-4.6s5.1 1.7 5.6 4.6" />
      <circle cx="17.2" cy="7.6" r="2.2" />
      <path d="M16.6 12.2c2.4.2 3.9 1.8 4.3 4.3" />
    </svg>
  );
}

function RestrictedIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="8.8" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function FormulaIcon() {
  return (
    <svg {...iconProps}>
      <rect x="4" y="3.5" width="16" height="17" rx="3" />
      <path d="M8 8h8M8 12h2M14 12h2M8 15.5h2M14 15.5h2" />
    </svg>
  );
}

export const OfficeCorrespondenceIcon = AutomationIcon;

export const technicalNavItems: NavItem[] = [
  { to: "/technical-dashboard", label: "پیشخوان", icon: <HomeIcon /> },
  { to: "/industrial-units", label: "واحدهای صنعتی", icon: <FactoryIcon /> },
  { to: "/technical/water-sewage", label: "آب و فاضلاب", icon: <SettingsIcon /> },
  { to: "/technical/waste", label: "زباله و نخاله", icon: <SettingsIcon /> },
  { to: "/technical/wastewater-alerts", label: "اخطارهای فاضلاب", icon: <SettingsIcon /> },
  { to: "/deputy-correspondence", label: "مکاتبات اداری", icon: <OfficeCorrespondenceIcon /> },
];

/** The menu of the guard supervisor and guard, in the order and labels of the guard design. */
export const guardNavItems: NavItem[] = [
  { to: "/guard-dashboard", label: "پیشخوان", icon: <HomeIcon /> },
  { to: "/limited-units", label: "واحدهای محدودشده", icon: <RestrictedIcon /> },
  { to: "/guard-exit-bills", label: "قبض خروج", icon: <ReceiptIcon /> },
  { to: "/exit-bill-report", label: "گزارشگیری", icon: <ReceiptIcon /> },
  { to: "/deputy-correspondence", label: "مکاتبات اداری", icon: <OfficeCorrespondenceIcon /> },
];

/** The menu of the guard (نگهبان شهرک صنعتی): only exit bills and restricted units. */
export const guardAgentNavItems: NavItem[] = [
  { to: "/guard-exit-bills", label: "قبض خروج", icon: <ReceiptIcon /> },
  { to: "/limited-units", label: "واحدهای محدودشده", icon: <RestrictedIcon /> },
];

const technicalDepartmentItems: { departmentId: number; item: NavItem }[] = [
  {
    departmentId: 16,
    item: { to: "/technical/water-sewage", label: "آب و فاضلاب", icon: <SettingsIcon /> },
  },
  {
    departmentId: 17,
    item: { to: "/technical/waste", label: "زباله و نخاله", icon: <SettingsIcon /> },
  },
  {
    departmentId: 18,
    item: { to: "/technical/wastewater-alerts", label: "اخطارهای فاضلاب", icon: <SettingsIcon /> },
  },
];

/** The menu of the technical agent: only the departments the agent has access to. */
export function technicalAgentNavItems(accessDepartments: number[] = []): NavItem[] {
  return technicalDepartmentItems
    .filter(({ departmentId }) => accessDepartments.includes(departmentId))
    .map(({ item }) => item);
}

/** The first page of the technical agent: the first menu item it can open. */
export function technicalAgentHomePath(accessDepartments: number[] = []): string {
  return (
    technicalDepartmentItems.find(({ departmentId }) => accessDepartments.includes(departmentId))
      ?.item.to ?? "/technical-dashboard"
  );
}

export const navItems: NavItem[] = [
  { to: "/", label: "پیشخوان", icon: <HomeIcon /> },
  { to: "/hr", label: "مدیریت منابع انسانی", icon: <UsersIcon /> },
  { to: "/financial", label: "لیست قراردادها", icon: <WalletIcon /> },
  { to: "/fee", label: "فنی", icon: <SettingsIcon /> },
  { to: "/exit-bill", label: "قبض خروج", icon: <ReceiptIcon /> },
  { to: "/safety-status", label: "وضعیت ایمنی", icon: <ShieldIcon /> },
  { to: "/industrial-units", label: "واحدهای صنعتی (کاربران)", icon: <FactoryIcon /> },
  { to: "/office-automation", label: "اتوماسیون اداری", icon: <AutomationIcon /> },
  { to: "/town-info", label: "اطلاعات شهرک صنعتی", icon: <InfoIcon /> },
];

/** The sidebar menu: only the three sections of the design. */
export const sidebarNavItems: NavItem[] = [
  { to: "/financial", label: "قراردادهای بهره برداری", icon: <OperationContractsIcon /> },
  { to: "/elections", label: "برگزاری انتخابات", icon: <ElectionsIcon /> },
  { to: "/office-correspondence", label: "مکاتبات اداری", icon: <OfficeCorrespondenceIcon /> },
];

/** The menu of the financial manager, in the order and labels of its design. */
export const financialNavItems: NavItem[] = [
  { to: "/", label: "پیشخوان", icon: <HomeIcon /> },
  { to: "/financial", label: "قراردادهای بهره برداری", icon: <OperationContractsIcon /> },
  { to: "/fee", label: "فنی", icon: <SettingsIcon /> },
  { to: "/financial-invoices", label: "فاکتورها", icon: <ReceiptIcon /> },
  { to: "/formulas", label: "فرمولاسیون", icon: <FormulaIcon /> },
  { to: "/pay-receipts", label: "رسیدهای پرداخت", icon: <WalletIcon /> },
  { to: "/deputy-correspondence", label: "مکاتبات اداری", icon: <AutomationIcon /> },
  { to: "/town-info", label: "اطلاعات شهرک صنعتی", icon: <InfoIcon /> },
];

/** The menu of the town deputy (معاون شهرک), in the order and labels of its design. */
export const townDeputyNavItems: NavItem[] = [
  { to: "/", label: "پیشخوان", icon: <HomeIcon /> },
  { to: "/hr", label: "مدیریت منابع انسانی", icon: <UsersIcon /> },
  { to: "/financial", label: "لیست قراردادها", icon: <WalletIcon /> },
  { to: "/fee", label: "فنی", icon: <SettingsIcon /> },
  { to: "/exit-bill", label: "قبض خروج", icon: <ReceiptIcon /> },
  { to: "/safety-status", label: "وضعیت ایمنی", icon: <ShieldIcon /> },
  { to: "/industrial-units", label: "واحدهای صنعتی (کاربران)", icon: <FactoryIcon /> },
  { to: "/office-automation", label: "اتوماسیون اداری", icon: <AutomationIcon /> },
  { to: "/town-info", label: "اطلاعات شهرک صنعتی", icon: <InfoIcon /> },
];

/** The menu of the safety agent (مأمور ایمنی), in the order and labels of its design. */
export const safetyAgentNavItems: NavItem[] = [
  { to: "/", label: "پیشخوان", icon: <HomeIcon /> },
  { to: "/industrial-units", label: "واحدهای صنعتی", icon: <FactoryIcon /> },
  { to: "/safety-requests", label: "درخواست‌ها", icon: <ReceiptIcon /> },
  { to: "/deputy-correspondence", label: "مکاتبات اداری", icon: <OfficeCorrespondenceIcon /> },
];

/** The menu of the contract registration agent (مأمور ثبت قرارداد): only the contract list. */
export const landsAgentNavItems: NavItem[] = [
  { to: "/contract-registration", label: "لیست قرارداد", icon: <WalletIcon /> },
];

/** The menu of the company verification agent (مأمور تأیید شرکت): industrial units opens its own page. */
export const companiesRegistererNavItems: NavItem[] = navItems.map((item) =>
  item.to === "/industrial-units" ? { ...item, to: "/company-units", label: "واحدهای صنعتی" } : item,
);
