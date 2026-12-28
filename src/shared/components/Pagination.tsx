import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import { usePaginationDisplay } from "../hooks/usePaginationDisplay.js";

interface PaginationProps {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
}) => {
  const {
    isRtl,
    selectId,
    start,
    end,
    pageSizes,
    handlePageSizeChange,
    goToPreviousPage,
    goToNextPage,
  } = usePaginationDisplay({
    currentPage,
    pageSize,
    totalItems,
    onPageChange,
    onPageSizeChange,
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
      <div className="flex items-center gap-2">
        <label htmlFor={selectId}>
          {getTranslation("ui.inline.rows_per_page", isRtl ? "ar" : "en")}
        </label>
        <select
          id={selectId}
          value={pageSize}
          onChange={handlePageSizeChange}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          {pageSizes.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span>
          {start}-{end} {getTranslation("ui.inline.of", isRtl ? "ar" : "en")} {totalItems}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={goToPreviousPage}
          disabled={currentPage <= 1}
          className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40 dark:border-slate-700"
        >
          {getTranslation("ui.inline.previous", isRtl ? "ar" : "en")}
        </button>
        <span>
          {getTranslation("ui.inline.page", isRtl ? "ar" : "en")} {currentPage} {getTranslation("ui.inline.of", isRtl ? "ar" : "en")}{" "}
          {totalPages}
        </span>
        <button
          type="button"
          onClick={goToNextPage}
          disabled={currentPage >= totalPages}
          className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40 dark:border-slate-700"
        >
          {getTranslation("ui.inline.next", isRtl ? "ar" : "en")}
        </button>
      </div>
    </div>
  );
};
