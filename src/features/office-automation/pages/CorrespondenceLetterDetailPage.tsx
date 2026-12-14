import { useLocation, useNavigate, useParams } from "react-router";
import { Spinner } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { BackToListButton } from "@/shared/components/BackToListButton";
import {
  CorrespondenceLetterDetailContent,
  type LetterData,
} from "../components/CorrespondenceLetterDetailContent";
import { useLetterInfo } from "../hooks/useOfficeLetters";

/** The full page of one letter, opened from the correspondence list. */
export function CorrespondenceLetterDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // The list passes the row in the route state, so the page shows it while the full record loads.
  const routeState = location.state as { letter?: LetterData; listSearch?: string } | null;
  const stateLetter = routeState?.letter;
  // The tab and the page of the list the letter came from, so Back lands on the same spot.
  const listSearch = routeState?.listSearch ?? "";
  // Back always returns to the correspondence list.
  const listBase = "/office-correspondence";
  const fallback =
    stateLetter && String(stateLetter.apiId ?? stateLetter.id) === id ? stateLetter : undefined;
  // A letter created in this session has no API id yet, so its local record is enough.
  const { letter: loaded, isLoading, isError, error } = useLetterInfo(
    id,
    fallback,
    !fallback || Boolean(fallback.apiId),
  );
  const letter = loaded as LetterData | undefined;

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-body font-bold text-(--dash-ink)">جزئیات نامه</h1>
        <BackToListButton onClick={() => navigate({ pathname: listBase, search: listSearch })} />
      </header>
        

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
          <Spinner size="sm" />
          در حال دریافت نامه...
        </div>
      ) : isError ? (
        <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
          {getErrorMessage(error, "دریافت نامه انجام نشد")}
        </p>
      ) : letter ? (
        <div className="rounded-[26px]  bg-[#F8F8F8]">
          <div className="p-3 lg:p-5 w-full">
             <CorrespondenceLetterDetailContent
               key={letter.apiId ?? letter.id}
               letter={letter}
             />
          </div>
        </div>
      ) : (
        <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
          این نامه پیدا نشد.
        </p>
      )}
    </div>
  );
}