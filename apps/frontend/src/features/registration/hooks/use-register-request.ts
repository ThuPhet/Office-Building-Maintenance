import { useMutation } from '@tanstack/react-query';

import { registerRequest } from '@/features/registration/api/registration.api';
import type { RegisterRequestPayload } from '@/features/registration/types/registration.types';

export function useRegisterRequest() {
  return useMutation({
    mutationFn: (body: RegisterRequestPayload) => registerRequest(body)
  });
}
