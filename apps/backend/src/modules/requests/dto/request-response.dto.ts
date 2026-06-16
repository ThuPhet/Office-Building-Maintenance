import type { RequestStatusCode } from '../../../common/constants/request-statuses.constant';

export interface RequestReferenceDto {
  id: string;
  code?: string;
  name: string;
}

export interface RequestAttachmentDto {
  id: string;
  attachmentType?: string;
  originalFileName?: string;
  mimeType?: string;
  fileSizeBytes?: string;
  uploadedAt: string;
  url: string;
}

export interface WorkLogSummaryDto {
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

export interface RequestStatusHistoryDto {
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

export interface AssignmentSummaryDto {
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

export interface RequestListItemDto {
  id: string;
  ticketNo: string;
  title: string;
  status: RequestStatusCode;
  location: RequestReferenceDto;
  reportedCategory?: RequestReferenceDto;
  reportedPriority?: RequestReferenceDto;
  category?: RequestReferenceDto;
  priority?: RequestReferenceDto;
  createdAt: string;
  dueAt?: string;
  attachmentCount: number;
}

export interface RequestListResponseDto {
  items: RequestListItemDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface RequestDetailDto extends RequestListItemDto {
  description?: string;
  requester: {
    id: string;
    username: string;
    fullName: string;
  };
  attachments: RequestAttachmentDto[];
  statusHistory: RequestStatusHistoryDto[];
}

export interface ManagerRequestListItemDto extends RequestListItemDto {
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

export interface ManagerRequestDetailDto extends RequestDetailDto {
  activeAssignment?: AssignmentSummaryDto | null;
  assignmentHistory: AssignmentSummaryDto[];
  permissions: {
    canTriage: boolean;
    canReject: boolean;
    canAssign: boolean;
    canReassign: boolean;
    canClose: boolean;
    canReopen: boolean;
  };
}

export interface TechnicianTaskListItemDto extends RequestListItemDto {
  requester: {
    id: string;
    username: string;
    fullName: string;
  };
  activeAssignment: AssignmentSummaryDto;
}

export interface TechnicianTaskListResponseDto {
  items: TechnicianTaskListItemDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface TechnicianTaskDetailDto extends RequestDetailDto {
  activeAssignment: AssignmentSummaryDto;
  permissions: {
    canStartWork: boolean;
    canPutOnHold: boolean;
    canResumeWork: boolean;
    canAddWorkLog: boolean;
    canUploadEvidence: boolean;
    canResolve: boolean;
  };
  workLogs: WorkLogSummaryDto[];
  evidence: RequestAttachmentDto[];
}

export interface ManagerQueueResponseDto {
  items: ManagerRequestListItemDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export type ManagerAllRequestsResponseDto = ManagerQueueResponseDto;

export interface CreateRequestResponseDto {
  id: string;
  ticketNo: string;
  status: RequestStatusCode;
  createdAt: string;
  attachments: RequestAttachmentDto[];
}
