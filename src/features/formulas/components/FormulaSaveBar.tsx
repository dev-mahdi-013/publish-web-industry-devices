import { Button } from "@heroui/react";

export function FormulaSaveBar({
  readOnly,
  status,
  ready,
  saving,
  onSave,
}: {
  readOnly: boolean;
  status: string;
  ready: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  if (readOnly) return null;

  return (
    <div className="flex items-center justify-end gap-3 text-xs">
      <span role="status" className="text-(--dash-muted)">
        {status}
      </span>
      <Button
        className="h-auto rounded-[10px] bg-[#1688E8] px-5 py-2.5 text-xs font-medium text-white shadow-sm hover:bg-[#0877D4]"
        isDisabled={!ready || saving}
        onPress={onSave}
      >
        {saving ? "در حال ذخیره…" : "ذخیره فرمول‌ها"}
      </Button>
    </div>
  );
}
