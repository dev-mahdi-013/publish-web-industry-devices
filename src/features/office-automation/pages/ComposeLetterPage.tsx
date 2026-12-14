import { useLocation, useNavigate, useSearchParams } from "react-router";
import { BackToListButton } from "@/shared/components/BackToListButton";
import { ComposeLetterForm } from "../components/ComposeLetterForm";
import { useOfficeLetters } from "../hooks/useOfficeLetters";
import { letterTabs, type LetterTabId, type OfficeLetter } from "../data";

/**
 * The full page of «نامه جدید»; it also edits a saved draft.
 *
 * A new letter starts empty and reads no service. An edited draft reads its list page again, so the
 * form shows the server's copy of the draft. The tab and the page of the list stay in the address,
 * so the back button returns to the same page.
 */
export function ComposeLetterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const state = location.state as { letter?: OfficeLetter; listSearch?: string } | null;
  const stateLetter = state?.letter ?? null;

  // The tab and the page of the list stay in this page's own URL (`?tab=…&page=…`).
  const listParams = new URLSearchParams(params);
  listParams.delete("draft");
  const listSearch = listParams.toString() || state?.listSearch || "";
  // The correspondence copy opens this same page, so it returns to that list when it came from there.
  const listBase = location.pathname.startsWith("/office-correspondence")
    ? "/office-correspondence"
    : "/office-automation";
  const back = () => navigate({ pathname: listBase, search: listSearch });

  // A draft reads its list page again; a new letter sends no request.
  const tabParam = params.get("tab");
  const tab: LetterTabId = letterTabs.some((item) => item.id === tabParam) ? (tabParam as LetterTabId) : "draft";
  const pageParam = Math.floor(Number(params.get("page") ?? 1));
  const startPage = Number.isFinite(pageParam) && pageParam >= 1 ? pageParam : 1;
  const list = useOfficeLetters({
    tab,
    search: "",
    status: "all",
    priority: "all",
    sort: "newest",
    startPage,
    enabled: Boolean(stateLetter),
  });

  // The fresh row of the list keeps the draft's files in step with the server.
  const freshRow = stateLetter?.apiId ? list.rows.find((row) => row.apiId === stateLetter.apiId) : undefined;
  const letter = freshRow ?? stateLetter;

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-body font-bold text-(--dash-ink)">{letter ? "ویرایش نامه" : "نامه جدید"}</h1>
        <BackToListButton onClick={back} />
      </header>

      <div className="rounded-[26px] bg-[#F8F8F8] p-3 lg:p-5">
        <ComposeLetterForm letter={letter} onDone={back} />
      </div>
    </div>
  );
}
