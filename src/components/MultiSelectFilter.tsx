import React from "react";
import { ChevronDown, Search, X } from "lucide-react";

export interface MultiSelectFilterOption {
  value: string;
  label: string;
}

interface MultiSelectFilterProps {
  label: string;
  placeholder: string;
  searchPlaceholder: string;
  selectedLabel: string;
  selectAllLabel: string;
  clearLabel: string;
  noOptionsLabel: string;
  options: MultiSelectFilterOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
}

export const MultiSelectFilter: React.FC<MultiSelectFilterProps> = ({
  label,
  placeholder,
  searchPlaceholder,
  selectedLabel,
  selectAllLabel,
  clearLabel,
  noOptionsLabel,
  options,
  selectedValues,
  onChange,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) searchInputRef.current?.focus();
    else setQuery("");
  }, [isOpen]);

  const visibleOptions = options.filter((option) =>
    option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const selectedOptions = options.filter((option) =>
    selectedValues.includes(option.value),
  );
  const triggerLabel =
    selectedOptions.length === 0
      ? placeholder
      : selectedOptions.length === 1
        ? selectedOptions[0].label
        : `${selectedOptions.length} ${selectedLabel}`;

  const toggleOption = (value: string) => {
    onChange(
      selectedValues.includes(value)
        ? selectedValues.filter((item) => item !== value)
        : [...selectedValues, value],
    );
  };

  const selectVisibleOptions = () => {
    onChange(
      Array.from(
        new Set([
          ...selectedValues,
          ...visibleOptions.map((option) => option.value),
        ]),
      ),
    );
  };

  return (
    <div
      ref={containerRef}
      className={`relative min-w-0 ${isOpen ? "z-30" : ""}`}
    >
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={`${label}: ${triggerLabel}`}
        className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-start text-xs text-slate-700 shadow-sm transition hover:border-cyan-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
      >
        <span className="truncate">{triggerLabel}</span>
        <span className="flex shrink-0 items-center gap-2">
          {selectedOptions.length > 1 && (
            <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
              {selectedOptions.length}
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {isOpen && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 p-2 dark:border-slate-800">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={`${searchPlaceholder}: ${label}`}
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100"
              onKeyDown={(event) => {
                if (event.key === "Escape") setIsOpen(false);
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={clearLabel}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-100 px-3 py-2 text-[11px] dark:border-slate-800">
            <button
              type="button"
              onClick={selectVisibleOptions}
              disabled={visibleOptions.length === 0}
              className="font-semibold text-cyan-700 hover:text-cyan-900 disabled:opacity-40 dark:text-cyan-400 dark:hover:text-cyan-300"
            >
              {selectAllLabel}
            </button>
            <button
              type="button"
              onClick={() => onChange([])}
              disabled={selectedValues.length === 0}
              className="font-semibold text-slate-500 hover:text-rose-600 disabled:opacity-40 dark:text-slate-400"
            >
              {clearLabel}
            </button>
          </div>
          <div className="max-h-56 overflow-y-auto p-1">
            {visibleOptions.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-slate-500">
                {noOptionsLabel}
              </p>
            ) : (
              visibleOptions.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(option.value)}
                    onChange={() => toggleOption(option.value)}
                    className="h-3.5 w-3.5 accent-cyan-600"
                  />
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
