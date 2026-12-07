import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client';

interface Options {
  /** Refetch on this interval (ms) without showing the loading state again. */
  intervalMs?: number;
}

/**
 * Loads data from the API. Refetches when `deps` change, when reload() is called,
 * and (optionally) on an interval, which is how the pages stay up to date without WebSockets.
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = [], options: Options = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const fetcherRef = useRef(fetcher);

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    let cancelled = false;
    fetcherRef
      .current()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  const { intervalMs } = options;
  useEffect(() => {
    if (!intervalMs) return;
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload };
}
