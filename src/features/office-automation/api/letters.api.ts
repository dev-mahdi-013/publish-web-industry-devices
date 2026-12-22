import { formatJalali } from "@/lib/date";
import { compressImageFile } from "@/shared/lib/compressImageFile";
import { decodeHtmlEntities, looksLikeHtml, stripHtml } from "../utils/letterHtml";
import { formatFileSize } from "../utils/fileSize";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import { appRoleOf, type AppRole } from "@/shared/profile/roles";
import type { Paginated } from "@/shared/types/api";
import { findProvince } from "@/shared/data/provinces";
import { toPartyType } from "../utils/letterPermissions";
import type { UserRole } from "@/shared/profile/types";
import type {
  LetterAttachment,
  LetterPriority,
  LetterSortId,
  LetterTimelineItem,
  LetterStatus,
  LetterTabId,
  OfficeLetter,
} from "../data";

/** The role-specific prefix of every automation route in the town docs. */
const PREFIX_BY_ROLE: Partial<Record<AppRole, string>> = {
  "province-boss": "pb",
  "town-boss": "tb",
  "safety-agent": "safety",
  "technical-manager": "technical",
  "companies-registerer": "cr",
  "financial-agent": "financial",
  "guard": "guard",
  "guard-agent": "guard",
  "town-deputy": "td",
  "town-secretariat": "ts",
  "province-secretariat": "ps",
  ceo: "ceo",
  secretary: "ceo",
};

export function automationPrefix(role?: UserRole) {
  return (role ? PREFIX_BY_ROLE[appRoleOf(role)] : undefined) ?? "tb";
}

/** `readType` values of `GET /{role}/automation/readLetters`. */
const READ_TYPE: Record<LetterTabId, number> = {
  draft: 1,
  sent: 2,
  inbox: 3,
  internal: 4,
};

const STATUS_BY_STATE: Record<number, LetterStatus> = {
  0x09: "waiting",
  0x10: "draft",
  0x11: "submitted",
  0x12: "underReview",
  0x13: "cancellationRequested",
  0x14: "cancelled",
  0x15: "archived",
};

/**
 * `readLetters` only accepts these state filters (the API rejects 0x10 = Draft);
 * drafts are selected by `readType=1`, not by a state filter.
 */
const STATE_BY_STATUS: Partial<Record<LetterStatus, number>> = {
  waiting: 0x09,
  submitted: 0x11,
  underReview: 0x12,
  cancellationRequested: 0x13,
  cancelled: 0x14,
  archived: 0x15,
};

const PRIORITY_BY_CODE: Record<number, LetterPriority> = {
  0x10: "low",
  0x12: "normal",
  0x13: "high",
  0x14: "critical",
};

const PRIORITY_CODE: Record<LetterPriority, number> = {
  low: 0x10,
  normal: 0x12,
  high: 0x13,
  critical: 0x14,
};

/** Automation read letter sortBy orders: CreatedDateDesc, UpdatedDateDesc, UpdatedDateASC. */
const SORT_BY: Record<LetterSortId, number> = {
  newest: 0x01,
  lastUpdated: 0x02,
  oldest: 0x03,
};

type ApiParty =
  | string
  | {
      name?: string;
      title?: string;
      fullName?: string;
      companyName?: string;
      townName?: string;
      type?: string;
      data?: ApiParty;
    }
  | null;

type ApiFile = {
  fileId?: string;
  _id?: string;
  name?: string;
  size?: number | string;
};

type ApiVersion = {
  versionNo?: number;
  subject?: string;
  content?: string;
  createdDate?: number;
  attachedFiles?: ApiFile[];
};

/** One step of `letterFlow`: a state change (`flowType` 0x10) or a referral (0x11). */
type ApiFlowParty = {
  type?: string;
  data?: {
    userName?: string;
    userRoleId?: string | null;
    department?: number | string | null;
    townName?: string;
  };
};

type ApiFlow = {
  _id?: string;
  flowType?: number;
  endDate?: number | null;
  from?: ApiFlowParty;
  to?: ApiFlowParty;
  toState?: number;
  priority?: number | string;
  note?: string;
  description?: string;
  content?: string;
  comment?: string;
  attachedFiles?: ApiFile[];
  createdDate?: number;
  linkSendTarget?: unknown;
};

