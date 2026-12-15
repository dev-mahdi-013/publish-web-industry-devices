import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import {
  addLandToCompany,
  createCompany,
  removeLandFromCompany,
  type LandLinkInput,
} from "../api/units.api";

const refreshKey = ["industry", "company-units"] as const;

/** Links a land to a company, then reads the companies again. */
export function useAddLandToCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ companyId, landId, input }: { companyId: string; landId: string; input: LandLinkInput }) =>
      addLandToCompany(companyId, landId, input),
    onSuccess: () => {
      toast.success("زمین به شرکت اضافه شد");
      return queryClient.invalidateQueries({ queryKey: refreshKey });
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
    onSuccess: () => {
      toast.success("واحد صنعتی ثبت شد");
      return queryClient.invalidateQueries({ queryKey: refreshKey });
    },
  });
}

/** Removes a land from a company, then reads the companies again. */
export function useRemoveLandFromCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ companyId, landId }: { companyId: string; landId: string }) =>
      removeLandFromCompany(companyId, landId),
    onSuccess: () => {
      toast.success("زمین از شرکت حذف شد");
      return queryClient.invalidateQueries({ queryKey: refreshKey });
    },
  });
}
