import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import {
  updateCompany,
  updateCompanyLand,
  type CompanyEditInput,
  type LandLinkInput,
} from "../api/units.api";
import {
  applyCompanyEdit,
  applyCompanyResponse,
  applyLandEdit,
} from "./companyCache";

/** Saves the names and identity code of a company and applies the sent values to the list. */
export function useUpdateCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ companyId, input }: { companyId: string; input: CompanyEditInput }) =>
      updateCompany(companyId, input),
    onSuccess: async (data, { companyId, input }) => {
      toast.success("اطلاعات واحد صنعتی ثبت شد");
      if (applyCompanyEdit(queryClient, companyId, input)) return;
      await applyCompanyResponse(queryClient, data);
    },
  });
}

/** Saves the employees, usage and ownership of one land of a company. */
export function useUpdateCompanyLand() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      companyId,
      landItemId,
      input,
    }: {
      companyId: string;
      landItemId: string;
      input: LandLinkInput;
    }) => updateCompanyLand(companyId, landItemId, input),
    onSuccess: async (data, { companyId, landItemId, input }) => {
      toast.success("اطلاعات زمین ثبت شد");
      if (applyLandEdit(queryClient, companyId, landItemId, input)) return;
      await applyCompanyResponse(queryClient, data);
    },
  });
}
