import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { Button, CloseButton, Popover } from "@heroui/react";
import { useRef, useState } from "react";
import { OpaqueBackdrop } from "@/shared/components/OpaqueBackdrop";
import type { Agent } from "../data";

type DismissAgentButtonProps = {
  agent: Agent;
  onConfirm: () => void | Promise<unknown>;
};

/** Delete trigger with the same confirm popover the officers table uses. */
export function DismissAgentButton({ agent, onConfirm }: DismissAgentButtonProps) {
  const [isOpen, setOpen] = useState(false);
  const [isPending, setPending] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const confirm = async () => {
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      // The mutation's onError already surfaces the backend message; keep the popover open.
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <OpaqueBackdrop isOpen={isOpen} />
      <Popover isOpen={isOpen} onOpenChange={setOpen}>
        <Button
          ref={triggerRef}
          aria-expanded={isOpen}
          aria-label={`حذف ${agent.name}`}
          className={`h-8 min-w-[72px] gap-1.5 rounded-full px-4 text-note ${isPending || !agent.isActive ? "opacity-50" : ""}`}
          size="sm"
          variant="danger"
          isDisabled={isPending || !agent.isActive}
          onPress={() => setOpen(!isOpen)}
        >
          <TrashBinTrashIcon className="size-4" />
          حذف
        </Button>
        <Popover.Content
          className="w-[256px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl! bg-white shadow-(--box-shadow)"
          offset={8}
          placement="bottom end"
          shouldFlip
          triggerRef={triggerRef}
        >
          <Popover.Dialog className="relative py-4 ps-4 pe-2 outline-none">
            <CloseButton
              className="absolute start-auto end-3 top-3"
              onPress={() => setOpen(false)}
            />
            <p className="text-sm">آیا حذف {agent.name} را تأیید می‌کنید؟</p>
            <div className="flex justify-start gap-2 pt-6">
              <Button
                className="rounded-full px-4"
                size="sm"
                isDisabled={isPending}
                onPress={confirm}
              >
                حذف
              </Button>
              <Button
                className="rounded-full px-4"
                size="sm"
                variant="secondary"
                onPress={() => setOpen(false)}
              >
                لغو
              </Button>
            </div>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </>
  );
}
