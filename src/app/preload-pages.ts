import { create } from "zustand";
import { pages } from "./pages";

type PageKey = keyof typeof pages;

/** The only two chunks the app ships with: the login screen and the dashboard. */
const BOOT_PAGES: PageKey[] = ["LoginPage", "DashboardPage"];

/**
 * Pages whose download has finished, successfully or not. A failed one counts as settled too, so a flaky
 * network can never trap the user behind the loading screen; the router simply retries it on navigation.
 */
const settled = new Set<PageKey>();

/** Bumped whenever the readiness of the pages may have changed, so components that read it re-render. */
const usePreloadStore = create<{ version: number }>(() => ({ version: 0 }));

function notifyChange() {
  usePreloadStore.setState((state) => ({ version: state.version + 1 }));
}

/**
 * Notifies once `remaining()` reaches zero. A timer can fire a hair before performance.now() / Date.now() agree that
 * the time is up, and a notification that arrives "too early" is lost for good, so it re-checks and waits again.
 */
function notifyWhenElapsed(remaining: () => number) {
  const wait = remaining();
  if (wait <= 0) {
    notifyChange();
    return;
  }
  window.setTimeout(() => notifyWhenElapsed(remaining), wait + 5);
}

async function download(keys: PageKey[]) {
  await Promise.all(
    keys.map(async (key) => {
      if (settled.has(key)) return;
      // import() caches the module, so a page that is already downloaded costs nothing here.
      await pages[key]().catch(() => {});
      settled.add(key);
      notifyChange();
    }),
  );
}

/** The boot loading screen stays at least this long after the page was opened, so it is always seen. */
const MIN_BOOT_LOADER_MS = 600;
/** Never wait longer than this for the fonts; a slow font must not hold the app back. */
const MAX_FONT_WAIT_MS = 3000;
const BOOT_FONTS = ["300 1em Peyda", "400 1em Peyda", "500 1em Peyda", "700 1em Peyda"];

let fontsSettled = false;
let bootDone = false;

function waitForFonts() {
  const finish = () => {
    if (fontsSettled) return;
    fontsSettled = true;
    notifyChange();
  };
  window.setTimeout(finish, MAX_FONT_WAIT_MS);
  if (!document.fonts) return finish();
  Promise.all(BOOT_FONTS.map((font) => document.fonts.load(font, "فارسی")))
    .catch(() => {})
    .finally(finish);
}

let started = false;

function startPagePreloading() {
  if (started) return;
  started = true;
  void download(BOOT_PAGES);
  waitForFonts();
  // performance.now() counts from the moment the page was opened, so a slow first load adds no extra wait.
  notifyWhenElapsed(() => MIN_BOOT_LOADER_MS - performance.now());
}

/**
 * True once the app is ready to be shown after the page was opened or refreshed: the minimum time has passed, the
 * fonts are in and the app's page chunks are downloaded. Once true it stays true.
 */
export function useAppBootReady() {
  usePreloadStore((state) => state.version);
  if (bootDone) return true;

  bootDone =
    performance.now() >= MIN_BOOT_LOADER_MS && fontsSettled && BOOT_PAGES.every((key) => settled.has(key));
  return bootDone;
}

// Starts itself on import, so it is wired up whenever this module is loaded (also after a hot reload in dev),
// and always before React renders anything that depends on it.
startPagePreloading();
