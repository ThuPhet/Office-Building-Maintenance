import type { TechnicianTaskDetail } from '@/features/requests/types/request.types';

export type EvidenceLabel = 'BEFORE' | 'AFTER' | 'OTHER';

export interface UploadEvidenceInput {
  requestId: string;
  label: EvidenceLabel;
  files: File[];
}

export type UploadEvidenceResult = TechnicianTaskDetail;