type ApiLetter = {
  versions?: ApiVersion[];
  letterFlow?: ApiFlow[];
  issuedDate?: number | string;
  _id?: string;
  id?: string;
  title?: string;
  subject?: string;
  content?: string;
  body?: string;
  styledContent?: string;
  senderName?: string;
  receiverName?: string;
  sender?: ApiParty;
  receiver?: ApiParty;
  from?: ApiParty;
  to?: ApiParty;
  letterNum?: string;
  number?: string;
  state?: number | string;
  currentState?: number | string;
  status?: number | string;
  priority?: number | string;
  isConfidential?: boolean;
  confidential?: boolean;
  issueDate?: number | string;
  createdDate?: number | string;
  createdAt?: number | string;
  date?: number | string;
  files?: ApiFile[];
  attachments?: ApiFile[];
  attachedFiles?: ApiFile[];
  letter?: ApiLetter;
  endDate?: number | null;
  linkedCompany?: unknown;
  linkedCompanies?: unknown[];
  company?: unknown;
  linkSendTarget?: unknown;
  /** The draft's recipient company, as the API returns it: `{ to: "Company", data: { companyName } }`. */
  linkTarget?: unknown;
  seen?: unknown;
  updatedDate?: number | string;
  updated_date?: number | string;
};

const textOf = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
};

const numberish = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string" || !value.trim()) return undefined;
  const raw = value.trim();
  const parsed = /^0x/i.test(raw) ? Number.parseInt(raw.slice(2), 16) : Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/** Fetches the printed letter document (PDF) by its letter id. */
export async function fetchLetterPrint(letterId: string, role?: UserRole): Promise<{ blob: Blob; contentDisposition: string | null }> {
  const prefix = automationPrefix(role);
  return industryHttp<{ blob: Blob; contentDisposition: string | null }>(
    `/${prefix}/automation/letter/${encodeURIComponent(letterId)}/print`,
    { responseType: "blob", includeContentDisposition: true },
  );
}

/** The payload of a LetterFromTo party, whichever shape the response uses. */
function partyDataOf(value: ApiParty | undefined): Record<string, unknown> {
  if (!value || typeof value === "string") return {};
  return value.data && typeof value.data === "object" && !Array.isArray(value.data)
    ? (value.data as Record<string, unknown>)
    : (value as Record<string, unknown>);
}

/** The doc prints a Town party as «شهرک صنعتی {townName}». */
function townPartyLabel(townName: string) {
  if (!townName) return "شهرک صنعتی";
  return townName.startsWith("شهرک صنعتی") ? townName : `شهرک صنعتی ${townName}`;
}

/** The town name of a party, used for the «داخلی» wording of a townSelf party. */
function townNameOf(value: ApiParty | undefined): string {
  if (!value || typeof value === "string") return "";
  return textOf(partyDataOf(value).townName);
}

/** Converts the tagged LetterFromTo enum into the wording used by the letter UI. */
function partyLabelOf(value: ApiParty | undefined): string {
  if (!value) return "";
  if (typeof value === "string") return value;

  const data = partyDataOf(value);
  const type = textOf(value.type).replace(/[_-]/g, "").toLowerCase();
  const townName = textOf(data.townName);
  const companyName = textOf(data.companyName);
  // Province data in LetterFromTo is identified by its numeric province id.
  // Resolve that id against the project's canonical province list instead of
  // rendering the numeric code as if it were the province name.
  const provinceValue = data.provinceName ?? data.province ?? data.id;
  const province = findProvince(
    typeof provinceValue === "string" || typeof provinceValue === "number"
      ? provinceValue
      : undefined,
  );
  const provinceName = province?.name ?? (
    typeof provinceValue === "string" && !/^\d+$/.test(provinceValue.trim())
      ? provinceValue.trim()
      : ""
  );

  if (type === "town") return townPartyLabel(townName);
  // The doc shows an internal letter as «داخلی» + the town name, so it is not
  // confused with a letter addressed to the town itself.
  if (type === "townself") return `داخلی ${townPartyLabel(townName)}`;
  if (type === "company") return companyName || "—";
  if (type === "province") {
    return provinceName
      ? `شرکت شهرک‌های صنعتی استان ${provinceName}`
      : "شرکت شهرک‌های صنعتی استان";
  }

  return textOf(data.townName, data.companyName);
}

