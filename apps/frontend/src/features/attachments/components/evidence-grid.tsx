import { useEffect, useState } from 'react';

import type { RequestAttachment } from '@/features/requests/types/request.types';
import { formatFileSize } from '@/shared/lib/format';
import { Badge } from '@/shared/ui';
import { getEvidenceAttachmentBlob } from '../api/attachments.api';

interface EvidenceGridProps {
  attachments: RequestAttachment[];
}

export function EvidenceGrid({ attachments }: EvidenceGridProps) {
  const [previews, setPreviews] = useState<Record<string, string>>({});

  useEffect(() => {
    let isMounted = true;
    const objectUrls: string[] = [];

    async function loadPreviews() {
      const imageAttachments = attachments.filter((attachment) =>
        attachment.mimeType?.startsWith('image/')
      );
      const entries = await Promise.all(
        imageAttachments.map(async (attachment) => {
          try {
            const blob = await getEvidenceAttachmentBlob(attachment.url);
            const objectUrl = URL.createObjectURL(blob);
            objectUrls.push(objectUrl);

            return [attachment.id, objectUrl] as const;
          } catch {
            return [attachment.id, ''] as const;
          }
        })
      );

      if (isMounted) {
        setPreviews(Object.fromEntries(entries.filter(([, url]) => url)));
      }
    }

    void loadPreviews();

    return () => {
      isMounted = false;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [attachments]);

  if (attachments.length === 0) {
    return <p className="muted-text">No technician evidence uploaded yet.</p>;
  }

  return (
    <div className="evidence-grid">
      {attachments.map((attachment) => (
        <a
          className="evidence-card"
          href={previews[attachment.id] ?? '#'}
          key={attachment.id}
          rel="noreferrer"
          target="_blank"
        >
          {previews[attachment.id] ? (
            <img
              alt={attachment.originalFileName ?? 'Technician evidence'}
              src={previews[attachment.id]}
            />
          ) : (
            <span aria-hidden="true">IMG</span>
          )}
          <div className="evidence-card__body">
            <Badge variant="info">{toEvidenceLabel(attachment.attachmentType)}</Badge>
            <strong>{attachment.originalFileName ?? 'Evidence image'}</strong>
            <small>{formatFileSize(attachment.fileSizeBytes)}</small>
          </div>
        </a>
      ))}
    </div>
  );
}

function toEvidenceLabel(attachmentType?: string) {
  const label = attachmentType?.replace('TECHNICIAN_EVIDENCE_', '') ?? 'OTHER';

  if (label === 'BEFORE') {
    return 'Before';
  }

  if (label === 'AFTER') {
    return 'After';
  }

  return 'Other';
}
