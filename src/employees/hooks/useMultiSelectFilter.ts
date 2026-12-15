import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import type { MultiSelectFilterOption } from "../components/MultiSelectFilter.js";

export function useMultiSelectFilter(
  options: MultiSelectFilterOption[],
  selectedValues: string[],
  onChange: (values: string[]) => void,
  selectedLabel: string,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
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

  useEffect(() => {
    if (isOpen) searchInputRef.current?.focus();
    else setQuery("");
  }, [isOpen]);

  const visibleOptions = useMemo(
    () =>
      options.filter((option) =>
        option.label
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase()),
      ),
    [options, query],
  );
  const selectedOptions = useMemo(
    () => options.filter((option) => selectedValues.includes(option.value)),
    [options, selectedValues],
  );
  const triggerLabel =
    selectedOptions.length === 0
      ? undefined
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
  const handleToggleOpen = () => setIsOpen((open) => !open);
  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) =>
    setQuery(event.target.value);
  const handleQueryKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") setIsOpen(false);
  };
  const handleClearQuery = () => setQuery("");
  const handleClearSelection = () => onChange([]);
  const handleOptionChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.dataset.optionValue;
    if (value) toggleOption(value);
  };

  return {
    isOpen,
    setIsOpen,
    query,
    setQuery,
    containerRef,
    searchInputRef,
    visibleOptions,
    selectedOptions,
    triggerLabel,
    toggleOption,
    selectVisibleOptions,
    handleToggleOpen,
    handleQueryChange,
    handleQueryKeyDown,
    handleClearQuery,
    handleClearSelection,
    handleOptionChange,
  };
}
