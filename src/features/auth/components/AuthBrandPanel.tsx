import coverUrl from "@/assets/images/brand/login-cover.png";
import { IndustryBrandLogo } from "@/shared/components/IndustryBrandLogo";

/**
 * The blue brand area of the login screen: the wave artwork behind the wordmark and the portal name.
 * On phones it is the header the form sheet overlaps; on wide screens it becomes the full-height side panel.
 */
export function AuthBrandPanel() {
  return (
    <section className="flex min-h-[212px] w-full flex-col overflow-hidden rounded-b-[39px] bg-[linear-gradient(148.99deg,#EA7D00_16.67%,#FA9251_99.36%)] px-6 pt-8 pb-14 text-white lg:min-h-full lg:w-[47%] lg:max-w-[880px] lg:shrink-0 lg:justify-end lg:overflow-visible lg:rounded-none lg:p-10">
      <img
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-[-10px] -right-[-0px] w-[66%] z-[9999] select-none h-[80%]"
        src={coverUrl}
      />

      <div className="flex flex-col gap-4 lg:w-full lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <IndustryBrandLogo
          className="self-start"
          logoClassName="h-[86px] lg:h-[180px]"
          variant="white"
          label=""
        />
        <div className="lg:pb-1">
          <div className="flex w-[252px] flex-wrap">
            <p className="w-full text-[22px] font-normal leading-9 lg:text-[32px] lg:leading-[52px]">
                    در حال ورود به
            </p>
            <p className="w-full text-[22px] font-bold leading-9 lg:text-[32px] lg:leading-[52px]">
                درگاه صنعت
            </p>
          </div>
          <p className="mt-2 text-[15px] text-white lg:mt-5 lg:text-[18px]">هدهد ۱۴۰۵ — نسخه ۲.۱</p>
        </div>
      </div>
    </section>
  );
}
