import { getTranslation } from "../../context/LanguageContext.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import type { SearchableOption } from "../../shared/components/SearchableSelect.js";
import type { CustodyAsset, Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";
import { usePagination } from "../../shared/hooks/usePagination.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";

export function useCustodyAssets(
  employees: Employee[],
  onOpenManageEmployeeAssets: (employee: Employee) => void,
) {
  const { authFetch } = useAuth();
  const { isRtl } = useLanguage();
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);
  const [assets, setAssets] = useState<CustodyAsset[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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

  const fetchAssets = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await authFetch("/api/assets");
      if (response.ok) {
        const data = await response.json();
        setAssets(data.assets || []);
        if (data.categories) setCategories(data.categories);
        if (data.brands) setBrands(data.brands);
      }
    } catch (error) {
      console.error("Failed to load custody assets:", error);
    } finally {
      setIsLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void fetchAssets();
  }, [fetchAssets]);

  useAppDataRefresh(fetchAssets);

  const filteredAssets = useMemo(() => {
    const query = searchTerm.toLowerCase();
    return assets.filter((item) => {
      const matchesSearch =
        !searchTerm ||
        item.name.toLowerCase().includes(query) ||
        item.serialNumber.toLowerCase().includes(query) ||
        item.employeeName.toLowerCase().includes(query) ||
        item.employeeId.toLowerCase().includes(query) ||
        item.specs.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.brand.toLowerCase().includes(query);
      const matchesEmployee =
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
        matchesEmployee &&
        matchesCategory &&
        matchesBrand &&
        matchesStatus &&
        matchesWarranty
      );
    });
  }, [
    assets,
    searchTerm,
    selectedEmployeeId,
    selectedCategory,
    selectedBrand,
    selectedStatus,
    selectedWarranty,
  ]);
  const resetKey = JSON.stringify([
    searchTerm,
    selectedEmployeeId,
    selectedCategory,
    selectedBrand,
    selectedStatus,
    selectedWarranty,
  ]);
  const pagination = usePagination(
    filteredAssets,
    pageSize,
    resetKey,
    "iqra_hr.assets.pagination",
    isLoading,
  );

  const stats = useMemo(
    () => ({
      total: assets.length,
      assigned: assets.filter((asset) => asset.status === "Assigned").length,
      underWarranty: assets.filter((asset) => asset.warrantyStatus === "Valid")
        .length,
      returned: assets.filter((asset) => asset.status === "Returned").length,
    }),
    [assets],
  );
  const employeeFilterOptions = useMemo<SearchableOption[]>(
    () => [
      {
        value: "ALL",
        label: getTranslation("ui.inline.all_custodians", isRtl ? "ar" : "en"),
      },
      ...employeeOptions,
    ],
    [employeeOptions, isRtl],
  );
  const categoryOptions = useMemo<SearchableOption[]>(
    () => [
      {
        value: "ALL",
        label: getTranslation("ui.inline.all_categories", isRtl ? "ar" : "en"),
      },
      ...categories.map((category) => ({
        value: category,
        label: category,
      })),
    ],
    [categories, isRtl],
  );
  const brandOptions = useMemo<SearchableOption[]>(
    () => [
      {
        value: "ALL",
        label: getTranslation("ui.inline.all_brands", isRtl ? "ar" : "en"),
      },
      ...brands.map((brand) => ({ value: brand, label: brand })),
    ],
    [brands, isRtl],
  );
  const pageRows = useMemo(
    () =>
      pagination.pageItems.map((asset) => ({
        asset,
        employee: employees.find(
          (employee) => employee.id === asset.employeeId,
        ),
        isWarrantyValid: asset.warrantyStatus === "Valid",
      })),
    [employees, pagination.pageItems],
  );
  const handleSearchChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setSearchTerm(event.currentTarget.value),
    [setSearchTerm],
  );
  const handleStatusChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      setSelectedStatus(event.currentTarget.value),
    [setSelectedStatus],
  );
  const handleWarrantyChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      setSelectedWarranty(event.currentTarget.value),
    [setSelectedWarranty],
  );
  const handleQuickAssignment = useCallback(() => {
    const employee = employees[0];
    if (employee) onOpenManageEmployeeAssets(employee);
  }, [employees, onOpenManageEmployeeAssets]);
  const handleOpenEmployeeAssets = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const employee = employees.find(
        (item) => item.id === event.currentTarget.dataset.employeeId,
      );
      if (employee) onOpenManageEmployeeAssets(employee);
    },
    [employees, onOpenManageEmployeeAssets],
  );

  return {
    assets,
    categories,
    brands,
    isLoading,
    searchTerm,
    setSearchTerm,
    selectedEmployeeId,
    setSelectedEmployeeId,
    selectedCategory,
    setSelectedCategory,
    selectedBrand,
    setSelectedBrand,
    selectedStatus,
    setSelectedStatus,
    selectedWarranty,
    setSelectedWarranty,
    pageSize,
    setPageSize,
    employeeOptions,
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
    ...pagination,
  };
}