/**
 * The letter body as plain text, plus its HTML when the server stored markup.
 * Escaped markup (`&lt;p&gt;`) is decoded first, so tags never reach the editor as text.
 */
function letterBodyOf(item: ApiLetter): { body: string; bodyHtml?: string } {
  const version = latestVersion(item);
  const html = [item.styledContent, version?.content, item.content, item.body].find(
    (value): value is string => typeof value === "string" && looksLikeHtml(value),
  );
  const plain = textOf(item.content, item.body, version?.content, item.styledContent);

  return {
    body: html ? stripHtml(html) : plain,
    bodyHtml: html ? decodeHtmlEntities(html) : undefined,
  };
}

/** The create-date enum the server stored (1 = today, 2 = yesterday), when it sent one. */
function issueDayOf(item: ApiLetter): 1 | 2 | undefined {
  const value = numberish(item.issueDate);
  return value === 1 || value === 2 ? value : undefined;
}

function letterDate(item: ApiLetter) {
  const raw = item.issuedDate ?? item.issueDate ?? item.createdDate ?? item.createdAt ?? item.date;
  const numeric = numberish(raw);
  // `issueDate` may be the create-date enum (1/2), not a timestamp.
  if (numeric !== undefined && numeric > 1e11) return formatJalali(fromEpoch(numeric));
  if (typeof raw === "string" && raw.includes("/")) return raw;
  return "---";
}

function filesOf(item: ApiLetter): LetterAttachment[] {
  // `attachedFiles` is the list the letter keeps after a file is removed; the other fields can
  // still hold the older copy, so they come after it.
  const files =
    item.attachedFiles ?? latestVersion(item)?.attachedFiles ?? item.files ?? item.attachments ?? [];
  return fileList(files);
}

function fileList(files: ApiFile[]): LetterAttachment[] {
  return files.flatMap((file, index) => {
    const name = textOf(file.name, file.fileId, file._id);
    if (!name) return [];
    return [
      {
        id: index,
        name,
        size: formatFileSize(file.size),
        fileId: textOf(file.fileId, file._id) || undefined,
        apiFileId: textOf(file._id) || undefined,
      },
    ];
  });
}

const STATUS_BY_NAME: Record<string, LetterStatus> = {
  waiting: "waiting",
  draft: "draft",
  submitted: "submitted",
  inreview: "underReview",
  cancellationrequested: "cancellationRequested",
  cancelled: "cancelled",
  archived: "archived",
};

function statusOf(item: ApiLetter, tab: LetterTabId): LetterStatus {
  // `currentState` is the letter's live state in the list responses. Older responses use
  // `state` or `status`; those are read after it, with the tab's own field first.
  const numeric =
    item.currentState ?? (tab === "draft" ? item.state ?? item.status : item.status ?? item.state);
  const state = numberish(numeric);
  if (state !== undefined && STATUS_BY_STATE[state]) return STATUS_BY_STATE[state];

  if (typeof item.status === "string") {
    const name = item.status.toLowerCase().replace(/[\s_-]+/g, "");
    if (STATUS_BY_NAME[name]) return STATUS_BY_NAME[name];
  }

  return tab === "draft" ? "draft" : "underReview";
}

function priorityOf(item: ApiLetter): LetterPriority {
  const code = numberish(item.priority);
  return (code !== undefined ? PRIORITY_BY_CODE[code] : undefined) ?? "normal";
}

/** The newest version of a letter holds its subject, content and files. */
function latestVersion(item: ApiLetter): ApiVersion | undefined {
  return [...(item.versions ?? [])].sort((a, b) => (b.versionNo ?? 0) - (a.versionNo ?? 0))[0];
}

/** Role of a flow party (`from.type`), shown as «از …». */
const FLOW_PARTY_TITLES: Record<string, string> = {
  provinceBoss: "مدیر عامل شرکت شهرک‌ها",
  townBoss: "مدیر عامل شهرک صنعتی",
  safetyAgent: "مامور ایمنی",
  technicalManager: "مدیر فنی",
  companiesRegisterer: "مامور تایید شرکت",
  financialAgent: "مدیر مالی",
  guard: "سرپرست نگهبانی",
  townDeputy: "معاون شهرک صنعتی",
  townSecretariat: "دبیرخانه شهرک صنعتی",
  provinceSecretariat: "دبیرخانه شرکت شهرک‌های صنعتی",
};

const tehranTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Tehran",
});

function timelineOf(flows: ApiFlow[]): LetterTimelineItem[] {
  // Show the history chronologically: the first event is the oldest and
  // newly-created status changes/referrals are appended at the bottom.
  const orderedFlows = flows
    .map((flow, index) => ({ flow, index }))
    .sort((a, b) => {
      const aDate = a.flow.createdDate;
      const bDate = b.flow.createdDate;
      // Preserve the API order when either timestamp is missing.
      if (aDate == null || bDate == null) return a.index - b.index;
      return aDate - bDate || a.index - b.index;
    });

  const items = orderedFlows.map(({ flow, index }): LetterTimelineItem => {
    const when = flow.createdDate && flow.createdDate > 1e11 ? new Date(flow.createdDate) : undefined;
    const date = when ? formatJalali(when.toISOString()) : "---";
    const time = when ? tehranTime.format(when) : "";
    const actorName = textOf(flow.from?.data?.userName);
    const note = textOf(flow.note, flow.description, flow.content, flow.comment);
    const flowPriority = numberish(flow.priority);
    const priority = flowPriority !== undefined ? PRIORITY_BY_CODE[flowPriority] : undefined;
    const attachments = fileList(flow.attachedFiles ?? []);
    const base = { id: index, date, time, note: note || undefined, priority, attachments, apiFlowId: textOf(flow._id) || undefined, fromUserRoleId: textOf(flow.from?.data?.userRoleId) || undefined, toUserRoleId: textOf(flow.to?.data?.userRoleId) || undefined, fromType: flow.from?.type, toType: flow.to?.type, endDate: flow.endDate ?? null, linkSendTarget: flow.linkSendTarget };

    // Referral: «از» the sender role «به» the target department.
    if (flow.flowType === 0x11 || flow.to) {
      const fromDepartment = flow.from?.data?.department;
      const fromDepartmentNumber = fromDepartment != null ? Number(fromDepartment) : NaN;
      const fromLabel =
        flow.from?.type === "townDepartment" && Number.isFinite(fromDepartmentNumber)
          ? DEPARTMENT_NAMES[fromDepartmentNumber] ?? `واحد ${fromDepartmentNumber}`
          : FLOW_PARTY_TITLES[flow.from?.type ?? ""] ?? "";
      const department = flow.to?.data?.department;
      const departmentNumber = department != null ? Number(department) : NaN;
      const departmentName =
        Number.isFinite(departmentNumber) && DEPARTMENT_NAMES[departmentNumber]
          ? DEPARTMENT_NAMES[departmentNumber]
          : Number.isFinite(departmentNumber)
            ? `واحد ${departmentNumber}`
            : flow.to?.type === "townDepartment"
              ? (FLOW_PARTY_TITLES.townDepartment ?? "مدیر ایمنی")
              : (FLOW_PARTY_TITLES[flow.to?.type ?? ""] ?? "");
      return {
        ...base,
        action: "ارجاع",
        actor: actorName,
        tone: "info",
        from: fromLabel,
        fromName: actorName,
        to: departmentName,
        toName: textOf(flow.to?.data?.userName),
      };
    }

    const status = flow.toState !== undefined ? STATUS_BY_STATE[flow.toState] : undefined;
    return {
      ...base,
      action: "تغییر وضعیت",
      actor: actorName,
      tone: status === "archived" || status === "submitted" ? "success" : "warning",
      status,
    };
  });

  return items;
}

/**
 * «ارسال به». For an internal letter (townSelf) the active flow step tells which
 * department of the town holds it, so the label shows that department plus the
 * «داخلی» wording the doc uses for the town's own correspondence.
 */
