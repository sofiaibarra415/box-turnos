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

export async function api<T>(path: string, { method = "GET", body, token }: Options = {}): Promise<T> {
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
    throw new ApiError(0, "No pudimos conectarnos con el servidor. Probá de nuevo en un momento.");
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
