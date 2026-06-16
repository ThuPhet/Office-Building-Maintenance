import type { RoleCode } from '../constants/roles.constant';

export interface AuthenticatedUser {
  userId: string;
  username: string;
  role: RoleCode;
}
