import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import {
  addLandToCompany,
  addedUnitFromPayload,
  createCompany,
  removeLandFromCompany,
  type LandLinkInput,
} from "../api/units.api";
import {
  applyAddedUnit,
  applyCompanyResponse,
  applyRemovedUnit,
  findCompanyRow,
} from "./companyCache";

/** Links a land to a company and applies the response to the list. */
export function useAddLandToCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ companyId, landId, input }: { companyId: string; landId: string; input: LandLinkInput }) =>
      addLandToCompany(companyId, landId, input),
    onSuccess: async (data, { companyId, landId, input }) => {
      toast.success("زمین به شرکت اضافه شد");
      const row = findCompanyRow(queryClient, companyId);
      const unit = row ? addedUnitFromPayload(data, row, input, landId) : null;
      if (unit && applyAddedUnit(queryClient, companyId, unit)) return;
      await applyCompanyResponse(queryClient, data);
    },
  });
}

/** Creates a new company or uses an existing one, links the land to it, then reads the companies again. */
export function useAddCompanyUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      company,
      landId,
      input,
    }: {
      company:
        | { mode: "existing"; companyId: string }
        | { mode: "create"; faName: string; identity: "Real" | "Legal"; identityNumber: string };
      landId: string;
      input: LandLinkInput;
    }) => {
      if (company.mode === "create") {
        // createCompany also links the land to the new company.
        return createCompany({
          faName: company.faName,
          identity: company.identity,
          identityNumber: company.identityNumber,
          landId,
          ...input,
        });
      }
      return addLandToCompany(company.companyId, landId, input);
    },
    onSuccess: async (data, variables) => {
      toast.success("واحد صنعتی ثبت شد");
      if (variables.company.mode === "existing") {
        const companyId = variables.company.companyId;
        const row = findCompanyRow(queryClient, companyId);
        const input = variables.input;
        const unit = row
          ? addedUnitFromPayload(data, row, input, variables.landId)
          : null;
        if (unit && applyAddedUnit(queryClient, companyId, unit)) return;
      }
      await applyCompanyResponse(queryClient, data, {
        insertIfMissing: variables.company.mode === "create",
      });
    },
  });
}

/** Removes a land from a company, then reads the companies again. */
export function useRemoveLandFromCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ companyId, landId }: { companyId: string; landId: string }) =>
      removeLandFromCompany(companyId, landId),
    onSuccess: (data, variables) => {
      toast.success("زمین غیرفعال شد");
      if (applyRemovedUnit(queryClient, variables.companyId, variables.landId)) return;
      void applyCompanyResponse(queryClient, data);
    },
  });
}
