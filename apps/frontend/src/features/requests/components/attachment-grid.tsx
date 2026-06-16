import { useEffect, useState } from 'react';

import { getMyRequestAttachmentBlob } from '../api/requests.api';
import type { RequestAttachment } from '../types/request.types';
import { formatFileSize } from '@/shared/lib/format';

interface AttachmentGridProps {
  attachments: RequestAttachment[];
}

export function AttachmentGrid({ attachments }: AttachmentGridProps) {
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
            const blob = await getMyRequestAttachmentBlob(attachment.url);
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
    return <p className="muted-text">No attachments were uploaded.</p>;
  }

  return (
    <div className="attachment-grid">
      {attachments.map((attachment) => (
        <a
          className="attachment-card"
          href={previews[attachment.id] ?? '#'}
          key={attachment.id}
          rel="noreferrer"
          target="_blank"
        >
          {previews[attachment.id] ? (
            <img alt={attachment.originalFileName ?? 'Request attachment'} src={previews[attachment.id]} />
          ) : (
            <span aria-hidden="true">IMG</span>
          )}
          <strong>{attachment.originalFileName ?? 'Attachment'}</strong>
          <small>{formatFileSize(attachment.fileSizeBytes)}</small>
        </a>
      ))}
    </div>
  );
}
