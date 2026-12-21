"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "./api";
import { useAuth } from "./auth";

type State<T> = { key: string | null; data: T | null; error: string | null };

/**
 * Loads `path` with the session token. Loads again when the path or the session changes,
 * or when `reload()` is called. Pass null to skip loading.
 */
export function useApiData<T>(path: string | null) {
  const { call } = useAuth();
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<State<T>>({ key: null, data: null, error: null });

  useEffect(() => {
    if (!path) {
      return;
    }
    let active = true;
    call<T>(path).then(
      (data) => active && setState({ key: path, data, error: null }),
      (e) =>
        active &&
        setState({ key: path, data: null, error: e instanceof ApiError ? e.message : "No pudimos cargar los datos" }),
    );
    return () => {
      active = false;
    };
  }, [path, call, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = state.key === path ? state : { data: null, error: null };
  return { data: current.data, error: current.error, reload };
}
