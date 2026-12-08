
import { Button, Input, Modal, Spinner, TextField } from "@heroui/react";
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

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M16 16L21 21" strokeLinecap="round" />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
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
      {/* The checkbox handles the click itself, so the row must not toggle a second time. */}
      <div onClick={(event) => event.stopPropagation()}>
        <SelectionCircle isSelected={isChecked} label={label} onChange={() => onToggle()} />
      </div>
    </div>
  );
}

/** Picker keys: `dept:<code>` for a department and `company:<id>` for a company. */
const departmentKey = (code: number) => `dept:${code}`;
const companyKey = (id: string) => `company:${id}`;
const userKey = (code: number, userRoleId: string) => `user:${code}:${userRoleId}`;
/** The province company above the town; the doc sends it as `{ "to": "Province" }`. */
const PROVINCE_KEY = "province";

type SendToDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onBack: () => void;
  onSave: () => void;
  onSend: (recipients: string[]) => void;
  error?: string;
  isSending?: boolean;
  /** Hides «ذخیره» (only meaningful for a draft) and renames the send button. */
  hideSave?: boolean;
  sendLabel?: string;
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
}: SendToDialogProps) {
  const [query, setQuery] = useState("");
  const [isInternalOpen, setIsInternalOpen] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // متنی که کاربر در فیلد «واحد صنعتی / مالک زمین» وارد می‌کند؛ همراه «ارسال نامه» فرستاده می‌شود
  const [customInput, setCustomInput] = useState("");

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
  const departments = departmentsQuery.data ?? [];

  // Companies matching the search box.
  const companiesQuery = useQuery({
    queryKey: ["industry", "letters", "companies", role?.id, debouncedQuery],
    queryFn: () => searchCompanies(debouncedQuery, role),
    enabled: isOpen && debouncedQuery !== "",
  });

  const handleToggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // A department is checked when all its people are checked; a department without people is a plain item.
  const isDepartmentChecked = (department: LetterDepartment) =>
    department.people.length > 0
      ? department.people.every((person) => selectedIds.includes(userKey(department.code, person.userRoleId)))
      : selectedIds.includes(departmentKey(department.code));

  // Checking a department checks every person under it; unchecking clears them all.
  const toggleDepartment = (department: LetterDepartment) => {
    const keys =
      department.people.length > 0
        ? department.people.map((person) => userKey(department.code, person.userRoleId))
        : [departmentKey(department.code)];
    const checked = isDepartmentChecked(department);

    setSelectedIds((prev) =>
      checked
        ? prev.filter((id) => !keys.includes(id))
        : Array.from(new Set([...prev, ...keys])),
    );
  };

  // What is sent: a department whose people are all picked is sent once as the department.
  const recipientKeys = () => {
    const fullDepartments = departments.filter(
      (department) => department.people.length > 0 && isDepartmentChecked(department),
    );
    const fullCodes = new Set(fullDepartments.map((department) => department.code));

    const keys = selectedIds.filter((id) => {
      if (!id.startsWith("user:")) return true;
      return !fullCodes.has(Number(id.split(":")[1]));
    });

    return [...fullDepartments.map((department) => departmentKey(department.code)), ...keys];
  };

  const handleClose = () => {
    setQuery("");
    setCustomInput("");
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

            {/* سطر آکاردئون «داخلی» */}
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

            <PickerRow
              className="w-full"
              isChecked={selectedIds.includes(PROVINCE_KEY)}
              label={provinceLabel}
              onToggle={() => handleToggle(PROVINCE_KEY)}
            />

            {/* فیلد جستجو */}
            <div className="relative flex h-9 w-[396px] items-center rounded-[10px] bg-[#EBEBEC] px-3.5">
              <input
                className="w-full bg-transparent pe-2 text-sm text-[#27272A] placeholder-[#71717A] outline-none text-right"
                placeholder="جست و جوی واحد صنعتی"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <SearchIcon className="size-4 text-[#71717A] shrink-0" />
            </div>

            {/* لیست آیتم‌ها با قابلیت کلیک روی کل سطر */}
            <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto w-[396px] pe-0.5 pt-0.5">
              {query.trim() !== "" && companiesQuery.isFetching ? (
                <PickerStatus>در حال جستجو...</PickerStatus>
              ) : query.trim() === "" && isInternalOpen && departmentsQuery.isFetching ? (
                <PickerStatus>در حال دریافت لیست واحدها...</PickerStatus>
              ) : query.trim() === "" && isInternalOpen && departmentsQuery.isError ? (
                <PickerStatus>{getErrorMessage(departmentsQuery.error, "دریافت لیست واحدها انجام نشد")}</PickerStatus>
              ) : query.trim() !== "" ? (
                // نتایج جستجو: واحدهای داخلی که نامشان با جستجو می‌خواند، و شرکت‌های سرور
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
                    department.people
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
              ) : isInternalOpen ? (
                departments.map((department) => (
                  <div key={departmentKey(department.code)} className="flex flex-col gap-1">
                    <PickerRow
                      className="mx-[22px]"
                      isChecked={isDepartmentChecked(department)}
                      label={department.name}
                      onToggle={() => toggleDepartment(department)}
                    />
                    {department.people.map((person) => (
                      <PickerRow
                        key={userKey(department.code, person.userRoleId)}
                        className="mx-[54px]"
                        isChecked={selectedIds.includes(userKey(department.code, person.userRoleId))}
                        label={person.name}
                        onToggle={() => handleToggle(userKey(department.code, person.userRoleId))}
                      />
                    ))}
                  </div>
                ))
              ) : null}

            </div>

            <TextField
              aria-label="واحد صنعتی / مالک زمین"
              className="h-9 w-[396px] shrink-0"
              value={customInput}
              onChange={setCustomInput}
            >
              <Input
                className="h-9 w-full rounded-[10px] border border-transparent bg-[#EBEBEC] px-3.5 text-sm font-normal text-[#27272A] shadow-none outline-none ring-0 placeholder-[#71717A] focus:border-[#0085FF] focus:ring-0 focus:outline-none"
                placeholder="واحد صنعتی / مالک زمین"
              />
            </TextField>
          </Modal.Body>


          <div className="flex w-[396px] mx-auto items-center justify-between pt-2">
            <Button
              className="h-9 min-w-[58px] rounded-full bg-[#FF3B30] px-4 text-sm font-normal text-white hover:bg-red-600 transition-colors shadow-none"
              onPress={handleClose}
            >
              حذف
            </Button>

            <Button
              className="h-9 min-w-[145px] rounded-full bg-[#0085FF] px-6 text-sm font-normal text-white hover:bg-blue-600 transition-colors shadow-none"
              isDisabled={isSending}
              onPress={() => {
                // The typed company name is only used when no list item is picked, so one picked item
                // is never counted together with the text box.
                const keys = recipientKeys();
                const custom = customInput.trim();
                onSend(keys.length > 0 ? keys : custom ? [custom] : []);
              }}
            >
              {sendLabel}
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
