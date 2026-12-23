export type UserRole = {
  [key: string]: unknown;
  id: string;
  roleTypeId?: string;
  title: string;
  province: string | number;
  chamberName?: string | null;
  /** Name of the association the role belongs to, when the backend sends it (kept in the persisted session). */
  associationName?: string | null;
  /** Town of a town-scoped role (`TownBoss`, `SafetyAgent`, …). */
  townName?: string | null;
  /** Company of a company-scoped role (`Ceo`, `Secretary`). */
  companyName?: string | null;
  /** Shows the «دسترسی مدیریت شهرک» menu when it is true on any role. */
  townDeputyHaveAccess?: boolean;
  /** Technical departments this technical agent can open: 16 water, 17 waste, 18 alerts. */
  accessTechnicalDepartments?: number[];
};

export type Profile = {
  fullName: string;
  phone: string;
  roles: UserRole[];
  activeRoleId: string | null;
  townDeputyHaveAccess: boolean;
};