function receiverLabelOf(item: ApiLetter, tab: LetterTabId): string {
  const to = item.to ?? item.receiver;
  const base = partyLabelOf(to);
  const partyType = toPartyType(to);
  // The «داخلی» tab (readType 4) is the town's own correspondence; the doc types
  // its recipient as townSelf even when the API sends a plain Town party.
  const isInternal = partyType === "townSelf" || (tab === "internal" && partyType === "town");
  if (!isInternal) return base;

  const activeStep = (item.letterFlow ?? []).find(
    (step) => step.endDate === 0 && step.to?.data?.department != null,
  );
  const department = activeStep?.to?.data?.department;
  const departmentName = department != null ? DEPARTMENT_NAMES[Number(department)] : undefined;
  if (!departmentName) return base || `داخلی ${townPartyLabel(townNameOf(to))}`;

  return `${departmentName} - داخلی`;
}

function toOfficeLetter(raw: ApiLetter, tab: LetterTabId, index: number): OfficeLetter {
  // A few list tabs wrap the row in a `letter` object.
  const item = raw.letter ?? raw;
  const version = latestVersion(item);
  const { body, bodyHtml } = letterBodyOf(item);

  return {
    id: index,
    apiId: textOf(item._id, item.id),
    tab,
    // Only the town name belongs in these two columns; company names and titles are not senders here.
    sender: partyLabelOf(item.from ?? item.sender) || "---",
    receiver: receiverLabelOf(item, tab) || "---",
    company: textOf(item.senderName, item.company) || undefined,
    fromParty: (item.from ?? item.sender ?? null) as OfficeLetter["fromParty"],
    toParty: (item.to ?? item.receiver ?? null) as OfficeLetter["toParty"],
    letterFlow: (item.letterFlow ?? []) as NonNullable<OfficeLetter["letterFlow"]>,
    hasLinkedCompany: Boolean(
      item.linkedCompany ||
      (Array.isArray(item.linkedCompanies) && item.linkedCompanies.length > 0) ||
      item.company
    ),
    linkSendTarget: item.linkSendTarget ?? item.linkTarget,
    seen: (() => {
      const seen = item.seen ?? raw.seen;
      return seen && typeof seen === "object" && !Array.isArray(seen)
        ? (seen as Record<string, number | string>)
        : undefined;
    })(),
    updatedDate:
      item.updatedDate ?? item.updated_date ?? raw.updatedDate ?? raw.updated_date,
    title: textOf(item.title, item.subject, version?.subject) || "---",
    number: textOf(item.letterNum, item.number) || "---",
    status: statusOf(item, tab),
    priority: priorityOf(item),
    classification: item.isConfidential ?? item.confidential ? "secret" : "public",
    date: letterDate(item),
    body: body || "---",
    bodyHtml,
    issueDay: issueDayOf(item),
    pages: body ? [body] : undefined,
    attachments: filesOf(item),
    timeline: timelineOf(item.letterFlow ?? []),
  };
}

export type LetterQuery = {
  role?: UserRole;
  tab: LetterTabId;
  search?: string;
  status?: LetterStatus | "all";
  priority?: LetterPriority | "all";
  sort?: string;
  page?: number;
};

/** One page of the role's letters for one tab and filter set. */
export async function fetchLetters({
  role,
  tab,
  search = "",
  status = "all",
  priority = "all",
  sort = "all",
  page = 1,
}: LetterQuery): Promise<Paginated<OfficeLetter>> {
  const prefix = automationPrefix(role);

  const result = await industryPage<ApiLetter, Omit<OfficeLetter, "id">>(
    `/${prefix}/automation/readLetters`,
    {
      page,
      readType: READ_TYPE[tab],
      searchKeyword: search.trim() || undefined,
      state: status === "all" ? undefined : STATE_BY_STATUS[status],
      priority: priority === "all" ? undefined : PRIORITY_CODE[priority],
      sortBy: sort === "all" ? undefined : SORT_BY[sort as LetterSortId],
    },
    (item) => {
      const { id: _id, ...letter } = toOfficeLetter(item, tab, 0);
      return letter;
    },
  );

  // The row id stays unique across the pages the pager and the mobile feed read.
  const offset = (result.page - 1) * (result.pageSize || result.items.length);

  return {
    ...result,
    items: result.items.map((letter, index) => ({ ...letter, id: offset + index })),
  };
}

