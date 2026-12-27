import { contractCompanies, type ContractCompany } from "../data";
import { DataTable } from "@/shared/components/DataTable";
import { ContractChip } from "./ContractChip";

type CompaniesPanelProps = {
  rows?: ContractCompany[];
  isLoading?: boolean;
  hiddenColumns?: Set<number>;
};

/** «شرکت‌ها»: the companies that are party to the contract (read-only list). */
export function CompaniesPanel({ rows: rowsProp, isLoading, hiddenColumns }: CompaniesPanelProps = {}) {
  const source = rowsProp ?? contractCompanies;
  return (
    <DataTable isLoading={isLoading}
      hiddenColumns={hiddenColumns}
      columns={["نام شرکت", "مدیرعامل", "کاربری", "پرسنل", "نوع", "شناسه / کد ملی", ""]}
      minWidthClassName="min-w-[820px]"
      mobileCards
      rows={source.map((company) => [
        <span className="whitespace-nowrap font-medium">{company.name}</span>,
        <span className="whitespace-nowrap">{company.manager}</span>,
        <span className="whitespace-nowrap">{company.usage}</span>,
        <span className="whitespace-nowrap">{company.personnel}</span>,
        <span className="whitespace-nowrap">{company.type}</span>,
        <span className="whitespace-nowrap" dir="ltr">
          {company.nationalId}
        </span>,
        company.status ? (
          <ContractChip size="md" tone={company.status.tone}>
            {company.status.label}
          </ContractChip>
        ) : (
          <span />
        ),
      ])}
    />
  );
}
