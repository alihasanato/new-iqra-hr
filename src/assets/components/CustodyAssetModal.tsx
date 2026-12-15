import React from "react";
import {
  X,
  Plus,
  Package,
  Laptop,
  Printer,
  AlertCircle,
  CheckCircle2,
  Clock,
  Trash2,
  Edit3,
  Check,
} from "lucide-react";
import type { Employee } from "../../types/index.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { IqraLogo } from "../../shared/components/IqraLogo.js";
import { useCustodyAssetModal } from "../hooks/useCustodyAssetModal.js";

interface CustodyAssetModalProps {
  employee: Employee | null;
  onClose: () => void;
  onAssetUpdated?: () => void;
}

export const CustodyAssetModal: React.FC<CustodyAssetModalProps> = ({
  employee,
  onClose,
  onAssetUpdated,
}) => {
  const { t, isRtl } = useLanguage();
  const {
    assets,
    categories,
    brands,
    isLoading,
    activeTab,
    editingAsset,
    name,
    category,
    newCategoryInput,
    isAddingNewCategory,
    brand,
    newBrandInput,
    isAddingNewBrand,
    serialNumber,
    specs,
    purchaseDate,
    purchasePrice,
    currency,
    warrantyStatus,
    warrantyExpiryDate,
    notes,
    assignedDate,
    status,
    isSubmitting,
    errorMessage,
    successMessage,
    can,
    openNewAssetForm,
    openAssetList,
    openReceipt,
    handleSubmitAsset,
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
  } = useCustodyAssetModal(employee, onAssetUpdated);

  if (!employee) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-950/70 rounded-lg border border-cyan-800/80 text-cyan-400">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-100">
                  {t("asset.custody_of")} {employee.fullName}
                </h2>
                <span className="font-mono text-xs text-cyan-400 bg-cyan-950/60 border border-cyan-800/50 px-2 py-0.5 rounded">
                  {employee.id}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {employee.jobTitle} · {employee.section} ·{" "}
                <strong className="text-cyan-300 font-mono tabular-nums">
                  {assets.length}
                </strong>{" "}
                {t("asset.title")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab switch */}
            <div className="flex items-center p-0.5 bg-slate-800 rounded-lg text-xs">
              <button
                onClick={openAssetList}
                className={`px-3 py-1 rounded-md transition-colors ${
                  activeTab === "list"
                    ? "bg-cyan-500 text-slate-950 font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {t("action.view_assets")} ({assets.length})
              </button>
              <button
                onClick={openNewAssetForm}
                className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1 ${
                  activeTab === "form"
                    ? "bg-cyan-500 text-slate-950 font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {editingAsset ? t("action.edit") : t("asset.add_new")}
                </span>
              </button>
              {assets.length > 0 && (
                <button
                  onClick={openReceipt}
                  className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1 ${
                    activeTab === "receipt"
                      ? "bg-cyan-500 text-slate-950 font-semibold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t("asset.handover_receipt")}</span>
                </button>
              )}
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 text-xs text-slate-300">
          {errorMessage && (
            <div className="mb-4 p-3 bg-rose-950/60 border border-rose-800/80 rounded-lg text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 bg-emerald-950/60 border border-emerald-800/80 rounded-lg text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* TAB 1: LIST OF ASSETS */}
          {activeTab === "list" && (
            <div>
              {isLoading ? (
                <div className="py-12 text-center text-slate-500">
                  <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <span>{t("app.saving")}</span>
                </div>
              ) : assets.length === 0 ? (
                <div className="py-12 text-center text-slate-500 bg-slate-950/40 rounded-xl border border-slate-800/80 p-8">
                  <Package className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-300">
                    {t("asset.no_assets")}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    {t("asset.subtitle")}
                  </p>
                  <button
                    onClick={openNewAssetForm}
                    className="mt-4 px-4 py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold rounded-lg text-xs inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t("asset.add_new")}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {assets.map((asset) => {
                      const isWarrantyValid = asset.warrantyStatus === "Valid";

                      return (
                        <div
                          key={asset.id}
                          className="bg-slate-950/60 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between transition-colors group"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <Laptop className="w-4 h-4 text-cyan-400 shrink-0" />
                                  <span className="font-bold text-slate-100 text-xs">
                                    {asset.name}
                                  </span>
                                </div>
                                <span className="text-[10px] text-cyan-400 font-mono mt-0.5 block">
                                  {asset.category} ·{" "}
                                  <strong className="text-slate-300">
                                    {asset.brand}
                                  </strong>
                                </span>
                              </div>

                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                  asset.status === "Assigned"
                                    ? "bg-emerald-950/60 border-emerald-800/80 text-emerald-300"
                                    : asset.status === "Returned"
                                      ? "bg-slate-800 border-slate-700 text-slate-300"
                                      : "bg-rose-950/60 border-rose-800/80 text-rose-300"
                                }`}
                              >
                                {t(
                                  `asset.${asset.status.toLowerCase()}`,
                                  asset.status,
                                )}
                              </span>
                            </div>

                            {/* Tech specs */}
                            <p className="text-[11px] text-slate-300 font-mono bg-slate-900/80 p-2 rounded border border-slate-800/80 my-2 leading-relaxed">
                              {asset.specs ||
                                "No technical specifications provided"}
                            </p>

                            {/* Details grid */}
                            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 mt-2">
                              <div>
                                <span className="text-slate-500 block">
                                  {t("asset.serialNumber")}
                                </span>
                                <strong className="font-mono text-cyan-300 text-[11px] tracking-wide select-all">
                                  {asset.serialNumber}
                                </strong>
                              </div>

                              <div>
                                <span className="text-slate-500 block">
                                  {t("asset.warrantyStatus")}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 font-semibold ${isWarrantyValid ? "text-emerald-400" : "text-amber-400"}`}
                                >
                                  {isWarrantyValid ? (
                                    <CheckCircle2 className="w-3 h-3" />
                                  ) : (
                                    <Clock className="w-3 h-3" />
                                  )}
                                  {t(
                                    `asset.${asset.warrantyStatus === "Valid" ? "valid" : asset.warrantyStatus === "Expired" ? "expired" : "no_warranty"}`,
                                  )}
                                  {asset.warrantyExpiryDate &&
                                    ` (${asset.warrantyExpiryDate})`}
                                </span>
                              </div>

                              <div>
                                <span className="text-slate-500 block">
                                  {t("asset.purchasePrice")}
                                </span>
                                <strong className="font-mono tabular-nums text-slate-200">
                                  ${asset.purchasePrice.toLocaleString()}{" "}
                                  {asset.currency}
                                </strong>
                              </div>

                              <div>
                                <span className="text-slate-500 block">
                                  {t("asset.assignedDate")}
                                </span>
                                <span className="font-mono text-slate-300">
                                  {asset.assignedDate}
                                </span>
                              </div>
                            </div>

                            {asset.notes && (
                              <p className="text-[10px] text-slate-400 italic mt-2 border-t border-slate-800/60 pt-1.5">
                                <strong>{t("asset.notes")}:</strong>{" "}
                                {asset.notes}
                              </p>
                            )}
                          </div>

                          {/* Card bottom actions */}
                          <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5 mt-3 text-[10px]">
                            <span className="font-mono text-slate-500">
                              {asset.id}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                data-asset-id={asset.id}
                                onClick={handleEditButtonClick}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded transition-colors inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{t("action.edit")}</span>
                              </button>
                              <button
                                data-asset-id={asset.id}
                                onClick={handleDeleteButtonClick}
                                className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors"
                                title={t("action.delete")}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ADD / EDIT CUSTODY ASSET FORM */}
          {activeTab === "form" && (
            <form onSubmit={handleSubmitAsset} className="space-y-4">
              <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800 space-y-4">
                <div className="text-xs font-bold text-cyan-400 uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center justify-between">
                  <span>
                    {editingAsset ? t("asset.edit") : t("asset.add_new")}
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal">
                    {t("asset.serial_unique_hint")}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {/* Name */}
                  <div className="col-span-full sm:col-span-2">
                    <label className="block text-slate-400 mb-1">
                      {t("asset.name")} *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. MacBook Pro 16 M3 Max, Dell Monitor 27, iPad Air..."
                      value={name}
                      onChange={handleNameChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                    />
                  </div>

                  {/* Serial Number (Unique) */}
                  <div>
                    <label className="block text-slate-400 mb-1">
                      {t("asset.serialNumber")} * (Unique)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. C02GF389MD6R"
                      value={serialNumber}
                      onChange={handleSerialNumberChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  {/* Category (Dynamic List) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400">
                        {t("asset.category")} *
                      </label>
                      <button
                        type="button"
                        onClick={toggleAddingNewCategory}
                        className="text-[10px] text-cyan-400 hover:underline"
                      >
                        {isAddingNewCategory
                          ? "Select Existing"
                          : "+ New Category"}
                      </button>
                    </div>
                    {isAddingNewCategory ? (
                      <input
                        type="text"
                        placeholder="Enter new category name..."
                        value={newCategoryInput}
                        onChange={handleNewCategoryChange}
                        className="w-full bg-slate-950 border border-cyan-500/80 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none"
                      />
                    ) : (
                      <select
                        value={category}
                        onChange={handleCategoryChange}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                      >
                        {categories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Brand (Dynamic List) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400">
                        {t("asset.brand")} *
                      </label>
                      <button
                        type="button"
                        onClick={toggleAddingNewBrand}
                        className="text-[10px] text-cyan-400 hover:underline"
                      >
                        {isAddingNewBrand ? "Select Existing" : "+ New Brand"}
                      </button>
                    </div>
                    {isAddingNewBrand ? (
                      <input
                        type="text"
                        placeholder="Enter new brand name..."
                        value={newBrandInput}
                        onChange={handleNewBrandChange}
                        className="w-full bg-slate-950 border border-cyan-500/80 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none"
                      />
                    ) : (
                      <select
                        value={brand}
                        onChange={handleBrandChange}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                      >
                        {brands.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Custody Status */}
                  <div>
                    <label className="block text-slate-400 mb-1">
                      {t("asset.status")}
                    </label>
                    <select
                      value={status}
                      onChange={handleStatusChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Assigned">{t("asset.assigned")}</option>
                      <option value="Returned">{t("asset.returned")}</option>
                      <option value="Damaged">{t("asset.damaged")}</option>
                      <option value="Lost">{t("asset.lost")}</option>
                    </select>
                  </div>

                  {/* Technical Specs */}
                  <div className="col-span-full">
                    <label className="block text-slate-400 mb-1">
                      {t("asset.specs")}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. M3 Pro 12-Core, 36GB RAM, 1TB SSD, 140W USB-C Charger..."
                      value={specs}
                      onChange={handleSpecsChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  {/* Purchase Date */}
                  <div>
                    <label className="block text-slate-400 mb-1">
                      {t("asset.purchaseDate")}
                    </label>
                    <input
                      type="date"
                      value={purchaseDate}
                      onChange={handlePurchaseDateChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  {/* Purchase Price */}
                  <div>
                    <label className="block text-slate-400 mb-1">
                      {t("asset.purchasePrice")}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={0}
                        value={purchasePrice}
                        onChange={handlePurchasePriceChange}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                      <select
                        value={currency}
                        onChange={handleCurrencyChange}
                        className="bg-slate-950 border border-slate-800 rounded px-2 text-xs text-slate-300"
                      >
                        <option value="USD">USD</option>
                        <option value="SAR">SAR</option>
                        <option value="AED">AED</option>
                        <option value="JOD">JOD</option>
                      </select>
                    </div>
                  </div>

                  {/* Assigned Date */}
                  <div>
                    <label className="block text-slate-400 mb-1">
                      {t("asset.assignedDate")}
                    </label>
                    <input
                      type="date"
                      value={assignedDate}
                      onChange={handleAssignedDateChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  {/* Warranty Status */}
                  <div>
                    <label className="block text-slate-400 mb-1">
                      {t("asset.warrantyStatus")}
                    </label>
                    <select
                      value={warrantyStatus}
                      onChange={handleWarrantyStatusChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Valid">{t("asset.valid")}</option>
                      <option value="Expired">{t("asset.expired")}</option>
                      <option value="No Warranty">
                        {t("asset.no_warranty")}
                      </option>
                    </select>
                  </div>

                  {/* Warranty Expiry Date (if valid) */}
                  {warrantyStatus === "Valid" && (
                    <div>
                      <label className="block text-slate-400 mb-1">
                        {t("asset.warrantyExpiry")} *
                      </label>
                      <input
                        type="date"
                        required
                        value={warrantyExpiryDate}
                        onChange={handleWarrantyExpiryDateChange}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  )}

                  {/* Notes */}
                  <div className="col-span-full">
                    <label className="block text-slate-400 mb-1">
                      {t("asset.notes")}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Mint condition, charger, protective case, bag included..."
                      value={notes}
                      onChange={handleNotesChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={openAssetList}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs transition-colors"
                >
                  {t("action.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold rounded-lg text-xs transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? t("app.saving")
                      : editingAsset
                        ? t("action.save")
                        : t("asset.add_new")}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: PRINTABLE HANDOVER RECEIPT (إقرار استلام عهدة رسمي) */}
          {activeTab === "receipt" && (
            <div className="flex flex-col items-center">
              <div
                id="printable-asset-receipt-area"
                className="w-full max-w-2xl bg-white text-slate-900 p-8 rounded-xl shadow-lg border border-slate-300 select-none text-right font-sans"
                dir="rtl"
              >
                {/* Receipt Header */}
                <div className="flex items-center justify-between border-b-2 border-cyan-600 pb-4 mb-6">
                  <div className="flex items-center gap-3">
                    <IqraLogo
                      size="sm"
                      lightBackground={true}
                      showWordmark={true}
                    />
                  </div>
                  <div className="text-left font-mono text-[10px] text-slate-500">
                    <div>
                      Ref: IQRA-AST-REC-{employee.id.replace("IQRA-EMP-", "")}
                    </div>
                    <div>Date: {new Date().toLocaleDateString("ar-SA")}</div>
                  </div>
                </div>

                <div className="text-center mb-6">
                  <h2 className="text-base font-extrabold text-slate-900">
                    إقرار واستمارة استلام عهدة وأصول تقنية
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    قسم تقنية المعلومات والشؤون الإدارية - منظومة اقرأ
                  </p>
                </div>

                {/* Employee Info Block */}
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      اسم الموظف المستلم:
                    </span>
                    <strong className="text-slate-900">
                      {employee.fullName}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      الرقم الوظيفي:
                    </span>
                    <strong className="font-mono text-cyan-800">
                      {employee.id}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      المسمى الوظيفي:
                    </span>
                    <strong className="text-slate-800">
                      {employee.jobTitle}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      القسم / المشروع:
                    </span>
                    <strong className="text-slate-800">
                      {employee.section}
                    </strong>
                  </div>
                </div>

                {/* Assets Table */}
                <div className="border border-slate-300 rounded-lg overflow-hidden mb-6">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">اسم الجهاز / العهدة</th>
                        <th className="py-2.5 px-3">الشركة والتصنيف</th>
                        <th className="py-2.5 px-3">
                          الرقم التسلسلي (Serial Number)
                        </th>
                        <th className="py-2.5 px-3">الحالة والملحقات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      {assets.map((ast, idx) => (
                        <tr key={ast.id} className="hover:bg-slate-50/50">
                          <td className="py-2 px-3 font-mono">{idx + 1}</td>
                          <td className="py-2 px-3 font-bold text-slate-900">
                            {ast.name}
                          </td>
                          <td className="py-2 px-3 text-slate-700">
                            {ast.brand} ({ast.category.split("/")[0]})
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-slate-800 tracking-wider">
                            {ast.serialNumber}
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            {ast.notes || "سليم مع الشاحن"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Handover Pledge Statement */}
                <div className="text-[11px] text-slate-700 leading-relaxed bg-cyan-50/50 p-4 rounded-lg border border-cyan-200/80 mb-6">
                  <p className="font-semibold text-slate-900 mb-1">
                    تعهد وإقرار الموظف المستلم:
                  </p>
                  أقر أنا الموقع أدناه بأنني استلمت الأجهزة والعهد التقنية
                  الموضحة أعلاه بحالة جيدة وسليمة وصالحة للعمل، وأتعهد بالمحافظة
                  عليها واستخدامها في نطاق مهام عملي الرسمي لدى منظومة اقرأ،
                  والالتزام بإعادتها فور طلب الإدارة أو عند انتهاء فترة الخدمة
                  أو التكليف.
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-8 pt-4 border-t border-slate-300 text-xs">
                  <div>
                    <span className="text-slate-500 block mb-8">
                      توقيع الموظف المستلم:
                    </span>
                    <div className="border-b border-slate-400 w-44"></div>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      التاريخ: ........................
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-8">
                      مسؤول تقنية المعلومات / الموارد البشرية:
                    </span>
                    <div className="border-b border-slate-400 w-44"></div>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      الختم والاعتماد الرسمي
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 mt-4">
                <button
                  onClick={handlePrintReceipt}
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Printer className="w-4 h-4" />
                  <span>{t("action.print")}</span>
                </button>
                <button
                  onClick={openAssetList}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
                >
                  {t("action.close")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
