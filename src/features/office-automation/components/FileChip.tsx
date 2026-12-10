import { CloseIcon } from "@solar-icons/react/linear/close";
import { DocumentIcon } from "@solar-icons/react/linear/document";
import { DocumentTextIcon } from "@solar-icons/react/linear/document-text";
import { FileChartIcon } from "@solar-icons/react/linear/file-chart";
import { FileImageIcon } from "@solar-icons/react/linear/file-image";
import type { ComponentType } from "react";
import { cn } from "@/lib/cn";

export type FileExt = "xlsx" | "docx" | "pdf" | "png" | "jpg";

export type FileItem = { name: string; size: string; ext: FileExt; fileId?: string; apiFileId?: string; flowId?: string };

type IconType = ComponentType<{ className?: string }>;

export const FILE_META: Record<FileExt, { label: string; Icon: IconType }> = {
  xlsx: { label: "EXCEL", Icon: FileChartIcon },
  docx: { label: "WORD", Icon: DocumentTextIcon },
  pdf: { label: "PDF", Icon: DocumentIcon },
  png: { label: "PNG", Icon: FileImageIcon },
  jpg: { label: "JPG", Icon: FileImageIcon },
};

export function getExt(name: string) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export { formatSize, formatFileSize } from "../utils/fileSize";

export function toFileExt(name: string): FileExt {
  const ext = getExt(name);
  if (ext === "xls" || ext === "xlsx") return "xlsx";
  if (ext === "doc" || ext === "docx") return "docx";
  if (ext === "pdf") return "pdf";
  if (ext === "png") return "png";
  return "jpg";
}

/** A single attachment card: type icon, file name, size and an optional remove button. */
import { Spinner } from "@heroui/react";

export function FileChip({
  file,
  variant = "card",
  onRemove,
  onDownload,
  onPreview,
  isLoading = false,
}: {
  file: FileItem;
  variant?: "card" | "summary";
  onRemove?: () => void;
  onDownload?: () => void;
  onPreview?: () => void;
  isLoading?: boolean;
}) {
  const { label, Icon } = FILE_META[file.ext];

  return (
    <div
      className={cn(
        "relative flex max-w-[min(100%,260px)] items-center gap-2.5 rounded-[14px] p-1.5",
        variant === "card" ? "bg-[#F8F8F8]" : "bg-[#E5E5E5]",
      )}
      dir="ltr"
      title={file.name}
      onClick={(event) => {
        // The remove button handles its own click, so it must not start a download.
        if ((event.target as HTMLElement).closest("button[aria-label^='حذف']")) return;
        const action = onDownload ?? onPreview;
        action?.();
      }}
    >
      {onDownload ? (
        <button
          aria-label={`دانلود ${file.name}`}
          className="flex h-10 w-8 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[9px] bg-[#EFEFF0] transition-colors hover:bg-[#E3E3E3]"
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDownload?.();
          }}
        >
          <Icon className="size-4 text-[#222222]" />
          <span className="mt-1 text-[9px] leading-none font-medium text-black">{label}</span>
        </button>
      ) : onPreview ? (
        <button
          aria-label={`مشاهده ${file.name}`}
          className="flex h-10 w-8 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[9px] bg-[#EFEFF0] transition-colors hover:bg-[#E3E3E3]"
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onPreview?.();
          }}
        >
          <Icon className="size-4 text-[#222222]" />
          <span className="mt-1 text-[9px] leading-none font-medium text-black">{label}</span>
        </button>
      ) : (
        <span className="flex h-10 w-8 shrink-0 flex-col items-center justify-center gap-0.5 rounded-[9px] bg-[#EFEFF0]">
          <Icon className="size-4 text-[#222222]" />
          <span className="mt-1 text-[9px] leading-none font-medium text-black">{label}</span>
        </span>
      )}

      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="w-full truncate text-sm leading-[1.2] font-medium text-[#222222]">
          {file.name}
        </span>
        <span className="text-[10px] leading-none font-medium text-black">{file.size}</span>
      </span>

      {onRemove && (
        <button
          aria-label={`حذف ${file.name}`}
          className="absolute -top-1.5 -left-1.5 flex size-4 cursor-pointer items-center justify-center rounded-full bg-[#222222] text-white transition-colors hover:bg-[#E5484D]"
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onRemove?.();
          }}
        >
          <CloseIcon className="size-2.5" />
        </button>
      )}

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center rounded-[14px] bg-white/70">
          <Spinner size="sm" color="current" />
        </div>
      )}
    </div>
  );
}
