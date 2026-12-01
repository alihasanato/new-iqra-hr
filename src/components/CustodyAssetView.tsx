import React, { useState, useEffect } from "react";
import {
  Search,
  Plus,
  Laptop,
  Clock,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { CustodyAsset, Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { SearchableSelect } from "./SearchableSelect.js";
import { Pagination } from "./Pagination.js";
import { usePagination } from "../hooks/usePagination.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useEmployeeSearchOptions } from "../hooks/useEmployeeSearchOptions.js";

interface CustodyAssetViewProps {
  employees: Employee[];
  onOpenManageEmployeeAssets: (employee: Employee) => void;
}

export const CustodyAssetView: React.FC<CustodyAssetViewProps> = ({
  employees,
  onOpenManageEmployeeAssets,
}) => {
  const { authFetch, can } = useAuth();
  const { t, isRtl } = useLanguage();
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);

  const [assets, setAssets] = useState<CustodyAsset[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search & Filters
  const [searchTerm, setSearchTerm] = usePersistentState(
    "iqra_hr.assets.search",
    "",
  );
  const [selectedEmployeeId, setSelectedEmployeeId] = usePersistentState(
    "iqra_hr.assets.employee",
    "ALL",
  );
  const [selectedCategory, setSelectedCategory] = usePersistentState(
    "iqra_hr.assets.category",
    "ALL",
  );
  const [selectedBrand, setSelectedBrand] = usePersistentState(
    "iqra_hr.assets.brand",
    "ALL",
  );
  const [selectedStatus, setSelectedStatus] = usePersistentState(
    "iqra_hr.assets.status",
    "ALL",
  );
  const [selectedWarranty, setSelectedWarranty] = usePersistentState(
    "iqra_hr.assets.warranty",
    "ALL",
  );
  const [pageSize, setPageSize] = usePersistentState(
    "iqra_hr.assets.pageSize",
    25,
  );

  const fetchAssets = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch("/api/assets");
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
        if (data.categories) setCategories(data.categories);
        if (data.brands) setBrands(data.brands);
      }
    } catch (err) {
      console.error("Failed to load custody assets:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const filteredAssets = assets.filter((item) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      item.name.toLowerCase().includes(q) ||
      item.serialNumber.toLowerCase().includes(q) ||
      item.employeeName.toLowerCase().includes(q) ||
      item.employeeId.toLowerCase().includes(q) ||
      item.specs.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.brand.toLowerCase().includes(q);

    const matchesEmp =
      selectedEmployeeId === "ALL" || item.employeeId === selectedEmployeeId;
    const matchesCategory =
      selectedCategory === "ALL" || item.category === selectedCategory;
    const matchesBrand =
      selectedBrand === "ALL" || item.brand === selectedBrand;
    const matchesStatus =
      selectedStatus === "ALL" || item.status === selectedStatus;
    const matchesWarranty =
      selectedWarranty === "ALL" || item.warrantyStatus === selectedWarranty;

    return (
      matchesSearch &&
      matchesEmp &&
      matchesCategory &&
      matchesBrand &&
      matchesStatus &&
      matchesWarranty
    );
  });
  const { currentPage, setCurrentPage, totalPages, pageItems } = usePagination(
    filteredAssets,
    pageSize,
    JSON.stringify([
      searchTerm,
      selectedEmployeeId,
      selectedCategory,
      selectedBrand,
      selectedStatus,
      selectedWarranty,
    ]),
    "iqra_hr.assets.pagination",
    isLoading,
  );

  // Calculate statistics
  const totalAssetsCount = assets.length;
  const activeAssignedCount = assets.filter(
    (a) => a.status === "Assigned",
  ).length;
  const underWarrantyCount = assets.filter(
    (a) => a.warrantyStatus === "Valid",
  ).length;
  const returnedCount = assets.filter((a) => a.status === "Returned").length;

  return (
    <div className="flex flex-col gap-4">
      {/* Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "إجمالي الأصول والعهد" : "Total Assets"}
          </span>
          <div className="text-xl font-bold text-cyan-600 dark:text-cyan-400 font-mono mt-1 tabular-nums">
            {totalAssetsCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "مسلمة على ذمة الموظفين" : "In Custody"}
          </span>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1 tabular-nums">
            {activeAssignedCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "تحت الضمان الساري" : "Under Warranty"}
          </span>
          <div className="text-xl font-bold text-cyan-700 dark:text-cyan-300 font-mono mt-1 tabular-nums">
            {underWarrantyCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "مسترجعة للمستودع" : "Returned"}
          </span>
          <div className="text-xl font-bold text-slate-700 dark:text-slate-300 font-mono mt-1 tabular-nums">
            {returnedCount}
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
              placeholder={t(
                "action.search",
                "Search assets, serial numbers, specs, employees...",
              )}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full ${isRtl ? "pr-9 pl-4" : "pl-9 pr-4"} py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 shadow-xs`}
            />
          </div>

          {/* Filter by Employee */}
          <div className="w-56">
            <SearchableSelect
              value={selectedEmployeeId}
              onChange={setSelectedEmployeeId}
              options={[
                {
                  value: "ALL",
                  label: isRtl ? "جميع الموظفين" : "All Custodians",
                },
                ...employeeOptions,
              ]}
              searchOptions={searchEmployeeOptions}
              pinnedOptionValues={["ALL"]}
              placeholder={isRtl ? "تصفية بالموظف..." : "Filter employee..."}
            />
          </div>

          {/* Filter by Category */}
          <div className="w-48">
            <SearchableSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={[
                {
                  value: "ALL",
                  label: isRtl ? "جميع التصنيفات " : "All Categories",
                },
                ...categories.map((cat) => ({ value: cat, label: cat })),
              ]}
              placeholder={isRtl ? "تصفية بالتصنيف..." : "Filter category..."}
            />
          </div>

          {/* Filter by Brand */}
          <div className="w-48">
            <SearchableSelect
              value={selectedBrand}
              onChange={setSelectedBrand}
              options={[
                {
                  value: "ALL",
                  label: isRtl ? "جميع الشركات" : "All Brands",
                },
                ...brands.map((b) => ({ value: b, label: b })),
              ]}
              placeholder={isRtl ? "تصفية بالشركة..." : "Filter brand..."}
            />
          </div>

          {/* Filter by Status */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500 shadow-xs"
          >
            <option value="ALL">حالة العهدة</option>
            <option value="Assigned">{t("asset.assigned")}</option>
            <option value="Returned">{t("asset.returned")}</option>
            <option value="Damaged">{t("asset.damaged")}</option>
            <option value="Lost">{t("asset.lost")}</option>
          </select>

          {/* Filter by Warranty */}
          <select
            value={selectedWarranty}
            onChange={(e) => setSelectedWarranty(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500 shadow-xs"
          >
            <option value="ALL">الضمان</option>
            <option value="Valid">{t("asset.valid")}</option>
            <option value="Expired">{t("asset.expired")}</option>
            <option value="No Warranty">{t("asset.no_warranty")}</option>
          </select>
        </div>

        {/* Quick assignment button */}
        {employees.length > 0 && (
          <button
            onClick={() => onOpenManageEmployeeAssets(employees[0])}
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
                <th className="py-3 px-4">كود الأصل</th>
                <th className="py-3 px-4">الجهاز والشركة</th>
                <th className="py-3 px-4">الرقم التسلسلي</th>
                {/* <th className="py-3 px-4">المواصفات التقنية</th> */}
                <th className="py-3 px-4">الموظف المستلم</th>
                <th className="py-3 px-4">الضمان</th>
                <th className="py-3 px-4">الحالة</th>
                <th className="py-3 px-4 text-right">إدارة العهدة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    جاري تحميل سجل الأصول والعهد...
                  </td>
                </tr>
              ) : filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    لا توجد عهد مطابقة لمعايير البحث الحالية.
                  </td>
                </tr>
              ) : (
                pageItems.map((asset) => {
                  const emp = employees.find((e) => e.id === asset.employeeId);
                  const isWarrantyValid = asset.warrantyStatus === "Valid";

                  return (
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
                          {t(
                            `asset.${asset.status.toLowerCase()}`,
                            asset.status,
                          )}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => {
                            if (emp) {
                              onOpenManageEmployeeAssets(emp);
                            }
                          }}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-cyan-700 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-cyan-300 rounded-lg text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-xs"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>فتح عهدة الموظف</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="py-3 px-4 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            عرض{" "}
            <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
              {filteredAssets.length}
            </strong>{" "}
            من إجمالي{" "}
            <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
              {assets.length}
            </strong>{" "}
            أصل تقني
          </span>
          <span className="text-slate-500">
            جميع الأرقام التسلسلية فريدة ومسجلة بسجل الرقابة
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
