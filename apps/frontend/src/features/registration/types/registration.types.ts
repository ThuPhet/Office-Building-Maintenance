export type RegistrationStatus =
  | 'PendingApproval'
  | 'Approved'
  | 'Rejected';

export type RequestedRole = 'EMPLOYEE' | 'TECHNICIAN';

export interface RegisterRequestPayload {
  fullName: string;
  username: string;
  email: string;
  password: string;
  phone?: string;
  department?: string;
  requestedRole: RequestedRole;
}

export interface RegisterRequestResponse {
  id: string;
  status: RegistrationStatus;
  createdAt: string;
}

export interface RegistrationRequestListParams {
  status?: RegistrationStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface RegistrationRequestListItem {
  id: string;
  fullName: string;
  username: string;
  email: string;
  requestedRole: RequestedRole;
  status: RegistrationStatus;
  createdAt: string;
  reviewedAt?: string;
}

export interface RegistrationRequestDetail
  extends RegistrationRequestListItem {
  phone?: string;
  department?: string;
  rejectionReason?: string;
  reviewedBy?: {
    id: string;
    username: string;
    fullName: string;
  };
}

export interface RegistrationRequestListResponse {
  items: RegistrationRequestListItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface ApproveRegistrationResponse {
  user: {
    id: string;
    username: string;
    role: RequestedRole;
  };
}

export interface RejectRegistrationResponse {
  id: string;
  status: 'Rejected';
}
