import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import {
  updateCompany,
  updateCompanyLand,
  type CompanyEditInput,
  type LandLinkInput,
} from "../api/units.api";

const refreshKey = ["industry", "company-units"] as const;

/** Saves the names and identity code of a company, then reads the companies again. */
export function useUpdateCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ companyId, input }: { companyId: string; input: CompanyEditInput }) =>
      updateCompany(companyId, input),
    onSuccess: () => {
      toast.success("اطلاعات واحد صنعتی ثبت شد");
      return queryClient.invalidateQueries({ queryKey: refreshKey });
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
    onSuccess: () => {
      toast.success("اطلاعات زمین ثبت شد");
      return queryClient.invalidateQueries({ queryKey: refreshKey });
    },
  });
}
