import type { Profile, UserRole } from "./types";

export const CARD_ISSUANCE_ROLE_TITLE = "مسئول صدور کارت";

/** Role codes of the town (industry) service, exactly as its API docs list them. */
const IndustryRoleType = {
  ProvinceBoss: 0x10,
  PollManager: 0x11,
  PollRegisterer: 0x12,
  LandsAgent: 0x13,
  TownBoss: 0x15,
  SafetyAgent: 0x16,
  TechnicalManager: 0x17,
  CompaniesRegisterer: 0x18,
  FinancialAgent: 0x19,
  Guard: 0x20,
  Ceo: 0x21,
  Secretary: 0x22,
  TownDeputy: 0x23,
  TechnicalAgent: 0x24,
  TownSecretariat: 0x25,
  ProvinceSecretariat: 0x26,
  GuardAgent: 0x27,
} as const;

const industryRoleDefinitions: Partial<Record<number, { appRole: AppRole; title: string }>> = {
  [IndustryRoleType.ProvinceBoss]: { appRole: "province-boss", title: "مدیرعامل شرکت شهرک‌های صنعتی" },
  [IndustryRoleType.PollManager]: { appRole: "poll-manager", title: "مدیر برگزاری انتخابات" },
  [IndustryRoleType.PollRegisterer]: { appRole: "poll-registerer", title: "مأمور انتخابات" },
  [IndustryRoleType.LandsAgent]: { appRole: "lands-agent", title: "مأمور ثبت قرارداد" },
  [IndustryRoleType.TownBoss]: { appRole: "town-boss", title: "مدیرعامل شهرک صنعتی" },
  [IndustryRoleType.SafetyAgent]: { appRole: "safety-agent", title: "مأمور ایمنی" },
  [IndustryRoleType.TechnicalManager]: { appRole: "technical-manager", title: "مدیر فنی" },
  [IndustryRoleType.CompaniesRegisterer]: { appRole: "companies-registerer", title: "مأمور تأیید شرکت" },
  [IndustryRoleType.FinancialAgent]: { appRole: "financial-agent", title: "مدیر مالی" },
  [IndustryRoleType.Guard]: { appRole: "guard", title: "سرپرست نگهبانی" },
  [IndustryRoleType.Ceo]: { appRole: "ceo", title: "مدیرعامل واحد صنعتی" },
  [IndustryRoleType.Secretary]: { appRole: "secretary", title: "منشی واحد صنعتی" },
  [IndustryRoleType.TownDeputy]: { appRole: "town-deputy", title: "معاون شهرک صنعتی" },
  [IndustryRoleType.TechnicalAgent]: { appRole: "technical-agent", title: "مأمور فنی" },
  [IndustryRoleType.TownSecretariat]: { appRole: "town-secretariat", title: "دبیرخانه شهرک صنعتی" },
  [IndustryRoleType.ProvinceSecretariat]: {
    appRole: "province-secretariat",
    title: "دبیرخانه شرکت شهرک‌های صنعتی",
  },
  [IndustryRoleType.GuardAgent]: { appRole: "guard-agent", title: "نگهبان شهرک صنعتی" },
};

/** The numeric code the backend uses for a role, both in `roles[].role` and in `/tb/agents/{town_role}`. */
export const INDUSTRY_ROLE_CODES: Partial<Record<AppRole, number>> = Object.fromEntries(
  Object.entries(industryRoleDefinitions).map(([code, definition]) => [definition!.appRole, Number(code)]),
) as Partial<Record<AppRole, number>>;

function roleTitleKey(title: string) {
  return title.trim().replace(/\u200c/g, "").replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\s+/g, "");
}

export type AppRole =
  | "chamber-president"
  | "card-issuance"
  | "organizations"
  | "association-head"
  | "association-info"
  | "association-secretary"
  | "user"
  | "poll-agent"
  | "province-boss"
  | "poll-manager"
  | "poll-registerer"
  | "lands-agent"
  | "town-boss"
  | "safety-agent"
  | "technical-manager"
  | "companies-registerer"
  | "financial-agent"
  | "guard"
  | "ceo"
  | "secretary"
  | "town-deputy"
  | "technical-agent"
  | "town-secretariat"
  | "province-secretariat"
  | "guard-agent"
  | "other";

/**
 * Roles of the town (industry) service, as its API docs name them. The backend titles come in
 * English or Persian, so every accepted spelling is listed and the panel shows the doc title.
 */
