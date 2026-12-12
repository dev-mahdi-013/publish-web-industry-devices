import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ApiError, getErrorMessage } from "@/lib/http";
import { toast } from "@heroui/react";
import { FileChip, FILE_META, formatSize, getExt, toFileExt, type FileItem } from "./FileChip";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
/** A letter keeps at most this many attachments, the saved ones included. */
export const MAX_LETTER_FILES = 5;
const MAX_FILES_MESSAGE = `حداکثر ${MAX_LETTER_FILES} فایل برای هر نامه مجاز است`;
const ALLOWED_EXT = ["xlsx", "xls", "docx", "doc", "pdf", "png", "jpg", "jpeg"];
const ACCEPT = ALLOWED_EXT.map((ext) => `.${ext}`).join(",");
const UPLOAD_TYPES = ["xlsx", "docx", "pdf", "png", "jpg"] as const;

const DROPZONE_BOX =
  "rounded-xl shadow-[0_0_1px_0_rgba(0,0,0,0.06),0_1px_2px_0_rgba(0,0,0,0.06),0_2px_4px_0_rgba(0,0,0,0.04)]";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const fileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`;

export function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      viewBox="0 0 24 24"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/** A file that is already on the server, shown next to the picked ones. */
export type SavedLetterFile = {
  key: string;
  item: FileItem;
  isLoading?: boolean;
  onDownload?: () => void;
  onRemove?: () => void;
};

type LetterFileDropzoneProps = {
  files: File[];
  onChange: (files: File[]) => void;
  /** Attachments the draft already has, so an edit shows them too. */
  savedFiles?: SavedLetterFile[];
  /** When false, the uploaded file chips are not rendered inside the dropzone. */
  showFiles?: boolean;
  surfaceClassName?: string;
  tileClassName?: string;
  /** Uploads one file; `onProgress` reports the sent share (0 to 100). */
  uploader?: (file: File, onProgress?: (percent: number) => void) => Promise<unknown>;
  onUploaded?: (file: File, result: unknown) => void;
  onRemoved?: (file: File) => void;
};

export function LetterFileDropzone({
  files,
  onChange,
  savedFiles = [],
  showFiles = true,
  surfaceClassName = "bg-white",
  tileClassName = "bg-[#F4F4F4]",
  uploader,
  onUploaded,
  onRemoved,
}: LetterFileDropzoneProps) {
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<Set<string>>(new Set());
  // The share of each file already sent, so the chip shows how far the upload is.
  const [progress, setProgress] = useState<Map<string, number>>(new Map());
  const inputRef = useRef<HTMLInputElement>(null);

  // The badge counts every attachment, the saved ones and the picked ones.
  const totalCount = savedFiles.length + files.length;

  const openPicker = () => inputRef.current?.click();

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;

    const messages: string[] = [];
    const accepted: File[] = [];
    const seen = new Set(files.map(fileKey));

    for (const file of Array.from(list)) {
      if (!ALLOWED_EXT.includes(getExt(file.name))) {
        messages.push(`فرمت فایل «${file.name}» مجاز نیست`);
      } else if (file.size > MAX_FILE_SIZE) {
        messages.push(`حجم فایل «${file.name}» بیشتر از ۵ مگابایت است`);
      } else if (seen.has(fileKey(file))) {
        messages.push(`فایل «${file.name}» قبلاً اضافه شده است`);
      } else if (totalCount + accepted.length >= MAX_LETTER_FILES) {
        // The letter is full: the extra files are not uploaded.
        messages.push(MAX_FILES_MESSAGE);
        break;
      } else {
        seen.add(fileKey(file));
        accepted.push(file);
      }
    }

    setErrors(messages);
    if (messages.length > 0) toast.danger(messages.join(" • "));
    if (!accepted.length) {
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    onChange([...files, ...accepted]);
    if (inputRef.current) inputRef.current.value = "";

    if (!uploader) return;

    // Upload each accepted file one by one, showing loading per file.
    (async () => {
      for (const file of accepted) {
        const key = fileKey(file);
        setUploading((prev) => new Set(prev).add(key));
        try {
          const result = await uploader(file, (percent) =>
            setProgress((prev) => new Map(prev).set(key, percent)),
          );
          onUploaded?.(file, result);
          toast.success(`فایل «${file.name}» آپلود شد`);
        } catch (uploadError) {
          // The API layer already toasts HTTP errors; toast only local ones.
          if (!(uploadError instanceof ApiError)) {
            toast.danger(getErrorMessage(uploadError, `آپلود فایل «${file.name}» انجام نشد`));
          }
        } finally {
          setUploading((prev) => {
            const next = new Set(prev);
            next.delete(key);
            return next;
          });
          setProgress((prev) => {
            const next = new Map(prev);
            next.delete(key);
            return next;
          });
        }
      }
    })();
  };

  const removeFile = (target: File) => {
    onRemoved?.(target);
    onChange(files.filter((file) => fileKey(file) !== fileKey(target)));
  };

  // A picked file is still only on the device, so the click saves that copy.
  const downloadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <input
        ref={inputRef}
        accept={ACCEPT}
        className="hidden"
        multiple
        tabIndex={-1}
        type="file"
        onChange={(event) => addFiles(event.target.files)}
      />

      <div
        className={cn(
          "flex !h-auto w-full shrink-0 cursor-pointer flex-col items-start justify-center gap-3 p-3.5 outline-none transition-all focus-visible:ring-2 focus-visible:ring-[#1D7BF2]/40 sm:!h-[102px] sm:flex-row sm:items-center sm:justify-between",
          DROPZONE_BOX,
          surfaceClassName,
          dragging && "bg-[#F3F8FF] ring-2 ring-[#1D7BF2]/30",
        )}
        role="button"
        tabIndex={0}
        onClick={openPicker}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openPicker();
          }
        }}
      >
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-base font-medium whitespace-nowrap text-[#222222]">
            <span className="flex size-4 items-center justify-center rounded-full bg-[#EFEFF0]">
              <PlusIcon className="size-3 text-black" />
            </span>
            افزودن فایل
            {totalCount > 0 && (
              <span className="rounded-full bg-[#0A84FF] px-1.5 text-[11px] leading-4 font-semibold text-white">
                {toFa(totalCount)}
              </span>
            )}
          </span>
          <span className="text-xs text-[#9A9A9A]">
            حداکثر {toFa(MAX_LETTER_FILES)} فایل و ۵ مگابایت حجم هر فایل
          </span>
        </div>

        <div className="flex w-full shrink-0 justify-center gap-1.5 sm:w-auto sm:justify-start" dir="ltr">
          {UPLOAD_TYPES.map((ext) => {
            const { label, Icon } = FILE_META[ext];
            return (
              <span
                key={ext}
                className={cn(
                  "flex h-[43px] w-[28px] flex-col items-center justify-center gap-1.5 rounded-[8px]",
                  tileClassName,
                )}
              >
                <Icon className="size-3.5 text-black" />
                <span className="text-[8px] leading-none font-medium text-black">{label}</span>
              </span>
            );
          })}
        </div>
      </div>

      {errors.length > 0 && (
        <ul className="flex flex-col gap-0.5 px-1" role="alert">
          {errors.map((message) => (
            <li key={message} className="text-[11px] text-[#E5484D]">
              {message}
            </li>
          ))}
        </ul>
      )}

      {showFiles && (savedFiles.length > 0 || files.length > 0) && (
        <div className="flex flex-wrap gap-2 pt-1" dir="ltr">
          {savedFiles.map((saved) => (
            <div key={saved.key} className="relative">
              <FileChip
                file={saved.item}
                variant="summary"
                isLoading={saved.isLoading}
                onDownload={saved.onDownload}
                onRemove={saved.onRemove}
              />
            </div>
          ))}
          {files.map((file) => {
            const key = fileKey(file);
            const isUploading = uploading.has(key);
            return (
              <div key={key} className="relative">
                <FileChip
                  file={{ name: file.name, size: formatSize(file.size), ext: toFileExt(file.name) }}
                  variant="summary"
                  onRemove={isUploading ? undefined : () => removeFile(file)}
                  onDownload={isUploading ? undefined : () => downloadFile(file)}
                />
                {isUploading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[14px] bg-white/80 px-2">
                    <span className="text-[11px] font-medium text-[#222222]" dir="ltr">
                      {toFa(progress.get(key) ?? 0)}٪
                    </span>
                    <span className="h-1 w-full max-w-[64px] overflow-hidden rounded-full bg-[#D9D9D9]">
                      <span
                        className="block h-full rounded-full bg-[#1D7BF2] transition-[width]"
                        style={{ width: `${progress.get(key) ?? 0}%` }}
                      />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}