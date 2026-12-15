// The deputy menu stays on screen while the deputy works in it, even when one of its entries
// acts as the town boss. The pin holds the deputy role id, so it only applies to that role.
const KEY = "hodhod.deputyMenuRoleId";

export function pinnedDeputyRoleId(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function pinDeputyMenu(roleId: string) {
  try {
    localStorage.setItem(KEY, roleId);
  } catch {
    // Storage is unavailable; the menu then follows the active role only.
  }
}

/** Called when the user picks a role from the role switcher, which ends the deputy menu. */
export function unpinDeputyMenu() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
