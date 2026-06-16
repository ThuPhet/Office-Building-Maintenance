export interface CloseRequestPayload {
  closingNote?: string;
}

export interface ReopenRequestPayload {
  reason: string;
}

export interface CloseoutMutationInput<TPayload> {
  requestId: string;
  payload: TPayload;
}
