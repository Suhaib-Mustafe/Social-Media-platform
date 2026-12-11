import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeError, type AppError } from "@/lib/errors";
import type { Paginated } from "@/types/models";

export function useInfiniteItems<T>(
  loader: (cursor: string | null) => Promise<Paginated<T>>,
  key: string,
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [moreError, setMoreError] = useState<AppError | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const cursorRef = useRef<string | null>(null);
  const hasMoreRef = useRef(true);
  const busyRef = useRef(false);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const keyRef = useRef(key);
  keyRef.current = key;

  const loadPage = useCallback(async (reset: boolean) => {
    if (busyRef.current) return;
    if (!reset && !hasMoreRef.current) return;
    busyRef.current = true;

    if (reset) {
      setLoading(true);
      setError(null);
      setMoreError(null);
      cursorRef.current = null;
      hasMoreRef.current = true;
      setHasMore(true);
    } else {
      setLoadingMore(true);
      setMoreError(null);
    }

    try {
      const result = await loaderRef.current(reset ? null : cursorRef.current);
      setItems((current) => {
        if (reset) return result.items;
        const seen = new Set(
          current
            .map((item) => (typeof item === "object" && item !== null && "id" in item ? String(item.id) : ""))
            .filter(Boolean),
        );
        return [
          ...current,
          ...result.items.filter((item) => {
            const id = typeof item === "object" && item !== null && "id" in item ? String(item.id) : "";
            return !id || !seen.has(id);
          }),
        ];
      });
      cursorRef.current = result.nextCursor;
      hasMoreRef.current = Boolean(result.nextCursor);
      setHasMore(Boolean(result.nextCursor));
    } catch (caught) {
      const normalized = normalizeError(caught);
      if (reset) setError(normalized);
      else setMoreError(normalized);
    } finally {
      busyRef.current = false;
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadPage(true);
  }, [key, loadPage]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadPage(true);
  }, [loadPage]);

  const loadMore = useCallback(async () => {
    await loadPage(false);
  }, [loadPage]);

  const removeItem = useCallback((predicate: (item: T) => boolean) => {
    setItems((current) => current.filter((item) => !predicate(item)));
  }, []);

  const updateItem = useCallback((predicate: (item: T) => boolean, update: (item: T) => T) => {
    setItems((current) => current.map((item) => (predicate(item) ? update(item) : item)));
  }, []);

  const prependItem = useCallback((item: T) => {
    setItems((current) => [item, ...current]);
  }, []);

  return {
    items,
    setItems,
    loading,
    loadingMore,
    refreshing,
    error,
    moreError,
    hasMore,
    refresh,
    loadMore,
    removeItem,
    updateItem,
    prependItem,
  };
}
