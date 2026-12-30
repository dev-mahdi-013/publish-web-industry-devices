import { createBrowserRouter, Navigate } from "react-router";
import { lazy, Suspense } from "react";
import { ComingSoonPage } from "@/pages/ComingSoonPage";
import { FullScreenLoader } from "@/shared/components/FullScreenLoader";
import { GuestOnly, RequireAppRole, RequireAuth } from "./guards";
import { DashboardLayout } from "./layouts/dashboard/DashboardLayout";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { appRoleOf } from "@/shared/profile/roles";
import { navItems, technicalAgentHomePath } from "./layouts/dashboard/nav-items";
import { RootLayout } from "./layouts/RootLayout";
import { pages } from "./pages";

/** Every menu entry whose section is not built yet shows the placeholder page. */
const sectionRoutes = navItems
  .filter(
    (item) =>
      item.to !== "/" &&
      item.to !== "/financial" &&
      item.to !== "/hr" &&
      item.to !== "/fee" &&
      item.to !== "/exit-bill" &&
      item.to !== "/safety-status" &&
      item.to !== "/industrial-units" &&
      item.to !== "/office-automation" &&
      item.to !== "/town-info" &&
      item.to !== "/contract-registration",
  )
  .map((item) => ({ path: item.to, Component: ComingSoonPage }));

const DashboardPageLazy = lazy(async () => {
  const mod = await pages.DashboardPage();
  return { default: mod.DashboardPage };
});

const TechnicalDashboardPageLazy = lazy(async () => {
  const mod = await pages.TechnicalDashboardPage();
  return { default: mod.TechnicalDashboardPage };
});

function GuardDashboardRoute() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <TechnicalDashboardPageLazy />
    </Suspense>
  );
}

function TechnicalDashboardRoute() {
  const session = useSessionStore((state) => state.session);
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const activeRole =
    session?.user.roles.find((item) => item.id === activeRoleId) ?? session?.user.roles[0];
  if (appRoleOf(activeRole) === "technical-agent") {
    const accessDepartments =
      activeRole?.accessTechnicalDepartments ?? session?.user.accessTechnicalDepartments ?? [];
    return <Navigate replace to={technicalAgentHomePath(accessDepartments)} />;
  }
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <TechnicalDashboardPageLazy />
    </Suspense>
  );
}

