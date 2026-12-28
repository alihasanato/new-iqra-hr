import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import {
  Search,
  Plus,
  Laptop,
  Clock,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import type { Employee } from "../../types/index.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { SearchableSelect } from "../../shared/components/SearchableSelect.js";
import { Pagination } from "../../shared/components/Pagination.js";
import { useCustodyAssets } from "../hooks/useCustodyAssets.js";

interface CustodyAssetViewProps {
  employees: Employee[];
  onOpenManageEmployeeAssets: (employee: Employee) => void;
}

export const CustodyAssetView: React.FC<CustodyAssetViewProps> = ({
  employees,
  onOpenManageEmployeeAssets,
}) => {
  const { t, isRtl } = useLanguage();
  const {
    assets,
    categories,
    brands,
    isLoading,
    searchTerm,
    selectedEmployeeId,
    setSelectedEmployeeId,
    selectedCategory,
    setSelectedCategory,
    selectedBrand,
    setSelectedBrand,
    selectedStatus,
    selectedWarranty,
    pageSize,
    setPageSize,
    searchEmployeeOptions,
    employeeFilterOptions,
    categoryOptions,
    brandOptions,
    filteredAssets,
    stats,
    pageRows,
    handleSearchChange,
    handleStatusChange,
    handleWarrantyChange,
    handleQuickAssignment,
    handleOpenEmployeeAssets,
    currentPage,
    setCurrentPage,
    totalPages,
  } = useCustodyAssets(employees, onOpenManageEmployeeAssets);

  return (
    <div className="flex flex-col gap-4">
      {/* Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {getTranslation("ui.inline.total_assets", isRtl ? "ar" : "en")}
          </span>
          <div className="text-xl font-bold text-cyan-600 dark:text-cyan-400 font-mono mt-1 tabular-nums">
            {stats.total}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {getTranslation("ui.inline.in_custody", isRtl ? "ar" : "en")}
          </span>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1 tabular-nums">
            {stats.assigned}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {getTranslation("ui.inline.under_warranty", isRtl ? "ar" : "en")}
          </span>
          <div className="text-xl font-bold text-cyan-700 dark:text-cyan-300 font-mono mt-1 tabular-nums">
            {stats.underWarranty}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {getTranslation("ui.inline.returned", isRtl ? "ar" : "en")}
          </span>
          <div className="text-xl font-bold text-slate-700 dark:text-slate-300 font-mono mt-1 tabular-nums">
            {stats.returned}
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className={`absolute ${isRtl ? "right-3" : "left-3"} top-2.5 w-4 h-4 text-slate-400`}
            />
            <input
              type="text"
              placeholder={t("action.search")}
              value={searchTerm}
              onChange={handleSearchChange}
              className={`w-full ${isRtl ? "pr-9 pl-4" : "pl-9 pr-4"} py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 shadow-xs`}
            />
          </div>

          {/* Filter by Employee */}
          <div className="w-56">
            <SearchableSelect
              value={selectedEmployeeId}
              onChange={setSelectedEmployeeId}
              options={employeeFilterOptions}
              searchOptions={searchEmployeeOptions}
              pinnedOptionValues={["ALL"]}
              placeholder={getTranslation("ui.inline.filter_employee", isRtl ? "ar" : "en")}
            />
          </div>

          {/* Filter by Category */}
          <div className="w-48">
            <SearchableSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categoryOptions}
              placeholder={getTranslation("ui.inline.filter_category", isRtl ? "ar" : "en")}
            />
          </div>

          {/* Filter by Brand */}
          <div className="w-48">
            <SearchableSelect
              value={selectedBrand}
              onChange={setSelectedBrand}
              options={brandOptions}
              placeholder={getTranslation("ui.inline.filter_brand", isRtl ? "ar" : "en")}
            />
          </div>

          {/* Filter by Status */}
          <select
            value={selectedStatus}
            onChange={handleStatusChange}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500 shadow-xs"
          >
            <option value="ALL">{t("asset.filter_status")}</option>
            <option value="Assigned">{t("asset.assigned")}</option>
            <option value="Returned">{t("asset.returned")}</option>
            <option value="Damaged">{t("asset.damaged")}</option>
            <option value="Lost">{t("asset.lost")}</option>
          </select>

          {/* Filter by Warranty */}
          <select
            value={selectedWarranty}
            onChange={handleWarrantyChange}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500 shadow-xs"
          >
            <option value="ALL">{t("asset.filter_warranty")}</option>
            <option value="Valid">{t("asset.valid")}</option>
            <option value="Expired">{t("asset.expired")}</option>
            <option value="No Warranty">{t("asset.no_warranty")}</option>
          </select>
        </div>

        {/* Quick assignment button */}
        {employees.length > 0 && (
          <button
            onClick={handleQuickAssignment}
            className="flex items-center gap-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-sm shadow-cyan-500/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("asset.add_new")}</span>
          </button>
        )}
      </div>

      {/* Assets High-Density Grid Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 font-semibold tracking-wide">
                <th className="py-3 px-4">{t("asset.id")}</th>
                <th className="py-3 px-4">{t("asset.device_brand")}</th>
                <th className="py-3 px-4">{t("asset.serialNumber")}</th>
                {/* <th className="py-3 px-4">المواصفات التقنية</th> */}
                <th className="py-3 px-4">{t("asset.assigned_employee")}</th>
                <th className="py-3 px-4">{t("asset.warrantyStatus")}</th>
                <th className="py-3 px-4">{t("field.status")}</th>
                <th className="py-3 px-4 text-right">{t("asset.manage_custody")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    {t("asset.loading")}
                  </td>
                </tr>
              ) : filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    {t("asset.no_matching_assets")}
                  </td>
                </tr>
              ) : (
                pageRows.map(({ asset, employee: emp, isWarrantyValid }) => (
                  <tr
                    key={asset.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group"
                  >
                    {/* ID */}
                    <td className="py-3 px-4 font-mono font-bold text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                      {asset.id}
                    </td>

                    {/* Name & Category */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Laptop className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                        <span>{asset.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        <strong className="text-slate-700 dark:text-slate-300">
                          {asset.brand}
                        </strong>{" "}
                        · {asset.category}
                      </div>
                    </td>

                    {/* Serial Number (Unique) */}
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-cyan-700 dark:text-cyan-300 font-semibold text-[11px] select-all">
                      {asset.serialNumber}
                    </td>

                    {/* Specs */}
                    {/* <td
                        className="py-3 px-4 text-slate-600 dark:text-slate-300 text-[11px] font-mono max-w-xs truncate"
                        title={asset.specs}
                      >
                        {asset.specs?.length > 20
                          ? `${asset.specs?.slice(0, 20)}...`
                          : asset.specs || "—"}
                      </td> */}

                    {/* Custodian Employee */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {asset.employeeName}
                      </div>
                      <div className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400">
                        {asset.employeeId}
                      </div>
                    </td>

                    {/* Warranty */}
                    <td className="py-3 px-4 whitespace-nowrap text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isWarrantyValid
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {isWarrantyValid ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span>
                          {t(
                            `asset.${asset.warrantyStatus === "Valid" ? "valid" : asset.warrantyStatus === "Expired" ? "expired" : "no_warranty"}`,
                          )}
                        </span>
                      </span>
                      {asset.warrantyExpiryDate && (
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {asset.warrantyExpiryDate}
                        </div>
                      )}
                    </td>

                    {/* Custody Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          asset.status === "Assigned"
                            ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300"
                            : asset.status === "Returned"
                              ? "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                              : "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {t(`asset.${asset.status.toLowerCase()}`)}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        data-employee-id={emp?.id}
                        onClick={handleOpenEmployeeAssets}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-cyan-700 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-cyan-300 rounded-lg text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-xs"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>{t("asset.open_employee_custody")}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="py-3 px-4 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {t("asset.showing_count_prefix")}{" "}
            <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
              {filteredAssets.length}
            </strong>{" "}
            {t("asset.showing_count_between")}{" "}
            <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
              {assets.length}
            </strong>{" "}
            {t("asset.showing_count_suffix")}
          </span>
          <span className="text-slate-500">
            {t("asset.serials_unique_note")}
          </span>
        </div>
        <Pagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredAssets.length}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
};
