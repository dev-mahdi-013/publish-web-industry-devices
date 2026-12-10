import { Button, Modal, Spinner } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import backBtnUrl from "@/assets/images/icons/back-btn.svg";
import closeUrl from "@/assets/images/icons/close.svg";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/http";
import { SelectionCircle } from "@/features/fee/components/SelectionCircle";
import { SelectField } from "@/shared/components/SelectField";
import { listLetterDepartments, type LetterDepartment } from "../api/letters.api";
import { letterPriorityStyles, type LetterPriority } from "../data";
import { useActiveRole } from "../hooks/useOfficeLetters";

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PickerStatus({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#71717A]">
      <Spinner size="sm" />
      <span>{children}</span>
    </div>
  );
}

function PickerRow({
  label,
  isChecked,
  onToggle,
  className,
}: {
  label: string;
  isChecked: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <div
      onClick={onToggle}
      className={cn(
        "flex h-9 shrink-0 cursor-pointer items-center justify-between rounded-[10px] bg-[#E8E8E8] px-3.5 transition-colors hover:bg-[#E0E0E0]",
        className,
      )}
    >
      <span className="text-xs text-[#71717A]">{label}</span>
      <div onClick={(event) => event.stopPropagation()}>
        <SelectionCircle isSelected={isChecked} label={label} onChange={() => onToggle()} />
      </div>
    </div>
  );
}

const departmentKey = (code: number) => `dept:${code}`;
const userKey = (code: number, userRoleId: string) => `user:${code}:${userRoleId}`;

type ReferralDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onBack: () => void;
  onSend: (recipients: string[], priority: LetterPriority) => void;
  error?: string;
  isSending?: boolean;
  sendLabel?: string;
};

/** «ارجاع نامه» dialog: pick the target department and a priority, without the search box. */
export function ReferralDialog({
  isOpen,
  onOpenChange,
  onBack,
  onSend,
  isSending = false,
  sendLabel = "ارجاع نامه",
}: ReferralDialogProps) {
  const [priority, setPriority] = useState<LetterPriority>("normal");
  const [isInternalOpen, setIsInternalOpen] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { role } = useActiveRole();

  const departmentsQuery = useQuery({
    queryKey: ["industry", "letters", "departments", role?.id],
    queryFn: () => listLetterDepartments(role),
    enabled: isOpen,
  });

  const departments = (departmentsQuery.data ?? []).map((dep) => ({
    ...dep,
    people: dep.people ?? [],
    isParent: true,
  }));

  const handleToggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const isDepartmentChecked = (department: LetterDepartment) =>
    selectedIds.includes(departmentKey(department.code)) ||
    (department.people ?? []).some((person) =>
      selectedIds.includes(userKey(department.code, person.userRoleId)),
    );

  const toggleDepartment = (department: LetterDepartment) => {
    const key = departmentKey(department.code);
    const personKeys = (department.people ?? []).map((person) =>
      userKey(department.code, person.userRoleId),
    );
    setSelectedIds((prev) => {
      const checked =
        prev.includes(key) || personKeys.some((personKey) => prev.includes(personKey));
      if (checked) {
        return prev.filter((id) => id !== key && !personKeys.includes(id));
      }
      return [...prev, key];
    });
  };

  const recipientKeys = () => {
    const selectedDepartmentCodes = new Set(
      departments
        .filter((department) => selectedIds.includes(departmentKey(department.code)))
        .map((department) => department.code),
    );

    return selectedIds.filter((id) => {
      if (!id.startsWith("user:")) return true;
      return !selectedDepartmentCodes.has(Number(id.split(":")[1]));
    });
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => (open ? onOpenChange(true) : handleClose())}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="ارسال به"
          className="relative w-[491px] h-[508px] max-w-[calc(100vw-2rem)] rounded-[28px] bg-white px-10 py-7 shadow-2xl flex flex-col justify-between"
          dir="rtl"
        >
          <Modal.Body className="flex min-h-0 flex-1 flex-col gap-2.5 p-0 text-start w-[396px] mx-auto select-none">
            <div className="flex h-11 items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <button
                  aria-label="بستن"
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#EBEBEC] text-[#52525B] hover:bg-[#E0E0E2] transition-colors"
                  type="button"
                  onClick={handleClose}
                >
                  <img alt="" aria-hidden className="size-2.5" src={closeUrl} />
                </button>
                <span className="text-base font-medium leading-none text-[#27272A]">ارسال به</span>
              </div>

              <button
                className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#EBEBEC] px-5 text-sm font-medium text-(--dash-icon-strong) hover:bg-[#E0E0E2] transition-colors"
                type="button"
                onClick={onBack}
              >
                <img alt="" aria-hidden className="size-4" src={backBtnUrl} />
                بازگشت به صفحه قبل
              </button>
            </div>

            <div className="flex w-[396px] flex-col gap-2">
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

            <button
              className="flex h-9 w-[396px] cursor-pointer items-center justify-between rounded-[10px] bg-[#EBEBEC] px-3.5 text-sm font-normal text-[#71717A] hover:bg-[#E0E0E2] transition-colors"
              type="button"
              onClick={() => setIsInternalOpen(!isInternalOpen)}
            >
              <span>داخلی</span>
              {isInternalOpen ? (
                <ChevronDownIcon className="size-3.5 text-[#9CA3AF]" />
              ) : (
                <ChevronLeftIcon className="size-3.5 text-[#9CA3AF]" />
              )}
            </button>

            <div className="flex flex-1 flex-col gap-1 overflow-y-auto w-[396px] pe-0.5 pt-0.5">
              {!isInternalOpen ? null : departmentsQuery.isFetching ? (
                <PickerStatus>در حال دریافت لیست واحدها...</PickerStatus>
              ) : departmentsQuery.isError ? (
                <PickerStatus>{getErrorMessage(departmentsQuery.error, "دریافت لیست واحدها انجام نشد")}</PickerStatus>
              ) : (
                <>
                  {departments.map((department) => (
                    <div key={departmentKey(department.code)} className="flex flex-col gap-1">
                      <PickerRow
                        className="mx-[22px]"
                        isChecked={isDepartmentChecked(department)}
                        label={department.name}
                        onToggle={() => toggleDepartment(department)}
                      />
                      {(department.people ?? []).map((person) => (
                        <PickerRow
                          key={userKey(department.code, person.userRoleId)}
                          className="mx-[54px]"
                          isChecked={selectedIds.includes(userKey(department.code, person.userRoleId))}
                          label={person.name || "بدون نام"}
                          onToggle={() => handleToggle(userKey(department.code, person.userRoleId))}
                        />
                      ))}
                    </div>
                  ))}
                </>
              )}
            </div>
          </Modal.Body>

          <div className="flex w-[396px] mx-auto items-center justify-center gap-3 pt-2">
            <Button
              className="h-9 min-w-[145px] rounded-full bg-[#0085FF] px-6 text-sm font-normal text-white hover:bg-blue-600 transition-colors shadow-none"
              isDisabled={isSending}
              onPress={() => {
                onSend(recipientKeys(), priority);
              }}
            >
              {sendLabel}
            </Button>

            <Button
              className="h-9 min-w-[58px] rounded-full bg-[#F4F5F7] px-4 text-sm font-normal text-[#1D63AE] hover:bg-[#E4E4E7] transition-colors shadow-none"
              onPress={handleClose}
            >
              لغو
            </Button>
          </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
