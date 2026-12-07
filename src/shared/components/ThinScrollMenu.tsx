import { useEffect, useRef, useState, type ComponentProps, type PointerEvent, type RefObject } from "react";
import { Dropdown } from "@heroui/react";
import { cn } from "@/lib/cn";

type Thumb = { top: number; height: number; visible: boolean };

const hiddenThumb: Thumb = { top: 0, height: 0, visible: false };

/** Tracks the thumb position of a scrollable element, kept in sync with scroll and resize. */
function useThumb(ref: RefObject<HTMLElement | null>): Thumb {
  const [thumb, setThumb] = useState<Thumb>(hiddenThumb);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const { scrollTop, scrollHeight, clientHeight } = element;
      if (scrollHeight <= clientHeight) {
        setThumb(hiddenThumb);
        return;
      }
      const height = Math.max(24, (clientHeight * clientHeight) / scrollHeight);
      const top = (scrollTop / (scrollHeight - clientHeight)) * (clientHeight - height);
      setThumb({ top, height, visible: true });
    };

    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [ref]);

  return thumb;
}

type ThinScrollMenuProps = ComponentProps<typeof Dropdown.Menu>;

/**
 * A dropdown menu with its native scrollbar hidden and a thin custom thumb drawn
 * in its place. The thumb can be dragged; the wheel and touch still scroll the list.
 */
export function ThinScrollMenu({ className, ...props }: ThinScrollMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const thumb = useThumb(menuRef);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    const element = menuRef.current;
    if (!element) return;
    event.preventDefault();

    const startY = event.clientY;
    const startScrollTop = element.scrollTop;
    // Pixels of list scroll per pixel the thumb moves.
    const ratio = (element.scrollHeight - element.clientHeight) / (element.clientHeight - thumb.height);

    const onMove = (move: globalThis.PointerEvent) => {
      element.scrollTop = startScrollTop + (move.clientY - startY) * ratio;
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div className="relative">
      <Dropdown.Menu {...props} ref={menuRef} className={cn(className, "scrollbar-none")} />
      {thumb.visible && (
        <div
          aria-hidden
          className="absolute end-0.5 w-[3px] cursor-grab touch-none rounded-full bg-black/25 hover:bg-black/40"
          style={{ top: thumb.top, height: thumb.height }}
          onPointerDown={startDrag}
        />
      )}
    </div>
  );
}
