import { formatJalali } from "@/lib/date";
import { fromEpoch, industryHttp } from "@/lib/industry-http";
import { formatPhoneInput } from "@/lib/phone";
import type { Agent } from "../data";

/**
 * `/tb/agents/{town_role}/…` answers in the same shape as the commerce panel's agents:
 * the list is a bare array, add returns the created agent and remove takes the person's ids.
 */
type ApiAgent = {
  _id: string;
  roleId: string;
  name?: string;
  phone?: string;
  startDate?: number;
  endDate?: number;
};

const EMPTY = "——";

/** Everything of an agent except the tab it is listed under, which comes from the page. */
export type AgentRecord = Omit<Agent, "role">;

const keyOf = (agent: ApiAgent) => `${agent._id}.${agent.roleId}`;

function toAgent(agent: ApiAgent): AgentRecord {
  const start = formatJalali(fromEpoch(agent.startDate));
  return {
    // The same person may hold a role more than once, so the row is keyed by person + role.
    id: keyOf(agent),
    userId: agent._id,
    roleId: agent.roleId,
    name: agent.name ?? EMPTY,
    // Shown as the «XXXX XXX XXXX» groups of the design, like the phone inputs.
    phone: agent.phone ? formatPhoneInput(agent.phone) : EMPTY,
    // `endDate: 0` means the person still holds the role.
    period: agent.endDate ? `${start} - ${formatJalali(fromEpoch(agent.endDate))}` : start,
    isActive: !agent.endDate,
  };
}

/** The appointment history of one role: `GET /tb/agents/{town_role}/historyAgents`. */
export async function fetchAgents(townRole: number): Promise<AgentRecord[]> {
  const rows = await industryHttp<ApiAgent[]>(`/tb/agents/${townRole}/historyAgents`);
  return (Array.isArray(rows) ? rows : []).map(toAgent);
}

/** `POST /tb/agents/{town_role}/addAgent` with `{ name, phone }`. */
export async function addAgent(townRole: number, agent: { name: string; phone: string }) {
  const created = await industryHttp<ApiAgent>(`/tb/agents/${townRole}/addAgent`, {
    method: "POST",
    body: agent,
  });
  return created ? toAgent(created) : null;
}

/** `POST /tb/agents/{town_role}/removeAgent` with the person and role ids. */
export function removeAgent(townRole: number, agent: Pick<Agent, "userId" | "roleId">) {
  return industryHttp(`/tb/agents/${townRole}/removeAgent`, {
    method: "POST",
    body: { userId: agent.userId, roleId: agent.roleId },
  });
}

/** `POST /tb/agents/{userId}/changeDeputyAccess` with `{ access }`. */
export function changeDeputyAccess(userId: string, access: boolean) {
  return industryHttp(`/tb/agents/${userId}/changeDeputyAccess`, {
    method: "POST",
    body: { access },
  });
}
