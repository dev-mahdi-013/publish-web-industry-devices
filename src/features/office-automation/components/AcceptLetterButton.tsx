import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button, Modal, toast } from "@heroui/react";
import { CheckIcon } from "@solar-icons/react/outline/check";
import { getErrorMessage } from "@/lib/http";
import { appRoleOf } from "@/shared/profile/roles";
import { acceptLetterFlow } from "../api/letters.api";
import type { OfficeLetter } from "../data";
import { useActiveRole } from "../hooks/useOfficeLetters";
import {
  getAllowedActions,
  SECRETARIAT_DEPARTMENT_ID,
  toPartyType,
  type LetterRole,
  type LetterStatusKey,
} from "../utils/letterPermissions";

/** «پذیرش نامه» (the reply button): it performs the accept action, like the old bottom button. */
export function AcceptLetterButton({
  letter,
}: {
  letter: Pick<
    OfficeLetter,
    "apiId" | "status" | "fromParty" | "toParty" | "letterFlow" | "hasLinkedCompany"
  >;
}) {
  const { role } = useActiveRole();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const appRole = appRoleOf(role);
  const permissionRole: LetterRole | null =
    appRole === "town-boss" ? "townManager" :
    appRole === "town-secretariat" ? "townSecretariat" :
    appRole === "province-secretariat" ? "provinceSecretariat" :
    appRole === "province-boss" ? "provinceManager" :
    appRole === "ceo" || appRole === "secretary" ? "company" :
    ["safety-agent", "technical-manager", "companies-registerer", "financial-agent", "guard", "town-deputy", "technical-agent", "guard-agent"].includes(appRole)
      ? "townDepartment" : null;
  const DEPARTMENT_ID_BY_ROLE: Partial<Record<typeof appRole, number>> = {
    "safety-agent": 0x16,
    "technical-manager": 0x17,
    "companies-registerer": 0x18,
    "financial-agent": 0x19,
    guard: 0x20,
    "guard-agent": 0x20,
    "town-deputy": 0x23,
    "technical-agent": 0x24,
    "town-secretariat": 0x25,
  };
  const roleTypeId = role?.roleTypeId;
  const parsedDepartmentId = typeof roleTypeId === "string"
    ? (/^0x/i.test(roleTypeId) ? Number.parseInt(roleTypeId.slice(2), 16) : Number(roleTypeId))
    : Number.NaN;
  const departmentId = Number.isFinite(parsedDepartmentId)
    ? parsedDepartmentId
    : DEPARTMENT_ID_BY_ROLE[appRole] ?? null;
  const statusKey: LetterStatusKey | null =
    letter.status === "underReview" ? "inReview" :
    letter.status === "draft" ? null : letter.status;
  const allowedActions = getAllowedActions({
    role: permissionRole,
    status: statusKey,
    fromType: toPartyType(letter.fromParty),
    toType: toPartyType(letter.toParty),
    letterFlow: letter.letterFlow,
    departmentId,
    secretariatDepartmentId: SECRETARIAT_DEPARTMENT_ID,
    hasLinkedCompany: letter.hasLinkedCompany,
  });

  if (!allowedActions.includes("accept")) return null;

  const accept = async () => {
    if (!letter.apiId) return;
    setIsSubmitting(true);
    try {
      const activeFlow = letter.letterFlow?.find((step) =>
        step.endDate === 0 &&
        step.to?.type === "townDepartment" &&
        Number(step.to?.data?.department) === departmentId,
      );
      const flowId = activeFlow?._id ?? activeFlow?.id;
      if (!flowId) throw new Error("شناسه مرحله فعال نامه در پاسخ API وجود ندارد");
      await acceptLetterFlow(letter.apiId, flowId, role);
      await queryClient.invalidateQueries({ queryKey: ["industry", "letter"] });
      await queryClient.invalidateQueries({ queryKey: ["industry", "letters"] });
      toast.success("عملیات با موفقیت انجام شد");
      setConfirmOpen(false);
    } catch (operationError) {
      const message = getErrorMessage(operationError, "انجام عملیات ممکن نشد");
      toast.danger(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Button
        className="inline-flex cursor-pointer pr-[10px]"
        dir="ltr"
        isDisabled={isSubmitting}
        type="button"
        onPress={() => setConfirmOpen(true)}
      >
        <span className="whitespace-nowrap text-xs">پذیرش نامه</span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-[#0485F7]">
          <CheckIcon className="size-5" />
        </span>
      </Button>
      {confirmOpen && (
        <Modal.Backdrop
          isOpen
          variant="blur"
          onOpenChange={(open) => !open && setConfirmOpen(false)}
        >
          <Modal.Container placement="center">
            <Modal.Dialog
              aria-label="تایید عملیات"
              className="max-w-[420px] rounded-[24px] bg-white p-5"
              dir="rtl"
            >
              <Modal.Body className="flex flex-col gap-4 p-0">
                <p className="text-base font-medium text-(--dash-ink)">
                  آیا از انجام «پذیرش نامه» مطمئن هستید؟
                </p>
                <div className="flex items-center justify-end gap-3">
                  <Button
                    className="rounded-full px-6"
                    variant="secondary"
                    isDisabled={isSubmitting}
                    onPress={() => setConfirmOpen(false)}
                  >
                    لغو
                  </Button>
                  <Button
                    className="rounded-full bg-(--dash-action) px-6 text-white"
                    isDisabled={isSubmitting}
                    onPress={() => void accept()}
                  >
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
