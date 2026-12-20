import { industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";

type ApiWaterBranch = {
  _id?: string;
  size?: number;
  displaySize?: string;
  permittedWaterUsage?: number;
};

type ApiTechnicalLand = {
  _id: string;
  meterage?: number;
  codeId?: string;
  ownerName?: string;
  waterBranches?: ApiWaterBranch[];
};

export type TechnicalLandBranch = {
  id: string;
  size: string;
  usage: string;
};

export type TechnicalLandRow = {
  id: string;
  code: string;
  meterage: string;
  owner: string;
  branches: TechnicalLandBranch[];
};

const EMPTY = "——";

function branchOf(branch: ApiWaterBranch, index: number): TechnicalLandBranch {
  return {
    id: branch._id ?? String(index),
    size: branch.displaySize?.trim() || EMPTY,
    usage:
      typeof branch.permittedWaterUsage === "number"
        ? `${branch.permittedWaterUsage.toLocaleString("en-US")} m³`
        : EMPTY,
  };
}

function toRow(land: ApiTechnicalLand): TechnicalLandRow {
  return {
    id: land._id,
    code: land.codeId?.trim() || EMPTY,
    meterage:
      typeof land.meterage === "number"
        ? `${land.meterage.toLocaleString("en-US")} متر`
        : EMPTY,
    owner: land.ownerName?.trim() || EMPTY,
    branches: (land.waterBranches ?? []).map(branchOf),
  };
}

export async function fetchTechnicalLands(
  page = 1,
  searchKeyword = "",
): Promise<Paginated<TechnicalLandRow>> {
  return industryPage<ApiTechnicalLand, TechnicalLandRow>(
    "/technical/lands/read",
    { page, searchKeyword: searchKeyword.trim() || undefined },
    toRow,
  );
}
