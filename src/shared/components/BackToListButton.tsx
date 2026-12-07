import backBtnUrl from "@/assets/images/icons/back-btn.svg";

type BackToListButtonProps = {
  onClick: () => void;
  label?: string;
};

export function BackToListButton({ onClick, label = "بازگشت به لیست" }: BackToListButtonProps) {
  return (
    <button
      className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#EBEBEC] px-5 text-sm font-medium text-(--dash-icon-strong) hover:bg-[#E0E0E2] transition-colors"
      type="button"
      onClick={onClick}
    >
      <img alt="" aria-hidden className="size-4" src={backBtnUrl} />
      {label}
    </button>
  );
}
