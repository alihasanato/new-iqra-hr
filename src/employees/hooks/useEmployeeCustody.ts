import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent, MouseEvent } from "react";
import type { CustodyAsset, Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";

export function useEmployeeCustody(
  employee: Employee,
  onAssetUpdated?: () => void,
) {
  const { authFetch } = useAuth();
  const { t } = useLanguage();
  const [assets, setAssets] = useState<CustodyAsset[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"list" | "form" | "receipt">(
    "list",
  );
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
  const [assetToDelete, setAssetToDelete] = useState<CustodyAsset | null>(null);

  const fetchEmployeeAssets = async () => {
    setIsLoading(true);
    try {
      const response = await authFetch(`/api/assets?employeeId=${employee.id}`);
      if (response.ok) {
        const data = await response.json();
        setAssets(data.assets || []);
        if (data.categories) setCategories(data.categories);
        if (data.brands) setBrands(data.brands);
        if (!category && data.categories?.length > 0) {
          setCategory(data.categories[0]);
        }
        if (!brand && data.brands?.length > 0) setBrand(data.brands[0]);
      }
    } catch (error) {
      console.error("Failed to fetch custody assets:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchEmployeeAssets();
  }, [employee]);

  useAppDataRefresh(fetchEmployeeAssets);

  const resetForm = () => {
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
  };
  const handleAddAsset = () => {
    resetForm();
    setActiveTab("form");
  };
  const handleSelectListTab = () => {
    resetForm();
    setActiveTab("list");
  };
  const handleTabAction = (event: MouseEvent<HTMLButtonElement>) => {
    const tab = event.currentTarget.dataset.tab;
    if (tab === "list" || tab === "form" || tab === "receipt") {
      setActiveTab(tab);
    }
  };
  const handleAssetAction = (event: MouseEvent<HTMLButtonElement>) => {
    const asset = assets.find(
      (item) => item.id === event.currentTarget.dataset.assetId,
    );
    if (!asset) return;
    if (event.currentTarget.dataset.assetAction === "edit") {
      handleOpenEdit(asset);
    } else if (event.currentTarget.dataset.assetAction === "delete") {
      setAssetToDelete(asset);
    }
  };

  const handleOpenEdit = (asset: CustodyAsset) => {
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
  };

  const handleSubmitAsset = async (event: FormEvent) => {
    event.preventDefault();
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
        name,
        category: finalCategory,
        brand: finalBrand,
        serialNumber,
        specs,
        purchaseDate,
        purchasePrice: Number(purchasePrice),
        currency,
        warrantyStatus,
        warrantyExpiryDate:
          warrantyStatus === "Valid" ? warrantyExpiryDate : undefined,
        notes,
        employeeId: employee.id,
        assignedDate,
        status,
      };
      const url = editingAsset
        ? `/api/assets/${editingAsset.id}`
        : "/api/assets";
      const response = await authFetch(url, {
        method: editingAsset ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.error || "Failed to save asset");
      } else {
        setSuccessMessage(
          editingAsset
            ? "تم تحديث بيانات العهدة بنجاح."
            : "تم تسجيل العهدة وتسليمها للموظف بنجاح.",
        );
        resetForm();
        void fetchEmployeeAssets();
        onAssetUpdated?.();
        setTimeout(() => setActiveTab("list"), 900);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Error occurred while saving custody asset",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeleteAsset = async () => {
    if (!assetToDelete) return;
    try {
      const response = await authFetch(`/api/assets/${assetToDelete.id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        void fetchEmployeeAssets();
        onAssetUpdated?.();
      }
    } catch (error) {
      console.error("Delete error:", error);
    } finally {
      setAssetToDelete(null);
    }
  };
  const handleCancelDelete = () => setAssetToDelete(null);
  const handleCategoryChange = (value: string) => setCategory(value);
  const handleBrandChange = (value: string) => setBrand(value);
  const handleFieldChange = (
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const input = event.currentTarget as HTMLInputElement;
    const value = input.value;
    switch (input.dataset.field) {
      case "name":
        setName(value);
        break;
      case "serialNumber":
        setSerialNumber(value);
        break;
      case "purchasePrice":
        setPurchasePrice(Number(value));
        break;
      case "currency":
        setCurrency(value);
        break;
      case "purchaseDate":
        setPurchaseDate(value);
        break;
      case "warrantyStatus":
        setWarrantyStatus(value as "Valid" | "Expired" | "No Warranty");
        break;
      case "warrantyExpiryDate":
        setWarrantyExpiryDate(value);
        break;
      case "status":
        setStatus(value as "Assigned" | "Returned" | "Damaged" | "Lost");
        break;
      case "specs":
        setSpecs(value);
        break;
      case "notes":
        setNotes(value);
        break;
    }
  };

  return {
    assets,
    categories,
    brands,
    isLoading,
    activeTab,
    setActiveTab,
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
    assetToDelete,
    setAssetToDelete,
    resetForm,
    handleAddAsset,
    handleSelectListTab,
    handleTabAction,
    handleAssetAction,
    handleOpenEdit,
    handleSubmitAsset,
    handleConfirmDeleteAsset,
    handleCancelDelete,
    handleCategoryChange,
    handleBrandChange,
    handleFieldChange,
    handlePrintReceipt: () => window.print(),
  };
}