const TOWN_ROLES = [
  {
    appRole: "province-boss",
    title: "مدیرعامل شرکت شهرک‌های صنعتی",
    keys: ["مدیرعامل شرکت شهرک‌های صنعتی", "مدیر عامل شرکت شهرک های صنعتی", "province boss", "provinceboss", "pb"],
  },
  {
    appRole: "poll-manager",
    title: "مدیر برگزاری انتخابات",
    keys: ["مدیر برگزاری انتخابات", "مدیر مجامع", "poll manager", "pollmanager", "pm"],
  },
  {
    appRole: "poll-registerer",
    title: "مأمور انتخابات",
    keys: ["مأمور انتخابات", "مامور انتخابات", "مأمور اخذ رای", "مامور اخذ رای", "poll registerer", "pollregisterer", "poll agent", "pollagent"],
  },
  {
    appRole: "lands-agent",
    title: "مأمور ثبت قرارداد",
    keys: ["مأمور ثبت قرارداد", "مامور ثبت قرارداد", "مأمور اراضی", "lands agent", "landsagent", "la"],
  },
  {
    appRole: "town-boss",
    title: "مدیرعامل شهرک صنعتی",
    keys: ["مدیرعامل شهرک صنعتی", "مدیر عامل شهرک صنعتی", "شهردار شهرک", "مدیر شهرک", "town boss", "townboss", "town"],
  },
  {
    appRole: "safety-agent",
    title: "مأمور ایمنی",
    keys: ["مأمور ایمنی", "مامور ایمنی", "کارشناس ایمنی", "safety agent", "safetyagent", "safety"],
  },
  {
    appRole: "technical-manager",
    title: "مدیر فنی",
    keys: ["مدیر فنی", "technical manager", "technicalmanager", "technical"],
  },
  {
    appRole: "companies-registerer",
    title: "مأمور تأیید شرکت",
    keys: ["مأمور تأیید شرکت", "مامور تایید شرکت", "ثبت کننده شرکت", "companies registerer", "companiesregisterer", "cr"],
  },
  {
    appRole: "financial-agent",
    title: "مدیر مالی",
    keys: ["مدیر مالی", "امور مالی", "مالی", "حسابداری و مالی", "financial agent", "financialagent", "financial", "finance"],
  },
  {
    appRole: "guard",
    title: "سرپرست نگهبانی",
    keys: ["سرپرست نگهبانی", "نگهبانی", "guard", "security"],
  },
  {
    appRole: "ceo",
    title: "مدیرعامل واحد صنعتی",
    keys: ["مدیرعامل واحد صنعتی", "مدیرعامل", "مدیر عامل", "ceo", "company ceo"],
  },
  {
    appRole: "secretary",
    title: "منشی واحد صنعتی",
    keys: ["منشی واحد صنعتی", "منشی", "secretary"],
  },
  {
    appRole: "town-deputy",
    title: "معاون شهرک صنعتی",
    keys: ["معاون شهرک صنعتی", "معاون شهرک", "town deputy", "towndeputy", "td"],
  },
  {
    appRole: "technical-agent",
    title: "مأمور فنی",
    keys: ["مأمور فنی", "مامور فنی", "technical agent", "technicalagent"],
  },
  {
    appRole: "town-secretariat",
    title: "دبیرخانه شهرک صنعتی",
    keys: ["دبیرخانه شهرک صنعتی", "دبیرخانه شهرک", "دبیر شهرک", "town secretariat", "townsecretariat", "ts"],
  },
  {
    appRole: "province-secretariat",
    title: "دبیرخانه شرکت شهرک‌های صنعتی",
    keys: [
      "دبیرخانه شرکت شهرک‌های صنعتی",
      "دبیرخانه شرکت شهرک های صنعتی",
      "دبیرخانه استان",
      "province secretariat",
      "provincesecretariat",
      "ps",
    ],
  },
  {
    appRole: "guard-agent",
    title: "نگهبان شهرک صنعتی",
    keys: ["نگهبان شهرک صنعتی", "نگهبان شهرک", "guard agent", "guardagent"],
  },
] as const satisfies readonly { appRole: AppRole; title: string; keys: readonly string[] }[];

/** The roles the town service docs define; the panel shows all of them in the role menu. */
export const TOWN_ROLE_OPTIONS: { appRole: AppRole; title: string }[] = TOWN_ROLES.map(
  ({ appRole, title }) => ({ appRole, title }),
);

type TownRole = (typeof TOWN_ROLES)[number];

const TOWN_ROLE_BY_TITLE = new Map<string, TownRole>(
  TOWN_ROLES.flatMap((role) => role.keys.map((key) => [roleTitleKey(key), role] as const)),
);

function townRoleOfTitles(...titles: (string | undefined)[]) {
  for (const title of titles) {
    const role = TOWN_ROLE_BY_TITLE.get(roleTitleKey(title ?? ""));
    if (role) return role;
  }
  return undefined;
}

const CHAMBER_PRESIDENT = roleTitleKey("رئیس اتاق استان");
const CARD_ISSUANCE = roleTitleKey(CARD_ISSUANCE_ROLE_TITLE);
// Titles the backend used before the rename; kept so stored sessions still map to the same role.
const CARD_ISSUANCE_LEGACY = roleTitleKey("واحد صدور کارت");
const ORGANIZATIONS = roleTitleKey("امور تشکلها");
const ORGANIZATIONS_OFFICER = roleTitleKey("مأمور امور تشکل ها");
const ORGANIZATIONS_OFFICER_LEGACY = roleTitleKey("مسئول امور تشکل های استان");
const ORGANIZATIONS_OFFICER_SHORT = roleTitleKey("مسئول تشکل ها");
const ASSOCIATION_HEAD = roleTitleKey("رئیس انجمن مجامع");
const ASSOCIATION_INFO = roleTitleKey("رئیس انجمن");
const ASSOCIATION_SECRETARY = roleTitleKey("دبیر تشکل استانی");
const ASSOCIATION_SECRETARY_SHORT = roleTitleKey("دبیر انجمن");
const USER = roleTitleKey("کاربر");
const POLL_AGENT_CHAMBER = roleTitleKey("مامور اخذ رای اتاق استان");
const POLL_AGENT_ASSOCIATION = roleTitleKey("مامور اخذ رای انجمن");

