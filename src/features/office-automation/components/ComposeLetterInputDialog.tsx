import { Button, Checkbox, Input, Label, Modal, TextField, toast } from "@heroui/react";
import { CloseIcon } from "@solar-icons/react/linear/close";
import { DocumentIcon } from "@solar-icons/react/linear/document";
import { DocumentTextIcon } from "@solar-icons/react/linear/document-text";
import { FileChartIcon } from "@solar-icons/react/linear/file-chart";
import { FileImageIcon } from "@solar-icons/react/linear/file-image";
import { useRef, useState, type ChangeEvent } from "react";
import { JalaliDateField } from "@/shared/components/JalaliDateField";
import { letterPriorityStyles, type LetterClassification, type LetterPriority } from "../data";
import { LetterEditor } from "./LetterEditor";
import { MAX_LETTER_FILES, PlusIcon } from "./LetterFileDropzone";

export type ComposeLetterInputValues = {
  title: string;
  number: string;
  date: string;
  classification: LetterClassification;
  priority: LetterPriority;
  body: string;
  attachments?: File[];
};

type ComposeLetterInputDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onCreate: (values: ComposeLetterInputValues) => void;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES_MESSAGE = `حداکثر ${MAX_LETTER_FILES} فایل برای هر نامه مجاز است`;
const acceptedExtensions = [".xls", ".xlsx", ".doc", ".docx", ".pdf", ".png", ".jpg", ".jpeg"];

const inputClassName = "h-9 rounded-[14px] bg-(--field-muted) text-sm font-normal shadow-none";

const fileTypes = [
  { label: "EXCLE", Icon: FileChartIcon },
  { label: "WORD", Icon: DocumentTextIcon },
  { label: "PDF", Icon: DocumentIcon },
  { label: "PNG", Icon: FileImageIcon },
  { label: "JPG", Icon: FileImageIcon },
];

/** Maps the typed priority label back to a known priority, falling back to normal. */
function resolvePriority(text: string): LetterPriority {
  const match = Object.entries(letterPriorityStyles).find(([, item]) => item.label === text.trim());
  return (match?.[0] as LetterPriority | undefined) ?? "normal";
}

