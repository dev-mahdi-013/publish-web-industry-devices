import { BellIcon } from "@solar-icons/react/linear/bell";
import { HamburgerMenuIcon } from "@solar-icons/react/linear/hamburger-menu";
import { Button } from "@heroui/react";
import { useUiStore } from "@/shared/stores/ui.store";
import { RoleSwitcher } from "./RoleSwitcher";

export function AppHeader() {
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);

  return (
    <header className="sticky top-0 z-20 bg-(--background) px-6 pt-5 pb-4 lg:px-10 lg:pt-8 lg:pb-6">
      {/* Same container as the page content, so the header lines up with it. */}
      <div className="mx-auto flex w-full max-w-[1240px] items-center gap-3 lg:gap-4">
        <Button
          isIconOnly
          aria-label="باز کردن منو"
          className="size-[42px] min-w-[42px] shrink-0 rounded-full bg-(--icon-button) text-black hover:bg-(--icon-button-hover) lg:hidden"
          variant="ghost"
          onPress={() => setMobileNavOpen(true)}
        >
          <HamburgerMenuIcon className="size-5" />
        </Button>

        <div className="min-w-0 flex-1 sm:max-w-[300px]">
          <RoleSwitcher />
        </div>

        <Button
          isIconOnly
          aria-label="اعلان‌ها"
          className="ms-auto size-[46px] min-w-[46px] shrink-0 rounded-full bg-(--icon-button) text-foreground shadow-none hover:bg-(--icon-button-hover)"
          variant="ghost"
        >
          <BellIcon className="size-6" strokeWidth={1.8} />
        </Button>
      </div>
    </header>
  );
}
