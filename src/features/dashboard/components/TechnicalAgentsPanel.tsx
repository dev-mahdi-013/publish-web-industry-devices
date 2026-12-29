import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import { Button, Modal, Spinner } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { getErrorMessage } from "@/lib/http";
import { appRoleOf } from "@/shared/profile/roles";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import type { TechnicalAgentRecord } from "../api/technical-agents.api";
import {
  useAddTechnicalAgent,
  useEditTechnicalAgent,
  useRemoveTechnicalAgent,
  useTechnicalAgents,
} from "../hooks/useTechnicalAgents";
import { TechnicalAddAgentDialog } from "./TechnicalAddAgentDialog";
import { TechnicalAgentsTable } from "./TechnicalAgentsTable";
import { TechnicalViewAgentDialog } from "./TechnicalViewAgentDialog";

const PAGE_SIZE = 8;

function AgentField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-caption text-(--dash-muted)">{label}</span>
      <span className="min-w-0 truncate text-label text-foreground">{value}</span>
    </div>
  );
}

export function TechnicalAgentsPanel() {
  const { role } = useActiveRole();
  const appRole = appRoleOf(role);
  const isGuard = appRole === "guard" || appRole === "guard-agent";
  const { agents, isLoading, isError, error } = useTechnicalAgents();
  const addAgentMutation = useAddTechnicalAgent();
  const editAgentMutation = useEditTechnicalAgent();
  const removeAgentMutation = useRemoveTechnicalAgent();
  const [isAddOpen, setAddOpen] = useState(false);
  const [viewingAgent, setViewingAgent] = useState<TechnicalAgentRecord | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState<TechnicalAgentRecord | null>(null);
  const [isRemoving, setRemoving] = useState(false);
  const [page, setPage] = useUrlPage();
  const [mobileCount, setMobileCount] = useState(PAGE_SIZE);
  const [isLoadingMore, setLoadingMore] = useState(false);
  const isLoadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const totalPages = Math.max(1, Math.ceil(agents.length / PAGE_SIZE));
  const pageItems = agents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const mobileItems = agents.slice(0, mobileCount);
  const hasMoreOnMobile = mobileCount < agents.length;

  const removeAgent = async () => {
    if (!confirmingRemove) return;
    try {
      setRemoving(true);
      await removeAgentMutation.mutateAsync(confirmingRemove);
      setConfirmingRemove(null);
    } catch {
      // The mutation's onError already shows the backend message.
    } finally {
      setRemoving(false);
    }
  };


  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  useEffect(() => {
    if (!hasMoreOnMobile) return;
    const node = sentinelRef.current;
    if (!node) return;

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || isLoadingRef.current) return;
        isLoadingRef.current = true;
        setLoadingMore(true);
        timer = window.setTimeout(() => {
          setMobileCount((count) => Math.min(count + PAGE_SIZE, agents.length));
          isLoadingRef.current = false;
          setLoadingMore(false);
        }, 700);
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [hasMoreOnMobile, agents.length, mobileCount]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2
          className={`flex items-center gap-2 text-base ${isGuard ? "text-[#000000]" : "text-foreground"}`}
        >
          <span className="size-2 rounded-full bg-(--dash-bullet)" />
          {isGuard ? "مدیریت نگهبانان" : "لیست مأمورین"}
        </h2>

        <Button
          className="h-8 shrink-0 gap-2 rounded-full ps-4 pe-2 text-note lg:h-9 lg:ps-5 lg:pe-3"
          isDisabled={addAgentMutation.isPending}
          size="sm"
          onPress={() => setAddOpen(true)}
        >
          {isGuard ? "افزودن نگهبان" : "افزودن مامور"}
          <AddCircleIcon className="size-5" />
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-6 text-label text-(--dash-muted)">
          <Spinner size="sm" />
          {isGuard ? "در حال دریافت نگهبانان..." : "در حال دریافت مأمورین..."}
        </div>
      ) : isError ? (
        <p className="rounded-2xl bg-(--dash-track) px-4 py-6 text-center text-label text-(--dash-muted)">
          {getErrorMessage(error, `دریافت ${isGuard ? "نگهبانان" : "مأمورین"} این نقش انجام نشد`)}
        </p>
      ) : agents.length === 0 ? (
        <p className="rounded-2xl bg-(--dash-track) px-4 py-6 text-center text-label text-(--dash-muted)">
          {isGuard ? "نگهبانی در این نقش ثبت نشده است." : "ماموری در این نقش ثبت نشده است."}
        </p>
      ) : (
        <>
          <div className="hidden lg:block">
            <TechnicalAgentsTable
              agents={pageItems}
              isGuard={isGuard}
              onRemove={setConfirmingRemove}
              onView={setViewingAgent}
            />
          </div>

          <div className="flex flex-col gap-3 lg:hidden">
            {mobileItems.map((agent) => (
              <article
                key={agent.id}
                className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4"
              >
                <div className="flex flex-col gap-2.5">
                  <AgentField label="نام و نام خانوادگی" value={agent.name} />
                  <AgentField label="شماره تماس" value={agent.phone} />
                  <AgentField
                    label={isGuard ? "تاریخ نصب و عزل" : "تاریخ عزل و نصب"}
                    value={agent.period}
                  />
                </div>
                <div className="mt-1 flex items-center gap-3">
                  {isGuard ? (
                    <Button
                      aria-label={`عزل ${agent.name}`}
                      className="h-8 w-full gap-1.5 text-sm"
                      isDisabled={!agent.isActive}
                      size="sm"
                      variant="danger"
                      onPress={() => setConfirmingRemove(agent)}
                    >
                      عزل
                    </Button>
                  ) : (
                    <Button
                      aria-label={`مشاهده ${agent.name}`}
                      className={`h-8 w-full text-sm ${agent.isActive ? "" : "opacity-50"}`}
                      isDisabled={!agent.isActive}
                      size="sm"
                      onPress={() => setViewingAgent(agent)}
                    >
                      مشاهده
                    </Button>
                  )}
                </div>
              </article>
            ))}

            {hasMoreOnMobile && (
              <div ref={sentinelRef} className="flex h-10 items-center justify-center">
                {isLoadingMore && (
                  <span className="flex items-center gap-2 text-caption text-(--dash-muted)">
                    <Spinner size="sm" />
                    در حال دریافت...
                  </span>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <div className="hidden lg:block">
        <SimplePagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <TechnicalAddAgentDialog
        isGuard={isGuard}
        isOpen={isAddOpen}
        onAdd={(agent) => addAgentMutation.mutateAsync(agent)}
        onOpenChange={setAddOpen}
      />

      <Modal.Backdrop
        isOpen={confirmingRemove !== null}
        variant="blur"
        onOpenChange={(open) => {
          if (!open && !isRemoving) setConfirmingRemove(null);
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="تایید عزل"
            className="max-w-[420px] rounded-[24px] bg-white p-5"
            dir="rtl"
          >
            <Modal.Body className="flex flex-col gap-4 p-0">
              <p className="text-base font-medium text-(--dash-ink)">
                {isGuard
                  ? "آیا از عزل این نگهبان مطمئن هستید؟"
                  : "آیا از عزل این مامور مطمئن هستید؟"}
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  className="rounded-full px-6"
                  isDisabled={isRemoving}
                  variant="secondary"
                  onPress={() => setConfirmingRemove(null)}
                >
                  لغو
                </Button>
                <Button
                  className="rounded-full bg-(--dash-action) px-6 text-white"
                  isDisabled={isRemoving}
                  onPress={removeAgent}
                >
                  تایید
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <TechnicalViewAgentDialog
        agent={viewingAgent}
        onOpenChange={(open) => {
          if (!open) setViewingAgent(null);
        }}
        onRemove={(agent) => removeAgentMutation.mutateAsync(agent)}
        onSave={(agent) => editAgentMutation.mutateAsync(agent)}
      />
    </div>
  );
}