/** The full record of one letter for the details page. */
export async function fetchLetterInfo(id: string, role?: UserRole): Promise<OfficeLetter> {
  const prefix = automationPrefix(role);
  const item = await industryHttp<ApiLetter>(
    `/${prefix}/automation/letter/${encodeURIComponent(id)}/info`,
  );
  return toOfficeLetter(item.letter ?? item, "inbox", 0);
}

/** A file already stored on the server, as the draft's `files` expects it. */
export type LetterUpload = { fileId: string; name: string };

/** The compose form values the draft endpoints need. */
export type LetterDraftValues = {
  title: string;
  /** The letter number typed in the form, sent as `letterNum`. */
  number?: string;
  /** The company shown in the sender line. */
  company?: string;
  /** Short text of the letter. */
  description?: string;
  body: string;
  /** The editor's HTML; when set it is stored as the styled content (with its formatting). */
  bodyHtml?: string;
  /** The create-date enum of the doc: 1 = today, 2 = yesterday. Defaults to today when omitted. */
  issueDate?: number;
  priority: LetterPriority;
  isConfidential: boolean;
 date?: string;
  files: LetterUpload[];
  /** The recipient company of the draft, sent as `linkTarget` (docs: draft/new). */
  linkTarget?: { to: "Company"; data: { companyId: string } };
};

/** Send targets documented in the town docs (`letter/{id}/send`). */
export type LetterTarget =
  | { to: "Company"; data: { companyId: string } }
  /** A company of the town, as the automation doc sends it: `{ "to": "Town" }`. */
  | { to: "Town" }
  /** The province company above the town: `{ "to": "Province" }`. */
  | { to: "Province" }
  | { to: "Department"; data: { department: number; userRoleId?: string } };

const idOf = (value: unknown) => {
  const record = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return textOf(record._id, record.id);
};

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * `issueDate` is the create-date enum of the docs: 1 = today, 2 = yesterday.
 * Any other date is sent as today.
 */


/**
 * Uploads one file to the letter attachments and returns the id the draft refers to.
 * `onProgress` receives the share of the file already sent (0 to 100).
 */
export async function uploadLetterFile(
  file: File,
  role?: UserRole,
  onProgress?: (percent: number) => void,
): Promise<LetterUpload> {
  const form = new FormData();
  form.append("file", await compressImageFile(file));

  const data = await industryHttp<unknown>(`/${automationPrefix(role)}/automation/uploadFile`, {
    method: "POST",
    body: form,
    onUploadProgress: onProgress
      ? ({ loaded, total }) => {
          if (total) onProgress(Math.min(100, Math.round((loaded / total) * 100)));
        }
      : undefined,
  });
  const item = Array.isArray(data) ? data[0] : data;
  const fileId =
    typeof item === "string"
      ? item
      : idOf(item) || textOf((item as ApiFile | undefined)?.fileId);
  if (!fileId) throw new Error("شناسه فایل از سرور دریافت نشد");

  return { fileId, name: file.name };
}

/** Creates the draft, or updates it when it already exists; returns the draft id. */
export async function saveLetterDraft(
  values: LetterDraftValues,
  role?: UserRole,
  draftId?: string,
  idempotencyKey?: string,
): Promise<string> {
  const prefix = automationPrefix(role);
  const body = {
    title: values.title,
    letterNum: values.number || undefined,
    senderName: values.company || undefined,
    comment: values.description || undefined,
    content: values.body,
    styledContent: values.bodyHtml || `<p>${escapeHtml(values.body)}</p>`,
    issueDate: values.issueDate ?? 1,
    priority: PRIORITY_CODE[values.priority],
    isConfidential: values.isConfidential,
    files: values.files,
    linkTarget: values.linkTarget,
  };

  if (draftId) {
    await industryHttp<unknown>(`/${prefix}/automation/draft/${encodeURIComponent(draftId)}/update`, {
      method: "POST",
      body,
    });
    return draftId;
  }

  const data = await industryHttp<unknown>(`/${prefix}/automation/draft/new`, {
    method: "POST",
    body,
    headers: { "Idempotency-Key": idempotencyKey ?? crypto.randomUUID() },
  });
  const id = idOf(data);
  if (!id) throw new Error("شناسه پیش‌نویس از سرور دریافت نشد");
  return id;
}

