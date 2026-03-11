import { useEffect, useMemo, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { cn } from "../../lib/utils";

export type SearchableComboboxOption = {
  value: string;
  label: string;
  secondaryText?: string;
  searchText?: string;
};

interface SearchableComboboxProps {
  options: SearchableComboboxOption[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  clearable?: boolean;
  triggerClassName?: string;
}

interface SearchableMultiComboboxProps {
  options: SearchableComboboxOption[];
  values: string[];
  onValuesChange: (values: string[]) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  clearable?: boolean;
  triggerClassName?: string;
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

export function SearchableCombobox({
  options,
  value,
  onValueChange,
  placeholder,
  searchPlaceholder = "Search...",
  emptyText = "No matches found.",
  disabled = false,
  clearable = false,
  triggerClassName,
}: SearchableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) {
      setSearch("");
    }
  }, [open]);

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const searchTerm = normalize(search);

    if (!searchTerm) {
      return options;
    }

    return options.filter((option) => {
      const candidate = [
        option.value,
        option.label,
        option.secondaryText,
        option.searchText,
      ]
        .filter(Boolean)
        .join(" ");

      return normalize(candidate).includes(searchTerm);
    });
  }, [options, search]);

  const displayText = selectedOption?.label || value || placeholder;
  const hasValue = Boolean(value);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className="relative">
        <Popover.Trigger asChild>
          <button
            type="button"
            disabled={disabled}
            className={cn(
              "flex h-10 w-full items-center rounded-lg border border-gray-300 bg-white px-3 py-2 pr-16 text-left text-sm shadow-sm transition-colors hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500",
              triggerClassName
            )}
          >
            <span className={cn("truncate", hasValue ? "text-gray-900" : "text-gray-400")}>
              {displayText}
            </span>
          </button>
        </Popover.Trigger>

        {clearable && hasValue && !disabled ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onValueChange("");
            }}
            className="absolute right-9 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}

        <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      </div>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-[var(--radix-popover-trigger-width)] rounded-xl border border-gray-200 bg-white p-0 shadow-xl"
        >
          <div className="border-b border-gray-100 p-2">
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
              <Search className="h-4 w-4 text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={searchPlaceholder}
                className="w-full border-0 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1">
            {filteredOptions.length ? (
              filteredOptions.map((option) => {
                const isSelected = option.value === value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      onValueChange(option.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-start justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-sky-50",
                      isSelected ? "bg-sky-100 text-sky-900" : "text-gray-700"
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{option.label}</span>
                      {option.secondaryText ? (
                        <span className="block truncate text-xs text-gray-500">
                          {option.secondaryText}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? <Check className="ml-3 h-4 w-4 shrink-0" /> : null}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-6 text-center text-sm text-gray-500">{emptyText}</div>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function getMultiSelectDisplayText(
  options: SearchableComboboxOption[],
  values: string[],
  placeholder: string
): string {
  if (!values.length) {
    return placeholder;
  }

  const selectedLabels = values
    .map((value) => options.find((option) => option.value === value)?.label || value)
    .filter(Boolean);

  if (selectedLabels.length <= 2) {
    return selectedLabels.join(", ");
  }

  return `${selectedLabels.length} selected`;
}

export function SearchableMultiCombobox({
  options,
  values,
  onValuesChange,
  placeholder,
  searchPlaceholder = "Search...",
  emptyText = "No matches found.",
  disabled = false,
  clearable = false,
  triggerClassName,
}: SearchableMultiComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) {
      setSearch("");
    }
  }, [open]);

  const selectedValueSet = useMemo(() => new Set(values), [values]);

  const filteredOptions = useMemo(() => {
    const searchTerm = normalize(search);

    if (!searchTerm) {
      return options;
    }

    return options.filter((option) => {
      const candidate = [
        option.value,
        option.label,
        option.secondaryText,
        option.searchText,
      ]
        .filter(Boolean)
        .join(" ");

      return normalize(candidate).includes(searchTerm);
    });
  }, [options, search]);

  const displayText = getMultiSelectDisplayText(options, values, placeholder);
  const hasValue = values.length > 0;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className="relative">
        <Popover.Trigger asChild>
          <button
            type="button"
            disabled={disabled}
            className={cn(
              "flex h-10 w-full items-center rounded-lg border border-gray-300 bg-white px-3 py-2 pr-16 text-left text-sm shadow-sm transition-colors hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500",
              triggerClassName
            )}
          >
            <span className={cn("truncate", hasValue ? "text-gray-900" : "text-gray-400")}>
              {displayText}
            </span>
          </button>
        </Popover.Trigger>

        {clearable && hasValue && !disabled ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onValuesChange([]);
            }}
            className="absolute right-9 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}

        <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      </div>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-[var(--radix-popover-trigger-width)] rounded-xl border border-gray-200 bg-white p-0 shadow-xl"
        >
          <div className="border-b border-gray-100 p-2">
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
              <Search className="h-4 w-4 text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={searchPlaceholder}
                className="w-full border-0 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1">
            {filteredOptions.length ? (
              filteredOptions.map((option) => {
                const isSelected = selectedValueSet.has(option.value);

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      const nextValues = isSelected
                        ? values.filter((value) => value !== option.value)
                        : [...values, option.value];

                      onValuesChange(nextValues);
                    }}
                    className={cn(
                      "flex w-full items-start justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-sky-50",
                      isSelected ? "bg-sky-100 text-sky-900" : "text-gray-700"
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{option.label}</span>
                      {option.secondaryText ? (
                        <span className="block truncate text-xs text-gray-500">
                          {option.secondaryText}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? <Check className="ml-3 h-4 w-4 shrink-0" /> : null}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-6 text-center text-sm text-gray-500">{emptyText}</div>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}