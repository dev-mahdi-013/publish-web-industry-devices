import { INDUSTRY_ROLE_CODES, type AppRole } from "@/shared/profile/roles";

export const agentRoles = [
  "حسابداری و مالی",
  "نگهبانی",
  "مدیر فنی",
  "معاونت",
  "ایمنی (HSE)",
  "مامور تایید شرکت",
  "دبیرخانه",
] as const;

export type AgentRole = (typeof agentRoles)[number];

/** The role of the service each tab manages people for. */
const AGENT_ROLE_APP_ROLES: Record<AgentRole, AppRole> = {
  "حسابداری و مالی": "financial-agent",
  "نگهبانی": "guard",
  "مدیر فنی": "technical-manager",
  "معاونت": "town-deputy",
  "ایمنی (HSE)": "safety-agent",
  "مامور تایید شرکت": "companies-registerer",
  "دبیرخانه": "town-secretariat",
};

/**
 * `town_role` of each agent role in `/tb/agents/{town_role}/…`, taken from the role codes the
 * service docs list (FinancialAgent `0x19`, Guard `0x20`, …).
 */
export const AGENT_ROLE_TYPES: Partial<Record<AgentRole, number>> = Object.fromEntries(
  (Object.keys(AGENT_ROLE_APP_ROLES) as AgentRole[]).map((role) => [
    role,
    INDUSTRY_ROLE_CODES[AGENT_ROLE_APP_ROLES[role]],
  ]),
) as Partial<Record<AgentRole, number>>;

export type Agent = {
  /** Person id joined to the role id, because one person may hold a role more than once */
  id: string;
  /** Used by removeAgent and changeDeputyAccess */
  userId: string;
  roleId: string;
  name: string;
  phone: string;
  period: string;
  role: AgentRole;
  isActive: boolean;
};

/** Rows per page in the desktop table and per batch in the mobile feed. */
export const AGENT_PAGE_SIZE = 8;
