import axios, { type Method } from "axios";
import { toast } from "@heroui/react";
import { recordBackendResponse } from "./backend-storage";

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

type RequestOptions = {
  method?: Method;
  body?: unknown;
  params?: Record<string, string | number | undefined>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Resolve with the whole envelope (e.g. to read `meta`) instead of only its `data` */
  envelope?: boolean;
  /** `blob` is used for file downloads (e.g. the poll QR auth slip PDF); the body is returned as-is. */
  responseType?: "json" | "blob";
  /** Include the response Content-Disposition header with a blob download. */
  includeContentDisposition?: boolean;
  /** Reports download progress; `total` is missing when the server does not send a length. */
  onDownloadProgress?: DownloadProgressHandler;
  /** Reports how much of an upload has been sent. */
  onUploadProgress?: DownloadProgressHandler;
};

export type DownloadProgress = { loaded: number; total?: number };
export type DownloadProgressHandler = (progress: DownloadProgress) => void;

type HttpClientOptions = {
  baseUrl: string;
  authorization: (token: string, activeRoleId: string | null) => string;
  /** The response body is `{ success, message, data }`; resolve with `data` and fail when `success` is false. */
  unwrapEnvelope?: boolean;
  translateMessage?: (message: string) => string;
};

const FALLBACK_MESSAGE = "خطایی در ارتباط با سرور رخ داد";
const NETWORK_ERROR_MESSAGE = "ارتباط با سرور برقرار نشد، اتصال اینترنت را بررسی کنید";
const REQUEST_TIMEOUT_MS = 3_000;
// Files such as the slip PDF are much larger than JSON responses and need more time.
const BLOB_TIMEOUT_MS = 60_000;

type SessionExpiredHandler = (error: ApiError) => void;
let onSessionExpired: SessionExpiredHandler = () => {};

/** Called when the backend says the token is no longer valid. Permission errors (403) do not trigger it. */
export function setSessionExpiredHandler(handler: SessionExpiredHandler) {
  onSessionExpired = handler;
}

const SESSION_EXPIRED_MESSAGES = ["authentication error"];

function isSessionExpired(status: number, rawMessage: string | null) {
  if (status === 401) return true;
  const raw = rawMessage?.trim().toLowerCase() ?? "";
  return SESSION_EXPIRED_MESSAGES.some((text) => raw.includes(text));
}

let getAccessToken: () => string | null = () => null;
let getActiveRoleId: () => string | null = () => null;
export function setAccessTokenGetter(getter: () => string | null) {
  getAccessToken = getter;
}

export function setActiveRoleIdGetter(getter: () => string | null) {
  getActiveRoleId = getter;
}

function firstNestedMessage(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  for (const item of Object.values(value)) {
    if (Array.isArray(item)) {
      const message = item.find((entry): entry is string => typeof entry === "string" && entry.length > 0);
      if (message) return message;
    } else {
      const message = firstNestedMessage(item);
      if (message) return message;
    }
  }
  return null;
}

function readMessage(data: unknown) {
  if (!data || typeof data !== "object") return null;
  const top =
    "message" in data && typeof data.message === "string" && data.message ? data.message : null;
  // Field validation errors (e.g. `{ message: "Validation error", data: { enName: ["..."] } }`)
  // carry the useful text in the nested `data` arrays, so use it before the generic title.
  const nested = firstNestedMessage(data);
  if (nested && (!top || top.toLowerCase() === "validation error")) return nested;
  if (top) return top;
  return nested;
}

export function createHttpClient({ baseUrl, authorization, unwrapEnvelope, translateMessage }: HttpClientOptions) {
  const instance = axios.create({
    baseURL: baseUrl,
    timeout: REQUEST_TIMEOUT_MS,
    headers: { Accept: "application/json" },
  });

  instance.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) config.headers.Authorization = authorization(token, getActiveRoleId());
    return config;
  });

  const toApiError = (status: number, data: unknown) => {
    const message = readMessage(data);
    const error = new ApiError((message && translateMessage?.(message)) || message || FALLBACK_MESSAGE, status, data);
    if (isSessionExpired(status, message)) onSessionExpired(error);
    return error;
  };

  /** A blob request still receives its errors as JSON, so read that message before translating. */
  const errorBodyOf = async (data: unknown) => {
    if (typeof Blob !== "undefined" && data instanceof Blob) {
      try {
        return JSON.parse(await data.text()) as unknown;
      } catch {
        return data;
      }
    }
    return data;
  };

  return async function request<T>(
    path: string,
    {
      method = "GET",
      body,
      params,
      headers,
      signal,
      envelope,
      responseType,
      includeContentDisposition,
      onDownloadProgress,
      onUploadProgress,
    }: RequestOptions = {},
  ) {
    try {
      const { data, status, headers: responseHeaders } = await instance.request<unknown>({
        url: path,
        method,
        data: body,
        params,
        headers,
        signal,
        responseType,
        // A file upload also needs more time than a small JSON request.
        timeout: responseType === "blob" || onUploadProgress ? BLOB_TIMEOUT_MS : undefined,
        onDownloadProgress: onDownloadProgress
          ? (event) => onDownloadProgress({ loaded: event.loaded, total: event.total })
          : undefined,
        onUploadProgress: onUploadProgress
          ? (event) => onUploadProgress({ loaded: event.loaded, total: event.total })
          : undefined,
      });

      // A file (PDF) response is not a JSON envelope and is too large to keep in the backend log.
      if (responseType === "blob") {
        if (includeContentDisposition) {
          const value = responseHeaders["content-disposition"];
          return {
            blob: data as Blob,
            contentDisposition: typeof value === "string" ? value : null,
          } as T;
        }
        return data as T;
      }

      recordBackendResponse(path, status, data);

      if (unwrapEnvelope && data && typeof data === "object") {
        if ("success" in data && !data.success) throw toApiError(status, data);
        if (!envelope && "data" in data) return data.data as T;
      }
      return data as T;
    } catch (error) {
      if (error instanceof ApiError) {
        if (method !== "GET") toast.danger(error.message);
        throw error;
      }
      if (axios.isAxiosError(error) && error.response) {
        const apiError = toApiError(error.response.status, await errorBodyOf(error.response.data));
        if (method !== "GET") toast.danger(apiError.message);
        throw apiError;
      }
      if (method !== "GET") toast.danger(NETWORK_ERROR_MESSAGE);
      throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
    }
  };
}

export function getErrorMessage(error: unknown, fallback = "خطایی رخ داد، دوباره تلاش کنید") {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** 403 / backend “access denied” / “no access to this routes” (e.g. association secretary on `/ap/agents`). */
export function isAccessDeniedError(error: unknown) {
  if (!(error instanceof ApiError)) return false;
  if (error.status === 403) return true;
  const message = error.message.toLowerCase();
  return (
    message.includes("access denied") ||
    message.includes("no access") ||
    message.includes("دسترسی ندارد") ||
    message.includes("دسترسی ندارید")
  );
}
