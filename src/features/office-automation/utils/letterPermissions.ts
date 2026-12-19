import { appRoleOf, type AppRole } from "@/shared/profile/roles";
import type { UserRole } from "@/shared/profile/types";

/**
 * Roles whose «ارسال نامه» asks for confirmation before the letter is sent:
 * secretariat, deputy, company approver, finance, technical, guard and safety.
 */
const SEND_CONFIRMATION_APP_ROLES: readonly AppRole[] = [
  "town-secretariat",
  "town-deputy",
  "companies-registerer",
  "financial-agent",
  "technical-manager",
  "technical-agent",
  "guard",
  "guard-agent",
  "safety-agent",
];

export const SEND_CONFIRMATION_MESSAGE = "آیا مطمئن هستید که می‌خواهید این نامه را ارسال کنید؟";

/** True when the active role must confirm before `letter/{id}/send` is called. */
export function requiresSendConfirmation(role?: UserRole) {
  return !!role && SEND_CONFIRMATION_APP_ROLES.includes(appRoleOf(role));
}

export function hidesSendToCompany(role?: UserRole) {
  return !!role && SEND_CONFIRMATION_APP_ROLES.includes(appRoleOf(role));
}

export type LetterRole =
  | "townManager"
  | "townDepartment"
  | "townSecretariat"
  | "company"
  | "provinceManager"
  | "provinceSecretariat";

export type LetterStatusKey =
  | "waiting"
  | "submitted"
  | "inReview"
  | "cancellationRequested"
  | "cancelled"
  | "archived";

export type LetterPartyType = "town" | "townSelf" | "company" | "province";

export type LetterActionId =
  | "link"
  | "cancel"
  | "request-cancel"
  | "archive"
  | "restore"
  | "refer"
  | "accept";

type FlowParty = {
  type?: string;
  data?: {
    department?: number | string | null;
    userRoleId?: number | string | null;
    userName?: string;
  };
};

export type LetterFlowStep = {
  from?: FlowParty | null;
  to?: FlowParty | null;
  endDate?: number | null;
  linkSendTarget?: unknown;
};

export type PermissionContext = {
  role?: LetterRole | null;
  status?: LetterStatusKey | null;
  fromType?: LetterPartyType | null;
  toType?: LetterPartyType | null;
  letterFlow?: LetterFlowStep[];
  departmentId?: number | null;
  secretariatDepartmentId?: number | null;
  hasLinkedCompany?: boolean;
  hasLinkSendTarget?: boolean;
};

/** کد دبیرخانه از نگاشت بخش‌های اتوماسیون پروژه. */
export const SECRETARIAT_DEPARTMENT_ID = 0x25;


const normalizeToken = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/[ي]/g, "ی")
    .replace(/[ك]/g, "ک")
    .replace(/[\s_\-\u200c]/g, "")
    .toLowerCase();


const ROLE_ALIASES: Record<string, LetterRole> = {
  townmanager: "townManager",
  townboss: "townManager",


  towndepartment: "townDepartment",

  townsecretariat: "townSecretariat",
  townsecretary: "townSecretariat",

  company: "company",
  industrialcompany: "company",

  provincemanager: "provinceManager",
  provinceboss: "provinceManager",

  provincesecretariat: "provinceSecretariat",
  provincesecretary: "provinceSecretariat",
};


export function toLetterRole(value: unknown): LetterRole | null {
  if (typeof value === "string") {
    return ROLE_ALIASES[normalizeToken(value)] ?? null;
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;

    for (const key of ["role", "type", "name", "code", "value"]) {
      const result = toLetterRole(record[key]);
      if (result) return result;
    }
  }

  return null;
}


const STATUS_BY_CODE: Record<number, LetterStatusKey> = {
  0x09: "waiting",
  0x11: "submitted",
  0x12: "inReview",
  0x13: "cancellationRequested",
  0x14: "cancelled",
  0x15: "archived",
};