function IndexRoute() {
  const session = useSessionStore((state) => state.session);
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const activeRole =
    session?.user.roles.find((item) => item.id === activeRoleId) ?? session?.user.roles[0];
  const appRole = appRoleOf(activeRole);
  if (appRole === "companies-registerer") {
    return <Navigate replace to="/company-units" />;
  }
  if (appRole === "technical-manager") {
    return <Navigate replace to="/technical-dashboard" />;
  }
  if (appRole === "guard") {
    return <Navigate replace to="/guard-dashboard" />;
  }
  if (appRole === "guard-agent") {
    return <Navigate replace to="/guard-exit-bills" />;
  }
  if (appRole === "technical-agent") {
    const accessDepartments =
      activeRole?.accessTechnicalDepartments ?? session?.user.accessTechnicalDepartments ?? [];
    return <Navigate replace to={technicalAgentHomePath(accessDepartments)} />;
  }
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <DashboardPageLazy />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    // Shown while the router loads the first (lazy) page, so the boot splash never drops to a blank screen.
    HydrateFallback: FullScreenLoader,
    children: [
      {
        Component: GuestOnly,
        children: [
          {
            path: "/login",
            lazy: async () => ({ Component: (await pages.LoginPage()).LoginPage }),
          },
        ],
      },
      {
        // Without this guard the dashboard mounts signed-out and every list answers 401,
        // which clears the cache and makes the same requests fire again.
        Component: RequireAuth,
        children: [
          {
            Component: DashboardLayout,
            children: [
              {
                index: true,
                element: <IndexRoute />,
              },
              {
                path: "/hr",
                lazy: async () => ({ Component: (await pages.HrPage()).HrPage }),
              },
              {
                path: "/technical-dashboard",
                element: <TechnicalDashboardRoute />,
              },
              {
                path: "/guard-dashboard",
                element: <GuardDashboardRoute />,
              },
              {
                path: "/emergency-exit",
                Component: ComingSoonPage,
              },
              {
                path: "/contract-registration",
                lazy: async () => ({
                  Component: (await pages.ContractRegistrationPage()).ContractRegistrationPage,
                }),
              },
              {
                path: "/financial",
                lazy: async () => ({ Component: (await pages.ContractsPage()).ContractsPage }),
              },
              {
                path: "/fee",
                lazy: async () => ({ Component: (await pages.FeePage()).FeePage }),
              },
              {
                path: "/exit-bill",
                lazy: async () => ({ Component: (await pages.ExitBillPage()).ExitBillPage }),
              },
              {
                path: "/exit-bill-report",
                lazy: async () => ({
                  Component: (await pages.ExitBillReportPage()).ExitBillReportPage,
                }),
              },
              {
                path: "/guard-exit-bills",
                lazy: async () => ({
                  Component: (await pages.GuardExitBillsPage()).GuardExitBillsPage,
                }),
              },
              {
                path: "/safety-status",
                lazy: async () => ({ Component: (await pages.SafetyStatusPage()).SafetyStatusPage }),
              },
              {
                path: "/industrial-units",
                lazy: async () => ({ Component: (await pages.IndustrialUnitsPage()).IndustrialUnitsPage }),
              },
              {
                path: "/limited-units",
                lazy: async () => ({ Component: (await pages.LimitedUnitsPage()).LimitedUnitsPage }),
              },
              {
                element: (
                  <RequireAppRole roles={["technical-manager", "technical-agent"]} />
                ),
                children: [
                  {
                    path: "/industrial-units/:code",
                    lazy: async () => ({
                      Component: (await pages.TechnicalLandPage()).TechnicalLandPage,
                    }),
                  },
                  {
                    path: "/technical/water-sewage",
                    lazy: async () => ({
                      Component: (await pages.TechnicalWaterSewagePage()).TechnicalWaterSewagePage,
                    }),
                  },
                  {
                    path: "/technical/wastewater-alerts",
                    lazy: async () => ({
                      Component: (await pages.TechnicalWarnsPage()).TechnicalWarnsPage,
                    }),
                  },
                  {
                    path: "/technical/waste",
                    lazy: async () => ({
                      Component: (await pages.TechnicalWastePage()).TechnicalWastePage,
                    }),
                  },
                ],
              },
              {
                // Only for the company verification agent.
                element: <RequireAppRole roles={["companies-registerer"]} />,
                children: [
                  {
                    path: "/company-units",
                    lazy: async () => ({ Component: (await pages.CompanyUnitsPage()).CompanyUnitsPage }),
                  },
                ],
              },
              {
                path: "/office-automation",
                lazy: async () => ({
                  Component: (await pages.OfficeAutomationPage()).OfficeAutomationPage,
                }),
              },
              // Only in the letters-detail menu, so it is not part of `sectionRoutes`.
              { path: "/elections", Component: ComingSoonPage },
              {
                path: "/safety-requests",
                lazy: async () => ({ Component: (await pages.SafetyRequestsPage()).SafetyRequestsPage }),
              },
              {
                path: "/town-info",
                lazy: async () => ({ Component: (await pages.TownInfoPage()).TownInfoPage }),
              },
              {
                path: "/office-correspondence",
                lazy: async () => ({
                  Component: (await pages.OfficeCorrespondencePage()).OfficeCorrespondencePage,
                }),
              },
              {
                path: "/office-automation/new",
                lazy: async () => ({ Component: (await pages.ComposeLetterPage()).ComposeLetterPage }),
              },
              {
                path: "/office-automation/:id",
                lazy: async () => ({ Component: (await pages.LetterDetailPage()).LetterDetailPage }),
              },
              {
                path: "/office-correspondence/new",
                lazy: async () => ({
                  Component: (await pages.CorrespondenceComposeLetterPage())
                    .CorrespondenceComposeLetterPage,
                }),
              },
              {
                path: "/office-correspondence/:id",
                lazy: async () => ({
                  Component: (await pages.CorrespondenceLetterDetailPage())
                    .CorrespondenceLetterDetailPage,
                }),
              },
              {
                path: "/deputy-correspondence",
                lazy: async () => ({
                  Component: (await pages.DeputyCorrespondencePage()).DeputyCorrespondencePage,
                }),
              },
              {
                path: "/deputy-correspondence/new",
                lazy: async () => ({
                  Component: (await pages.DeputyComposeLetterPage()).DeputyComposeLetterPage,
                }),
              },
              {
                path: "/deputy-correspondence/:id",
                lazy: async () => ({
                  Component: (await pages.DeputyLetterDetailPage()).DeputyLetterDetailPage,
                }),
              },
              {
                path: "/financial/:code",
                lazy: async () => ({ Component: (await pages.ContractDetailPage()).ContractDetailPage }),
              },
              {
                path: "/financial-invoices",
                lazy: async () => ({
                  Component: (await pages.FinanceInvoicesPage()).FinanceInvoicesPage,
                }),
              },
              {
                path: "/pay-receipts",
                lazy: async () => ({ Component: (await pages.PayReceiptsPage()).PayReceiptsPage }),
              },
              {
                path: "/financial/formulas",
                lazy: async () => ({
                  Component: (await pages.FormulaBuilderPage()).FormulaBuilderPage,
                }),
              },
              {
                path: "/formulas",
                lazy: async () => ({ Component: (await pages.FormulasPage()).FormulasPage }),
              },
              {
                path: "/formulas/:id",
                lazy: async () => ({
                  Component: (await pages.FormulaBuilderPage()).FormulaBuilderPage,
                }),
              },
              ...sectionRoutes,
              { path: "*", element: <Navigate replace to="/" /> },
            ],
          },
        ],
      },
    ],
  },
]);
