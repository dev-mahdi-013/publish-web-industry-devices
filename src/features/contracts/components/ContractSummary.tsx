import { useNow } from "@/shared/hooks/useNow";
import { formatDuration, formatRemaining, type Contract } from "../data";
import { ContractBalance } from "./ContractBalance";
import { ContractChip } from "./ContractChip";

type ContractSummaryProps = {
  contract: Contract;
};

function SummaryField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex  flex-col items-start gap-2">
      <span className="text-xs text-(--dash-muted)">{label}</span>
      <div className="text-base font-medium text-(--dash-ink) min-[1200px]:text-lg">{children}</div>
    </div>
  );
}

function LimitField({ contract, now }: { contract: Contract; now: number }) {
  const left = formatRemaining(contract.limitEndsAt, now);
  return (
    <div className="flex flex-col items-start gap-2 min-[1200px]:items-end">
      <span className="text-xs text-(--dash-muted)">محدودیت</span>
      {left ? (
        <ContractChip tone="danger" className="border border-(--dash-danger-border)">
          {left}
        </ContractChip>
      ) : (
        <ContractChip tone="success">ندارد</ContractChip>
      )}
    </div>
  );
}

/** The contract header: code, area, balance and limit above the report tabs. */
export function ContractSummary({ contract }: ContractSummaryProps) {
  const now = useNow();
  const inDebt = Boolean(contract.debtSince && contract.debtSince < now);
  const debtSpan = inDebt ? now - (contract.debtSince ?? now) : 0;
  const debtAge = inDebt ? formatDuration(debtSpan) : "بدهی ندارید";
  const debtNote = inDebt
    ? contract.limitReason || "-------"
    : "بدهی ندارید";
  const branches = contract.branches ?? [];

  return (
    <section className="rounded-[20px] border border-(--dash-border) bg-white p-4 min-[1200px]:p-5">
      <div className="flex flex-col gap-0 min-[1200px]:flex-row min-[1200px]:items-start min-[1200px]:justify-between min-[1200px]:gap-5">
        {/* Fields, shares and debt age */}
        <div className="flex  flex-1 flex-col gap-4 min-[1200px]:gap-3">
          <div className="grid grid-cols-2 items-start gap-4 min-[1200px]:grid-cols-3 min-[1200px]:gap-5">
            <SummaryField label="کد تفصیلی">{contract.code}</SummaryField>
            <SummaryField label="متراژ زمین">{contract.area.toLocaleString("en-US")} متر</SummaryField>
            <div className="col-span-2 flex flex-col items-start gap-1 min-[1200px]:col-span-1">
              <span className="text-caption text-(--dash-muted)">موجودی</span>
              <ContractBalance amount={contract.balance} size="lg" align="start" />
            </div>
            {/* Below 1200px the limit sits right under the balance, with its reason. */}
            <div className="col-span-2 min-[1200px]:hidden">
              <LimitField contract={contract} now={now} />
              {debtNote && (
                <p className="mt-7 w-full rounded-xl bg-(--field-muted) px-4 py-3 text-xs leading-6 text-(--dash-muted)">
                  {debtNote}
                </p>
              )}
            </div>
          </div>

          {/* Same three columns as the row above so the debt age lines up under the balance. */}
          <div className="grid  gap-4 border-t-[3px] border-(--dash-border) pt-3 min-[1200px]:-mr-5 min-[1200px]:grid-cols-3 min-[1200px]:gap-5 min-[1200px]:pr-5">
            <div className="flex w-full  flex-col items-start gap-2 min-[1200px]:col-span-2 min-[1200px]:flex-row min-[1200px]:items-start min-[1200px]:gap-2">
              <span className="text-sm text-(--dash-muted) min-[1200px]:mt-3 min-[1200px]:ml-12 min-[1200px]:text-base">
                سایر انشعابات
              </span>
              {/* One row only: extra shares scroll horizontally instead of growing the card. */}
              <div className="flex w-full max-w-full  flex-1 flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden pb-1 pl-2 min-[1200px]:w-auto">
                {branches.map((share, index) => (
                  <span
                    key={`${share.size}-${index}`}
                    className="flex min-w-[35px] shrink-0 flex-col items-stretch overflow-hidden  text-micro leading-4"
                  >
                    <span
                      className="flex h-[18px] border border-b-[0px] border-(--dash-ink) items-center justify-center rounded-t-[10px] bg-(--dash-share-size-tint) px-2 pt-[6px] pb-1 text-foreground"
                      dir="ltr"
                    >
                      {share.size}
                    </span>
                    <span
                      className="flex justify-center border border-t rounded-b-[10px] border-(--dash-ink) bg-(--dash-share-tint) px-2 pt-[2px] text-(--dash-text)"
                      dir="ltr"
                    >
                      {share.volume}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-start gap-1 min-[1200px]:col-start-3">
              <span className="text-xs text-(--dash-muted)">زمان بدهکاری</span>
              <span className="text-base font-medium text-(--dash-danger-strong) min-[1200px]:text-lg">
                {debtAge}
              </span>
            </div>
          </div>
        </div>

        {/* Limit and the reason behind the debt */}
        <div className="flex flex-col items-start gap-3 min-[1200px]:w-[300px] min-[1200px]:shrink-0 min-[1200px]:items-end">
          <div className="hidden min-[1200px]:block">
            <LimitField contract={contract} now={now} />
          </div>
          {debtNote && (
            <p className="hidden w-full rounded-xl bg-(--field-muted) px-4 py-3 text-xs leading-6 text-(--dash-muted) min-[1200px]:block">
              {debtNote}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
