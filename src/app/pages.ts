/**
 * Single place that knows how to load every page chunk.
 * The router uses it for lazy routes and preload-pages.ts uses it to warm the chunks up at boot.
 */
export const pages = {
  LoginPage: () => import("@/features/auth/pages/LoginPage"),
  DashboardPage: () => import("@/features/dashboard/pages/DashboardPage"),
  ContractsPage: () => import("@/features/contracts/pages/ContractsPage"),
  ContractDetailPage: () => import("@/features/contracts/pages/ContractDetailPage"),
  HrPage: () => import("@/features/hr/pages/HrPage"),
  FeePage: () => import("@/features/fee/pages/FeePage"),
  ExitBillPage: () => import("@/features/exit-bill/pages/ExitBillPage"),
  SafetyStatusPage: () => import("@/features/safety-status/pages/SafetyStatusPage"),
  IndustrialUnitsPage: () => import("@/features/industrial-units/pages/IndustrialUnitsPage"),
  OfficeAutomationPage: () => import("@/features/office-automation/pages/OfficeAutomationPage"),
  LetterDetailPage: () => import("@/features/office-automation/pages/LetterDetailPage"),
  ComposeLetterPage: () => import("@/features/office-automation/pages/ComposeLetterPage"),
  TownInfoPage: () => import("@/features/town-info/pages/TownInfoPage"),
} as const;
