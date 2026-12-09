import { Button, Checkbox, FieldError, Input, Label, Modal, TextField } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { CloseIcon } from "@solar-icons/react/linear/close";
import { PaperclipIcon } from "@solar-icons/react/linear/paperclip";
import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { toast } from "@heroui/react";
import { JalaliDateField } from "@/shared/components/JalaliDateField";
import { SelectField } from "@/shared/components/SelectField";
import {
  deleteLetterDraft,
  findCompanyId,
  saveLetterDraft,
  sendLetter,
  uploadLetterFile,
  fetchLetterFileUrl,
  type LetterTarget,
  type LetterUpload,
} from "../api/letters.api";
import { useActiveRole } from "../hooks/useOfficeLetters";
import { letterPriorityStyles, type LetterAttachment, type LetterClassification, type LetterPriority, type OfficeLetter } from "../data";
import { FileChip, getExt, toFileExt } from "./FileChip";
import { LetterFileDropzone } from "./LetterFileDropzone";
import { LetterEditor } from "./LetterEditor";
import { SendToDialog } from "./SendToDialog";

export type ComposeLetterValues = {
  title: string;
  number: string;
  date: string;
  classification: LetterClassification;
  priority: LetterPriority;
  body: string;
  recipients: string[];
  attachments: File[];
};

type ComposeLetterDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  letter?: OfficeLetter | null;
};

const inputClassName = "h-9 rounded-[14px] bg-(--field-muted) text-sm font-normal shadow-none";

/** Turns one picker key into a send target; a typed name is looked up as a company. */
async function targetOf(key: string, role: ReturnType<typeof useActiveRole>["role"]): Promise<LetterTarget> {
  // The province company above the town, and the town itself for a company role.
  if (key === "province") return { to: "Province" };
  if (key === "town") return { to: "Town" };
  if (key.startsWith("dept:")) {
    return { to: "Department", data: { department: Number(key.slice("dept:".length)) } };
  }
  if (key.startsWith("user:")) {
    // `user:<department>:<userRoleId>`; the role id itself may not contain a colon, but is kept whole anyway.
    const [, code, ...roleId] = key.split(":");
    return { to: "Department", data: { department: Number(code), userRoleId: roleId.join(":") } };
  }
  if (key.startsWith("company:")) {
    return { to: "Company", data: { companyId: key.slice("company:".length) } };
  }
  return { to: "Company", data: { companyId: await findCompanyId(key, role) } };
}

