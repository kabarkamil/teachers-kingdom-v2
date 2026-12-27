export class ApiError extends Error {
  status: number;
  code: string;
  issues?: Record<string, string[] | undefined>;

  constructor(
    status: number,
    code: string,
    message: string,
    issues?: Record<string, string[] | undefined>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      String(payload.error ?? 'REQUEST_FAILED'),
      String(payload.message ?? 'İstek tamamlanamadı.'),
      payload.issues,
    );
  }
  return payload as T;
}
