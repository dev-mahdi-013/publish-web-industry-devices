/**
 * Single place that knows how to load every page chunk.
 * The router uses it for lazy routes and preload-pages.ts uses it to warm the chunks up at boot.
 */
export const pages = {
  LoginPage: () => import("@/features/auth/pages/LoginPage"),
  DashboardPage: () => import("@/features/dashboard/pages/DashboardPage"),
  TechnicalDashboardPage: () => import("@/features/dashboard/pages/TechnicalDashboardPage"),
  ContractsPage: () => import("@/features/contracts/pages/ContractsPage"),
  ContractDetailPage: () => import("@/features/contracts/pages/ContractDetailPage"),
  PayReceiptsPage: () => import("@/features/contracts/pages/PayReceiptsPage"),
  FormulasPage: () => import("@/features/formulas/pages/FormulasPage"),
  FormulaBuilderPage: () => import("@/features/formulas/pages/FormulaBuilderPage"),
  FinanceInvoicesPage: () => import("@/features/contracts/pages/FinanceInvoicesPage"),
  HrPage: () => import("@/features/hr/pages/HrPage"),
  ContractRegistrationPage: () =>
    import("@/features/contract-registration/pages/ContractRegistrationPage"),
  FeePage: () => import("@/features/fee/pages/FeePage"),
  ExitBillPage: () => import("@/features/exit-bill/pages/ExitBillPage"),
  ExitBillReportPage: () => import("@/features/exit-bill/pages/ExitBillReportPage"),
  GuardExitBillsPage: () => import("@/features/exit-bill/pages/GuardExitBillsPage"),
  SafetyStatusPage: () => import("@/features/safety-status/pages/SafetyStatusPage"),
  IndustrialUnitsPage: () => import("@/features/industrial-units/pages/IndustrialUnitsPage"),
  LimitedUnitsPage: () => import("@/features/limited-units/pages/LimitedUnitsPage"),
  TechnicalLandPage: () => import("@/features/dashboard/pages/TechnicalLandPage"),
  TechnicalWaterSewagePage: () => import("@/features/fee/pages/TechnicalWaterSewagePage"),
  TechnicalWastePage: () => import("@/features/fee/pages/TechnicalWastePage"),
  TechnicalWarnsPage: () => import("@/features/fee/pages/TechnicalWarnsPage"),
  SafetyRequestsPage: () => import("@/features/safety-requests/pages/SafetyRequestsPage"),
  CompanyUnitsPage: () => import("@/features/company-units/pages/CompanyUnitsPage"),
  OfficeAutomationPage: () => import("@/features/office-automation/pages/OfficeAutomationPage"),
  OfficeCorrespondencePage: () =>
    import("@/features/office-automation/pages/OfficeCorrespondencePage"),
  CorrespondenceLetterDetailPage: () =>
    import("@/features/office-automation/pages/CorrespondenceLetterDetailPage"),
  CorrespondenceComposeLetterPage: () =>
    import("@/features/office-automation/pages/CorrespondenceComposeLetterPage"),
  DeputyCorrespondencePage: () =>
    import("@/features/office-automation/pages/DeputyCorrespondencePage"),
  DeputyLetterDetailPage: () =>
    import("@/features/office-automation/pages/DeputyLetterDetailPage"),
  DeputyComposeLetterPage: () =>
    import("@/features/office-automation/pages/DeputyComposeLetterPage"),
  LetterDetailPage: () => import("@/features/office-automation/pages/LetterDetailPage"),
  ComposeLetterPage: () => import("@/features/office-automation/pages/ComposeLetterPage"),
  TownInfoPage: () => import("@/features/town-info/pages/TownInfoPage"),
} as const;
