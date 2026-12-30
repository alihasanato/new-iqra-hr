import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import {
  Search,
  ChevronDown,
  Check,
  X,
  Plus,
  LoaderCircle,
} from "lucide-react";
import { useSearchableSelect } from "../hooks/useSearchableSelect.js";

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  disabled?: boolean;
}

export interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: (string | SearchableOption)[];
  searchOptions?: (query: string) => Promise<SearchableOption[]>;
  placeholder?: string;
  searchPlaceholder?: string;
  allowCustom?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  id?: string;
  name?: string;
  clearable?: boolean;
  pinnedOptionValues?: string[];
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
  searchOptions,
  placeholder,
  searchPlaceholder,
  allowCustom = false,
  disabled = false,
  required = false,
  className = "",
  id,
  name,
  clearable = false,
  pinnedOptionValues = [],
}) => {
  const {
    isRtl,
    isOpen,
    searchTerm,
    searchError,
    isSearching,
    containerRef,
    searchInputRef,
    selectedOption,
    filteredOptions,
    defaultPlaceholder,
    defaultSearchPlaceholder,
    hasExactMatch,
    toggleOpen,
    handleClear,
    handleCreateCustom,
    handleSearchChange,
    clearSearch,
    handleSearchKeyDown,
    handleOptionClick,
  } = useSearchableSelect({
    value,
    onChange,
    options,
    searchOptions,
    placeholder,
    searchPlaceholder,
    allowCustom,
    pinnedOptionValues,
  });

  return (
    <div
      ref={containerRef}
      className={`relative inline-block w-full text-xs ${className}`}
    >
      {/* Hidden input for HTML form submission compatibility */}
      {name && (
        <input
          type="hidden"
          name={name}
          id={id}
          value={value}
          required={required}
        />
      )}

      {/* Main Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        className={`w-full flex items-center justify-between gap-2 px-3 py-3 rounded-lg border text-left transition-all ${
          isOpen
            ? "border-cyan-500 ring-2 ring-cyan-500/20 bg-white dark:bg-slate-950"
            : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700"
        } ${
          disabled
            ? "opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-900"
            : "cursor-pointer"
        } text-slate-900 dark:text-slate-100 shadow-xs`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="truncate flex-1 text-left">
          {selectedOption ? (
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {selectedOption.label}
              {selectedOption.sublabel && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-1.5 font-normal">
                  ({selectedOption.sublabel})
                </span>
              )}
            </span>
          ) : value ? (
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {value}
            </span>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 font-normal">
              {defaultPlaceholder}
            </span>
          )}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              title={getTranslation("ui.inline.clear", isRtl ? "ar" : "en")}
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-500 transition-transform duration-150 ${
              isOpen ? "rotate-180 text-cyan-500" : ""
            }`}
          />
        </div>
      </button>

      {/* Dropdown Floating Menu */}
      {isOpen && (
        <div
          className="absolute z-50 left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
          style={{ minWidth: "220px" }}
        >
          {/* Search Header Input */}
          <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder={defaultSearchPlaceholder}
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
              onKeyDown={handleSearchKeyDown}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={clearSearch}
                className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            {isSearching && (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin text-cyan-600 dark:text-cyan-400" />
            )}
          </div>

          {/* Options List */}
          <div
            className="max-h-56 overflow-y-auto divide-y divide-slate-100/60 dark:divide-slate-800/60 p-1"
            role="listbox"
          >
            {/* Custom value entry option if allowCustom is active */}
            {allowCustom && searchTerm.trim() && !hasExactMatch && (
              <button
                type="button"
                onClick={handleCreateCustom}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs bg-cyan-50 dark:bg-cyan-950/50 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 text-cyan-700 dark:text-cyan-300 font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                <span className="truncate">
                  {getTranslation(
                    "ui.inline.add_as_new_option",
                    isRtl ? "ar" : "en",
                  ).replace("{value}", searchTerm.trim())}
                </span>
              </button>
            )}

            {searchError ? (
              <div className="py-6 text-center text-rose-500 text-xs">
                {searchError}
              </div>
            ) : isSearching ? (
              <div className="py-6 text-center text-slate-400 dark:text-slate-500 text-xs">
                {getTranslation("ui.inline.searching", isRtl ? "ar" : "en")}
              </div>
            ) : filteredOptions.length === 0 &&
              (!allowCustom || !searchTerm.trim()) ? (
              <div className="py-6 text-center text-slate-400 dark:text-slate-500 text-xs">
                {getTranslation("ui.inline.no_matching_options_found", isRtl ? "ar" : "en")}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.disabled}
                    data-option-value={opt.value}
                    onClick={handleOptionClick}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                      opt.disabled
                        ? "cursor-not-allowed bg-slate-50 text-slate-400 opacity-60 dark:bg-slate-950 dark:text-slate-500"
                        : isSelected
                          ? "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 font-semibold"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={opt.disabled || undefined}
                  >
                    <div className="min-w-0 flex-1 truncate text-left">
                      <div className="truncate font-medium">{opt.label}</div>
                      {opt.sublabel && (
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                          {opt.sublabel}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono">
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export interface SearchableMultiSelectProps {
  values: string[];
  onChange: (values: string[]) => void;
  options: SearchableOption[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export const SearchableMultiSelect: React.FC<SearchableMultiSelectProps> = ({
  values,
  onChange,
  options,
  placeholder,
  className = "",
  disabled = false,
}) => {
  const { isRtl } = useSearchableSelect({
    value: "",
    onChange: () => undefined,
    options,
  });
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleOutsideClick = (event: globalThis.MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () =>
      document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredOptions = options.filter(
    (option) =>
      !normalizedQuery ||
      option.label.toLowerCase().includes(normalizedQuery) ||
      option.value.toLowerCase().includes(normalizedQuery),
  );
  const selectedLabels = values
    .map(
      (value) =>
        options.find((option) => option.value === value)?.label || value,
    )
    .slice(0, 2);

  const toggleValue = (value: string) => {
    onChange(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value],
    );
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-left text-xs shadow-xs transition hover:border-cyan-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
      >
        <span className="min-w-0 flex-1 truncate">
          {values.length === 0 ? (
            <span className="text-slate-400">
              {placeholder ||
                (getTranslation("ui.inline.select_one_or_more", isRtl ? "ar" : "en"))}
            </span>
          ) : (
            <span className="font-medium">
              {selectedLabels.join(", ")}
              {values.length > 2 ? ` +${values.length - 2}` : ""}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950">
            <Search className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.currentTarget.value)}
              placeholder={
                getTranslation("ui.inline.search_values", isRtl ? "ar" : "en")
              }
              className="min-w-0 flex-1 bg-transparent text-xs outline-none"
              autoFocus
            />
            {values.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[10px] font-semibold text-rose-600 hover:text-rose-700"
              >
                {getTranslation("ui.inline.clear.8d6afa", isRtl ? "ar" : "en")}
              </button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                {getTranslation("ui.inline.no_matching_options", isRtl ? "ar" : "en")}
              </p>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = values.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => toggleValue(option.value)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs transition ${
                      isSelected
                        ? "bg-cyan-50 font-semibold text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
