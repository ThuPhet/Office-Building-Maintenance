import { render, screen } from '@testing-library/react';

import { EvidenceGrid } from '../evidence-grid';
import { getEvidenceAttachmentBlob } from '../../api/attachments.api';

vi.mock('../../api/attachments.api', () => ({
  getEvidenceAttachmentBlob: vi.fn()
}));

describe('EvidenceGrid', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders evidence label and filename', () => {
    vi.mocked(getEvidenceAttachmentBlob).mockReturnValue(new Promise(() => {}));

    render(
      <EvidenceGrid
        attachments={[
          {
            id: '1',
            attachmentType: 'TECHNICIAN_EVIDENCE_BEFORE',
            originalFileName: 'before.png',
            mimeType: 'image/png',
            fileSizeBytes: '1024',
            uploadedAt: '2026-04-30T10:00:00.000Z',
            url: '/technician/assignments/100/attachments/1'
          }
        ]}
      />
    );

    expect(screen.getByText('Before')).toBeInTheDocument();
    expect(screen.getByText('before.png')).toBeInTheDocument();
  });
});
