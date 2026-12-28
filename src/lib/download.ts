import { toast } from "@heroui/react";
import { getErrorMessage } from "./http";

export type DownloadedFile = { blob: Blob; contentDisposition: string | null };

export function filenameFromContentDisposition(header: string | null, fallback: string) {
  if (!header) return fallback;
  const utf8 = header.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plain = header.match(/filename="?([^";]+)"?/i)?.[1];
  const raw = (utf8 ?? plain)?.trim();
  if (!raw) return fallback;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadExport(
  request: () => Promise<DownloadedFile>,
  fallbackName: string,
) {
  try {
    const { blob, contentDisposition } = await request();
    saveFile(blob, filenameFromContentDisposition(contentDisposition, fallbackName));
  } catch (error) {
    toast.danger(getErrorMessage(error, "دانلود خروجی انجام نشد"));
  }
}
