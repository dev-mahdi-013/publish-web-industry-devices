export type TownOption = {
  id: string;
  name: string;
};

export const EMPTY_CONTRACT_FORM = {
  townId: "",
  detailCode: "",
  area: "",
};

export type ContractForm = typeof EMPTY_CONTRACT_FORM;

export type ContractRow = {
  id: string;
  /** کد تفصیلی */
  code: string;
  /** متراژ (متر) */
  area: number;
  /** Position of the land, kept so an edit sends it back unchanged. */
  location?: number[];
};
