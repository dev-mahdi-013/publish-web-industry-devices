import { Button, Checkbox, Modal, ScrollShadow, Spinner } from "@heroui/react";
import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/cn";
import { FormTextField } from "@/shared/components/FormTextField";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import type { TechnicalLandOption } from "../api/technical-water-sewage.api";
import { useTechnicalLandOptions } from "../hooks/useTechnicalWaterSewage";
import { useAddTechnicalWaste } from "../hooks/useTechnicalWaste";

function FieldLabel({ children }: { children: string }) {
  return (
    <h3 className="flex items-center gap-1 text-sm font-medium text-(--dash-ink)">
      <span className="size-[7px] rounded-full bg-(--dash-section-dot)" />
      {children}
    </h3>
  );
}

export function TechnicalWasteAddDialog({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [selectedLand, setSelectedLand] = useState<TechnicalLandOption | null>(null);
  const [garbageCount, setGarbageCount] = useState("");
  const [wasteCount, setWasteCount] = useState("");

  const trimmedSearch = search.trim();
  const delayedSearch = useDebouncedValue(trimmedSearch);
  const debouncedSearch = trimmedSearch === "" ? "" : delayedSearch;
  const landOptions = useTechnicalLandOptions(debouncedSearch, isOpen);
  const searchResults = trimmedSearch.length >= 3 ? (landOptions.data ?? []) : [];
  const addWaste = useAddTechnicalWaste();

  useEffect(() => {
    if (!isOpen) return;
    setSearch("");
    setSelectedLand(null);
    setGarbageCount("");
    setWasteCount("");
  }, [isOpen]);

  const hasCount = Number(garbageCount || 0) > 0 || Number(wasteCount || 0) > 0;
  const canSubmit = selectedLand !== null && hasCount && !addWaste.isPending;

  const close = () => {
    onOpenChange(false);
  };

  const submit = () => {
    if (!canSubmit) return;
    addWaste.mutate(
      {
        landId: selectedLand.id,
        garbageCount: Number(garbageCount || 0),
        wasteCount: Number(wasteCount || 0),
      },
      { onSuccess: close },
    );
  };

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="افزودن زباله و نخاله"
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[466px] overflow-y-auto rounded-[24px] bg-white p-4 min-[640px]:w-[calc(100vw-2rem)] min-[640px]:rounded-[28px] min-[640px]:p-6"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-5 top-5" />
          <Modal.Header>
            <Modal.Heading className="text-[20px] font-bold text-(--dash-ink)">
              افزودن زباله و نخاله
            </Modal.Heading>
          </Modal.Header>

          <Modal.Body className="mt-7 flex flex-col gap-5 p-0 ps-[2px] pe-[2px]">
            <div className="flex flex-col gap-2">
              <FieldLabel>جستجوی واحد صنعتی</FieldLabel>
              <FormTextField
                key="search-query"
                autoFocus
                autoComplete="off"
                className=" text-start [direction:auto] focus:bg-(--field-muted)!"
                hideLabel
                label="جستجوی واحد صنعتی"
                placeholder="جستجوی واحد صنعتی"
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  setSelectedLand(null);
                }}
              />
              {trimmedSearch.length > 0 && trimmedSearch.length < 3 ? (
                <p className="text-caption text-(--dash-muted)">
                  حداقل ۳ حرف از نام واحد صنعتی را وارد کنید
                </p>
              ) : trimmedSearch.length >= 3 && landOptions.isFetching ? (
                <div className="flex items-center justify-center gap-2 py-2 text-caption text-(--dash-muted)">
                  <Spinner size="sm" />
                  در حال جستجو...
                </div>
              ) : searchResults.length > 0 ? (
                <ScrollShadow orientation="horizontal" className="w-full" size={40}>
                  <div className="flex w-max flex-nowrap items-stretch gap-3">
                    {searchResults.map((land) => {
                      const isSelected = selectedLand?.id === land.id;
                      return (
                        <Checkbox
                          key={land.id}
                          aria-label={land.owner}
                          className={cn(
                            "group w-[173px] shrink-0 cursor-pointer rounded-[16px] border px-3 pt-2.5 pb-1.5 text-start transition-colors",
                            isSelected
                              ? "border-(--dash-action) bg-(--field-muted)"
                              : "border-transparent bg-(--field-muted) hover:bg-(--dash-track)",
                          )}
                          isSelected={isSelected}
                          slot={null}
                          onChange={() => setSelectedLand(isSelected ? null : land)}
                        >
                          <Checkbox.Content className="flex w-full min-w-0 flex-row items-center justify-between gap-4 overflow-hidden">
                            <Checkbox.Control className="size-6 shrink-0 rounded-[7px]">
                              <Checkbox.Indicator />
                            </Checkbox.Control>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
                              <span
                                className="w-full truncate text-start text-[11px] font-medium text-foreground"
                                title={land.owner}
                              >
                                {land.owner}
                              </span>
                              <span
                                className="w-full truncate text-right text-[11px] tabular-nums text-foreground"
                                dir="ltr"
                              >
                                {land.code}
                              </span>
                            </span>
                          </Checkbox.Content>
                        </Checkbox>
                      );
                    })}
                  </div>
                </ScrollShadow>
              ) : landOptions.isError ? (
                <p className="text-caption text-(--dash-danger)">
                  {getErrorMessage(landOptions.error, "دریافت واحدهای صنعتی انجام نشد")}
                </p>
              ) : trimmedSearch.length >= 3 && landOptions.isSuccess ? (
                <p className="text-caption text-(--dash-muted)">واحدی با این نام پیدا نشد</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <FieldLabel>تعداد سبد زباله</FieldLabel>
              <FormTextField
                hideLabel
                inputMode="numeric"
                label="تعداد سبد زباله"
                pattern="[0-9]*"
                placeholder="تعداد سبد زباله را وارد کنید"
                value={garbageCount}
                className="h-9! rounded-[10px]!"
                onChange={(value) => setGarbageCount(value.replace(/[^0-9]/g, ""))}
              />
            </div>

            <div className="flex flex-col gap-2 pb-2">
              <FieldLabel>تعداد سبد نخاله</FieldLabel>
              <FormTextField
                hideLabel
                inputMode="numeric"
                label="تعداد سبد نخاله"
                pattern="[0-9]*"
                placeholder="تعداد سبد نخاله را وارد کنید"
                value={wasteCount}
                className="h-9! rounded-[10px]!"
                onChange={(value) => setWasteCount(value.replace(/[^0-9]/g, ""))}
              />
            </div>
          </Modal.Body>

          <Modal.Footer className="mt-6 flex items-center justify-start gap-3">
            <div className="flex w-full items-center gap-2 min-[640px]:w-auto">
              <Button
                className="flex-1 px-6 min-[640px]:flex-none"
                isDisabled={!canSubmit}
                type="button"
                onPress={submit}
              >
                {addWaste.isPending ? "در حال ثبت..." : "تایید"}
              </Button>
              <Button
                className="flex-1 px-6 min-[640px]:flex-none"
                type="button"
                variant="secondary"
                onPress={close}
              >
                لغو
              </Button>
            </div>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
