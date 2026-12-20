import { formatJalali } from "@/lib/date";
import { fromEpoch, industryHttp } from "@/lib/industry-http";
import { formatPhoneInput } from "@/lib/phone";

type ApiTechnicalAgent = {
  _id: string;
  roleId: string;
  name?: string;
  phone?: string;
  startDate?: number;
  endDate?: number;
  accessTechnicalDepartments?: number[];
};

export type TechnicalAgentRecord = {
  id: string;
  userId: string;
  roleId: string;
  name: string;
  phone: string;
  period: string;
  isActive: boolean;
  accessDepartments: number[];
};

const EMPTY = "——";

function toAgent(agent: ApiTechnicalAgent): TechnicalAgentRecord {
  const start = formatJalali(fromEpoch(agent.startDate));
  return {
    id: `${agent._id}.${agent.roleId}`,
    userId: agent._id,
    roleId: agent.roleId,
    name: agent.name ?? EMPTY,
    phone: agent.phone ? formatPhoneInput(agent.phone) : EMPTY,
    period: agent.endDate ? `${start} - ${formatJalali(fromEpoch(agent.endDate))}` : start,
    isActive: !agent.endDate,
    accessDepartments: agent.accessTechnicalDepartments ?? [],
  };
}

export async function fetchTechnicalAgents(): Promise<TechnicalAgentRecord[]> {
  const rows = await industryHttp<ApiTechnicalAgent[]>("/technical/agents/history");
  return (Array.isArray(rows) ? rows : []).map(toAgent);
}

export async function addTechnicalAgent(agent: {
  name: string;
  phone: string;
  accessDepartments: number[];
}) {
  const created = await industryHttp<ApiTechnicalAgent>("/technical/agents/add", {
    method: "POST",
    body: agent,
  });
  return created ? toAgent(created) : null;
}

export function editTechnicalAgent(agent: { userId: string; accessDepartments: number[] }) {
  return industryHttp(`/technical/agents/${agent.userId}/edit`, {
    method: "POST",
    body: { accessDepartments: agent.accessDepartments },
  });
}

export function removeTechnicalAgent(agent: Pick<TechnicalAgentRecord, "userId" | "roleId">) {
  return industryHttp("/technical/agents/remove", {
    method: "POST",
    body: { userId: agent.userId, roleId: agent.roleId },
  });
}
