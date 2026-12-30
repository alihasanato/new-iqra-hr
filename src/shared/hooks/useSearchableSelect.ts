import { getTranslation } from "../../context/LanguageContext.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, MouseEvent } from "react";
import { useLanguage } from "../../context/LanguageContext.js";
import type {
  SearchableOption,
  SearchableSelectProps,
} from "../components/SearchableSelect.js";

export function useSearchableSelect({
  value,
  onChange,
  options,
  searchOptions,
  placeholder,
  searchPlaceholder,
  allowCustom = false,
  pinnedOptionValues = [],
}: Pick<
  SearchableSelectProps,
  | "value"
  | "onChange"
  | "options"
  | "searchOptions"
  | "placeholder"
  | "searchPlaceholder"
  | "allowCustom"
  | "pinnedOptionValues"
>) {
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

  const normalizedOptions = useMemo(
    () =>
      options.map((option) =>
        typeof option === "string" ? { value: option, label: option } : option,
      ),
    [options],
  );
  const selectedOption = useMemo(
    () =>
      normalizedOptions.find((option) => option.value === value) ??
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
              error instanceof Error
                ? error.message
                : getTranslation("select.search_error", isRtl ? "ar" : "en"),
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

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.toLowerCase();
    const sourceOptions =
      searchOptions && normalizedQuery
        ? remoteResults?.query.toLowerCase() === normalizedQuery
          ? remoteResults.options
          : []
        : normalizedOptions;
    if (!normalizedQuery) {
      const pinnedOptions = sourceOptions.filter((option) =>
        pinnedOptionValues.includes(option.value),
      );
      const regularOptions = sourceOptions
        .filter((option) => !pinnedOptionValues.includes(option.value))
        .slice(0, 10);
      return [...pinnedOptions, ...regularOptions];
    }
    return sourceOptions
      .filter((option) => {
        const labelMatch = option.label.toLowerCase().includes(normalizedQuery);
        const sublabelMatch = option.sublabel
          ?.toLowerCase()
          .includes(normalizedQuery);
        const valueMatch = option.value.toLowerCase().includes(normalizedQuery);
        return labelMatch || sublabelMatch || valueMatch;
      })
      .slice(0, 10);
  }, [
    normalizedOptions,
    pinnedOptionValues,
    query,
    remoteResults,
    searchOptions,
  ]);

  useEffect(() => {
    const handleClickOutside = (event: globalThis.MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) searchInputRef.current?.focus();
    else setSearchTerm("");
  }, [isOpen]);

  const handleSelect = useCallback(
    (selectedValue: string) => {
      const option = filteredOptions.find(
        (item) => item.value === selectedValue,
      );
      if (option?.disabled) return;
      if (option) setSelectedOptionCache(option);
      onChange(selectedValue);
      setIsOpen(false);
      setSearchTerm("");
    },
    [filteredOptions, onChange],
  );
  const toggleOpen = useCallback(() => {
    setIsOpen((current) => !current);
  }, []);
  const closeMenu = useCallback(() => setIsOpen(false), []);
  const handleClear = useCallback(
    (event: MouseEvent) => {
      event.stopPropagation();
      onChange("");
      setSearchTerm("");
    },
    [onChange],
  );
  const handleCreateCustom = useCallback(() => {
    const customValue = searchTerm.trim();
    if (!customValue) return;
    onChange(customValue);
    setIsOpen(false);
    setSearchTerm("");
  }, [onChange, searchTerm]);
  const handleSearchChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setSearchTerm(event.currentTarget.value),
    [],
  );
  const clearSearch = useCallback(() => setSearchTerm(""), []);
  const handleSearchKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      } else if (event.key === "Enter") {
        event.preventDefault();
        const firstEnabledOption = filteredOptions.find(
          (option) => !option.disabled,
        );
        if (firstEnabledOption) {
          handleSelect(firstEnabledOption.value);
        } else if (allowCustom && searchTerm.trim()) {
          handleCreateCustom();
        }
      }
    },
    [
      allowCustom,
      filteredOptions,
      handleCreateCustom,
      handleSelect,
      searchTerm,
    ],
  );
  const handleOptionClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const selectedValue = event.currentTarget.dataset.optionValue;
      if (selectedValue) handleSelect(selectedValue);
    },
    [handleSelect],
  );

  return {
    isRtl,
    isOpen,
    searchTerm,
    setSearchTerm,
    searchError,
    isSearching,
    containerRef,
    searchInputRef,
    normalizedOptions,
    selectedOption,
    filteredOptions,
    query,
    defaultPlaceholder:
      placeholder || (getTranslation("ui.inline.select_an_option", isRtl ? "ar" : "en")),
    defaultSearchPlaceholder:
      searchPlaceholder || (getTranslation("ui.inline.search_options", isRtl ? "ar" : "en")),
    hasExactMatch: normalizedOptions.some(
      (option) =>
        option.value.toLowerCase() === query.toLowerCase() ||
        option.label.toLowerCase() === query.toLowerCase(),
    ),
    handleSelect,
    toggleOpen,
    closeMenu,
    handleClear,
    handleCreateCustom,
    handleSearchChange,
    clearSearch,
    handleSearchKeyDown,
    handleOptionClick,
  };
}
