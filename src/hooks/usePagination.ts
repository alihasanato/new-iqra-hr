import { useEffect, useRef } from "react";
import { usePersistentState } from "./usePersistentState.js";

export function usePagination<T>(
  items: T[],
  pageSize: number,
  resetKey: string,
  storageKey: string,
  isLoading = false,
) {
  const [currentPage, setCurrentPage] = usePersistentState(
    `${storageKey}.page`,
    1,
  );
  const previousResetKey = useRef(resetKey);
  const previousPageSize = useRef(pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    const shouldReset =
      previousPageSize.current !== pageSize ||
      previousResetKey.current !== resetKey;
    previousPageSize.current = pageSize;
    previousResetKey.current = resetKey;
    if (shouldReset) setCurrentPage(1);
  }, [pageSize, resetKey, setCurrentPage]);

  useEffect(() => {
    if (isLoading) return;
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [isLoading, setCurrentPage, totalPages]);

  const startIndex = (currentPage - 1) * pageSize;

  return {
    currentPage,
    setCurrentPage,
    totalPages,
    pageItems: items.slice(startIndex, startIndex + pageSize),
    startIndex,
  };
}
