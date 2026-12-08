import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import { Button, Spinner, Switch } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useUrlPage, useUrlTab } from "@/shared/hooks/useUrlState";
import {
  AGENT_PAGE_SIZE,
  AGENT_ROLE_TYPES,
  agentRoles,
  type Agent,
  type AgentRole,
} from "../data";
import { useAddAgent, useAgents, useChangeDeputyAccess, useRemoveAgent } from "../hooks/useAgents";
import { AddAgentDialog } from "./AddAgentDialog";
import { AgentsTable } from "./AgentsTable";
import { DismissAgentButton } from "./DismissAgentButton";

function AgentField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-caption text-(--dash-muted)">{label}</span>
      <span className="min-w-0 truncate text-label text-foreground">{value}</span>
    </div>
  );
}

const AGENT_TABS: readonly { id: AgentRole }[] = agentRoles.map((role) => ({ id: role }));

/** «مدیریت منابع انسانی»: the people assigned to every role of the organization. */
export function AgentsPanel() {
  // The role tab and the page live in the URL, so Back returns to the same tab and page.
  const [role, setRole] = useUrlTab("role", AGENT_TABS);
  const townRole = AGENT_ROLE_TYPES[role];
  const { agents, isLoading, isError, error } = useAgents(role, townRole);
  const addAgentMutation = useAddAgent(townRole);
  const removeAgentMutation = useRemoveAgent(townRole);
  const accessMutation = useChangeDeputyAccess();
  const [isAddOpen, setAddOpen] = useState(false);
  const [page, setPage] = useUrlPage();
  /** How many cards the mobile feed has revealed so far. */
  const [mobileCount, setMobileCount] = useState(AGENT_PAGE_SIZE);
  const [isLoadingMore, setLoadingMore] = useState(false);
  /** The service does not return deputy access, so the switches keep the value the page last set. */
  const [deputyAccess, setDeputyAccess] = useState<Record<string, boolean>>({});
  const isLoadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const visible = agents.filter((agent) => agent.role === role);
  const totalPages = Math.max(1, Math.ceil(visible.length / AGENT_PAGE_SIZE));
  const pageItems = visible.slice((page - 1) * AGENT_PAGE_SIZE, page * AGENT_PAGE_SIZE);
  const mobileItems = visible.slice(0, mobileCount);
  const hasMoreOnMobile = mobileCount < visible.length;

  const pendingAccessAgentId = accessMutation.isPending
    ? accessMutation.variables?.userId
    : undefined;

  const remove = (agent: Agent) => removeAgentMutation.mutateAsync(agent);
  const toggle = async (agent: Agent) => {
    const next = !deputyAccess[agent.id];
    try {
      await accessMutation.mutateAsync({ userId: agent.userId, access: next });
      setDeputyAccess((current) => ({ ...current, [agent.id]: next }));
    } catch {
      // The mutation reports the failure with a toast; the switch keeps its previous value.
    }
  };

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Mobile uses an endless feed instead of the pager: each time the list end comes into view,
  // a spinner shows while the next batch of agents is being fetched.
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
          setMobileCount((count) => Math.min(count + AGENT_PAGE_SIZE, visible.length));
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
  }, [hasMoreOnMobile, visible.length, mobileCount]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <SegmentedTabs
          className="flex-1"
          items={agentRoles.map((item) => ({ id: item, label: item }))}
          value={role}
          onChange={(next) => {
            // The tab change already drops `?page` from the URL.
            setRole(next);
            setMobileCount(AGENT_PAGE_SIZE);
          }}
        />

        <Button
          className="h-8 shrink-0 gap-2 self-end rounded-full ps-4 pe-2 text-note lg:h-9 lg:self-auto lg:ps-5 lg:pe-3"
          isDisabled={addAgentMutation.isPending}
          size="sm"
          onPress={() => setAddOpen(true)}
        >
          افزودن مامور
          <AddCircleIcon className="size-5" />
        </Button>
      </div>

      {townRole === undefined ? (
        <p className="rounded-2xl bg-(--dash-track) px-4 py-6 text-center text-label text-(--dash-muted)">
          شمارهٔ این نقش در سرویس هنوز مشخص نشده است؛ مأمورین این تب بعد از افزودن نگاشت نقش خوانده
          می‌شوند.
        </p>
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-6 text-label text-(--dash-muted)">
          <Spinner size="sm" />
          در حال دریافت مأمورین...
        </div>
      ) : isError ? (
        <p className="rounded-2xl bg-(--dash-track) px-4 py-6 text-center text-label text-(--dash-muted)">
          {getErrorMessage(error, "دریافت مأمورین این نقش انجام نشد")}
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl bg-(--dash-track) px-4 py-6 text-center text-label text-(--dash-muted)">
          ماموری در این نقش ثبت نشده است.
        </p>
      ) : (
        <>
          <div className="hidden lg:block">
            <AgentsTable
              agents={pageItems}
              startIndex={(page - 1) * AGENT_PAGE_SIZE + 1}
              onRemove={remove}
              onToggle={toggle}
              deputyAccess={deputyAccess}
              pendingAgentId={pendingAccessAgentId}
              showAccess={role === "معاونت"}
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
                  <AgentField label="تاریخ عزل و نصب" value={agent.period} />
                </div>
                <div className="mt-1 flex items-center justify-between gap-3">
                  {/* The access switch belongs to the «معاونت» tab only. */}
                  {role === "معاونت" ? (
                    <span className="flex items-center gap-2">
                      <Switch
                        aria-label="دسترسی"
                        isDisabled={pendingAccessAgentId === agent.userId || !agent.isActive}
                        isSelected={Boolean(deputyAccess[agent.id])}
                        size="sm"
                        onChange={() => toggle(agent)}
                      >
                        <Switch.Content>
                          <Switch.Control>
                            <Switch.Thumb />
                          </Switch.Control>
                        </Switch.Content>
                      </Switch>
                    </span>
                  ) : (
                    <span />
                  )}
                  <DismissAgentButton agent={agent} onConfirm={() => remove(agent)} />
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

      <AddAgentDialog
        isOpen={isAddOpen}
        onAdd={(agent) => addAgentMutation.mutateAsync(agent)}
        onOpenChange={setAddOpen}
      />

    </div>
  );
}
