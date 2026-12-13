import type { Channel, ProspectStatus } from "@/lib/prospects/constants";

export type ProspectMutationPayload = {
  name: string;
  phone: string;
  businessType: string;
  channel: Channel;
  status: ProspectStatus;
  problemNote: string;
  followUpDate: string | null;
};

export type CachedProspect = {
  id: string;
  userId: string;
  name: string;
  phone: string;
  businessType: string;
  channel: string;
  status: string;
  highestStage: string;
  problemNote: string;
  followUpDate: string | null;
  createdAt: string;
  updatedAt: string;
  pendingSync?: boolean;
};

export type OutboxAction =
  | {
      id: string;
      kind: "create";
      tempId: string;
      payload: ProspectMutationPayload;
      createdAt: number;
    }
  | {
      id: string;
      kind: "update";
      targetId: string;
      payload: ProspectMutationPayload;
      createdAt: number;
    }
  | {
      id: string;
      kind: "quick";
      targetId: string;
      payload: {
        status?: ProspectStatus;
        followUpDate?: string | null;
      };
      createdAt: number;
    }
  | {
      id: string;
      kind: "delete";
      targetId: string;
      createdAt: number;
    };
