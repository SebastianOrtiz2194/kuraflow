import { useCallback, useEffect, useRef, useState } from 'react';

interface Result<T> {
  key: string;
  data: T | null;
  failed: boolean;
}

/**
 * Loads the data of a page. A new key loads again, and answers for an old key are thrown away.
 * With null as the key it waits.
 */
export function useLoad<T>(key: string | null, load: () => Promise<T>) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const loader = useRef(load);

  useEffect(() => {
    loader.current = load;
  });

  useEffect(() => {
    if (key === null) return;
    let isCurrent = true;
    loader.current().then(
      data => {
        if (isCurrent) setResult({ key, data, failed: false });
      },
      error => {
        console.error(`Could not load "${key}":`, error);
        if (isCurrent) setResult({ key, data: null, failed: true });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [key, attempt]);

  const retry = useCallback(() => {
    setResult(null);
    setAttempt(count => count + 1);
  }, []);

  const current = result?.key === key ? result : null;
  return { data: current?.data ?? null, failed: current?.failed ?? false, retry };
}
