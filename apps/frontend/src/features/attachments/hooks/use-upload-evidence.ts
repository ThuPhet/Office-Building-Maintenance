import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  technicianTaskDetailQueryKey
} from '@/features/requests/hooks/use-my-task-detail';
import type { TechnicianTaskDetail } from '@/features/requests/types/request.types';
import { uploadEvidence } from '../api/attachments.api';
import type { UploadEvidenceInput } from '../types/attachment.types';

export function useUploadEvidence() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UploadEvidenceInput) => uploadEvidence(input),
    onSuccess: async (
      updatedRequest: TechnicianTaskDetail,
      variables: UploadEvidenceInput
    ) => {
      queryClient.setQueryData(
        technicianTaskDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await queryClient.invalidateQueries({ queryKey: ['technician-tasks'] });
    }
  });
}
