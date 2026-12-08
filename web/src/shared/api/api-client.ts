const API_PREFIX = "/api"

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

type ParamValue = string | number | boolean | null | undefined
type Params = Record<string, ParamValue | ParamValue[]>

function buildQuery(params?: Params): string {
  if (!params) return ""
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value]) {
      if (v === undefined || v === null || v === "") continue
      search.append(key, String(v))
    }
  }
  const query = search.toString()
  return query ? `?${query}` : ""
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  { params, body }: { params?: Params; body?: unknown } = {}
): Promise<T> {
  const isForm = body instanceof FormData // multipart 경계는 브라우저가 붙인다
  const res = await fetch(`${API_PREFIX}${path}${buildQuery(params)}`, {
    method,
    credentials: "include",
    headers:
      body !== undefined && !isForm
        ? { "Content-Type": "application/json" }
        : undefined,
    body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as {
      message?: unknown
    } | null
    const message =
      typeof data?.message === "string" ? data.message : "Request failed"
    throw new ApiError(message, res.status)
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T)
}

export const apiClient = {
  get: <T>(path: string, options?: { params?: Params }) =>
    request<T>("GET", path, options),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, { body }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>("PATCH", path, { body }),
  delete: <T>(path: string) => request<T>("DELETE", path),
}
