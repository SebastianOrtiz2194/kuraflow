import { useQuery } from '@tanstack/react-query';

/**
 * The data of a page. A new key loads again, and with null as the key it waits. When you come back, it shows the
 * data from before while it loads. With `once` it doesn't: it is new each time that it opens, and then stays as it is.
 */
export function useLoad<T>(key: string | null, load: () => Promise<T>, { once = false } = {}) {
  const { data, isError, refetch } = useQuery({
    queryKey: ['page', key],
    queryFn: async () => {
      try {
        return await load();
      } catch (error) {
        console.error(`Could not load "${key}":`, error);
        throw error;
      }
    },
    enabled: key !== null,
    ...(once && { staleTime: Infinity, gcTime: 0 }),
  });
  return { data: data ?? null, failed: isError && data === undefined, retry: () => void refetch() };
}
