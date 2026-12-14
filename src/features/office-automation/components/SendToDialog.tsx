import { Button, Modal, Spinner } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import backBtnUrl from "@/assets/images/icons/back-btn.svg";
import closeUrl from "@/assets/images/icons/close.svg";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/http";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { SelectionCircle } from "@/features/fee/components/SelectionCircle";
import { findProvince } from "@/shared/data/provinces";
import { listLetterDepartments, searchCompanies, type LetterDepartment } from "../api/letters.api";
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

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="7" />
      <path d="M16 16L21 21" strokeLinecap="round" />
    </svg>
  );
}

/** One line of loading or error text in the picker list. */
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

/** Picker keys: `dept:<code>` for a department and `company:<id>` for a company. */
const departmentKey = (code: number) => `dept:${code}`;
const companyKey = (id: string) => `company:${id}`;
const PROVINCE_KEY = "province";
const userKey = (code: number, userRoleId: string) => `user:${code}:${userRoleId}`;

type SendToDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onBack: () => void;
  onSave: () => void;
  onSend: (recipients: string[]) => void;
  error?: string;
  isSending?: boolean;
  hideSave?: boolean;
  sendLabel?: string;
  allowProvinceTarget?: boolean;
  /** When true, hides the company search box (used for restore/referral). */
  hideSearch?: boolean;
};

