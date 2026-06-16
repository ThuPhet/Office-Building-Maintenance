import { Transform } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';

export const EVIDENCE_LABELS = ['BEFORE', 'AFTER', 'OTHER'] as const;

export type EvidenceLabel = (typeof EVIDENCE_LABELS)[number];

export class UploadEvidenceDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value
  )
  @IsIn(EVIDENCE_LABELS)
  label?: EvidenceLabel;
}
