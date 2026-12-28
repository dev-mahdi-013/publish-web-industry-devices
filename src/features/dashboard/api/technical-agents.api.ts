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

export type AgentsScope = "technical" | "guard";

const EMPTY = "——";

const agentsBase = (scope: AgentsScope) => `/${scope}/agents`;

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

export async function fetchTechnicalAgents(
  scope: AgentsScope = "technical",
): Promise<TechnicalAgentRecord[]> {
  const rows = await industryHttp<ApiTechnicalAgent[]>(`${agentsBase(scope)}/history`);
  return (Array.isArray(rows) ? rows : []).map(toAgent);
}

export async function addTechnicalAgent(
  agent: {
    name: string;
    phone: string;
    accessDepartments: number[];
  },
  scope: AgentsScope = "technical",
) {
  const created = await industryHttp<ApiTechnicalAgent>(`${agentsBase(scope)}/add`, {
    method: "POST",
    body: agent,
  });
  return created ? toAgent(created) : null;
}

export function editTechnicalAgent(
  agent: { userId: string; accessDepartments: number[] },
  scope: AgentsScope = "technical",
) {
  return industryHttp(`${agentsBase(scope)}/${agent.userId}/edit`, {
    method: "POST",
    body: { accessDepartments: agent.accessDepartments },
  });
}

export function removeTechnicalAgent(
  agent: Pick<TechnicalAgentRecord, "userId" | "roleId">,
  scope: AgentsScope = "technical",
) {
  return industryHttp(`${agentsBase(scope)}/remove`, {
    method: "POST",
    body: { userId: agent.userId, roleId: agent.roleId },
  });
}