/** Removes a saved draft. */
export async function deleteLetterDraft(draftId: string, role?: UserRole) {
  await industryHttp<unknown>(`/${automationPrefix(role)}/automation/draft/${encodeURIComponent(draftId)}/delete`, {
    method: "POST",
  });
}

/** «Remove file from draft letter» of the doc: drops one attachment of a saved draft. */
export async function deleteLetterDraftFile(draftId: string, fileId: string, role?: UserRole) {
  await industryHttp<unknown>(
    `/${automationPrefix(role)}/automation/draft/${encodeURIComponent(draftId)}/removeFile/${encodeURIComponent(fileId)}`,
    { method: "POST" },
  );
}

/** Sends a saved letter to one target. */
export async function sendLetter(letterId: string, target: LetterTarget, role?: UserRole) {
  await industryHttp<unknown>(`/${automationPrefix(role)}/automation/letter/${encodeURIComponent(letterId)}/send`, {
    method: "POST",
    body: target,
  });
}

/** The `operation/{name}` routes of a letter in the town docs. */
export type LetterOperation =
  | "cancel"
  | "archive"
  | "cancellationRequest"
  | "revive"
  | "referral"
  | "linkLetterToTarget";

export type LetterOperationValues = {
  comment: string;
  files: File[];
  uploadedFiles?: LetterUpload[];
  priority?: LetterPriority;
  /** Required by `revive` and `referral`. */
  to?: { department: number; userRoleId?: string };
};

/** Turns a picker key (`dept:<code>` or `user:<code>:<userRoleId>`) into the operation target. */
export function operationTargetOf(key: string): NonNullable<LetterOperationValues["to"]> {
  if (key.startsWith("dept:")) return { department: Number(key.slice("dept:".length)) };
  if (key.startsWith("user:")) {
    const [, code, ...roleId] = key.split(":");
    return { department: Number(code), userRoleId: roleId.join(":") };
  }
  throw new Error("این عملیات فقط به واحدهای داخلی شهرک ممکن است");
}

/** Runs one of the role-authorized letter operations. */
export async function runLetterOperation(
  letterId: string,
  operation: LetterOperation,
  { comment, files, priority, to, uploadedFiles }: LetterOperationValues,
  role?: UserRole,
  /** Reuse the same key when the same request is retried. */
  idempotencyKey?: string,
) {
  if (operation === "linkLetterToTarget") {
    // The API collection documents this as a dedicated route (not operation/{name}).
    // It is available to the town-boss role and has no request body.
    await industryHttp<unknown>(
      `/${automationPrefix(role)}/automation/letter/${encodeURIComponent(letterId)}/linkToTarget`,
      {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey ?? crypto.randomUUID() },
      },
    );
    return;
  }

  const needsTarget = operation === "referral" || operation === "revive";
  if (needsTarget && !to) throw new Error("گیرنده انتخاب نشده است");

  // API examples accept files only for referral/revive. Other operations take comment only.
  const uploaded: LetterUpload[] =
    needsTarget && uploadedFiles && uploadedFiles.length > 0
      ? uploadedFiles
      : [];
  if (needsTarget && uploaded.length === 0) {
    for (const file of files) uploaded.push(await uploadLetterFile(file, role));
  }

  await industryHttp<unknown>(
    `/${automationPrefix(role)}/automation/letter/${encodeURIComponent(letterId)}/operation/${operation}`,
    {
      method: "POST",
      body: {
        comment: comment.trim() || undefined,
        ...(needsTarget
          ? { priority: priority ? PRIORITY_CODE[priority] : undefined, files: uploaded, to }
          : {}),
      },
    },
  );
}

/**
 * The API collection defines accept as /letter/{letter_id}/{letter_flow_id}/accept,
 * not as an operation/{name} route. The active flow id is therefore required.
 */
export async function acceptLetterFlow(
  letterId: string,
  letterFlowId: string,
  role?: UserRole,
) {
  if (!letterFlowId) throw new Error("شناسه مرحله فعال نامه پیدا نشد");
  await industryHttp<unknown>(
    `/${automationPrefix(role)}/automation/letter/${encodeURIComponent(letterId)}/${encodeURIComponent(letterFlowId)}/accept`,
    { method: "POST" },
  );
}

const recordOf = (value: unknown) =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {};

