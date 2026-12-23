import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent, MouseEvent } from "react";
import type { CustodyAsset, Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";

type AssetTab = "list" | "form" | "receipt";

export function useCustodyAssetModal(
  employee: Employee | null,
  onAssetUpdated?: () => void,
) {
  const { authFetch, can } = useAuth();
  const { t } = useLanguage();
  const [assets, setAssets] = useState<CustodyAsset[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AssetTab>("list");
  const [editingAsset, setEditingAsset] = useState<CustodyAsset | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [brand, setBrand] = useState("");
  const [newBrandInput, setNewBrandInput] = useState("");
  const [isAddingNewBrand, setIsAddingNewBrand] = useState(false);
  const [serialNumber, setSerialNumber] = useState("");
  const [specs, setSpecs] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [purchasePrice, setPurchasePrice] = useState(1200);
  const [currency, setCurrency] = useState("USD");
  const [warrantyStatus, setWarrantyStatus] = useState<
    "Valid" | "Expired" | "No Warranty"
  >("Valid");
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState("2027-01-01");
  const [notes, setNotes] = useState("");
  const [assignedDate, setAssignedDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [status, setStatus] = useState<
    "Assigned" | "Returned" | "Damaged" | "Lost"
  >("Assigned");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchEmployeeAssets = useCallback(async () => {
    if (!employee) return;
    setIsLoading(true);
    try {
      const response = await authFetch(`/api/assets?employeeId=${employee.id}`);
      if (response.ok) {
        const data = await response.json();
        setAssets(data.assets || []);
        if (data.categories) {
          setCategories(data.categories);
          setCategory((current) => current || data.categories[0] || "");
        }
        if (data.brands) {
          setBrands(data.brands);
          setBrand((current) => current || data.brands[0] || "");
        }
      }
    } catch (error) {
      console.error("Failed to fetch custody assets:", error);
    } finally {
      setIsLoading(false);
    }
  }, [authFetch, employee]);

  useEffect(() => {
    void fetchEmployeeAssets();
  }, [fetchEmployeeAssets]);

  useAppDataRefresh(fetchEmployeeAssets);

  const resetForm = useCallback(() => {
    setEditingAsset(null);
    setName("");
    setSerialNumber("");
    setSpecs("");
    setPurchasePrice(1200);
    setWarrantyStatus("Valid");
    setWarrantyExpiryDate("2027-01-01");
    setNotes("");
    setStatus("Assigned");
    setIsAddingNewCategory(false);
    setIsAddingNewBrand(false);
    setErrorMessage(null);
  }, []);

  const openNewAssetForm = useCallback(() => {
    resetForm();
    setActiveTab("form");
  }, [resetForm]);

  const openAssetList = useCallback(() => {
    resetForm();
    setActiveTab("list");
  }, [resetForm]);

  const openReceipt = useCallback(() => setActiveTab("receipt"), []);

  const handleOpenEdit = useCallback((asset: CustodyAsset) => {
    setEditingAsset(asset);
    setName(asset.name);
    setCategory(asset.category);
    setBrand(asset.brand);
    setSerialNumber(asset.serialNumber);
    setSpecs(asset.specs);
    setPurchaseDate(asset.purchaseDate);
    setPurchasePrice(asset.purchasePrice);
    setCurrency(asset.currency);
    setWarrantyStatus(asset.warrantyStatus);
    setWarrantyExpiryDate(asset.warrantyExpiryDate || "");
    setNotes(asset.notes || "");
    setAssignedDate(asset.assignedDate);
    setStatus(asset.status);
    setActiveTab("form");
  }, []);

  const handleSubmitAsset = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (!employee) return;
      setErrorMessage(null);
      setSuccessMessage(null);

      const finalCategory = isAddingNewCategory
        ? newCategoryInput.trim()
        : category;
      const finalBrand = isAddingNewBrand ? newBrandInput.trim() : brand;
      if (!name || !serialNumber || !finalCategory || !finalBrand) {
        setErrorMessage(
          t(
            "field.required_error",
            "Please fill in required fields: Name, Serial Number, Category, and Brand.",
          ),
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const payload = {
          employeeId: employee.id,
          name,
          category: finalCategory,
          brand: finalBrand,
          serialNumber: serialNumber.trim(),
          specs,
          purchaseDate,
          purchasePrice: Number(purchasePrice) || 0,
          currency,
          warrantyStatus,
          warrantyExpiryDate:
            warrantyStatus === "Valid" ? warrantyExpiryDate : undefined,
          notes,
          assignedDate,
          status,
        };
        const url = editingAsset
          ? `/api/assets/${editingAsset.id}`
          : "/api/assets";
        const method = editingAsset ? "PUT" : "POST";
        const response = await authFetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const responseData = await response.json();
        if (!response.ok) {
          setErrorMessage(
            responseData.error || "Failed to save custody asset.",
          );
          return;
        }

        setSuccessMessage(
          editingAsset
            ? t("action.saved", "Asset updated successfully.")
            : t("action.saved", "Asset registered to custody successfully."),
        );
        resetForm();
        void fetchEmployeeAssets();
        setActiveTab("list");
        onAssetUpdated?.();
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Error communicating with server.",
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      assignedDate,
      authFetch,
      brand,
      category,
      currency,
      editingAsset,
      employee,
      fetchEmployeeAssets,
      isAddingNewBrand,
      isAddingNewCategory,
      name,
      newBrandInput,
      newCategoryInput,
      notes,
      onAssetUpdated,
      purchaseDate,
      purchasePrice,
      resetForm,
      serialNumber,
      specs,
      status,
      t,
      warrantyExpiryDate,
      warrantyStatus,
    ],
  );

  const handleDeleteAsset = useCallback(
    async (asset: CustodyAsset) => {
      if (
        !window.confirm(
          `${t("action.confirm_delete")}: ${asset.name} (${asset.serialNumber})?`,
        )
      ) {
        return;
      }
      try {
        const response = await authFetch(`/api/assets/${asset.id}`, {
          method: "DELETE",
        });
        if (response.ok) {
          void fetchEmployeeAssets();
          onAssetUpdated?.();
        }
      } catch (error) {
        console.error("Failed to delete asset:", error);
      }
    },
    [authFetch, fetchEmployeeAssets, onAssetUpdated, t],
  );
  const toggleAddingNewCategory = useCallback(
    () => setIsAddingNewCategory((current) => !current),
    [],
  );
  const toggleAddingNewBrand = useCallback(
    () => setIsAddingNewBrand((current) => !current),
    [],
  );
  const handleNameChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setName(event.currentTarget.value),
    [],
  );
  const handleCategoryChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      setCategory(event.currentTarget.value),
    [],
  );
  const handleNewCategoryChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setNewCategoryInput(event.currentTarget.value),
    [],
  );
  const handleBrandChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      setBrand(event.currentTarget.value),
    [],
  );
  const handleNewBrandChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setNewBrandInput(event.currentTarget.value),
    [],
  );
  const handleSerialNumberChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setSerialNumber(event.currentTarget.value),
    [],
  );
  const handleStatusChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      setStatus(event.currentTarget.value as CustodyAsset["status"]),
    [],
  );
  const handleSpecsChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setSpecs(event.currentTarget.value),
    [],
  );
  const handlePurchaseDateChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setPurchaseDate(event.currentTarget.value),
    [],
  );
  const handlePurchasePriceChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setPurchasePrice(Number(event.currentTarget.value)),
    [],
  );
  const handleCurrencyChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      setCurrency(event.currentTarget.value),
    [],
  );
  const handleAssignedDateChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setAssignedDate(event.currentTarget.value),
    [],
  );
  const handleWarrantyStatusChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      setWarrantyStatus(
        event.currentTarget.value as CustodyAsset["warrantyStatus"],
      ),
    [],
  );
  const handleWarrantyExpiryDateChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setWarrantyExpiryDate(event.currentTarget.value),
    [],
  );
  const handleNotesChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setNotes(event.currentTarget.value),
    [],
  );
  const handlePrintReceipt = useCallback(() => window.print(), []);
  const handleEditButtonClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const asset = assets.find(
        (item) => item.id === event.currentTarget.dataset.assetId,
      );
      if (asset) handleOpenEdit(asset);
    },
    [assets, handleOpenEdit],
  );
  const handleDeleteButtonClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const asset = assets.find(
        (item) => item.id === event.currentTarget.dataset.assetId,
      );
      if (asset) void handleDeleteAsset(asset);
    },
    [assets, handleDeleteAsset],
  );

  return {
    assets,
    categories,
    brands,
    isLoading,
    activeTab,
    editingAsset,
    name,
    setName,
    category,
    setCategory,
    newCategoryInput,
    setNewCategoryInput,
    isAddingNewCategory,
    setIsAddingNewCategory,
    brand,
    setBrand,
    newBrandInput,
    setNewBrandInput,
    isAddingNewBrand,
    setIsAddingNewBrand,
    serialNumber,
    setSerialNumber,
    specs,
    setSpecs,
    purchaseDate,
    setPurchaseDate,
    purchasePrice,
    setPurchasePrice,
    currency,
    setCurrency,
    warrantyStatus,
    setWarrantyStatus,
    warrantyExpiryDate,
    setWarrantyExpiryDate,
    notes,
    setNotes,
    assignedDate,
    setAssignedDate,
    status,
    setStatus,
    isSubmitting,
    errorMessage,
    successMessage,
    can,
    resetForm,
    openNewAssetForm,
    openAssetList,
    openReceipt,
    handleOpenEdit,
    handleSubmitAsset,
    handleDeleteAsset,
    toggleAddingNewCategory,
    toggleAddingNewBrand,
    handleNameChange,
    handleCategoryChange,
    handleNewCategoryChange,
    handleBrandChange,
    handleNewBrandChange,
    handleSerialNumberChange,
    handleStatusChange,
    handleSpecsChange,
    handlePurchaseDateChange,
    handlePurchasePriceChange,
    handleCurrencyChange,
    handleAssignedDateChange,
    handleWarrantyStatusChange,
    handleWarrantyExpiryDateChange,
    handleNotesChange,
    handlePrintReceipt,
    handleEditButtonClick,
    handleDeleteButtonClick,
  };
}
