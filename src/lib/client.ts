"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

export class ClientApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields: Record<string, string> = {}) {
    super(message);
  }
}

/** Calls our API and unwraps `{ data }`. Throws ClientApiError; status 0 means the network failed. */
export async function apiFetch<T>(path: string, method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method, cache: "no-store", ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
  } catch {
    throw new ClientApiError(0, "NETWORK", "No connection. Check your internet and try again.");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ClientApiError(res.status, json?.error?.code ?? "UNKNOWN", json?.error?.message ?? "Something went wrong. Try again.", json?.error?.fields);
  return json.data as T;
}

/** Shared state for buttons and forms: pending flag, field errors, toast and data refresh. */
export function useAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = useCallback(async <T,>(action: () => Promise<T>, options: { success?: string | ((data: T) => string); refresh?: boolean } = {}): Promise<T | undefined> => {
    setPending(true);
    setErrors({});
    try {
      const data = await action();
      if (options.success) toast.success(typeof options.success === "string" ? options.success : options.success(data));
      if (options.refresh) router.refresh();
      return data;
    } catch (e) {
      const err = e instanceof ClientApiError ? e : new ClientApiError(500, "UNKNOWN", "Something went wrong. Try again.");
      setErrors(err.fields);
      toast.error(err.message);
      if (err.status === 401 && err.code === "UNAUTHENTICATED") router.push("/login");
      return undefined;
    } finally {
      setPending(false);
    }
  }, [router]);
  return { pending, errors, run };
}
