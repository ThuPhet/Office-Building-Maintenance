import type {
  MANAGER_QUEUE_STATUSES,
  RequestStatusCode
} from '@/shared/constants/request-statuses';

export interface RequestReference {
  id: string;
  code?: string;
  name: string;
}

export interface RequestAttachment {
  id: string;
  attachmentType?: string;
  originalFileName?: string;
  mimeType?: string;
  fileSizeBytes?: string;
  uploadedAt: string;
  url: string;
}

export interface WorkLogEntry {
  id: string;
  logNote: string;
  timeSpentMinutes: number;
  loggedAt: string;
  loggedByUser: {
    id: string;
    username: string;
    fullName: string;
  };
}

export interface RequestStatusHistory {
  id: string;
  fromStatus?: RequestStatusCode;
  toStatus: RequestStatusCode;
  changedByUser: {
    id: string;
    username: string;
    fullName: string;
  };
  note?: string;
  changedAt: string;
}

export interface AssignmentSummary {
  id: string;
  technician: {
    id: string;
    username: string;
    fullName: string;
  };
  assignedBy: {
    id: string;
    username: string;
    fullName: string;
  };
  assignedAt: string;
  assignmentNote?: string;
  isActive: boolean;
  unassignedAt?: string;
  unassignedBy?: {
    id: string;
    username: string;
    fullName: string;
  };
  unassignmentReason?: string;
}

export interface RequestListItem {
  id: string;
  ticketNo: string;
  title: string;
  status: RequestStatusCode;
  location: RequestReference;
  reportedCategory?: RequestReference;
  reportedPriority?: RequestReference;
  category?: RequestReference;
  priority?: RequestReference;
  createdAt: string;
  dueAt?: string;
  attachmentCount: number;
}

export interface RequestListResponse {
  items: RequestListItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface RequestDetail extends RequestListItem {
  description?: string;
  requester: {
    id: string;
    username: string;
    fullName: string;
  };
  attachments: RequestAttachment[];
  statusHistory: RequestStatusHistory[];
}

export interface ManagerRequestListItem extends RequestListItem {
  requester: {
    id: string;
    username: string;
    fullName: string;
  };
  updatedAt: string;
  activeAssignmentTechnician?: {
    id: string;
    username: string;
    fullName: string;
  } | null;
}

export interface ManagerQueueResponse {
  items: ManagerRequestListItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface ManagerRequestDetail extends RequestDetail {
  activeAssignment?: AssignmentSummary | null;
  assignmentHistory: AssignmentSummary[];
  permissions: {
    canTriage: boolean;
    canReject: boolean;
    canAssign: boolean;
    canReassign: boolean;
    canClose: boolean;
    canReopen: boolean;
  };
}

export interface TechnicianTaskListItem extends RequestListItem {
  requester: {
    id: string;
    username: string;
    fullName: string;
  };
  activeAssignment: AssignmentSummary;
}

export interface TechnicianTaskListResponse {
  items: TechnicianTaskListItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface TechnicianTaskDetail extends RequestDetail {
  activeAssignment: AssignmentSummary;
  permissions: {
    canStartWork: boolean;
    canPutOnHold: boolean;
    canResumeWork: boolean;
    canAddWorkLog: boolean;
    canUploadEvidence: boolean;
    canResolve: boolean;
  };
  workLogs: WorkLogEntry[];
  evidence: RequestAttachment[];
}

export interface CreateRequestPayload {
  title: string;
  description?: string;
  locationId: number;
  reportedCategoryId?: number;
  reportedPriorityId?: number;
}

export interface CreateRequestInput {
  payload: CreateRequestPayload;
  files: File[];
}

export interface CreateRequestResponse {
  id: string;
  ticketNo: string;
  status: RequestStatusCode;
  createdAt: string;
  attachments: RequestAttachment[];
}

export interface RequestListParams {
  status?: RequestStatusCode;
  page?: number;
  pageSize?: number;
}

export type ManagerQueueStatus = (typeof MANAGER_QUEUE_STATUSES)[number];

export interface ManagerQueueParams {
  status?: ManagerQueueStatus;
  search?: string;
  priorityId?: number;
  locationId?: number;
  page?: number;
  pageSize?: number;
}

export interface TechnicianTaskListParams {
  status?: RequestStatusCode;
  priorityId?: number;
  page?: number;
  pageSize?: number;
}