/** Reads a role code written as a decimal (`21`) or a hex string (`0x15`, `15` is not hex). */
function backendRoleDefinition(id: string | undefined) {
  const normalizedId = id?.trim().toLowerCase();
  if (!normalizedId) return undefined;
  const numericId = normalizedId.startsWith("0x")
    ? Number.parseInt(normalizedId.slice(2), 16)
    : Number(normalizedId);
  if (!Number.isInteger(numericId)) return undefined;
  return industryRoleDefinitions[numericId];
}

function backendRoleFor(role: Pick<UserRole, "id" | "roleTypeId"> | undefined) {
  return backendRoleDefinition(role?.roleTypeId) ?? backendRoleDefinition(role?.id);
}

export function roleTitleOf(role: Pick<UserRole, "id" | "roleTypeId" | "title">): string {
  return backendRoleFor(role)?.title ?? townRoleOfTitles(role.title)?.title ?? role.title;
}

export function appRoleOf(role: Pick<UserRole, "id" | "roleTypeId" | "title"> | undefined): AppRole {
  const backendRole = backendRoleFor(role);
  if (backendRole) return backendRole.appRole;

  const townRole = townRoleOfTitles(role?.title);
  if (townRole) return townRole.appRole;

  const title = roleTitleKey(role?.title ?? "");
  if (title === CHAMBER_PRESIDENT) return "chamber-president";
  if (title === CARD_ISSUANCE || title === CARD_ISSUANCE_LEGACY) return "card-issuance";
  if (
    title === ORGANIZATIONS ||
    title === ORGANIZATIONS_OFFICER ||
    title === ORGANIZATIONS_OFFICER_LEGACY ||
    title === ORGANIZATIONS_OFFICER_SHORT
  ) {
    return "organizations";
  }
  if (title === ASSOCIATION_HEAD) return "association-head";
  if (title === ASSOCIATION_INFO) return "association-info";
  if (title === ASSOCIATION_SECRETARY || title === ASSOCIATION_SECRETARY_SHORT) {
    return "association-secretary";
  }
  if (title === USER) return "user";
  if (title === POLL_AGENT_CHAMBER || title === POLL_AGENT_ASSOCIATION) return "poll-agent";
  return "other";
}

export function homePathFor(role: AppRole) {
  switch (role) {
    case "chamber-president":
      return "/hr";
    case "card-issuance":
      return "/union-members";
    case "organizations":
      return "/organizations/hr";
    case "association-head":
      return "/hr-association";
    case "association-info":
      return "/hr-association";
    case "association-secretary":
      return "/association-information";
    case "user":
      return "/user/assemblies";
    case "poll-agent":
      return "/poll-agent";
    case "province-boss":
    case "town-boss":
      return "/";
    case "poll-manager":
    case "poll-registerer":
      return "/";
    case "lands-agent":
      return "/contract-registration";
    case "companies-registerer":
      return "/company-units";
    case "technical-agent":
    case "technical-manager":
      return "/technical-dashboard";
    case "safety-agent":
      return "/";
    case "financial-agent":
    case "ceo":
      return "/financial";
    case "guard":
      return "/guard-dashboard";
    case "guard-agent":
      return "/guard-exit-bills";
    case "town-deputy":
      // The deputy starts on its own «مکاتبات اداری» page.
      return "/deputy-correspondence";
    case "town-secretariat":
      return "/office-correspondence";
    case "province-secretariat":
    case "secretary":
      return "/office-automation";
    default:
      return "/hr";
  }
}

/** The role that is really active: the stored choice when it still exists, otherwise the first role. */
export function resolveActiveRoleId(roles: UserRole[], activeRoleId: string | null): string | null {
  return roles.find((role) => role.id === activeRoleId)?.id ?? roles[0]?.id ?? null;
}

export function activeRoleOf(profile: Profile | undefined): UserRole | undefined {
  if (!profile) return undefined;
  return profile.roles.find((role) => role.id === profile.activeRoleId) ?? profile.roles[0];
}

/** Association name carried on the role in the persisted session (`hodhod.session`), if any. */
export function roleAssociationNameOf(role: UserRole): string | undefined {
  const association = role.association;
  const nested = typeof association === "object" && association !== null ? (association as { name?: unknown }).name : undefined;
  const value = [role.associationName, nested].find((item): item is string => typeof item === "string" && item.trim() !== "");
  return value?.trim();
}
