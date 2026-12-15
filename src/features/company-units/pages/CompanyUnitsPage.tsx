import { useState } from "react";
import { Button, Spinner } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { ConfirmModal } from "@/shared/components/ConfirmModal";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { AddCompanyUnitDialog } from "../components/AddCompanyUnitDialog";
import { AddLandDialog } from "../components/AddLandDialog";
import { CompanyUnitDetailDialog } from "../components/CompanyUnitDetailDialog";
import { CompanyUnitCard, CompanyUnitsTable } from "../components/CompanyUnitsTable";
import { EditCompanyDialog } from "../components/EditCompanyDialog";
import { EditLandDialog } from "../components/EditLandDialog";
import { unitDialogLabels, unitPageLabels } from "../constants";
import type { CompanyUnit, CompanyUnitRow } from "../data";
import { useRemoveLandFromCompany } from "../hooks/useCompanyLandMutations";
import { useCompanyUnits } from "../hooks/useCompanyUnits";

type PendingRemoval = { company: CompanyUnitRow; unit: CompanyUnit };

/** Companies of the industrial town with their lands, read from the companies registerer API. */
export function CompanyUnitsPage() {
  const [query, setQuery] = useState("");
  // The page lives in the URL, so the browser's back button restores it.
  const [page, setPage] = useUrlPage();
  // Only ids are kept, so the open dialogs always show the latest rows after a refresh.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [editingLandId, setEditingLandId] = useState<number | null>(null);
  const [addLandFor, setAddLandFor] = useState<CompanyUnitRow | null>(null);
  const [isAddUnitOpen, setAddUnitOpen] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(null);

  // The search goes to the server after a short pause, so typing does not send a request per key.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const list = useCompanyUnits(debouncedQuery);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  const removeLand = useRemoveLandFromCompany();

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageRows = pageRowsOf(list, page);
  const selected = list.rows.find((row) => row.id === selectedId) ?? null;
  const editingCompany = list.rows.find((row) => row.id === editingCompanyId) ?? null;
  const editingUnit = selected?.units.find((unit) => unit.id === editingLandId) ?? null;

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Add / transfer an industrial unit: pick an existing company or create a new one, then link a land. */}
      <Button
        className="w-full self-end rounded-full px-6 text-[14px] sm:w-[203px]"
        variant="primary"
        onPress={() => setAddUnitOpen(true)}
      >
        {unitPageLabels.addOrTransfer}
      </Button>

      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h1 className="flex items-center gap-2 text-body font-medium text-(--dash-ink)">
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--dash-eyebrow)" />
              {unitPageLabels.title}
            </h1>

            <SearchField
              className="w-full sm:w-[300px] 2xl:w-[340px]"
              isCompactText
              isSoft
              placeholder={unitPageLabels.search}
              value={query}
              onChange={(value) => {
                setQuery(value);
                setPage(1);
              }}
            />
          </div>

          {list.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت واحدها...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت واحدهای صنعتی انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {unitPageLabels.empty}
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <CompanyUnitsTable
                  rows={pageRows}
                  onEdit={(row) => setEditingCompanyId(row.id)}
                  onManageLand={(row) => setSelectedId(row.id)}
                />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((row) => (
                  <CompanyUnitCard
                    key={row.id}
                    row={row}
                    onEdit={(item) => setEditingCompanyId(item.id)}
                    onManageLand={(item) => setSelectedId(item.id)}
                  />
                ))}

                {feed.hasMore && (
                  <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
                )}
              </div>
            </>
          )}

          <div className="hidden px-2 lg:block">
            <SimplePagination {...pager} />
          </div>
        </div>
      </section>

      <CompanyUnitDetailDialog
        row={selected}
        onAddLand={setAddLandFor}
        onEditLand={(unit) => setEditingLandId(unit.id)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelectedId(null);
        }}
        onRemoveLand={(unit) => {
          if (selected) setPendingRemoval({ company: selected, unit });
        }}
      />

      <AddCompanyUnitDialog
        isOpen={isAddUnitOpen}
        onOpenChange={setAddUnitOpen}
      />

      <AddLandDialog
        company={addLandFor}
        onOpenChange={(isOpen) => {
          if (!isOpen) setAddLandFor(null);
        }}
      />

      <EditLandDialog
        company={editingUnit ? selected : null}
        unit={editingUnit}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEditingLandId(null);
        }}
      />

      <EditCompanyDialog
        company={editingCompany}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEditingCompanyId(null);
        }}
      />

      <ConfirmModal
        confirmLabel={unitDialogLabels.removeLand}
        confirmVariant="danger"
        isOpen={pendingRemoval !== null}
        isPending={removeLand.isPending}
        message={`این زمین از شرکت ${pendingRemoval?.company.company ?? ""} جدا شود؟`}
        onConfirm={() => {
          if (!pendingRemoval) return;
          removeLand.mutate(
            { companyId: pendingRemoval.company.id, landId: pendingRemoval.unit.landId },
            { onSuccess: () => setPendingRemoval(null) },
          );
        }}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPendingRemoval(null);
        }}
      />
    </div>
  );
}
