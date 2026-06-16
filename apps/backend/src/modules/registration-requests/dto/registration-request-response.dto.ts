import type {
  PublicRegistrationRoleCode,
  RegistrationRequestStatus
} from '../../../common/constants/registration.constants';

export interface RegisterRequestResponseDto {
  id: string;
  status: RegistrationRequestStatus;
  createdAt: string;
}

export interface RegistrationRequestListItemDto {
  id: string;
  fullName: string;
  username: string;
  email: string;
  requestedRole: PublicRegistrationRoleCode;
  status: RegistrationRequestStatus;
  createdAt: string;
  reviewedAt?: string;
}

export interface RegistrationRequestDetailDto
  extends RegistrationRequestListItemDto {
  phone?: string;
  department?: string;
  rejectionReason?: string;
  reviewedBy?: {
    id: string;
    username: string;
    fullName: string;
  };
}

export interface RegistrationRequestListResponseDto {
  items: RegistrationRequestListItemDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface ApproveRegistrationRequestResponseDto {
  user: {
    id: string;
    username: string;
    role: PublicRegistrationRoleCode;
  };
}

export interface RejectRegistrationRequestResponseDto {
  id: string;
  status: 'Rejected';
}
