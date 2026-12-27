import { env } from "@/config/env";
import { industryHttp } from "@/lib/industry-http";
import { useSessionStore } from "@/features/auth/stores/session.store";

export type ApiTownInfo = {
  _id: string;
  name?: string;
  identityCodes?: {
    regNumber?: string;
    nationalId?: string;
    economicCode?: string;
  } | null;
  communicationWays?: {
    postalCode?: string;
    address?: string;
    tell?: string;
  } | null;
  companyRules?: {
    exitPermit?: {
      enabled?: boolean;
      debtDaysThreshold?: number;
    } | null;
  } | null;
  /**
   * Address of the stored logo, built from the town id and its province code. The service has no
   * read route for it: the file is published as `…/public/{province}/townLogo/{townId}`.
   */
  logoUrl?: string | null;
};

/** `t` busts the browser cache, so a newly uploaded logo replaces the old picture at once. */
export function townLogoUrl(province: string | number | undefined, townId: string | undefined) {
  if (!env.publicFilesUrl || !province || !townId) return null;
  return `${env.publicFilesUrl}/${province}/townLogo/${townId}?t=${Date.now()}`;
}

type TownList = { data?: ApiTownInfo[] } | ApiTownInfo[];

export type UpdateIdentityCodesInput = {
  regNumber: string;
  nationalId: string;
  economicCode: string;
};

export type UpdateCommWaysInput = {
  postalCode: string;
  address: string;
  tell: string;
};

export type UpdateCompanyRulesInput = {
  exitPermit: { enabled: boolean; debtDaysThreshold: number };
};

export async function updateIdentityCodes(input: UpdateIdentityCodesInput): Promise<void> {
  await industryHttp<unknown>("/tb/town/info/updateIdentityCodes", {
    method: "POST",
    body: input,
  });
}

export async function updateCommWays(input: UpdateCommWaysInput): Promise<void> {
  await industryHttp<unknown>("/tb/town/info/updateCommWays", {
    method: "POST",
    body: input,
  });
}

export async function updateCompanyRules(input: UpdateCompanyRulesInput): Promise<void> {
  await industryHttp<unknown>("/tb/town/info/updateCompanyRules", {
    method: "POST",
    body: input,
  });
}

export async function uploadTownLogo(file: File): Promise<string> {
  const form = new FormData();
  form.append("image", file);
  const response = await industryHttp<{ data?: string } | string>("/tb/town/info/uploadLogo", {
    method: "POST",
    body: form,
  });
  if (typeof response === "string") return response;
  return response?.data ?? "";
}

export async function updateTownLogo(imageId: string): Promise<void> {
  await industryHttp<unknown>("/tb/town/info/updateLogo", {
    method: "POST",
    body: { imageId },
  });
}

export async function updateFinancialIdentityCodes(input: UpdateIdentityCodesInput): Promise<void> {
  await industryHttp<unknown>("/financial/town/info/updateIdentityCodes", {
    method: "POST",
    body: input,
  });
}

export async function updateFinancialCompanyRules(input: UpdateCompanyRulesInput): Promise<void> {
  await industryHttp<unknown>("/financial/town/info/updateCompanyRules", {
    method: "POST",
    body: input,
  });
}

export async function uploadFinancialTownLogo(file: File): Promise<string> {
  const form = new FormData();
  form.append("image", file);
  const response = await industryHttp<{ data?: string } | string>("/financial/town/info/uploadLogo", {
    method: "POST",
    body: form,
  });
  if (typeof response === "string") return response;
  return response?.data ?? "";
}

export async function updateFinancialTownLogo(imageId: string): Promise<void> {
  await industryHttp<unknown>("/financial/town/info/updateLogo", {
    method: "POST",
    body: { imageId },
  });
}

export async function fetchTownInfo(): Promise<ApiTownInfo | null> {
  const body = await industryHttp<TownList>("/public/readTowns", { envelope: true });
  const towns = Array.isArray(body) ? body : (body?.data ?? []);
  const activeRoleId = useSessionStore.getState().activeRoleId;
  const session = useSessionStore.getState().session;
  const role = session?.user.roles.find((item) => item.id === activeRoleId);
  const townId = (role as { townId?: string } | undefined)?.townId;
  const town = (townId ? towns.find((item) => item._id === townId) : null) ?? towns[0] ?? null;
  if (!town) return null;
  return { ...town, logoUrl: townLogoUrl(role?.province, town._id) };
}
