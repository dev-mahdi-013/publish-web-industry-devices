const KB = 1024;
const MB = 1024 * 1024;

/** Shows a byte count as `32Kb` or `1.2Mb`, the short form the chips use. */
export function formatSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0Kb";
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / KB))}Kb`;
  const mb = bytes / MB;
  return `${Number(mb.toFixed(mb >= 10 ? 0 : 1))}Mb`;
}

/**
 * Shows the size the server or the picker gives. It may be a byte count (`45678`) or a text
 * that already has a unit (`32 KB`), so both come out the same way.
 */
export function formatFileSize(value: number | string | null | undefined) {
  if (typeof value === "number") return formatSize(value);

  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "---";

  // A plain number is a byte count.
  if (/^\d+(\.\d+)?$/.test(raw)) return formatSize(Number(raw));

  const withUnit = /^(\d+(?:\.\d+)?)\s*(b|kb|k|mb|m)$/i.exec(raw);
  if (!withUnit) return raw;

  const amount = Number(withUnit[1]);
  const unit = withUnit[2]!.toLowerCase();
  if (unit === "b") return formatSize(amount);
  if (unit === "mb" || unit === "m") return `${Number(amount.toFixed(amount >= 10 ? 0 : 1))}Mb`;
  return `${Number(amount.toFixed(amount >= 10 ? 0 : 1))}Kb`;
}
