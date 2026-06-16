import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  UnprocessableEntityException
} from '@nestjs/common';
import type { RequestAttachment } from '@prisma/client';

import { ERROR_CODES } from '../../common/constants/error-codes.constant';
import { ACTIVE_ASSIGNMENT_STATUS_CODES } from '../../common/constants/request-statuses.constant';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { StorageAdapter, StoredFile } from '../../common/storage/storage.adapter';
import { STORAGE_ADAPTER } from '../../common/storage/storage.constants';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import type { UploadedFile } from '../../common/upload/uploaded-file';
import { validateUploadedFiles } from '../../common/upload/validate-uploaded-files';
import { RequestsService } from '../requests/requests.service';
import type { EvidenceLabel, UploadEvidenceDto } from './dto/upload-evidence.dto';

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestsService: RequestsService,
    @Inject(STORAGE_ADAPTER)
    private readonly storage: StorageAdapter
  ) {}

  async uploadEvidence(
    requestId: number,
    files: UploadedFile[],
    dto: UploadEvidenceDto,
    technician: AuthenticatedUser
  ) {
    if (files.length === 0) {
      throw new BadRequestException({
        message: 'Upload at least one evidence image.',
        details: { field: 'files' }
      });
    }

    validateUploadedFiles(files);

    const storedFiles: StoredFile[] = [];

    try {
      await this.prisma.$transaction(async (tx) => {
        const request = await tx.maintenanceRequest.findFirst({
          where: {
            id: BigInt(requestId),
            assignments: {
              some: {
                technicianId: BigInt(technician.userId),
                isActive: true
              }
            }
          },
          include: {
            currentStatus: true
          }
        });

        if (!request) {
          throw new ForbiddenException('Task is not assigned to current technician');
        }

        if (
          !ACTIVE_ASSIGNMENT_STATUS_CODES.includes(
            request.currentStatus.code as never
          )
        ) {
          throw new UnprocessableEntityException({
            code: ERROR_CODES.EVIDENCE_NOT_ALLOWED,
            message: 'Evidence upload is not allowed for current request status',
            details: { currentStatus: request.currentStatus.code }
          });
        }

        const attachments: RequestAttachment[] = [];

        for (const file of files) {
          const stored = await this.storage.save(
            `requests/${request.id.toString()}/evidence`,
            file
          );
          storedFiles.push(stored);

          attachments.push(
            await tx.requestAttachment.create({
              data: {
                requestId: request.id,
                uploadedByUserId: BigInt(technician.userId),
                attachmentType: this.mapLabel(dto.label),
                originalFileName: stored.originalName,
                storedFilePath: stored.storedPath,
                mimeType: stored.mimeType,
                fileSizeBytes: BigInt(stored.size)
              }
            })
          );
        }

        return attachments;
      });
    } catch (error) {
      await Promise.all(
        storedFiles.map((file) =>
          this.storage.remove(file.storedPath).catch(() => undefined)
        )
      );

      throw error;
    }

    return this.requestsService.getDetailForTechnician(requestId, technician);
  }

  private mapLabel(label?: EvidenceLabel) {
    return `TECHNICIAN_EVIDENCE_${label ?? 'OTHER'}`;
  }
}
