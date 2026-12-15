import { Button, Checkbox, FieldError, Input, Label, Modal, Spinner, TextField } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/cn";
import { ApiError, getErrorMessage } from "@/lib/http";
import { toast } from "@heroui/react";
import { FormTextField } from "@/shared/components/FormTextField";
import { SearchField } from "@/shared/components/SearchField";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { SelectField } from "@/shared/components/SelectField";
import {
  deleteLetterDraft,
  deleteLetterDraftFile,
  findCompanyId,
  saveLetterDraft,
  searchCompanies,
  sendLetter,
  uploadLetterFile,
  fetchLetterFileUrl,
  type LetterTarget,
  type LetterUpload,
} from "../api/letters.api";
import { useActiveRole } from "../hooks/useOfficeLetters";

import {
  letterDateOptions,
  letterPriorityStyles,
  type LetterAttachment,
  type LetterClassification,
  type LetterPriority,
  type OfficeLetter,
} from "../data";
import { FileChip, formatFileSize, toFileExt } from "./FileChip";
import { PaperclipIcon } from "@solar-icons/react/linear/paperclip";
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

type ComposeLetterFormProps = {
  /** A saved draft to edit; empty for a new letter. */
  letter?: OfficeLetter | null;
  /** Called after a save, a send or a cancel, so the page can go back to the list. */
  onDone: () => void;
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

/**
 * «نامه جدید»: the letter form. It fills the new-letter page and edits a saved draft.
 */
export function CorrespondenceComposeLetterForm({
  letter = null,
  onDone,
  showNumber = true,
  designLayout = false,
}: ComposeLetterFormProps & {
  /** Hides the letter number field, which the deputy's page does not show. */
  showNumber?: boolean;
  /** The deputy's design: number and description on the right, company and checkbox beside them. */
  designLayout?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [number, setNumber] = useState("");
  const [company, setCompany] = useState("");
  const [companyQuery, setCompanyQuery] = useState("");
  const [description, setDescription] = useState("");

  const trimmedCompanyQuery = companyQuery.trim();
  const delayedCompanyQuery = useDebouncedValue(trimmedCompanyQuery);
  // The doc's create-date enum: 1 = امروز, 2 = دیروز.
  const [issueDate, setIssueDate] = useState<string>("1");
  const [priority, setPriority] = useState<LetterPriority>("normal");
  const [isConfidential, setConfidential] = useState(false);
  const [body, setBody] = useState("");
  // The editor's HTML, so its formatting survives the send dialog opening and closing.
  const [bodyHtml, setBodyHtml] = useState("");
  // The editor's cursor position, restored when the editor is shown again after the send dialog.
  const selectionRef = useRef(0);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<LetterAttachment[]>([]);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [removingFileId, setRemovingFileId] = useState<string | null>(null);
  const [isSendOpen, setSendOpen] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [isSaving, setSaving] = useState(false);
  const [isDeleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  // Field errors are shown only after the first save or send attempt.
  const [attempted, setAttempted] = useState(false);
  // Errors of the new fields show after their blur too, like the add-agent dialog.
  const [touched, setTouched] = useState({ number: false, company: false, description: false });

  const titleError = attempted && !title.trim() ? "عنوان نامه الزامی است" : "";
  const bodyError = attempted && !body.trim() ? "متن نامه الزامی است" : "";
  const numberError = showNumber && touched.number && !number.trim() ? "شماره نامه را وارد کنید" : "";
  const companyError = touched.company && !company.trim() ? "شرکت گیرنده را وارد کنید" : "";
  const descriptionError =
    touched.description && !description.trim() ? "توضیحات را وارد کنید" : "";

  const { role } = useActiveRole();

  const companySearchQuery = useQuery({
    queryKey: ["industry", "letters", "companies", role?.id, delayedCompanyQuery],
    queryFn: () => searchCompanies(delayedCompanyQuery, role),
    enabled: delayedCompanyQuery.trim().length >= 3,
  });
  const companyResults =
    delayedCompanyQuery.trim().length >= 3 ? (companySearchQuery.data ?? []) : [];

  // An attachment the draft already has is downloaded from the server.
  const downloadExisting = async (file: LetterAttachment) => {
    const fileId = file.fileId ?? file.apiFileId;
    if (!letter?.apiId || !fileId) {
      toast.danger("شناسه فایل یافت نشد");
      return;
    }
    setDownloadingFileId(fileId);
    try {
      const url = await fetchLetterFileUrl(letter.apiId, fileId, role);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      toast.danger("دانلود فایل انجام نشد");
    } finally {
      setDownloadingFileId(null);
    }
  };

  // Files already sent to the server, so saving again does not upload them twice.
  const uploadsRef = useRef(new Map<File, LetterUpload>());
  // Reused by a retried create, so the server does not make a second draft.
  const idempotencyKeyRef = useRef<string | null>(null);

  const reset = () => {
    setTitle("");
    setNumber("");
    setCompany("");
    setCompanyQuery("");
    setDescription("");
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
    setTouched({ number: false, company: false, description: false });
    uploadsRef.current = new Map();
    idempotencyKeyRef.current = null;
  };

  const close = () => {
    reset();
    onDone();
  };

  const handleDelete = () => setConfirmDelete(true);

  const confirmDeleteDraft = async () => {
    if (!draftId) return;
    setDeleting(true);
    try {
      await deleteLetterDraft(draftId, role);
      setConfirmDelete(false);
      toast.success("عملیات با موفقیت انجام شد");
      close();
    } catch (deleteError) {
      if (!(deleteError instanceof ApiError)) {
        toast.danger(getErrorMessage(deleteError, "حذف نامه انجام نشد"));
      }
    } finally {
      setDeleting(false);
    }
  };

  // An existing draft fills the form, so it can be edited.
  useEffect(() => {
    if (letter) {
      setTitle(letter.title && letter.title !== "---" ? letter.title : "");
      setNumber(letter.number && letter.number !== "---" ? letter.number : "");
      const savedCompany =
        letter.company && letter.company.trim()
          ? letter.company
          : letter.receiver && letter.receiver !== "---"
            ? letter.receiver
            : "";
      setCompany(savedCompany);
      setCompanyQuery(savedCompany);
      setDescription(letter.body && letter.body !== "---" ? letter.body : "");
      // A saved draft keeps the day the server stored.
      setIssueDate(letter.issueDay === 2 ? "2" : "1");
      setPriority(letter.priority ?? "normal");
      setConfidential(letter.classification === "secret");
      setBody(letter.body && letter.body !== "---" ? letter.body : "");
      // Restores the saved formatting instead of showing its markup as text.
      setBodyHtml(letter.bodyHtml ?? "");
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
  }, [letter]);

  // «حذف» on a saved attachment calls the draft's removeFile route, then drops the chip.
  // The route takes the letter file record id; a file that came from an older field only has
  // its stored `fileId`, so that one is used after it.
  const removeExisting = async (file: LetterAttachment) => {
    const recordId = file.apiFileId ?? file.fileId;
    if (!letter?.apiId || !recordId) {
      toast.danger("شناسه فایل یافت نشد");
      return;
    }
    setRemovingFileId(recordId);
    try {
      await deleteLetterDraftFile(letter.apiId, recordId, role);
      setExistingAttachments((prev) => prev.filter((item) => item !== file));
      toast.success("فایل حذف شد");
    } catch (removeError) {
      // A file that is already gone needs no request again, and the chip stays removed.
      if (removeError instanceof ApiError && removeError.status === 404) {
        setExistingAttachments((prev) => prev.filter((item) => item !== file));
        return;
      }
      // The API layer already toasts HTTP errors; toast only local ones.
      if (!(removeError instanceof ApiError)) {
        toast.danger(getErrorMessage(removeError, "حذف فایل انجام نشد"));
      }
    } finally {
      setRemovingFileId(null);
    }
  };

  /** Returns the message of the first missing required field, or "" when the form can be saved. */
  const validate = () => {
    if (
      title.trim() &&
      body.trim() &&
      (!showNumber || number.trim()) &&
      company.trim() &&
      description.trim()
    ) {
      return "";
    }
    setAttempted(true);
    setTouched({ number: true, company: true, description: true });
    return "عنوان، شماره، شرکت گیرنده، توضیحات و متن نامه را وارد کنید";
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
    // Already-uploaded files stay on the server; only newly uploaded files are sent.
    const files = newFiles;

    if (!draftId) idempotencyKeyRef.current ??= crypto.randomUUID();
    const id = await saveLetterDraft(
      {
        title,
        body,
        bodyHtml,
        number: number.trim(),
        company: company.trim(),
        description: description.trim(),
        issueDate: Number(issueDate),
        priority,
        isConfidential,
        files,
      },
      role,
      draftId ?? undefined,
      idempotencyKeyRef.current ?? undefined,
    );
    setDraftId(id);
    idempotencyKeyRef.current = null;
    return id;
  };

  // «ذخیره» keeps the letter as a draft, without picking a recipient.
  // The list reads itself again when this page closes, so no extra refresh is asked for here.
  const submit = async () => {
    if (isSaving || validate()) return;
    setSaving(true);
    setError("");
    try {
      await persist();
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
      toast.success("نامه ارسال شد");
      close();
    } catch (sendError) {
      // The error is shown inside the picker, which stays open so the recipients can be changed.
      setError(getErrorMessage(sendError, "ارسال نامه انجام نشد"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {isSendOpen ? (
        <SendToDialog
          isOpen
          onBack={() => setSendOpen(false)}
          onOpenChange={setSendOpen}
          error={error}
          isSending={isSaving}
          onSave={submit}
          onSend={finish}
        />
      ) : null}

      <div className="flex min-w-0 flex-col gap-5" dir="rtl">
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
            <SelectField
              className="h-9! rounded-[14px] bg-(--field-muted) text-sm"
              triggerClassName="!bg-(--field-muted) hover:!bg-(--field-muted) data-[pressed=true]:!bg-(--field-muted) truncate text-black font-medium"
              label="تاریخ نامه"
              options={letterDateOptions.map((item) => ({ value: item.id, label: item.label }))}
              value={issueDate}
              onChange={setIssueDate}
            />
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
            isInvalid={!!bodyError}
          />
          {bodyError ? (
            <p className="text-xs text-(--dash-danger)" role="alert">
              {bodyError}
            </p>
          ) : null}
        </div>

        {(existingAttachments.length > 0 || attachments.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-1">
            <span className="flex items-center gap-2 text-base font-medium text-[#222222]">
              <span className="flex size-6 items-center justify-center rounded-full border border-black/15">
                <PaperclipIcon className="size-3.5" />
              </span>
              پیوست‌ها
            </span>
            <div className="flex flex-wrap gap-2" dir="ltr">
            {existingAttachments.map((file, index) => (
              <div key={file.apiFileId ?? file.fileId ?? `${file.name}-${index}`} className="relative">
                <FileChip
                  file={{ name: file.name, size: formatFileSize(file.size), ext: toFileExt(file.name) }}
                  variant="summary"
                  isLoading={downloadingFileId === file.fileId || removingFileId === (file.apiFileId ?? file.fileId)}
                  onDownload={() => void downloadExisting(file)}
                  onRemove={() => void removeExisting(file)}
                />
              </div>
            ))}
            {attachments.map((file) => {
              const key = `${file.name}-${file.size}-${file.lastModified}`;
              return (
                <div key={key} className="relative">
                  <FileChip
                    file={{ name: file.name, size: formatFileSize(file.size), ext: toFileExt(file.name) }}
                    variant="summary"
                    onDownload={() => {
                      const url = URL.createObjectURL(file);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = file.name;
                      document.body.appendChild(link);
                      link.click();
                      link.remove();
                      setTimeout(() => URL.revokeObjectURL(url), 1000);
                    }}
                    onRemove={() => {
                      setAttachments((prev) => prev.filter((f) => `${f.name}-${f.size}-${f.lastModified}` !== key));
                      uploadsRef.current.delete(file);
                    }}
                  />
                </div>
              );
            })}
            </div>
          </div>
        )}

        {designLayout ? (
          <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
            <div className="xl:w-[340px] xl:shrink-0">
            <LetterFileDropzone
              showFiles={false}
              files={attachments}
              savedFiles={existingAttachments.map((file, index) => ({
                key: file.apiFileId ?? file.fileId ?? `${file.name}-${index}`,
                item: { name: file.name, size: formatFileSize(file.size), ext: toFileExt(file.name) },
                isLoading:
                  downloadingFileId === file.fileId || removingFileId === (file.apiFileId ?? file.fileId),
                onDownload: () => void downloadExisting(file),
                onRemove: () => void removeExisting(file),
              }))}
              surfaceClassName="!bg-[#F4F4F4]"
              tileClassName="bg-[#EFEFF0]"
              onChange={setAttachments}
              uploader={(file, onProgress) => uploadLetterFile(file, role, onProgress)}
              onUploaded={(file, result) => {
                uploadsRef.current.set(file, result as LetterUpload);
              }}
              onRemoved={(file) => uploadsRef.current.delete(file)}
            />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className={cn("flex flex-wrap items-start gap-4", showNumber ? "order-2" : "order-1")}>
                <div className={showNumber ? "max-w-[277px] flex-1" : "flex-1"}>
                  <FormTextField
                    label="توضیحات"
                    name="description"
                    placeholder="توضیحات"
                    value={description}
                    error={descriptionError}
                    onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
                    onChange={setDescription}
                  />
                </div>
                {showNumber && (
                  <Checkbox
                    aria-label="این نامه محرمانه است"
                    className="group mt-9 justify-self-start"
                    isSelected={isConfidential}
                    onChange={setConfidential}
                  >
                    <Checkbox.Content>
                      <Checkbox.Control className="size-4">
                        <Checkbox.Indicator />
                      </Checkbox.Control>
                      <span className="text-sm text-(--dash-ink)">این نامه محرمانه است</span>
                    </Checkbox.Content>
                  </Checkbox>
                )}
              </div>
                            <div className={cn("flex flex-wrap items-start gap-4", showNumber ? "order-1" : "order-2")}>
                <div className="max-w-[300px] flex-1">
                  <span className="mb-1 block text-sm font-medium text-(--dash-ink-strong)">ارسال به شرکت</span>
                  <SearchField
                    className={cn("w-full", company.trim() ? "" : "")}
                    isMuted
                    rounded="xl"
                    placeholder="جستجوی شرکت"
                    value={companyQuery}
                    onChange={(value) => {
                      setCompanyQuery(value);
                      setCompany("");
                      setTouched((prev) => ({ ...prev, company: true }));
                    }}
                  />
                  {company.trim() && company.trim() === companyQuery.trim() ? null : trimmedCompanyQuery.length > 0 && trimmedCompanyQuery.length < 3 ? (
                    <p className="mt-[3ch] text-caption text-(--dash-muted)">حداقل ۳ کاراکتر وارد کنید</p>
                  ) : delayedCompanyQuery.trim().length >= 3 && companySearchQuery.isFetching ? (
                    <div className="flex items-center justify-center gap-2 py-2 text-caption text-(--dash-muted)">
                      <Spinner size="sm" />
                      در حال جستجو...
                    </div>
                  ) : companyResults.length > 0 ? (
                    <div className="flex w-full flex-col gap-1 overflow-y-auto pe-0.5 pt-0.5">
                      {companyResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setCompany(item.name);
                            setCompanyQuery(item.name);
                          }}
                          className={cn(
                            "flex h-9 w-full cursor-pointer items-center justify-between rounded-[10px] px-3.5 text-start transition-colors",
                            company === item.name
                              ? "bg-[#DCEBFF]"
                              : "bg-[#E8E8E8] hover:bg-[#E0E0E0]",
                          )}
                        >
                          <span className="truncate text-xs text-[#71717A]">{item.name}</span>
                        </button>
                      ))}
                    </div>
                  ) : delayedCompanyQuery.trim().length >= 3 && companySearchQuery.isSuccess ? (
                    <p className="text-caption text-(--dash-muted)">شرکتی یافت نشد</p>
                  ) : null}
                  {companyError && (
                    <p className="mt-[3ch] text-xs text-(--dash-danger)" role="alert">
                      {companyError}
                    </p>
                  )}
                </div>
                {showNumber && (
                  <div className="min-w-0 flex-1">
                    <FormTextField
                      label="شماره نامه"
                      name="number"
                      placeholder="شماره نامه"
                      value={number}
                      error={numberError}
                      onBlur={() => setTouched((prev) => ({ ...prev, number: true }))}
                      onChange={setNumber}
                    />
                  </div>
                )}
                {!showNumber && (
                  <Checkbox
                    aria-label="این نامه محرمانه است"
                    className="group mt-9 justify-self-start"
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
                )}
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-x-2 gap-y-7 mt-7 xl:w-[250px] xl:shrink-0">
              {draftId && (
                <Button className="w-full rounded-full px-5" isDisabled={isSaving} variant="danger" onPress={() => void handleDelete()}>
                  حذف
                </Button>
              )}
              <Button
                className={cn(
                  "h-9 w-full rounded-full bg-(--dash-action) px-6 text-xs text-white",
                  draftId ? "" : "col-span-2",
                )}
                isDisabled={isSaving}
                onPress={() => {
                  // The recipient picker opens only after the title and body are filled in.
                  if (!validate()) setSendOpen(true);
                }}
              >
                ارسال نامه
              </Button>
              <Button className="w-full rounded-full bg-[#EBEBEC] px-5 text-[#0B5CAD]" isDisabled={isSaving} variant="secondary" onPress={submit}>
                ذخیره
              </Button>
              <Button className="w-full rounded-full bg-[#EBEBEC] px-5 text-[#0B5CAD]" variant="secondary" onPress={close}>
                لغو
              </Button>
            </div>
          </div>
        ) : (
          <>
        {showNumber && (
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:grid-cols-4">
            <div className="md:col-span-2">
              <FormTextField
                label="شماره نامه"
                name="number"
                placeholder="شماره نامه"
                value={number}
                error={numberError}
                onBlur={() => setTouched((prev) => ({ ...prev, number: true }))}
                onChange={setNumber}
              />
            </div>
          </div>
        )}

        {/* The fields sit on the right and the actions on the left, as in the deputy design. */}
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          {/* The file box sits on the right of the fields, as in the design. */}
          <div className="xl:w-[340px] xl:shrink-0">
            <LetterFileDropzone
              showFiles={false}
              files={attachments}
              savedFiles={existingAttachments.map((file, index) => ({
                key: file.apiFileId ?? file.fileId ?? `${file.name}-${index}`,
                item: { name: file.name, size: formatFileSize(file.size), ext: toFileExt(file.name) },
                isLoading:
                  downloadingFileId === file.fileId || removingFileId === (file.apiFileId ?? file.fileId),
                onDownload: () => void downloadExisting(file),
                onRemove: () => void removeExisting(file),
              }))}
              surfaceClassName="!bg-[#F4F4F4]"
              tileClassName="bg-[#EFEFF0]"
              onChange={setAttachments}
              uploader={(file, onProgress) => uploadLetterFile(file, role, onProgress)}
              onUploaded={(file, result) => {
                uploadsRef.current.set(file, result as LetterUpload);
              }}
              onRemoved={(file) => uploadsRef.current.delete(file)}
            />
        </div>

          <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between w-full">
            <div className="flex  flex-1 flex-col gap-2 ">
              <FormTextField
                label="توضیحات"
                name="description"
                placeholder="توضیحات"
                value={description}
                error={descriptionError}
                onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
                onChange={setDescription}
              />
              <div className="flex flex-wrap items-start gap-4">
                <div className="max-w-[300px] flex-1">
                  <span className="mb-1 block text-sm font-medium text-(--dash-ink-strong)">ارسال به شرکت</span>
                  <SearchField
                    className={cn("w-full", company.trim() ? "" : "")}
                    isMuted
                    rounded="xl"
                    placeholder="جستجوی شرکت"
                    value={companyQuery}
                    onChange={(value) => {
                      setCompanyQuery(value);
                      setCompany("");
                      setTouched((prev) => ({ ...prev, company: true }));
                    }}
                  />
                  {company.trim() && company.trim() === companyQuery.trim() ? null : trimmedCompanyQuery.length > 0 && trimmedCompanyQuery.length < 3 ? (
                    <p className="mt-[3ch] text-caption text-(--dash-muted)">حداقل ۳ کاراکتر وارد کنید</p>
                  ) : delayedCompanyQuery.trim().length >= 3 && companySearchQuery.isFetching ? (
                    <div className="flex items-center justify-center gap-2 py-2 text-caption text-(--dash-muted)">
                      <Spinner size="sm" />
                      در حال جستجو...
                    </div>
                  ) : companyResults.length > 0 ? (
                    <div className="flex w-full flex-col gap-1 overflow-y-auto pe-0.5 pt-0.5">
                      {companyResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setCompany(item.name);
                            setCompanyQuery(item.name);
                          }}
                          className={cn(
                            "flex h-9 w-full cursor-pointer items-center justify-between rounded-[10px] px-3.5 text-start transition-colors",
                            company === item.name
                              ? "bg-[#DCEBFF]"
                              : "bg-[#E8E8E8] hover:bg-[#E0E0E0]",
                          )}
                        >
                          <span className="truncate text-xs text-[#71717A]">{item.name}</span>
                        </button>
                      ))}
                    </div>
                  ) : delayedCompanyQuery.trim().length >= 3 && companySearchQuery.isSuccess ? (
                    <p className="text-caption text-(--dash-muted)">شرکتی یافت نشد</p>
                  ) : null}
                  {companyError && (
                    <p className="mt-[3ch] text-xs text-(--dash-danger)" role="alert">
                      {companyError}
                    </p>
                  )}
                </div>
                <Checkbox
                  aria-label="این نامه محرمانه است"
                  className="group mt-9"
                  isSelected={isConfidential}
                  onChange={setConfidential}
                >
                  <Checkbox.Content>
                    <Checkbox.Control>
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    <span className="text-sm text-(--dash-ink)">این نامه محرمانه است</span>
                  </Checkbox.Content>
                </Checkbox>
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-x-2 gap-y-7 xl:w-[250px] xl:shrink-0 mt-6">
              {draftId && (
                <Button
                  className="w-full rounded-full px-5"
                  isDisabled={isSaving}
                  variant="danger"
                  onPress={() => void handleDelete()}
                >
                  حذف
                </Button>
              )}
              <Button
                className={cn(
                  "h-9 w-full rounded-full bg-(--dash-action) px-6 text-xs text-white",
                  draftId ? "" : "col-span-2",
                )}
                isDisabled={isSaving}
                onPress={() => {
                  // The recipient picker opens only after the title and body are filled in.
                  if (!validate()) setSendOpen(true);
                }}
              >
                ارسال نامه
              </Button>
              <Button
                className="w-full rounded-full bg-[#EBEBEC] px-5 text-[#0B5CAD]"
                isDisabled={isSaving}
                variant="secondary"
                onPress={submit}
              >
                ذخیره
              </Button>
              <Button
                className="w-full rounded-full bg-[#EBEBEC] px-5 text-[#0B5CAD]"
                variant="secondary"
                onPress={close}
              >
                لغو
              </Button>
            </div>
          </div>
        </div>
          </>
        )}
      </div>

      {confirmDelete && (
        <Modal.Backdrop
          isOpen
          variant="blur"
          onOpenChange={(open) => !open && !isDeleting && setConfirmDelete(false)}
        >
          <Modal.Container placement="center">
            <Modal.Dialog aria-label="تایید حذف" className="max-w-[420px] rounded-[24px] bg-white p-5" dir="rtl">
              <Modal.Body className="flex flex-col gap-4 p-0">
                <p className="text-base font-medium text-(--dash-ink)">آیا از حذف این نامه مطمئن هستید؟</p>
                <div className="flex items-center justify-end gap-3">
                  <Button className="rounded-full px-6" variant="secondary" isDisabled={isDeleting} onPress={() => setConfirmDelete(false)}>
                    لغو
                  </Button>
                  <Button className="rounded-full bg-(--dash-action) px-6 text-white" isDisabled={isDeleting} onPress={() => void confirmDeleteDraft()}>
                    تایید
                  </Button>
                </div>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}
    </>
  );
}
