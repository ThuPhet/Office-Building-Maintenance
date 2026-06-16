import type {
  ApiErrorEnvelope,
  ApiSuccessEnvelope
} from '@/shared/types/api-response';

let accessTokenProvider: (() => string | null) | null = null;
let refreshSuccessHandler:
  | ((session: RefreshSessionPayload) => void)
  | null = null;
let authFailureHandler: (() => void) | null = null;
let refreshPromise: Promise<RefreshSessionPayload> | null = null;

interface RefreshSessionPayload {
  accessToken: string;
  user?: unknown;
}

interface ApiClientOptions {
  getAccessToken?: () => string | null;
  onRefreshSuccess?: (session: RefreshSessionPayload) => void;
  onAuthFailure?: () => void;
}

interface ApiRequestInit extends RequestInit {
  __isRetry?: boolean;
}

export function configureApiClient(options: ApiClientOptions) {
  accessTokenProvider = options.getAccessToken ?? null;
  refreshSuccessHandler = options.onRefreshSuccess ?? null;
  authFailureHandler = options.onAuthFailure ?? null;
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

function getBaseUrl() {
  return (
    import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'
  ).replace(/\/$/, '');
}

export async function apiClient<T>(
  path: string,
  init: ApiRequestInit = {}
): Promise<T> {
  const { __isRetry: isRetry, ...requestInit } = init;
  const headers = new Headers(init.headers);
  const accessToken = accessTokenProvider?.();

  if (
    !headers.has('Content-Type') &&
    requestInit.body &&
    !isBrowserManagedBody(requestInit.body)
  ) {
    headers.set('Content-Type', 'application/json');
  }

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...requestInit,
    headers,
    credentials: 'include'
  });

  if (shouldRefresh(path, response.status, Boolean(isRetry))) {
    try {
      const session = await refreshAccessToken();
      refreshSuccessHandler?.(session);

      return apiClient<T>(path, {
        ...requestInit,
        headers,
        __isRetry: true
      });
    } catch {
      authFailureHandler?.();
    }
  }

  return parseApiResponse<T>(response);
}

export async function apiClientBlob(
  path: string,
  init: ApiRequestInit = {}
): Promise<Blob> {
  const { __isRetry: isRetry, ...requestInit } = init;
  const headers = new Headers(init.headers);
  const accessToken = accessTokenProvider?.();

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...requestInit,
    headers,
    credentials: 'include'
  });

  if (shouldRefresh(path, response.status, Boolean(isRetry))) {
    try {
      const session = await refreshAccessToken();
      refreshSuccessHandler?.(session);

      return apiClientBlob(path, {
        ...requestInit,
        headers,
        __isRetry: true
      });
    } catch {
      authFailureHandler?.();
    }
  }

  if (!response.ok) {
    await parseApiResponse<unknown>(response);
  }

  return response.blob();
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessEnvelope<T>
    | ApiErrorEnvelope
    | null;

  if (!payload) {
    throw new ApiClientError(
      response.statusText || 'Unexpected API response',
      response.status,
      'INVALID_RESPONSE'
    );
  }

  if (!response.ok || payload.success === false) {
    const errorPayload = payload as ApiErrorEnvelope;

    throw new ApiClientError(
      errorPayload.error.message,
      response.status,
      errorPayload.error.code,
      errorPayload.error.details
    );
  }

  return (payload as ApiSuccessEnvelope<T>).data;
}

function shouldRefresh(path: string, status: number, isRetry: boolean) {
  return (
    status === 401 &&
    !isRetry &&
    path !== '/auth/login' &&
    path !== '/auth/refresh'
  );
}

function isBrowserManagedBody(body: BodyInit) {
  return body instanceof FormData || body instanceof URLSearchParams;
}

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${getBaseUrl()}/auth/refresh`, {
      method: 'POST',
      credentials: 'include'
    })
      .then((response) => parseApiResponse<RefreshSessionPayload>(response))
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}