const STATUS_ALIASES: Record<string, LetterStatusKey> = {
  waiting: "waiting",
  submitted: "submitted",
  inreview: "inReview",
  cancellationrequested: "cancellationRequested",
  cancelled: "cancelled",
  archived: "archived",

  درانتظار: "waiting",
  ارسالشده: "submitted",
  درحالبررسی: "inReview",
  درخواستابطالثبتشده: "cancellationRequested",
  ابطالشده: "cancelled",
  بایگانیشده: "archived",
};


export function toStatusKey(value: unknown): LetterStatusKey | null {
  if (typeof value === "number") {
    return STATUS_BY_CODE[value] ?? null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (/^0x[0-9a-f]+$/i.test(trimmed)) {
      return STATUS_BY_CODE[Number.parseInt(trimmed, 16)] ?? null;
    }

    if (/^\d+$/.test(trimmed)) {
      return STATUS_BY_CODE[Number(trimmed)] ?? null;
    }

    return STATUS_ALIASES[normalizeToken(trimmed)] ?? null;
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;

    for (const key of ["currentState", "status", "code", "value"]) {
      if (record[key] !== undefined) {
        const result = toStatusKey(record[key]);
        if (result) return result;
      }
    }
  }

  return null;
}


const PARTY_ALIASES: Record<string, LetterPartyType> = {
  town: "town",
  townself: "townSelf",
  company: "company",
  province: "province",
};


export function toPartyType(value: unknown): LetterPartyType | null {
  if (typeof value === "string") {
    return PARTY_ALIASES[normalizeToken(value)] ?? null;
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return toPartyType(record.type);
  }

  return null;
}


const OPEN_STATUSES: readonly LetterStatusKey[] = [
  "waiting",
  "submitted",
  "inReview",
  "cancellationRequested",
];

const CLOSED_STATUSES: readonly LetterStatusKey[] = ["cancelled", "archived"];
const REVIEWING_STATUSES: readonly LetterStatusKey[] = ["inReview", "cancellationRequested"];
const SUBMITTED_OR_REVIEW_STATUSES: readonly LetterStatusKey[] = ["submitted", "inReview"];
const PROVINCE_SECRETARIAT_STATUSES: readonly LetterStatusKey[] = [
  "submitted",
  "inReview",
  "cancellationRequested",
];

const TOWN_RECIPIENTS: readonly LetterPartyType[] = ["town", "townSelf"];
const COMPANY_REQUEST_RECIPIENTS: readonly LetterPartyType[] = ["town", "province"];


const hasStatus = (
  status: LetterStatusKey | null | undefined,
  allowed: readonly LetterStatusKey[],
) => status != null && allowed.includes(status);


const hasParty = (
  type: LetterPartyType | null | undefined,
  allowed: readonly LetterPartyType[],
) => type != null && allowed.includes(type);


const isTownRecipient = (context: PermissionContext) =>
  hasParty(context.toType, TOWN_RECIPIENTS);


/**
 * در PDF مرحله‌ی فعال با endDate === 0 مشخص شده است.
 * مقدار undefined یا null به‌عنوان مرحله‌ی فعال در نظر گرفته نمی‌شود.
 */
function activeDepartmentStep(
  context: PermissionContext,
  departmentId?: number | null,
) {
  if (departmentId == null || !Number.isFinite(Number(departmentId))) {
    return undefined;
  }

  return context.letterFlow?.find((step) => {
    const flowDepartment = step.to?.data?.department;

    return (
      step.endDate === 0 &&
      step.to?.type === "townDepartment" &&
      flowDepartment != null &&
      Number(flowDepartment) === Number(departmentId)
    );
  });
}


/* -------------------------- Rules from PDF 4.4 -------------------------- */

type Rule = (context: PermissionContext) => boolean;
type RoleRules = Partial<Record<LetterActionId, Rule>>;


