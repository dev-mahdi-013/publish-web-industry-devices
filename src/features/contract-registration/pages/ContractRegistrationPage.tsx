import { Button, toast } from "@heroui/react";
import { useEffect, useState } from "react";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SectionHeading } from "@/shared/components/SectionHeading";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useServerFeed, useServerPager, pageRowsOf } from "@/shared/hooks/useServerPagination";
import { sanitizeDecimalInput } from "@/shared/hooks/useNumberField";
import { ContractRegistrationForm } from "../components/ContractRegistrationForm";
import { ContractsTable } from "../components/ContractsTable";
import { TownList } from "../components/TownList";
import { EMPTY_CONTRACT_FORM, type ContractForm } from "../data";
import { useAddLand, useEditLand, useLands, useTowns } from "../hooks/useLands";

/** ثبت قرارداد: the town list and the contracts table beside the registration form. */
export function ContractRegistrationPage() {
  const [form, setForm] = useState<ContractForm>(EMPTY_CONTRACT_FORM);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCode, setDraftCode] = useState("");
  const [draftArea, setDraftArea] = useState("");

  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const session = useSessionStore((state) => state.session);
  const { towns } = useTowns();
  const list = useLands(form.townId);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  const addLand = useAddLand();
  const editLand = useEditLand();

  const rows = pageRowsOf(list, page);

  // The radio list opens on the town of the active role (or the first town of the province).
  useEffect(() => {
    if (towns.length === 0) return;
    if (towns.some((town) => town.id === form.townId)) return;
    const role = session?.user.roles.find((item) => item.id === activeRoleId);
    const roleTownId = (role as { townId?: string } | undefined)?.townId;
    const preferred = towns.find((town) => town.id === roleTownId) ?? towns[0];
    if (!preferred) return;
    setForm((current) => ({ ...current, townId: preferred.id }));
  }, [towns, form.townId, session, activeRoleId]);

  const updateField = (field: keyof ContractForm, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  const selectRow = (id: string) => {
    setSelectedId(id);
    if (editingId === id) return;
    const row = list.rows.find((item) => item.id === id);
    if (!row) return;
    setDraftCode(row.code);
    setDraftArea(String(row.area));
    setEditingId(row.id);
  };

  const selectTown = (townId: string) => {
    setEditingId(null);
    setDraftArea("");
    setSelectedId(null);
    setPage(1);
    updateField("townId", townId);
  };

  // «ویرایش» starts editing the selected row's code; pressing it again saves the new code.
  const handleEdit = () => {
    if (editLand.isPending) return;
    if (editingId) {
      const code = draftCode.trim();
      const area = sanitizeDecimalInput(draftArea);
      if (!code) {
        setEditingId(null);
        return;
      }
      if (!/^\d{8}$/.test(code)) {
        toast.danger("کد تفصیلی باید ۸ رقم باشد");
        return;
      }
      if (!area) {
        toast.danger("متراژ را وارد کنید");
        return;
      }
      if (!/^\d+(\.\d*)?$/.test(area)) {
        toast.danger("متراژ باید فقط عدد باشد");
        return;
      }
      const row = list.rows.find((item) => item.id === editingId);
      if (row) {
        editLand.mutate(
          {
            landId: row.id,
            input: { codeId: code, meterage: Number(area), location: row.location ?? [] },
          },
          {
            onSuccess: () => {
              setEditingId(null);
              setDraftArea("");
            },
          },
        );
      }
      return;
    }
    const selected = list.rows.find((row) => row.id === selectedId);
    if (!selected) return;
    setDraftCode(selected.code);
    setDraftArea(String(selected.area));
    setEditingId(selected.id);
  };

  const handleSubmit = () => {
    if (addLand.isPending || !form.townId) return;
    addLand.mutate(
      {
        townId: form.townId,
        input: {
          codeId: form.detailCode.trim(),
          meterage: Number(form.area),
          location: [0, 0],
        },
      },
      {
        onSuccess: () =>
          setForm((current) => ({ ...EMPTY_CONTRACT_FORM, townId: current.townId })),
      },
    );
  };

  const selectedTownName = towns.find((town) => town.id === form.townId)?.name ?? "";

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="p-0">
        {/* Right: town list · middle: contracts table (one wrapper) · left: registration form. */}
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="grid gap-4 rounded-[26px] bg-(--dash-panel-surface) p-4 xl:col-span-2 xl:grid-cols-2 xl:p-6">
            {/* Title row across both columns: title on the right, «ویرایش» on the left. */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1 xl:col-span-2">
              <SectionHeading className="text-(--dash-ink)">لیست قرارداد ها</SectionHeading>
              <Button
                className="h-8 shrink-0 rounded-full bg-(--dash-action) px-5 text-note text-white"
                isDisabled={(!editingId && !selectedId) || editLand.isPending}
                isPending={editLand.isPending}
                size="sm"
                onPress={handleEdit}
              >
                {editingId ? "ذخیره" : "ویرایش"}
              </Button>
            </div>

            {/* Right column: town list, styled like the contracts table. */}
            <div className="flex min-w-0 flex-col gap-3">
              <TownList towns={towns} value={form.townId} onChange={selectTown} />
              {/* Same height as the pager under the contracts table, so both tables end on one line. */}
              <div aria-hidden className="hidden h-8 shrink-0 px-2 xl:block" />
            </div>

            {/* Left column: contracts table with the pager under it. */}
            <div className="flex min-w-0 flex-col gap-3">
              <ContractsTable
                draftArea={draftArea}
                draftCode={draftCode}
                editingId={editingId}
                emptyMessage={form.townId ? "قراردادی ثبت نشده است" : undefined}
                isLoading={list.isLoading}
                mobileFooter={
                  feed.hasMore ? (
                    <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
                  ) : null
                }
                mobileRows={list.rows}
                rows={rows}
                selectedId={selectedId}
                onDraftAreaChange={setDraftArea}
                onDraftChange={setDraftCode}
                onSelect={selectRow}
              />
              <div className="hidden px-2 lg:block">
                <SimplePagination {...pager} />
              </div>
            </div>
          </div>

          <ContractRegistrationForm
            form={form}
            isSubmitting={addLand.isPending}
            townName={selectedTownName}
            onChange={updateField}
            onSubmit={handleSubmit}
          />
        </div>

      </section>
    </div>
  );
}
