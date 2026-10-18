import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Package,
  Printer,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  Trash2,
  Edit3,
  Search,
  Check,
  Tag,
  Laptop,
} from "lucide-react";
import { Employee, CustodyAsset } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { IqraLogo } from "./IqraLogo.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { SearchableSelect } from "./SearchableSelect.js";

interface EmployeeCustodyPageProps {
  employee: Employee;
  onBack: () => void;
  onAssetUpdated?: () => void;
}

export const EmployeeCustodyPage: React.FC<EmployeeCustodyPageProps> = ({
  employee,
  onBack,
  onAssetUpdated,
}) => {
  const { authFetch, can } = useAuth();
  const { t, isRtl } = useLanguage();

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  const [assets, setAssets] = useState<CustodyAsset[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"list" | "form" | "receipt">(
    "list",
  );
  const [editingAsset, setEditingAsset] = useState<CustodyAsset | null>(null);

  // Form State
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

  // Custom Delete Confirm Dialog state
  const [assetToDelete, setAssetToDelete] = useState<CustodyAsset | null>(null);

  const fetchEmployeeAssets = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch(`/api/assets?employeeId=${employee.id}`);
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
        if (data.categories) setCategories(data.categories);
        if (data.brands) setBrands(data.brands);
        if (!category && data.categories?.length > 0)
          setCategory(data.categories[0]);
        if (!brand && data.brands?.length > 0) setBrand(data.brands[0]);
      }
    } catch (err) {
      console.error("Failed to fetch custody assets:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployeeAssets();
  }, [employee]);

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

  const handleSubmitAsset = async (e: React.FormEvent) => {
    e.preventDefault();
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
      const method = editingAsset ? "PUT" : "POST";

      const res = await authFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to save asset");
      } else {
        setSuccessMessage(
          editingAsset
            ? "تم تحديث بيانات العهدة بنجاح."
            : "تم تسجيل العهدة وتسليمها للموظف بنجاح.",
        );
        resetForm();
        fetchEmployeeAssets();
        if (onAssetUpdated) onAssetUpdated();
        setTimeout(() => setActiveTab("list"), 900);
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message || "Error occurred while saving custody asset",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Perform Delete using Custom Themed Confirmation Modal
  const handleConfirmDeleteAsset = async () => {
    if (!assetToDelete) return;
    try {
      const res = await authFetch(`/api/assets/${assetToDelete.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchEmployeeAssets();
        if (onAssetUpdated) onAssetUpdated();
      }
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setAssetToDelete(null);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-200">
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
            title={isRtl ? "العودة" : "Back"}
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{isRtl ? "العودة للسجل" : "Back to Directory"}</span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Package className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>{t("asset.custody_of")}</span>
                <span className="text-cyan-700 dark:text-cyan-400 font-extrabold">
                  {employee.fullName}
                </span>
              </h1>
              <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                {employee.id}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t("asset.subtitle")}
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-xs">
          <button
            onClick={() => {
              resetForm();
              setActiveTab("list");
            }}
            className={`px-3 py-1.5 rounded-lg transition-colors font-semibold ${
              activeTab === "list"
                ? "bg-cyan-500 text-slate-950 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            {t("action.view_assets")} ({assets.length})
          </button>
          <button
            onClick={() => {
              resetForm();
              setActiveTab("form");
            }}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors font-semibold ${
              activeTab === "form"
                ? "bg-cyan-500 text-slate-950 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{editingAsset ? t("asset.edit") : t("asset.add_new")}</span>
          </button>
          <button
            onClick={() => setActiveTab("receipt")}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors font-semibold ${
              activeTab === "receipt"
                ? "bg-cyan-500 text-slate-950 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t("asset.handover_receipt")}</span>
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div className="space-y-6">
        {/* TAB 1: ASSETS LIST */}
        {activeTab === "list" && (
          <div className="space-y-4">
            {assets.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-sm">
                <Laptop className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
                  {t("asset.no_assets")}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-5">
                  {isRtl
                    ? "لم يتم تسجيل أي أجهزة أو معدات تقنية في عهدة هذا الموظف حتى الآن. انقر على الزر أدناه لتسليم عهدة جديدة."
                    : "No technical assets assigned to this employee. Click below to register new hardware."}
                </p>
                <button
                  onClick={() => {
                    resetForm();
                    setActiveTab("form");
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-xl transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t("asset.add_new")}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:border-cyan-500/50 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400 block">
                            {asset.category} · {asset.brand}
                          </span>
                          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                            {asset.name}
                          </h2>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            asset.status === "Assigned"
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60"
                              : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60"
                          }`}
                        >
                          {t(
                            `asset.${asset.status.toLowerCase()}`,
                            asset.status,
                          )}
                        </span>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800/70 mb-3 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">
                            {t("asset.serialNumber")}:
                          </span>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                            {asset.serialNumber}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">
                            {t("asset.purchasePrice")}:
                          </span>
                          <span className="font-mono text-slate-800 dark:text-slate-200">
                            {asset.purchasePrice} {asset.currency}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">
                            {t("asset.warrantyStatus")}:
                          </span>
                          <span
                            className={`font-semibold flex items-center gap-1 ${
                              asset.warrantyStatus === "Valid"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-slate-400"
                            }`}
                          >
                            {asset.warrantyStatus === "Valid" && (
                              <ShieldCheck className="w-3 h-3" />
                            )}
                            <span>{asset.warrantyStatus}</span>
                            {asset.warrantyExpiryDate && (
                              <span className="font-mono text-[10px]">
                                ({asset.warrantyExpiryDate})
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      {asset.specs && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mb-3">
                          <strong>المواصفات:</strong> {asset.specs}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                      <span className="text-[10px] text-slate-400 font-mono">
                        {t("asset.assignedDate")}: {asset.assignedDate}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(asset)}
                          className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title={t("action.edit")}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setAssetToDelete(asset)}
                          className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title={t("action.delete")}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ADD / EDIT CUSTODY ASSET FORM */}
        {activeTab === "form" && (
          <form
            onSubmit={handleSubmitAsset}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5 text-xs text-slate-700 dark:text-slate-300"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2">
              <Package className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>{editingAsset ? t("asset.edit") : t("asset.add_new")}</span>
            </h2>

            {errorMessage && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 rounded-xl text-rose-700 dark:text-rose-300 font-semibold">
                {errorMessage}
              </div>
            )}
            {successMessage && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-emerald-700 dark:text-emerald-300 font-semibold">
                {successMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {/* Asset Name */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.name")} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: MacBook Pro 16 M3 Max"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>

              {/* Dynamic Category List */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.category")} *
                </label>
                <SearchableSelect
                  value={category}
                  onChange={setCategory}
                  options={categories}
                  allowCustom={true}
                  placeholder={
                    isRtl
                      ? "اختر أو اكتب تصنيفاً..."
                      : "Select or type category..."
                  }
                  searchPlaceholder={
                    isRtl
                      ? "ابحث أو أضف تصنيفاً جديداً..."
                      : "Search or type new category..."
                  }
                  required
                />
              </div>

              {/* Dynamic Brand List */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.brand")} *
                </label>
                <SearchableSelect
                  value={brand}
                  onChange={setBrand}
                  options={brands}
                  allowCustom={true}
                  placeholder={
                    isRtl
                      ? "اختر أو اكتب علامة تجارية..."
                      : "Select or type brand..."
                  }
                  searchPlaceholder={
                    isRtl
                      ? "ابحث أو أضف علامة تجارية جديدة..."
                      : "Search or type new brand..."
                  }
                  required
                />
              </div>

              {/* Unique Serial Number */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.serialNumber")} * (فريد)
                </label>
                <input
                  type="text"
                  required
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="SN-98234-XYZ"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-cyan-500 shadow-xs"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  {t("asset.serial_unique_hint")}
                </span>
              </div>

              {/* Purchase Price */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.purchasePrice")}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(Number(e.target.value))}
                    className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-cyan-500 shadow-xs"
                  />
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-20 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-2 text-slate-900 dark:text-slate-100 text-xs shadow-xs"
                  >
                    <option value="USD">USD</option>
                    <option value="SAR">SAR</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>

              {/* Purchase Date */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.purchaseDate")}
                </label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>

              {/* Warranty Status & Expiry Date */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.warrantyStatus")}
                </label>
                <select
                  value={warrantyStatus}
                  onChange={(e) => setWarrantyStatus(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs font-semibold"
                >
                  <option value="Valid">{t("asset.valid")}</option>
                  <option value="Expired">{t("asset.expired")}</option>
                  <option value="No Warranty">{t("asset.no_warranty")}</option>
                </select>
              </div>

              {warrantyStatus === "Valid" && (
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                    {t("asset.warrantyExpiry")} *
                  </label>
                  <input
                    type="date"
                    required
                    value={warrantyExpiryDate}
                    onChange={(e) => setWarrantyExpiryDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-cyan-400 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none shadow-xs"
                  />
                </div>
              )}

              {/* Custody Status */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.status")}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs"
                >
                  <option value="Assigned">{t("asset.assigned")}</option>
                  <option value="Returned">{t("asset.returned")}</option>
                  <option value="Damaged">{t("asset.damaged")}</option>
                  <option value="Lost">{t("asset.lost")}</option>
                </select>
              </div>

              {/* Specifications */}
              <div className="col-span-full">
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.specs")}
                </label>
                <input
                  type="text"
                  value={specs}
                  onChange={(e) => setSpecs(e.target.value)}
                  placeholder="المعالج، الذاكرة العشوائية، السعة التخزينية، حجم الشاشة..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>

              {/* Notes */}
              <div className="col-span-full">
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("asset.notes")}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ملاحظات حول حالة الجهاز وملحقاته (الشاحن، الحقيبة، المحول)..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab("list")}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl transition-colors font-semibold"
              >
                {t("action.cancel")}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 px-6 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-md shadow-cyan-500/20 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>
                  {editingAsset ? t("action.save") : t("asset.add_new")}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: CUSTODY HANDOVER RECEIPT (إقرار استلام عهدة رسمي) */}
        {activeTab === "receipt" && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t("asset.handover_receipt")}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  إقرار رسمي بتسليم واستلام العهد والأصول التقنية، معد للطباعة
                  الفورية وتوقيع الموظف وإدارة الموارد البشرية.
                </p>
              </div>
              <button
                onClick={handlePrintReceipt}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-md transition-colors text-xs"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الإقرار (A4)</span>
              </button>
            </div>

            {/* Printable Receipt Paper Container */}
            <div
              id="printable-asset-receipt-area"
              className="bg-white text-slate-900 p-8 rounded-xl border border-slate-300 shadow-md max-w-3xl mx-auto my-4 space-y-6"
            >
              <div className="flex items-center justify-between border-b-2 border-cyan-600 pb-4">
                <IqraLogo size="md" showWordmark={true} />
                <div className="text-right">
                  <h3 className="text-base font-extrabold text-slate-900">
                    نموذج إقرار استلام عهدة تقنية
                  </h3>
                  <span className="text-xs text-slate-500 font-mono">
                    DOCUMENT REF: IQRA-ASSET-{employee.id}-
                    {new Date().getFullYear()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-500 block">
                    اسم الموظف المستلم:
                  </span>
                  <strong className="text-slate-900 text-sm">
                    {employee.fullName}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">الرقم الوظيفي:</span>
                  <strong className="font-mono text-slate-900">
                    {employee.id}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">المسمى الوظيفي:</span>
                  <strong className="text-slate-900">
                    {employee.jobTitle}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">القسم / الإدارة:</span>
                  <strong className="text-slate-900">{employee.section}</strong>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  الأصول والأجهزة المسلمة:
                </h4>
                <table className="w-full text-xs text-right border-collapse border border-slate-300">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="p-2 border border-slate-300">#</th>
                      <th className="p-2 border border-slate-300">
                        اسم العهدة / الجهاز
                      </th>
                      <th className="p-2 border border-slate-300">التصنيف</th>
                      <th className="p-2 border border-slate-300">العلامة</th>
                      <th className="p-2 border border-slate-300">
                        الرقم التسلسلي
                      </th>
                      <th className="p-2 border border-slate-300">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((a, i) => (
                      <tr key={a.id} className="border-b border-slate-200">
                        <td className="p-2 border border-slate-300 font-mono">
                          {i + 1}
                        </td>
                        <td className="p-2 border border-slate-300 font-bold">
                          {a.name}
                        </td>
                        <td className="p-2 border border-slate-300">
                          {a.category}
                        </td>
                        <td className="p-2 border border-slate-300">
                          {a.brand}
                        </td>
                        <td className="p-2 border border-slate-300 font-mono font-bold text-cyan-800">
                          {a.serialNumber}
                        </td>
                        <td className="p-2 border border-slate-300">
                          {a.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="text-[11px] text-slate-600 space-y-1 bg-slate-50 p-4 rounded-lg border border-slate-200 leading-relaxed">
                <p className="font-bold text-slate-900">إقرار وتعهد المستلم:</p>
                <p>
                  أقر أنا الموظف المذكور أعلاه بأنني قد استلمت الأجهزة والمعدات
                  التقنية الموضحة في هذا الإقرار بحالة سليمة وجاهزة للاستخدام،
                  وأتعهد بالمحافظة عليها واستخدامها في مهام العمل المؤسسي المكلف
                  بها، وإعادتها فور طلب الإدارة أو عند انتهاء علاقة العمل.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-300 text-xs text-center">
                <div>
                  <span className="block text-slate-500 mb-6">
                    توقيع الموظف المستلم:
                  </span>
                  <div className="w-48 h-0.5 bg-slate-400 mx-auto" />
                  <span className="block text-slate-400 text-[10px] mt-1">
                    التاريخ: {new Date().toLocaleDateString("ar-SA")}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500 mb-6">
                    توقيع مسؤول الموارد البشرية والعهد:
                  </span>
                  <div className="w-48 h-0.5 bg-slate-400 mx-auto" />
                  <span className="block text-slate-400 text-[10px] mt-1">
                    التاريخ: {new Date().toLocaleDateString("ar-SA")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Custom Themed Confirmation Modal for Deleting Custody Asset */}
      <ConfirmDialog
        isOpen={Boolean(assetToDelete)}
        variant="danger"
        title={isRtl ? "حذف العهدة التقنية" : "Delete Custody Asset"}
        message={
          isRtl
            ? `هل أنت متأكد من رغبتك في حذف العهدة "${assetToDelete?.name}" ذات الرقم التسلسلي (${assetToDelete?.serialNumber})؟ سيتم تسجيل هذه العملية بسجل الرقابة.`
            : `Are you sure you want to delete asset "${assetToDelete?.name}" with serial number (${assetToDelete?.serialNumber})? This operation will be audit-logged.`
        }
        confirmLabel={isRtl ? "حذف العهدة" : "Delete Asset"}
        cancelLabel={isRtl ? "إلغاء" : "Cancel"}
        onConfirm={handleConfirmDeleteAsset}
        onCancel={() => setAssetToDelete(null)}
      />
    </div>
  );
};
