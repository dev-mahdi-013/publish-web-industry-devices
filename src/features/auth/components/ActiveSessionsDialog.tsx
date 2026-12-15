import { DevicesIcon } from "@solar-icons/react/linear/devices";
import {Modal, ScrollShadow, Skeleton} from "@heroui/react";
import { relativeTimeFromNow } from "@/lib/relative-time";
import { useUserSessions } from "../hooks/useUserSessions";

type ActiveSessionsDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/** Lists every active login and lets the user end the ones they do not recognise. */
export function ActiveSessionsDialog({ isOpen, onOpenChange }: ActiveSessionsDialogProps) {
  const { sessions, isLoading, isError, endingSessionId, endSession } = useUserSessions();

  return (
    <Modal.Backdrop isOpen={isOpen} variant="blur" onOpenChange={onOpenChange}>
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="نشست های فعال"
          className="relative h-[34rem] max-h-[calc(100dvh-2rem)] w-[370px] max-w-[calc(100vw-2rem)] rounded-[24px] p-5 shadow-(--box-shadow)"
        >
          <Modal.CloseTrigger className="start-auto end-auto right-4 top-4" />
          <Modal.Body className="flex flex-1 flex-col gap-5 p-0">
            <div className="flex flex-col items-center gap-3 px-2 pt-2 text-center">
              <DevicesIcon className="size-12 text-foreground" strokeWidth={1.6} />
              <h2 className="text-body font-bold text-foreground">نشست های فعال</h2>
              <p className="text-xs leading-6 text-muted">
                لیست تمام ورود های شما به سامانه
                <br />
                اگر ورود مشکوکی مشاهده میکنید آن را پایان دهید
              </p>
            </div>

            {isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-[100px] rounded-2xl" />
                <Skeleton className="h-[100px] rounded-2xl" />
              </div>
            ) : isError ? (
              <p className="rounded-2xl bg-(--panel) px-4 py-6 text-center text-xs text-muted">
                دریافت لیست نشست ها ممکن نشد.
              </p>
            ) : sessions.length === 0 ? (
              <p className="rounded-2xl bg-(--panel) text-center text-xs text-muted">نشست فعالی یافت نشد.</p>
            ) : (
                <ScrollShadow className="w-full px-0.5 py-0.5" size={40}>
                  <ul dir="ltr" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
                    {sessions.map((session) => (
                        <li key={session.id} className="flex shrink-0 flex-col overflow-hidden rounded-2xl bg-(--panel)">
                          <div className="relative flex flex-1 items-center justify-between gap-3 px-3 py-3">
                            <div className="min-w-0">
                              <p className="truncate text-base text-foreground">{session.deviceName}</p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 whitespace-nowrap text-xs text-muted">
                                {session.ip ? <span dir="ltr">{session.ip}</span> : null}
                                {session.ip && session.lastActiveAt ? (
                                    <span aria-hidden className="size-1 shrink-0 rounded-full bg-current" />
                                ) : null}
                                {session.isCurrent ? <span>دستگاه فعلی</span> :
                                    session.lastActiveAt ? <span dir="rtl">{relativeTimeFromNow(session.lastActiveAt)}</span> : null
                                }
                                {!session.isCurrent ? (
                                    <span aria-hidden className="size-1 shrink-0 rounded-full bg-current" />
                                ) : null}
                                {session.panel && !session.isCurrent ? <span>{session.panel}</span> : null}
                              </p>
                            </div>
                            {
                              session.isCurrent ? (
                                  <span className="relative flex h-2.5 w-2.5">
                                    <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping"></span>
                                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500"></span>
                                  </span>
                              ) : null
                            }
                          </div>

                          {session.isCurrent ? null : (
                              <button
                                  className="w-full  cursor-pointer bg-(--status-canceled-bg) px-4 py-2 text-right text-sm leading-5 text-(--status-canceled) transition-opacity hover:opacity-80 disabled:cursor-default disabled:opacity-50"
                                  disabled={endingSessionId === session.id}
                                  type="button"
                                  onClick={() => endSession(session.id)}
                              >
                                پایان دادن به نشست
                              </button>
                          )}
                        </li>
                    ))}
                  </ul>
                </ScrollShadow>
            )}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