const townManagerOpenRule: Rule = (context) =>
  isTownRecipient(context) && hasStatus(context.status, OPEN_STATUSES);


const townSecretariatOpenRule: Rule = (context) => {
  if (!isTownRecipient(context) || !hasStatus(context.status, OPEN_STATUSES)) {
    return false;
  }

  // در Waiting و InReview، جریان فعال باید دست دبیرخانه باشد.
  if (context.status === "waiting" || context.status === "inReview") {
    return activeDepartmentStep(
      context,
      context.secretariatDepartmentId,
    ) !== undefined;
  }

  return true;
};


const provinceSecretariatRule: Rule = (context) =>
  context.toType === "province" &&
  hasStatus(context.status, PROVINCE_SECRETARIAT_STATUSES);


const RULES: Record<LetterRole, RoleRules> = {
  townManager: {
    // linkLetterToTarget: یک واحد صنعتی به نامه لینک شده باشد.
    link: (context) => context.hasLinkedCompany === true,

    // cancel / archive / referral
    cancel: townManagerOpenRule,
    archive: townManagerOpenRule,
    refer: townManagerOpenRule,

    // from=Town، to=Province، status=Submitted یا InReview
    "request-cancel": (context) =>
      context.fromType === "town" &&
      context.toType === "province" &&
      hasStatus(context.status, SUBMITTED_OR_REVIEW_STATUSES),

    // گیرنده Town یا TownSelf و وضعیت Cancelled یا Archived
    restore: (context) =>
      isTownRecipient(context) &&
      hasStatus(context.status, CLOSED_STATUSES),
  },

  townDepartment: {
    // referral: وضعیت InReview یا CancellationRequested و flow فعال دست همین بخش
    refer: (context) =>
      hasStatus(context.status, REVIEWING_STATUSES) &&
      activeDepartmentStep(context, context.departmentId) !== undefined,

    // acceptLetter: همان شرط referral و نامه به شخص خاصی نرسیده باشد.
    // طبق مستند، فقط null یعنی نامه به شخص خاصی تخصیص داده نشده است.
    accept: (context) => {
      if (!hasStatus(context.status, REVIEWING_STATUSES)) return false;

      const step = activeDepartmentStep(context, context.departmentId);
      // بک‌اند کلید userRoleId را وقتی مقدار ندارد حذف می‌کند؛ پس undefined هم یعنی «به شخص خاصی نرسیده».
      return step?.to?.data?.userRoleId == null;
    },
  },

  townSecretariat: {
    cancel: townSecretariatOpenRule,
    archive: townSecretariatOpenRule,
    refer: townSecretariatOpenRule,

    // گیرنده Town یا TownSelf و وضعیت Cancelled یا Archived
    restore: (context) =>
      isTownRecipient(context) &&
      hasStatus(context.status, CLOSED_STATUSES),
  },

  company: {
    // from=Company، to=Town یا Province، status=Submitted یا InReview
    "request-cancel": (context) =>
      context.fromType === "company" &&
      hasParty(context.toType, COMPANY_REQUEST_RECIPIENTS) &&
      hasStatus(context.status, SUBMITTED_OR_REVIEW_STATUSES),
  },

  // مدیر استان هیچ عملیاتی ندارد.
  provinceManager: {},

  // دبیرخانه استان: گیرنده Province و وضعیت‌های مشخص‌شده در PDF.
  provinceSecretariat: {
    cancel: provinceSecretariatRule,
    archive: provinceSecretariatRule,
  },
};


const ACTION_ORDER: LetterActionId[] = [
  "link",
  "cancel",
  "request-cancel",
  "archive",
  "restore",
  "refer",
  "accept",
];


export function getAllowedActions(context: PermissionContext): LetterActionId[] {
  if (!context.role || !context.status) return [];

  const rules = RULES[context.role];

  return ACTION_ORDER.filter((action) => rules[action]?.(context) === true);
}