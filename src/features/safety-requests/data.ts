/** One request of the safety agent: a company whose inspection is waiting for a visit. */
export type SafetyRequestRow = {
  id: string;
  company: string;
  /** Jalali date and time of the request, shown as two chips. */
  requestDate: string;
  requestTime: string;
  landCode: string;
};

/**
 * Sample rows until the safety requests endpoint is connected.
 * TODO: replace with the service call once the request list API is known.
 */
export const SAFETY_REQUEST_SAMPLE: SafetyRequestRow[] = Array.from({ length: 23 }, (_, index) => ({
  id: `request-${index + 1}`,
  company: "پشم آوران گرمینه بهینه برای آینده",
  requestDate: "1405/08/17",
  requestTime: "13:51",
  landCode: "1235426763",
}));

export const SAFETY_REQUEST_PAGE_SIZE = 7;

export const safetyRequestLabels = {
  company: "نام شرکت",
  requestDate: "تاریخ درخواست",
  landCode: "کد تفصیلی",
  action: "عملیات",
} as const;