/** «نامه جدید»: the compose dialog, laid out after the design's letter form. */
export function ComposeLetterInputDialog({ isOpen, onOpenChange, onCreate }: ComposeLetterInputDialogProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("1404/03/12");
  const [priority, setPriority] = useState<LetterPriority>("normal");
  const [priorityText, setPriorityText] = useState("عادی");
  const [isConfidential, setConfidential] = useState(false);
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!picked.length) return;

    const messages: string[] = [];
    const next = [...attachments];

    for (const file of picked) {
      const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
      if (!acceptedExtensions.includes(extension)) {
        messages.push(`فرمت فایل «${file.name}» مجاز نیست`);
      } else if (file.size > MAX_FILE_SIZE) {
        messages.push(`حجم فایل «${file.name}» بیشتر از ۵ مگابایت است`);
      } else if (next.some((item) => item.name === file.name && item.size === file.size)) {
        messages.push(`فایل «${file.name}» قبلاً اضافه شده است`);
      } else if (next.length >= MAX_LETTER_FILES) {
        // The letter is full: the extra files are not added.
        messages.push(MAX_FILES_MESSAGE);
        break;
      } else {
        next.push(file);
      }
    }

    setAttachments(next);
    setFileError(messages.join(" • "));
    if (messages.length > 0) toast.danger(messages.join(" • "));
  };

  const removeFile = (target: File) => {
    setAttachments(attachments.filter((file) => file !== target));
    setFileError("");
  };

  const close = () => {
    setTitle("");
    setBody("");
    setAttachments([]);
    setFileError("");
    setPriority("normal");
    setPriorityText("عادی");
    setConfidential(false);
    onOpenChange(false);
  };

  const submit = () => {
    onCreate({
      title,
      number: "",
      date,
      classification: isConfidential ? "secret" : "public",
      priority,
      body,
      attachments: attachments.length ? attachments : undefined,
    });
    close();
  };

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => (open ? onOpenChange(true) : close())}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="نامه جدید"
          className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[1120px] overflow-y-auto rounded-[26px] bg-[#F8F8F8] p-5 min-[640px]:p-7"
          dir="rtl"
        >
          <Modal.Body className="flex flex-col gap-5 p-0 text-start">
            <div className="flex items-center gap-2">
              <button
                aria-label="بستن"
                className="flex size-6 cursor-pointer items-center justify-center rounded-full bg-(--icon-button) text-(--dash-close-icon) hover:bg-(--icon-button-hover)"
                type="button"
                onClick={close}
              >
                <CloseIcon className="size-3.5" />
              </button>
              <Modal.Heading className="text-note font-medium text-(--dash-ink)">
                نامه جدید
              </Modal.Heading>
            </div>

            {/* The form sits in its own column so it keeps a gap from the dialog sides. */}
            <div className="flex flex-col gap-5 px-4 pt-2 sm:px-8 sm:pt-4">
              <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-4">
              <TextField
                aria-label="عنوان نامه"
                className="flex flex-col gap-2 md:col-span-2"
                value={title}
                onChange={setTitle}
              >
                                <Label className="text-sm font-medium text-(--dash-ink-strong)">عنوان نامه</Label>
                <Input className={inputClassName} placeholder="عنوان نامه" />
              </TextField>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-(--dash-ink-strong)">اولویت</span>
                <TextField
                  aria-label="اولویت"
                  className="flex flex-col gap-2"
                  value={priorityText}
                  onChange={(value) => {
                    setPriorityText(value);
                    setPriority(resolvePriority(value));
                  }}
                >
                  <Input className={inputClassName} placeholder="اولویت" />
                </TextField>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-(--dash-ink-strong)">تاریخ</span>
                <JalaliDateField className="text-sm font-normal!" label="تاریخ نامه" value={date} onChange={setDate} />
              </div>
                          </div>

              <LetterEditor value={body} onChange={setBody} />

              <div className="flex flex-wrap items-center justify-between gap-4">
              {/* The upload target sits on the right, the actions on the left. */}

              <div className="flex flex-wrap items-center justify-between gap-6 rounded-[14px] bg-[#F4F4F4] px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-6 w-full">
                <div className="flex flex-col items-start gap-1">
                  <div className="flex cursor-pointer items-center gap-1.5 text-base font-medium text-(--dash-ink)">
                    <input
                      ref={fileInputRef}
                      accept={acceptedExtensions.join(",")}
                      className="hidden"
                      multiple
                      type="file"
                      onChange={handleFileChange}
                    />
                    <button
                      aria-label="افزودن فایل"
                      className="flex size-[17px] cursor-pointer items-center justify-center rounded-[11px] bg-[#EFEFF0] text-black hover:bg-[#E4E4E6]"
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <PlusIcon className="size-3.5" />
                    </button>
                    <span className="text-base">افزودن فایل</span>
                  </div>

                  <span className="text-xs text-[#A3A3A3]">
                    حداکثر {MAX_LETTER_FILES.toLocaleString("fa-IR")} فایل و ۵ مگابایت حجم هر فایل
                  </span>
                  {attachments.map((file) => (
                    <span key={`${file.name}-${file.size}`} className="flex items-center gap-1 text-xs text-(--dash-ink)">
                      {file.name}
                      <Button
                        isIconOnly
                        aria-label={`حذف فایل ${file.name}`}
                        className="size-5 min-w-5 text-(--dash-danger)"
                        size="sm"
                        variant="ghost"
                        onPress={() => removeFile(file)}
                      >
                        <CloseIcon className="size-3" />
                      </Button>
                    </span>
                  ))}
                  {fileError && <span className="text-xs text-(--dash-danger)">{fileError}</span>}
                </div>

                <div className="flex gap-3 " >
                  {fileTypes.map(({ label, Icon }) => (
                    <span key={label} className="flex flex-col items-center gap-2 rounded-[9px] bg-(--panel-cards) w-[28px] h-[43px]">
                      <span className="flex  items-center justify-center text-(--dash-icon) mt-2">
                        <Icon className="w-[14px] h-[14px]" />
                      </span>
                      <span className="text-[9px] font-medium leading-none text-(--dash-ink)">{label}</span>
                    </span>
                  ))}
                </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  aria-label="این نامه محرمانه است"
                  className="group"
                  isSelected={isConfidential}
                  onChange={setConfidential}
                >
                  <Checkbox.Content>
                    <Checkbox.Control className="size-4 rounded-[4px] border-(--dash-checkbox-border) bg-white [&_svg]:size-2.5 [&_svg]:text-(--dash-ink) group-data-[selected=true]:border-(--dash-action) group-data-[selected=true]:bg-(--dash-action)! group-data-[selected=true]:[&_svg]:text-white">
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    <span className="text-sm text-(--dash-ink)">این نامه محرمانه است</span>
                  </Checkbox.Content>
                </Checkbox>
                <Button
                  className="h-9 rounded-full bg-(--dash-danger) px-5 text-xs text-white"
                  onPress={close}
                >
                  حذف
                </Button>
                <Button
                  className="h-9 min-w-[153px] rounded-full bg-(--dash-action) px-6 text-xs text-white"
                  onPress={submit}
                >
                  ارسال نامه
                </Button>
                <Button className="rounded-full px-5" variant="secondary" onPress={submit}>
                  ذخیره
                </Button>
                <Button className="rounded-full px-5" variant="secondary" onPress={close}>
                  لغو
                </Button>
              </div>
              </div>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
