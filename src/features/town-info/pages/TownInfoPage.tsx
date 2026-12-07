import { TownInfoForm } from "../components/TownInfoForm";

/** «اطلاعات شهرک صنعتی»: identity, contact and the exit-bill access settings of the town. */
export function TownInfoPage() {
  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px]  p-4 lg:p-6">
        <TownInfoForm />
      </section>
    </div>
  );
}
