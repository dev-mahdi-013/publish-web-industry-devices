import { useRef, useState } from "react";
import { Button, Popover } from "@heroui/react";
import { CloseIcon } from "@solar-icons/react/linear/close";
import { getErrorMessage } from "@/lib/http";
import { OpaqueBackdrop } from "@/shared/components/OpaqueBackdrop";
import { FormTextField } from "@/shared/components/FormTextField";
import { SelectField } from "@/shared/components/SelectField";
import { RAW_MATERIAL_TYPES, rawMaterialTypeLabel, type RawMaterial } from "../data";
import { useAddRawMaterial, useRawMaterials, useRemoveRawMaterial } from "../hooks/useSafetyStatus";

const TYPE_OPTIONS = RAW_MATERIAL_TYPES.map((item) => ({
  value: String(item.value),
  label: item.label,
}));

function PlusMark() {
  return (
    <svg
      aria-hidden
      fill="none"
      style={{ width: 10, height: 10, flexShrink: 0, margin: 0 }}
      viewBox="0 0 14 14"
    >
      <path d="M7 1.5v11M1.5 7h11" stroke="currentColor" strokeLinecap="round" strokeWidth="2.6" />
    </svg>
  );
}

// Same height (36px), pill radius and muted fill as the design inputs.
const materialInputClassName = "h-9 rounded-full bg-(--field-muted) text-xs shadow-none";

/** One raw material with the same remove popover as the land cards in «مدیریت زمین». */
function MaterialItem({
  material,
  isRemoving,
  onRemove,
}: {
  material: RawMaterial;
  isRemoving: boolean;
  onRemove: (itemId: string) => Promise<void>;
}) {
  const [isConfirmOpen, setConfirmOpen] = useState(false);
  const removeTriggerRef = useRef<HTMLButtonElement>(null);

  const confirmRemove = async () => {
    if (!material.id) return;
    try {
      await onRemove(material.id);
      setConfirmOpen(false);
    } catch {
      // The mutation error already surfaces the backend message; keep the popover open.
    }
  };

  return (
    <div className="flex items-start gap-2" dir="rtl">
      <OpaqueBackdrop isOpen={isConfirmOpen} />
      <Popover isOpen={isConfirmOpen} onOpenChange={setConfirmOpen}>
        <button
          ref={removeTriggerRef}
          aria-expanded={isConfirmOpen}
          aria-label={`حذف ${rawMaterialTypeLabel(material.itemType)}`}
          className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-(--dash-danger) text-white disabled:opacity-50"
          disabled={isRemoving}
          type="button"
          onClick={() => setConfirmOpen(!isConfirmOpen)}
        >
          <CloseIcon className="size-3.5" color="#ffffff" />
        </button>
        <Popover.Content
          className="w-[256px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl! bg-white shadow-(--box-shadow)"
          offset={8}
          placement="bottom end"
          shouldFlip
          triggerRef={removeTriggerRef}
        >
          <Popover.Dialog className="relative py-4 ps-4 pe-2 outline-none" dir="rtl">
            <p className="text-sm">آیا حذف {rawMaterialTypeLabel(material.itemType)} را تأیید می‌کنید؟</p>
            <div className="flex justify-end gap-2 pt-6">
              <Button
                className="rounded-full px-4"
                isDisabled={isRemoving}
                isPending={isRemoving}
                size="sm"
                variant="danger"
                onPress={() => void confirmRemove()}
              >
                حذف
              </Button>
              <Button
                className="rounded-full px-4"
                isDisabled={isRemoving}
                size="sm"
                variant="secondary"
                onPress={() => setConfirmOpen(false)}
              >
                لغو
              </Button>
            </div>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
      <div className="flex min-w-0 flex-col items-start">
        <span className="text-sm leading-5 font-bold text-(--dash-ink) mb-1">
          {rawMaterialTypeLabel(material.itemType)}
        </span>
        {material.description.trim() !== "" && (
          <span className="max-w-[140px] text-xs leading-5 text-(--dash-muted)">
            {material.description}
          </span>
        )}
      </div>
    </div>
  );
}

/** «مواد اولیه»: the raw materials card above the safety details of the safety agent page. */
export function SafetyAgentMaterialsSection({
  companyId,
  landId,
}: {
  companyId?: string;
  landId?: string;
}) {
  const cid = companyId ?? "";
  const lid = landId ?? "";
  const [itemType, setItemType] = useState("");
  const [description, setDescription] = useState("");

  const materials = useRawMaterials(cid, lid);
  const addMaterial = useAddRawMaterial(cid, lid);
  const removeMaterial = useRemoveRawMaterial(cid, lid);

  const add = async () => {
    if (itemType === "") return;
    try {
      await addMaterial.mutateAsync({
        itemType: Number(itemType),
        description: description.trim(),
      });
      setItemType("");
      setDescription("");
    } catch {
      // The mutation shows the error toast.
    }
  };

  const remove = async (itemId: string) => {
    if (!itemId) return;
    await removeMaterial.mutateAsync(itemId);
  };

  return (
    <div className="flex shrink-0 flex-col gap-2.5">
      <span className="flex items-center gap-2 text-sm leading-none font-medium text-(--dash-eyebrow)">
        <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
        مواد اولیه
      </span>

      <div className="rounded-[22px] bg-white px-4 py-6 md:px-7">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-25">
          {/* Start of the row (right in RTL): the add button, then the two inputs. */}
          <div className="flex items-start gap-3">
            <Button
              aria-label="افزودن ماده اولیه"
              className="mt-1.5 flex size-6 items-center justify-center rounded-full bg-(--dash-action) p-0 text-white"
              isDisabled={cid === "" || lid === "" || itemType === "" || addMaterial.isPending}
              type="button"
              onPress={() => void add()}
            >
              <PlusMark />
            </Button>

            <div className="flex w-[200px] flex-col gap-2 sm:w-[230px]">
              <SelectField
                label="نوع مواد"
                options={TYPE_OPTIONS}
                triggerClassName={`${materialInputClassName} !h-9 !rounded-full !text-xs`}
                value={itemType}
                onChange={setItemType}
              />
              <FormTextField
                className="!h-9 !rounded-full !text-xs"
                hideLabel
                label="توضیحات"
                placeholder="توضیحات"
                value={description}
                onChange={setDescription}
              />
            </div>
          </div>

          {/* The raw materials of the company/land: two per row, the next one goes to the next row. */}
          <div className="grid min-h-10 flex-1 grid-cols-2 content-start gap-4">
            {materials.isLoading ? (
              <span className="text-xs text-(--dash-muted)">در حال دریافت مواد اولیه...</span>
            ) : materials.isError ? (
              <span className="text-xs text-(--dash-muted)">
                {getErrorMessage(materials.error, "دریافت مواد اولیه انجام نشد")}
              </span>
            ) : materials.materials.length === 0 ? (
              <span className="text-xs text-(--dash-muted)">ماده اولیه‌ای ثبت نشده است</span>
            ) : (
              materials.materials.map((material) => (
                <MaterialItem
                  key={material.id || `${material.itemType}-${material.description}`}
                  isRemoving={removeMaterial.isPending}
                  material={material}
                  onRemove={remove}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