export type LetterPerson = { userRoleId: string; name: string };
export type LetterDepartment = { code: number; name: string; people: LetterPerson[] };
export type LetterCompany = { id: string; name: string };

/** Names of the letter-flow departments, from the town docs (`Automation letter flow departments`). */
const DEPARTMENT_NAMES: Record<number, string> = {
  0x16: "مامور ایمنی",
  0x17: "مدیر فنی",
  0x18: "مامور تایید شرکت",
  0x19: "مدیر مالی",
  0x20: "سرپرست نگهبانی",
  0x23: "معاون شهرک صنعتی",
  0x25: "دبیرخانه شهرک صنعتی",
  0x26: "دبیرخانه شرکت شهرک‌های صنعتی",
};

/** The town departments and their users (`listDepartments`), each user with its role id. */
export async function listLetterDepartments(role?: UserRole): Promise<LetterDepartment[]> {
  const data = await industryHttp<unknown>(`/${automationPrefix(role)}/automation/listDepartments`);
  const rows = Array.isArray(data) ? data : [];

  return rows.flatMap((row) => {
    const record = recordOf(row);
    const code = numberish(record.dep ?? record.department ?? record.code);
    if (code === undefined) return [];

    const items = Array.isArray(record.items) ? record.items : [];
    const people = items.flatMap((item) => {
      const person = recordOf(item);
      const userRoleId = textOf(person.userRoleId);
      const name = textOf(person.userName, person.name);
      return userRoleId && name ? [{ userRoleId, name }] : [];
    });

    const name = DEPARTMENT_NAMES[code] ?? (textOf(record.name, record.title) || `واحد ${code}`);
    return [{ code, name, people }];
  });
}

/** Companies of the town whose name matches the keyword (`findCompanies`). */
export async function searchCompanies(keyword: string, role?: UserRole): Promise<LetterCompany[]> {
  const term = keyword.trim();
  if (term.length < 3) return [];

  const data = await industryHttp<unknown>(`/${automationPrefix(role)}/automation/findCompanies`, {
    params: { searchKeyword: term },
  });
  const payload =
    data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>).items ??
        (data as Record<string, unknown>).companies ??
        (data as Record<string, unknown>).result ??
        (data as Record<string, unknown>).data ??
        data
      : data;
  const rows = Array.isArray(payload) ? payload : [];

  return rows.flatMap((row) => {
    const record = recordOf(row);
    const id = textOf(record._id, record.id, record.companyId, record.code, record.value);
    const rawName = record.name;
    const localizedName =
      rawName && typeof rawName === "object" && !Array.isArray(rawName)
        ? textOf((rawName as Record<string, unknown>).fa, (rawName as Record<string, unknown>).en)
        : "";
    const name = textOf(
      localizedName,
      record.companyName,
      record.title,
      record.fullName,
      record.company,
      record.label,
      typeof rawName === "string" ? rawName : "",
    );
    return id && name ? [{ id, name }] : [];
  });
}

/** Finds the id of a company by its exact name. */
export async function findCompanyId(name: string, role?: UserRole): Promise<string> {
  const wanted = name.trim();
  const match = (await searchCompanies(wanted, role)).find((company) => company.name === wanted);
  if (!match) throw new Error(`شرکتی با نام «${wanted}» پیدا نشد`);
  return match.id;
}


/** The signed URL of a letter attachment, fetched by its file id. */
export async function fetchLetterFileUrl(
  letterId: string,
  fileId: string,
  role?: UserRole,
  flowId?: string,
): Promise<string> {
  const prefix = automationPrefix(role);
  const path = flowId
    ? `/${prefix}/automation/letter/${encodeURIComponent(letterId)}/${encodeURIComponent(flowId)}/getFile/${encodeURIComponent(fileId)}`
    : `/${prefix}/automation/letter/${encodeURIComponent(letterId)}/getFile/${encodeURIComponent(fileId)}`;

  const result = await industryHttp<unknown>(path);
  if (typeof result === "string" && result.trim()) return result.trim();
  if (result && typeof result === "object") {
    const record = result as Record<string, unknown>;
    const candidate = record.data ?? record.url ?? record.fileUrl ?? record.link;
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  throw new Error("آدرس فایل دریافت نشد");
}
