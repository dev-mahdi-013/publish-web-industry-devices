import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * Height that fills the window from the element's top edge down to the bottom
 * of the screen, minus `bottomGap` (default 180px: page padding plus the pagination row below the table). Recomputed on resize and scroll, so a table
 * never runs past the screen and the page itself does not overflow.
 */
export function useFillHeight(ref: RefObject<HTMLElement | null>, bottomGap = 180): number | undefined {
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    const update = () => {
      const element = ref.current;
      if (!element) return;
      const top = element.getBoundingClientRect().top;
      setHeight(Math.max(160, Math.round(window.innerHeight - top - bottomGap)));
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, [ref, bottomGap]);

  return height;
}