export function ComposeLetterDialog({ isOpen, onOpenChange, letter = null }: ComposeLetterDialogProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("1404/03/12");
  const [priority, setPriority] = useState<LetterPriority>("normal");
  const [isConfidential, setConfidential] = useState(false);
  const [body, setBody] = useState("");
  // The editor's HTML, so its formatting survives the send dialog opening and closing.
  const [bodyHtml, setBodyHtml] = useState("");
  // The editor's cursor position, restored when the editor is shown again after the send dialog.
  const selectionRef = useRef(0);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<LetterAttachment[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewingFileId, setPreviewingFileId] = useState<string | null>(null);
  const previewLockRef = useRef(false);
  const [isSendOpen, setSendOpen] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Field errors are shown only after the first save or send attempt.
  const [attempted, setAttempted] = useState(false);

  const titleError = attempted && !title.trim() ? "عنوان نامه الزامی است" : "";
  const bodyError = attempted && !body.trim() ? "متن نامه الزامی است" : "";

  const { role } = useActiveRole();
  const queryClient = useQueryClient();

  const previewExistingAttachment = async (file: LetterAttachment) => {
    if (!letter?.apiId || !file.fileId) {
      toast.danger("شناسه فایل یافت نشد");
      return;
    }
    // Ignore repeated clicks until the current request finishes.
    if (previewLockRef.current) return;
    previewLockRef.current = true;
    setPreviewingFileId(file.fileId);
    try {
      const url = await fetchLetterFileUrl(letter.apiId, file.fileId, role);
      setPreviewUrl(url);
    } catch {
      toast.danger("این فایل فعلاً قابل نمایش نیست");
    } finally {
      previewLockRef.current = false;
      setPreviewingFileId(null);
    }
  };
  // Files already sent to the server, so saving again does not upload them twice.
  const uploadsRef = useRef(new Map<File, LetterUpload>());
  // Reused by a retried create, so the server does not make a second draft.
  const idempotencyKeyRef = useRef<string | null>(null);

  const reset = () => {
    setTitle("");
    setBody("");
    setBodyHtml("");
    selectionRef.current = 0;
    setAttachments([]);
    setExistingAttachments([]);
    setSendOpen(false);
    setPriority("normal");
    setConfidential(false);
    setDraftId(null);
    setError("");
    setAttempted(false);
    uploadsRef.current = new Map();
    idempotencyKeyRef.current = null;
  };

  const close = () => {
    reset();
    onOpenChange(false);
  };

  // When the dialog opens for an existing draft, populate the form from it so it can be edited.
  useEffect(() => {
    if (!isOpen) return;
    if (letter) {
      setTitle(letter.title && letter.title !== "---" ? letter.title : "");
      setDate(letter.date && letter.date !== "---" ? letter.date : "");
      setPriority(letter.priority ?? "normal");
      setConfidential(letter.classification === "secret");
      setBody(letter.body && letter.body !== "---" ? letter.body : "");
      setBodyHtml("");
      setDraftId(letter.apiId ?? null);
      setAttachments([]);
      setExistingAttachments(letter.attachments ?? []);
      uploadsRef.current = new Map();
      idempotencyKeyRef.current = null;
      setAttempted(false);
      setError("");
      setSendOpen(false);
    } else {
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, letter]);

  /** Returns the message of the first missing required field, or "" when the form can be saved. */
  const validate = () => {
    if (title.trim() && body.trim()) return "";
    setAttempted(true);
    return "عنوان و متن نامه را وارد کنید";
  };

  /** Uploads the new attachments and saves the form as a draft; returns the draft id. */
  const persist = async () => {
    const newUploads = attachments.filter((file) => !uploadsRef.current.has(file));
    for (const file of newUploads) {
      uploadsRef.current.set(file, await uploadLetterFile(file, role));
    }
    if (newUploads.length > 0) toast.success("فایل‌ها آپلود شدند");
    const newFiles = attachments.map((file) => uploadsRef.current.get(file)).filter(
      (upload): upload is LetterUpload => upload !== undefined,
    );
    const existingFiles = existingAttachments
      .filter((attachment) => attachment.fileId)
      .map((attachment) => ({ fileId: attachment.fileId!, name: attachment.name }));
    const files = [...existingFiles, ...newFiles];

    if (!draftId) idempotencyKeyRef.current ??= crypto.randomUUID();
    const id = await saveLetterDraft(
      { title, body, bodyHtml, date, priority, isConfidential, files },
      role,
      draftId ?? undefined,
      idempotencyKeyRef.current ?? undefined,
    );
    setDraftId(id);
    idempotencyKeyRef.current = null;
    return id;
  };

  const refreshLetters = () => queryClient.invalidateQueries({ queryKey: ["industry", "letters"] });

  // «ذخیره» keeps the letter as a draft, without picking a recipient.
  const submit = async () => {
    if (isSaving || validate()) return;
    setSaving(true);
    setError("");
    try {
      await persist();
      await refreshLetters();
      toast.success("نامه ذخیره شد");
      close();
    } catch (saveError) {
      setError(getErrorMessage(saveError, "ذخیره نامه انجام نشد"));
    } finally {
      setSaving(false);
    }
  };

  // «ارسال» saves the draft, then sends it to the picked target.
  const finish = async (recipients: string[]) => {
    if (isSaving) return;
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (recipients.length === 0) throw new Error("گیرنده‌ای انتخاب نشده است");
      if (recipients.length > 1) {
        throw new Error(`فعلاً هر نامه فقط به یک گیرنده ارسال می‌شود (${recipients.length} گیرنده انتخاب شده)`);
      }

      const target = await targetOf(recipients[0]!, role);
      const id = await persist();
      await sendLetter(id, target, role);
      await refreshLetters();
      toast.success("نامه ارسال شد");
      close();
    } catch (sendError) {
      // The error is shown inside the picker, which stays open so the recipients can be changed.
      setError(getErrorMessage(sendError, "ارسال نامه انجام نشد"));
    } finally {
      setSaving(false);
    }
  };

  // «حذف» removes a draft that was already saved on the server.
  const remove = async () => {
    if (isSaving) return;
    if (!draftId) return close();
    setSaving(true);
    setError("");
    try {
      await deleteLetterDraft(draftId, role);
      await refreshLetters();
      toast.success("نامه حذف شد");
      close();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "حذف نامه انجام نشد"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {isOpen && isSendOpen ? (
        <SendToDialog
          isOpen
          onBack={() => setSendOpen(false)}
          onOpenChange={setSendOpen}
          error={error}
          isSending={isSaving}
          onSave={submit}
          onSend={finish}
        />
      ) : (
      <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => (open ? onOpenChange(true) : close())}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label={letter ? "ویرایش نامه" : "نامه جدید"}
          className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[1120px] overflow-y-auto rounded-[26px] bg-[#F8F8F8] p-5 min-[640px]:p-7"
          dir="rtl"
        >
          <Modal.Body className="flex min-w-0 flex-col gap-5 p-0 text-start">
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
                {letter ? "ویرایش نامه" : "نامه جدید"}
              </Modal.Heading>
            </div>

            {/* The form sits in its own column so it keeps a gap from the dialog sides. */}
            <div className="flex min-w-0 flex-col gap-5 px-4 pt-2 sm:px-8 sm:pt-4">
              <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:grid-cols-4">
              <TextField
                aria-label="عنوان نامه"
                isInvalid={!!titleError}
                isRequired
                className="flex flex-col gap-2 md:col-span-2"
                value={title}
                onChange={setTitle}
              >
                                <Label className="text-sm font-medium text-(--dash-ink-strong)">عنوان نامه</Label>
                <Input className={inputClassName} placeholder="عنوان نامه" />
                <FieldError>{titleError}</FieldError>
              </TextField>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-(--dash-ink-strong)">اولویت</span>
                <SelectField
                  className="h-9! rounded-[14px] bg-(--field-muted) text-sm"
                  triggerClassName="!bg-(--field-muted) hover:!bg-(--field-muted) data-[pressed=true]:!bg-(--field-muted) truncate text-black font-medium"
                  label="اولویت"
                  options={Object.entries(letterPriorityStyles).map(([id, item]) => ({
                    value: id,
                    label: item.label,
                  }))}
                  value={priority}
                  onChange={(value) => setPriority(value as LetterPriority)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-(--dash-ink-strong)">تاریخ</span>
                <JalaliDateField className="text-sm font-normal!" label="تاریخ نامه" value={date} onChange={setDate} />
              </div>

                          </div>

              <div className="flex flex-col gap-2">
                <LetterEditor
                  value={body}
                  html={bodyHtml}
                  initialSelection={selectionRef.current}
                  onSelectionChange={(position) => {
                    selectionRef.current = position;
                  }}
                  onChange={(text, html) => {
                    setBody(text);
                    setBodyHtml(html ?? "");
                  }}
                  isInvalid={!!bodyError || !!error}
                />
                {bodyError ? (
                  <p className="text-xs text-(--dash-danger)" role="alert">
                    {bodyError}
                  </p>
                ) : null}
              </div>

              {existingAttachments.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="flex items-center gap-2 self-start text-base font-medium text-[#222222]">
                    <span className="flex size-6 items-center justify-center rounded-full border border-black/15">
                      <PaperclipIcon className="size-3.5" />
                    </span>
                    پیوست‌ها
                  </span>
                <div className="flex flex-wrap gap-2" dir="ltr">
                  {existingAttachments.map((file, index) => (
                    <FileChip
                      key={`${file.fileId ?? file.id}-${index}`}
                      file={{ name: file.name, size: file.size || "---", ext: toFileExt(file.name) }}
                      variant="summary"
                      onRemove={() =>
                        setExistingAttachments((prev) =>
                          prev.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                                                    isLoading={previewingFileId === file.fileId}
                              onPreview={
                                (getExt(file.name) === "png" || getExt(file.name) === "jpg" || getExt(file.name) === "jpeg") && letter?.apiId && file.fileId
                                  ? () => void previewExistingAttachment(file)
                                  : undefined
                              }
                    />
                  ))}
                </div>
                </div>
              )}

              <div className="flex  flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="lg:w-[400px] lg:h-[91px]">
                      <LetterFileDropzone
                        files={attachments}
                        surfaceClassName="!bg-[#F4F4F4]"
                        tileClassName="bg-[#EFEFF0]"
                        onChange={setAttachments}
                        uploader={(file) => uploadLetterFile(file, role)}
                        onUploaded={(file, result) => {
                          uploadsRef.current.set(file, result as LetterUpload);
                        }}
                        onRemoved={(file) => uploadsRef.current.delete(file)}
                      />
                  </div>

                <div className="grid w-full grid-cols-3 items-center gap-2 lg:flex lg:w-auto lg:flex-wrap lg:justify-end">
                  <Checkbox
                    aria-label="این نامه محرمانه است"
                    className="group order-1 col-span-3 justify-self-start lg:order-none lg:col-auto"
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
                    className="order-3 h-9 w-full rounded-full bg-(--dash-danger) px-5 text-xs text-white lg:order-none lg:w-auto"
                    isDisabled={isSaving}
                    onPress={remove}
                  >
                    حذف
                  </Button>
                  <Button
                    className="order-2 col-span-3 h-9 w-full rounded-full bg-(--dash-action) px-6 text-xs text-white lg:order-none lg:col-auto lg:w-auto lg:min-w-[153px]"
                    isDisabled={isSaving}
                    onPress={() => {
                      // The recipient picker opens only after the title and body are filled in.
                      if (!validate()) setSendOpen(true);
                    }}
                  >
                    ارسال نامه
                  </Button>
                  <Button
                    className="order-4 w-full rounded-full px-5 lg:order-none lg:w-auto"
                    isDisabled={isSaving}
                    variant="secondary"
                    onPress={submit}
                  >
                    ذخیره
                  </Button>
                  <Button className="order-5 w-full rounded-full px-5 lg:order-none lg:w-auto" variant="secondary" onPress={close}>
                    لغو
                  </Button>
                </div>
              </div>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
      </Modal.Backdrop>
      )}

      {previewUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
            <button
              aria-label="بستن"
              className="absolute -top-3 -right-3 flex size-8 items-center justify-center rounded-full bg-white text-black shadow"
              type="button"
              onClick={() => setPreviewUrl(null)}
            >
              ×
            </button>
            <img alt="پیش‌نمایش" className="max-h-[90vh] max-w-[90vw] rounded-lg" src={previewUrl} />
          </div>
        </div>
      )}

    </>
  );
}
