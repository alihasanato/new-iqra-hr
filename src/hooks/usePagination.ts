import { useEffect, useState } from "react";

export function usePagination<T>(
  items: T[],
  pageSize: number,
  resetKey: string,
) {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [pageSize, resetKey]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const startIndex = (currentPage - 1) * pageSize;

  return {
    currentPage,
    setCurrentPage,
    totalPages,
    pageItems: items.slice(startIndex, startIndex + pageSize),
    startIndex,
  };
}