export function SendToDialog({
  isOpen,
  onOpenChange,
  onBack,
  onSave,
  onSend,
  isSending = false,
  hideSave = false,
  sendLabel = "ارسال نامه",
  allowProvinceTarget = false,
  hideSearch = false,
}: SendToDialogProps) {
  const [query, setQuery] = useState("");
  const [isInternalOpen, setIsInternalOpen] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { role } = useActiveRole();
  const debouncedQuery = useDebouncedValue(query.trim());
  const provinceName = findProvince(
    typeof role?.province === "string" || typeof role?.province === "number"
      ? role.province
      : undefined,
  )?.name;
  const provinceLabel = provinceName
    ? `شرکت شهرک‌های صنعتی استان ${provinceName}`
    : "شرکت شهرک‌های صنعتی استان";

  // Departments of the internal list, read from the town API.
  const departmentsQuery = useQuery({
    queryKey: ["industry", "letters", "departments", role?.id],
    queryFn: () => listLetterDepartments(role),
    enabled: isOpen,
  });

  // Every top-level department is a parent (isParent: true).
  const departments = (departmentsQuery.data ?? []).map((dep) => ({
    ...dep,
    people: dep.people ?? [],
    isParent: true,
  }));

  // Companies matching the search box.
  const companiesQuery = useQuery({
    queryKey: ["industry", "letters", "companies", role?.id, debouncedQuery],
    queryFn: () => searchCompanies(debouncedQuery, role),
    enabled: isOpen && !hideSearch && debouncedQuery.trim().length >= 3,
  });

  const handleToggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? [] : [id]));
  };

  // A department is also checked when one of its people is selected.
  const isDepartmentChecked = (department: LetterDepartment) =>
    selectedIds.includes(departmentKey(department.code)) ||
    (department.people ?? []).some((person) => selectedIds.includes(userKey(department.code, person.userRoleId)));

  // Clicking a department: when unchecked, selects only the department itself (not its people);
  // when checked (itself or any of its people), removes the department and all of its people.
  const toggleDepartment = (department: LetterDepartment) => {
    const key = departmentKey(department.code);
    const personKeys = (department.people ?? []).map((person) => userKey(department.code, person.userRoleId));
    setSelectedIds((prev) => {
      const checked = prev.includes(key) || personKeys.some((personKey) => prev.includes(personKey));
      if (checked) {
        return [];
      }
      return [key];
    });
  };

  // What is sent: a department (parent, `dept:`) goes as a Department target and a company (child, `company:`)
  // goes as a Company target; the caller maps these keys to the payload. A selected department's people are skipped.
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

  const buttonLabel = allowProvinceTarget ? "ثبت درخواست لغو" : sendLabel;

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => (open ? onOpenChange(true) : handleClose())}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="ارسال به"
          className="relative flex h-auto max-h-[calc(100dvh-2rem)] w-[491px] max-w-[calc(100vw-1rem)] flex-col justify-between overflow-y-auto rounded-[28px] bg-white px-4 py-5 shadow-2xl sm:h-[508px] sm:max-w-[calc(100vw-2rem)] sm:px-10 sm:py-7"
          dir="rtl"
        >
          <Modal.Body className="mx-auto flex w-full min-h-0 max-w-[396px] flex-1 flex-col gap-2.5 p-0 text-start select-none">
            <div className="mb-4 flex h-11 items-center justify-between gap-2 sm:mb-8">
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
                className="flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#EBEBEC] px-3 text-xs font-medium text-(--dash-icon-strong) whitespace-nowrap transition-colors hover:bg-[#E0E0E2] sm:h-11 sm:px-5 sm:text-sm"
                type="button"
                onClick={onBack}
              >
                <img alt="" aria-hidden className="size-4" src={backBtnUrl} />
                بازگشت به صفحه قبل
              </button>
            </div>


            {hideSearch ? (
              <>
                <button
                  className="flex h-9 w-full cursor-pointer items-center justify-between rounded-[10px] bg-[#EBEBEC] px-3.5 text-sm font-normal text-[#71717A] transition-colors hover:bg-[#E0E0E2]"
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

                {isInternalOpen && (
                  <div className="flex w-full flex-1 flex-col gap-1 overflow-y-auto pe-0.5 pt-0.5">
                {departmentsQuery.isFetching ? (
                  <PickerStatus>در حال دریافت لیست واحدها...</PickerStatus>
                ) : departmentsQuery.isError ? (
                  <PickerStatus>{getErrorMessage(departmentsQuery.error, "دریافت لیست واحدها انجام نشد")}</PickerStatus>
                ) : (
                  <>
                    {allowProvinceTarget && (
                      <PickerRow
                        className="w-full"
                        isChecked={selectedIds.includes(PROVINCE_KEY)}
                        label={provinceLabel}
                        onToggle={() => handleToggle(PROVINCE_KEY)}
                      />
                    )}

                    {!allowProvinceTarget && (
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
                  </>
                )}
              </div>
                )}
              </>
            ) : (
              <>
                <button
                  className="flex h-9 w-full cursor-pointer items-center justify-between rounded-[10px] bg-[#EBEBEC] px-3.5 text-sm font-normal text-[#71717A] transition-colors hover:bg-[#E0E0E2]"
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

                {!isInternalOpen && (
                  <div className="relative flex h-9 w-full items-center rounded-[10px] bg-[#EBEBEC] px-3.5">
                    <input
                      className="w-full bg-transparent pe-2 text-sm text-[#27272A] placeholder-[#71717A] outline-none text-right"
                      placeholder="جست و جوی واحد صنعتی"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    <SearchIcon className="size-4 text-[#71717A] shrink-0" />
                  </div>
                )}

                <div className="flex w-full flex-1 flex-col gap-1 overflow-y-auto pe-0.5 pt-0.5">
                  {query.trim() !== "" && companiesQuery.isFetching ? (
                    <PickerStatus>در حال جستجو...</PickerStatus>
                  ) : query.trim() === "" && isInternalOpen && departmentsQuery.isFetching ? (
                    <PickerStatus>در حال دریافت لیست واحدها...</PickerStatus>
                  ) : query.trim() === "" && isInternalOpen && departmentsQuery.isError ? (
                    <PickerStatus>{getErrorMessage(departmentsQuery.error, "دریافت لیست واحدها انجام نشد")}</PickerStatus>
                  ) : query.trim() !== "" ? (
                    <>
                      {!allowProvinceTarget && (
                        <>
                          {departments
                            .filter((department) => department.name.includes(query.trim()))
                            .map((department) => (
                              <PickerRow
                                className="w-full"
                                key={departmentKey(department.code)}
                                isChecked={isDepartmentChecked(department)}
                                label={department.name}
                                onToggle={() => toggleDepartment(department)}
                              />
                            ))}
                          {departments.flatMap((department) =>
                            (department.people ?? [])
                              .filter((person) => person.name.includes(query.trim()))
                              .map((person) => (
                                <PickerRow
                                  className="w-full"
                                  key={userKey(department.code, person.userRoleId)}
                                  isChecked={selectedIds.includes(userKey(department.code, person.userRoleId))}
                                  label={`${person.name} — ${department.name}`}
                                  onToggle={() => handleToggle(userKey(department.code, person.userRoleId))}
                                />
                              )),
                          )}
                          {(companiesQuery.data ?? []).map((company) => (
                            <PickerRow
                              className="w-full"
                              key={companyKey(company.id)}
                              isChecked={selectedIds.includes(companyKey(company.id))}
                              label={company.name}
                              onToggle={() => handleToggle(companyKey(company.id))}
                            />
                          ))}
                        </>
                      )}
                    </>
                  ) : isInternalOpen ? (
                    <>
                      {allowProvinceTarget && (
                        <PickerRow
                          className="w-full"
                          isChecked={selectedIds.includes(PROVINCE_KEY)}
                          label={provinceLabel}
                          onToggle={() => handleToggle(PROVINCE_KEY)}
                        />
                      )}

                      {!allowProvinceTarget && (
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
                    </>
                  ) : null}
                </div>
              </>
            )}

          </Modal.Body>

          <div className="mx-auto flex w-full max-w-[396px] flex-wrap items-center justify-center gap-2 pt-2 sm:gap-3">
            <Button
              className="h-9 min-w-[145px] rounded-full bg-[#0085FF] px-6 text-sm font-normal text-white hover:bg-blue-600 transition-colors shadow-none"
              isDisabled={isSending}
              onPress={() => {
                onSend(recipientKeys());
              }}
            >
              {buttonLabel} 
            </Button>

            {!hideSave && (
              <Button
                className="h-9 min-w-[58px] rounded-full bg-[#F4F5F7] px-4 text-sm font-normal text-[#1D63AE] hover:bg-[#E4E4E7] transition-colors shadow-none"
                isDisabled={isSending}
                onPress={onSave}
              >
                ذخیره
              </Button>
            )}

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
