import { Modal } from "@heroui/react";
import type { TechnicalLandRow } from "../api/technical-lands.api";
import { BranchSizeChip } from "./TechnicalLandsTable";

type TechnicalLandDetailDialogProps = {
  land: TechnicalLandRow | null;
  onOpenChange: (isOpen: boolean) => void;
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-(--dash-border) py-2.5 last:border-b-0">
      <span className="shrink-0 text-caption text-(--dash-muted)">{label}</span>
      <span className="min-w-0 truncate text-label text-foreground">{value}</span>
    </div>
  );
}

export function TechnicalLandDetailDialog({ land, onOpenChange }: TechnicalLandDetailDialogProps) {
  return (
    <Modal.Backdrop
      isOpen={land !== null}
      variant="blur"
      onOpenChange={(open) => (open ? undefined : onOpenChange(false))}
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="w-full max-w-[calc(100vw-2rem)] rounded-[28px] p-6 sm:max-w-[440px]">
          <Modal.CloseTrigger className="start-auto end-5 top-5" />
          <Modal.Header>
            <Modal.Heading className="text-lg font-bold">جزئیات واحد صنعتی</Modal.Heading>
          </Modal.Header>

          <Modal.Body className="mt-3 flex flex-col gap-1 py-2">
            <Field label="کد تفصیلی" value={land?.code ?? "——"} />
            <Field label="سایز" value={land?.meterage ?? "——"} />
            <Field label="مالک" value={land?.owner ?? "——"} />
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="shrink-0 text-caption text-(--dash-muted)">سایزهای انشعاب</span>
              <span className="flex flex-wrap items-center justify-end gap-1.5">
                {land && land.branches.length > 0 ? (
                  land.branches.map((branch) => (
                    <BranchSizeChip key={branch.id} size={branch.size} usage={branch.usage} />
                  ))
                ) : (
                  <span className="text-label text-foreground">——</span>
                )}
              </span>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
