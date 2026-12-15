import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AppRole } from "@/shared/profile/roles";

/**
 * The role picked in the role menu, even when the account does not hold it.
 * Kept for the browser tab, and tied to the user so another login does not inherit it.
 */
export const usePickedRoleStore = create<{ appRole: AppRole | null; phone: string | null }>()(
  persist(() => ({ appRole: null as AppRole | null, phone: null as string | null }), {
    name: "hodhod.picked-role",
    storage: createJSONStorage(() => sessionStorage),
  }),
);
