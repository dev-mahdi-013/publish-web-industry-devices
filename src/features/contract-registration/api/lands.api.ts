import { industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import type { ContractRow, TownOption } from "../data";

type ApiTown = {
  _id: string;
  name?: string;
};

type TownList = { data?: ApiTown[] } | ApiTown[];

type ApiLand = {
  _id: string;
  codeId?: string;
  meterage?: number;
  location?: number[];
};

export type LandInput = {
  codeId: string;
  meterage: number;
  location: number[];
};

/** Towns of the province for the radio list: `GET /public/readTowns`. */
export async function fetchTowns(): Promise<TownOption[]> {
  const body = await industryHttp<TownList>("/public/readTowns", { envelope: true });
  const towns = Array.isArray(body) ? body : (body?.data ?? []);
  return towns.map((town) => ({ id: town._id, name: town.name ?? "" }));
}

/** One page of the lands of a town: `GET /la/{townId}/readLands?page=`. */
export async function fetchLands(townId: string, page = 1): Promise<Paginated<ContractRow>> {
  return industryPage<ApiLand, ContractRow>(
    `/la/${encodeURIComponent(townId)}/readLands`,
    { page },
    (land) => ({
      id: land._id,
      code: land.codeId ?? "",
      area: land.meterage ?? 0,
      location: land.location ?? [],
    }),
  );
}

/** Registers a new land: `POST /la/{townId}/addLand`. */
export function addLand(townId: string, input: LandInput, idempotencyKey = crypto.randomUUID()) {
  return industryHttp(`/la/${encodeURIComponent(townId)}/addLand`, {
    method: "POST",
    body: input,
    headers: { "Idempotency-Key": idempotencyKey },
  });
}

/** Saves a land: `POST /la/{landId}/editLand`. */
export function editLand(landId: string, input: LandInput) {
  return industryHttp(`/la/${encodeURIComponent(landId)}/editLand`, {
    method: "POST",
    body: input,
  });
}
