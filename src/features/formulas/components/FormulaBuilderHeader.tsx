export function FormulaBuilderHeader({ title }: { title: string }) {
  return (
    <header className="flex flex-col gap-3">
      <p className="mb-2 text-[10px] text-(--dash-muted)">امور مالی / {title}</p>
      <div className="flex flex-col gap-1">
        <h1 className="mt-4 text-lg font-bold text-[#292638]">فرمول‌ساز</h1>
        <div className="grid grid-cols-1 items-center xl:grid-cols-[minmax(0,1fr)_486px] xl:gap-6">
          <p className="text-[11px] text-(--dash-muted)">
            با انتخاب عوامل، عملگرها و توابع، فرمول خود را بسازید؛ برای ورود عدد از صفحه‌کلید استفاده کنید.
          </p>
          <p className="hidden text-left text-xs text-[#62626B] xl:block">برای افزودن به فرمول، یک مورد را انتخاب کنید.</p>
        </div>
      </div>
    </header>
  );
}
