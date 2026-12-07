import { cn } from "@/lib/cn";

export type PlateValue = {
  /** The two digits on the far left of an Iranian plate. */
  first: string;
  /** The plate letter, e.g. «الف». */
  letter: string;
  /** The three digits next to the letter. */
  second: string;
  /** The province code printed under «ایران». */
  region: string;
  /** The original plaque text when it is not an Iranian plate (foreign plate). */
  raw?: string;
};

const flagBars = ["bg-(--dash-success)", "bg-white", "bg-(--dash-danger)"];

/** The Iranian licence plate: a soft grey capsule holding a white plate with a flag column, the number and the province block. */
export function PlateBadge({
  plate,
  size = "sm",
}: {
  plate: PlateValue;
  size?: "sm" | "md";
}) {
  const isLarge = size === "md";

  if (plate.raw) {
    return (
      <span
        className="inline-flex items-center whitespace-nowrap rounded-[7px] border border-(--dash-plate-border) bg-white px-3 py-1 text-sm font-semibold tabular-nums text-(--dash-ink)"
        dir="ltr"
      >
        {plate.raw}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded-[22px] bg-(--dash-track) text-(--dash-ink)"
      dir="ltr"
    >
      <span
        className="flex h-[30px] items-stretch overflow-hidden rounded-[7px] border border-(--dash-plate-border) bg-white"
      >
        {/* Flag column: Iranian flag with «I.R. Iran» under it. */}
        <span
          className="flex w-[18px] flex-col items-center justify-center gap-[4px] overflow-hidden pt-[3px] rounded-l-[7px] border-r border-(--dash-plate-border) bg-(--dash-border)"
        >
          <span
            className="flex w-[7.33px] flex-col overflow-hidden rounded-[1px]"
          >
            {flagBars.map((bar) => (
              <span
                key={bar}
                className={cn("h-[2px] w-full", bar)}
              />
            ))}
          </span>
          <span
            className={cn(
              "text-center leading-[1.1] text-(--dash-ink)",
              isLarge ? "text-[6px]" : "text-[5px]",
            )}
          >
            I.R.
            <br />
            Iran
          </span>
        </span>

        {/* Main plate number. */}
        <span
          className={cn(
            "flex items-center gap-3.5 px-4 text-sm leading-none font-semibold tabular-nums",
          )}
        >
          <span>{plate.first}</span>
          <span>{plate.letter}</span>
          <span>{plate.second}</span>
        </span>

        {/* Province block: «ایران» above the code, separated by a thick grey rule. */}
        <span
          className={cn(
            "flex flex-col items-center justify-center border-l border-(--dash-plate-border)",
            isLarge ? "gap-1.5 px-5" : "gap-[2px] px-3",
          )}
        >
          <span
            className={cn(
              "leading-none font-bold text-(--dash-ink)",
              isLarge ? "text-[9px]" : "text-[7px]",
            )}
          >
            ایران
          </span>
          <span className="text-sm leading-none font-semibold">
            {plate.region}
          </span>
        </span>
      </span>
    </span>
  );
}
