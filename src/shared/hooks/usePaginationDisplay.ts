import { useCallback, useId } from "react";
import type { ChangeEvent } from "react";
import { useLanguage } from "../../context/LanguageContext.js";

interface PaginationOptions {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function usePaginationDisplay({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: PaginationOptions) {
  const { isRtl } = useLanguage();
  const selectId = useId();
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);
  const handlePageSizeChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      onPageSizeChange(Number(event.currentTarget.value)),
    [onPageSizeChange],
  );
  const goToPreviousPage = useCallback(
    () => onPageChange(currentPage - 1),
    [currentPage, onPageChange],
  );
  const goToNextPage = useCallback(
    () => onPageChange(currentPage + 1),
    [currentPage, onPageChange],
  );

  return {
    isRtl,
    selectId,
    start,
    end,
    pageSizes: [10, 25, 50, 100],
    handlePageSizeChange,
    goToPreviousPage,
    goToNextPage,
  };
}
