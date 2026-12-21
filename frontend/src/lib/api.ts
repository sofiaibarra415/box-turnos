import { serverStatus } from "./serverStatus";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export type Role = "MEMBER" | "ADMIN";

export type User = { id: number; name: string; email: string; role: Role };

export type Session = { token: string; user: User };

export type ClassView = {
  id: number;
  name: string;
  coach: string;
  startsAt: string;
  durationMinutes: number;
  capacity: number;
  booked: number;
  spotsLeft: number;
  bookedByMe: boolean;
};

export type Attendee = { userId: number; name: string; email: string; bookedAt: string };

export type ClassInput = {
  name: string;
  coach: string;
  startsAt: string;
  durationMinutes: number;
  capacity: number;
};

/** An error from the API, with the message the backend wrote for people. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown; token?: string | null };

/** After this long without an answer, the page says the server is waking up. */
const SLOW_AFTER_MS = 3000;
/** How long to keep retrying a read while the server wakes up. */
const WAKE_UP_LIMIT_MS = 90_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  let slow = false;
  const timer = setTimeout(() => {
    slow = true;
    serverStatus.start();
  }, SLOW_AFTER_MS);
  try {
    return await request<T>(path, options);
  } finally {
    clearTimeout(timer);
    if (slow) {
      serverStatus.end();
    }
  }
}

async function request<T>(path: string, { method = "GET", body, token }: Options): Promise<T> {
  const startedAt = Date.now();
  // While the server wakes up it may refuse connections or answer 502/503.
  // Reads are safe to repeat, so they are retried until it is up.
  const canRetry = method === "GET";
  for (;;) {
    let response: Response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      if (canRetry && Date.now() - startedAt < WAKE_UP_LIMIT_MS) {
        await sleep(3000);
        continue;
      }
      throw new ApiError(0, "No pudimos conectarnos con el servidor. Probá de nuevo en un momento.");
    }
    if (canRetry && [502, 503, 504].includes(response.status) && Date.now() - startedAt < WAKE_UP_LIMIT_MS) {
      await sleep(3000);
      continue;
    }
    if (response.status === 204) {
      return undefined as T;
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const fallback = response.status === 401 ? "Tu sesión venció, volvé a ingresar" : "Algo salió mal";
      throw new ApiError(response.status, data?.detail ?? fallback);
    }
    return data as T;
  }
}
