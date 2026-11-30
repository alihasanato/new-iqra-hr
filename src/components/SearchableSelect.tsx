import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Search,
  ChevronDown,
  Check,
  X,
  Plus,
  LoaderCircle,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext.js";

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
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
  const { isRtl } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [remoteResults, setRemoteResults] = useState<{
    query: string;
    options: SearchableOption[];
  } | null>(null);
  const [searchError, setSearchError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [selectedOptionCache, setSelectedOptionCache] =
    useState<SearchableOption | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Normalize options into standard format
  const normalizedOptions: SearchableOption[] = useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === "string") {
        return { value: opt, label: opt };
      }
      return opt;
    });
  }, [options]);

  // Find currently selected option
  const selectedOption = useMemo(
    () =>
      normalizedOptions.find((opt) => opt.value === value) ??
      (selectedOptionCache?.value === value ? selectedOptionCache : undefined),
    [normalizedOptions, selectedOptionCache, value],
  );

  const query = searchTerm.trim();

  useEffect(() => {
    if (!isOpen || !searchOptions || !query) {
      setIsSearching(false);
      setSearchError("");
      setRemoteResults(null);
      return;
    }

    let active = true;
    setIsSearching(true);
    setSearchError("");
    const timer = window.setTimeout(() => {
      void searchOptions(query)
        .then((results) => {
          if (active) {
            setRemoteResults({ query, options: results.slice(0, 10) });
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setSearchError(
              error instanceof Error ? error.message : "Unable to search.",
            );
          }
        })
        .finally(() => {
          if (active) setIsSearching(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isOpen, query, searchOptions]);

  // Show a short initial list, then filter local options or use remote results.
  const filteredOptions = useMemo(() => {
    const q = query.toLowerCase();
    const sourceOptions =
      searchOptions && q
        ? remoteResults?.query.toLowerCase() === q
          ? remoteResults.options
          : []
        : normalizedOptions;
    if (!q) {
      const pinnedOptions = sourceOptions.filter((option) =>
        pinnedOptionValues.includes(option.value),
      );
      const regularOptions = sourceOptions
        .filter((option) => !pinnedOptionValues.includes(option.value))
        .slice(0, 10);
      return [...pinnedOptions, ...regularOptions];
    }
    return sourceOptions
      .filter((opt) => {
        const labelMatch = opt.label.toLowerCase().includes(q);
        const sublabelMatch = opt.sublabel?.toLowerCase().includes(q);
        const valMatch = opt.value.toLowerCase().includes(q);
        return labelMatch || sublabelMatch || valMatch;
      })
      .slice(0, 10);
  }, [
    normalizedOptions,
    pinnedOptionValues,
    query,
    remoteResults,
    searchOptions,
  ]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    } else {
      setSearchTerm("");
    }
  }, [isOpen]);

  const handleSelect = (val: string) => {
    const option = filteredOptions.find((item) => item.value === val);
    if (option) setSelectedOptionCache(option);
    onChange(val);
    setIsOpen(false);
    setSearchTerm("");
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    setSearchTerm("");
  };

  const handleCreateCustom = () => {
    if (searchTerm.trim()) {
      onChange(searchTerm.trim());
      setIsOpen(false);
      setSearchTerm("");
    }
  };

  const defaultPlaceholder =
    placeholder || (isRtl ? "اختر خياراً..." : "Select an option...");
  const defaultSearchPlaceholder =
    searchPlaceholder || (isRtl ? "ابحث في القائمة..." : "Search options...");

  const hasExactMatch = normalizedOptions.some(
    (opt) =>
      opt.value.toLowerCase() === searchTerm.trim().toLowerCase() ||
      opt.label.toLowerCase() === searchTerm.trim().toLowerCase(),
  );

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
        onClick={() => setIsOpen(!isOpen)}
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
              title={isRtl ? "إلغاء التحديد" : "Clear"}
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
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={defaultSearchPlaceholder}
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setIsOpen(false);
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (filteredOptions.length > 0) {
                    handleSelect(filteredOptions[0].value);
                  } else if (allowCustom && searchTerm.trim()) {
                    handleCreateCustom();
                  }
                }
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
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
                  {isRtl
                    ? `إضافة "${searchTerm.trim()}" كخيار جديد`
                    : `Add "${searchTerm.trim()}" as new option`}
                </span>
              </button>
            )}

            {searchError ? (
              <div className="py-6 text-center text-rose-500 text-xs">
                {searchError}
              </div>
            ) : isSearching ? (
              <div className="py-6 text-center text-slate-400 dark:text-slate-500 text-xs">
                {isRtl ? "جارٍ البحث..." : "Searching..."}
              </div>
            ) : filteredOptions.length === 0 &&
            (!allowCustom || !searchTerm.trim()) ? (
              <div className="py-6 text-center text-slate-400 dark:text-slate-500 text-xs">
                {isRtl ? "لا توجد نتائج مطابقة" : "No matching options found"}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                      isSelected
                        ? "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 font-semibold"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                    role="option"
                    aria-selected={isSelected}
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
