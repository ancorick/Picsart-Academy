// One request to the office's service: JSON both ways, the session's token, errors in words that can be shown.
import { tr, trAny } from "../../config/lang";

/** status 0: no answer at all */
export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
/** The request that found the session over; the ones that come after it are plain ApiErrors, so it is told once. */
export class SessionEnded extends ApiError {}

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type Call = <T>(method: Method, path: string, body?: unknown) => Promise<T>;
export interface ClientOptions {
  base(): string;
  token(): string | null;
  /** the service does not know the token any more */
  onExpired(): void;
  readonly fetch?: typeof fetch;
}

const NO_ANSWER = tr("Сервис офиса не отвечает: проверьте связь и попробуйте ещё раз");
const EXPIRED = tr("Сессия закончилась, войдите снова");
/** Here a 401 is a wrong password. */
const LOGINS = ["/api/auth/login", "/api/member/login"];

const errorIn = (data: unknown): string =>
  typeof data === "object" && data !== null && "error" in data && data.error ? trAny(String(data.error)) : "";

export function createClient(o: ClientOptions): Call {
  return async <T>(method: Method, path: string, body?: unknown): Promise<T> => {
    const sentWith = o.token();
    let res: Response;
    try {
      res = await (o.fetch ?? fetch)(o.base() + path, {
        method,
        // (a question with nothing of its own to say needs no leave of the browser's to be sent to another site)
        headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...(sentWith ? { authorization: `Bearer ${sentWith}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(NO_ANSWER, 0);
    }
    const data: unknown = await res.json().catch(() => ({}));
    if (res.status === 401 && !LOGINS.includes(path)) {
      // (a late answer to an old session must not end the new one)
      if (o.token() !== sentWith) throw new ApiError(EXPIRED, 401);
      o.onExpired();
      throw new SessionEnded(EXPIRED, 401);
    }
    if (!res.ok) throw new ApiError(errorIn(data) || tr("Ошибка {0}", res.status), res.status);
    return data as T;
  };
}
