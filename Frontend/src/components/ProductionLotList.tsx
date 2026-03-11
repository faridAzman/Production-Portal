import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Filter, Plus, RefreshCcw, X } from "lucide-react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  productionLotApi,
  type LookupOption,
  type ProductionLotLineGroup,
  type ProductionLotListItem,
  type ProductionLotListParams,
  type ProductionLotListResponse,
} from "../services/api";
import { SkeletonTable } from "./Skeleton";
import {
  SearchableCombobox,
  type SearchableComboboxOption,
} from "./ui/searchable-combobox";

type FilterFormState = {
  lotNumber: string;
  oilCode: string;
  fgsCode: string;
  storageTank: string;
  labType: string;
  status: string;
  shipmentNo: string;
  bypassQaRequest: string;
  productionStartFrom: string;
  productionStartTo: string;
};

const DEFAULT_FILTERS: FilterFormState = {
  lotNumber: "",
  oilCode: "",
  fgsCode: "",
  storageTank: "",
  labType: "",
  status: "",
  shipmentNo: "",
  bypassQaRequest: "all",
  productionStartFrom: "",
  productionStartTo: "",
};

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const sectionSurfaceClassName =
  "rounded-[24px] border border-slate-200/80 bg-white/80 shadow-[0_18px_45px_-30px_rgba(15,23,42,0.55)] backdrop-blur";
const darkInputClassName =
  "h-9 w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 text-[13px] text-slate-50 shadow-sm outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20";
const darkComboboxTriggerClassName =
  "h-9 rounded-xl border-slate-700 bg-slate-900/70 pr-12 text-[13px] text-slate-50 shadow-sm hover:border-slate-500 focus:ring-sky-400/20";
const metricCardClassName =
  "rounded-2xl border border-white/70 bg-white/70 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]";

function getFiltersFromSearchParams(searchParams: URLSearchParams): FilterFormState {
  return {
    lotNumber: searchParams.get("lotNumber") ?? "",
    oilCode: searchParams.get("oilCode") ?? "",
    fgsCode: searchParams.get("fgsCode") ?? "",
    storageTank: searchParams.get("storageTank") ?? "",
    labType: searchParams.get("labType") ?? "",
    status: searchParams.get("status") ?? "",
    shipmentNo: searchParams.get("shipmentNo") ?? "",
    bypassQaRequest: searchParams.get("bypassQaRequest") ?? "all",
    productionStartFrom: searchParams.get("productionStartFrom") ?? "",
    productionStartTo: searchParams.get("productionStartTo") ?? "",
  };
}

function formatDate(date: string | null | undefined): string {
  return date ? date.split("T")[0] : "-";
}

function formatDecimal(value: number | null | undefined, digits = 2): string {
  return value === null || value === undefined ? "-" : value.toFixed(digits);
}

function formatLocations(line: ProductionLotLineGroup): string {
  return line.locations.length ? line.locations.join(", ") : "-";
}

function getStatusClasses(status: string): string {
  switch (status) {
    case "Closed":
      return "bg-emerald-100 text-emerald-800";
    case "Confirm":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-sky-100 text-sky-800";
  }
}

function toComboboxOptions(options: LookupOption[]): SearchableComboboxOption[] {
  return options.map((option) => ({
    value: option.lookupCode,
    label: option.lookupName
      ? `${option.lookupCode} - ${option.lookupName}`
      : option.lookupCode,
    secondaryText: option.lookupName || undefined,
    searchText: `${option.lookupCode} ${option.lookupName || ""}`,
  }));
}

function toShipmentOptions(options: LookupOption[]): SearchableComboboxOption[] {
  return options.map((option) => ({
    value: option.lookupCode,
    label: option.lookupCode,
    searchText: `${option.lookupCode} ${option.lookupName || ""}`,
  }));
}

export default function ProductionLotList() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [response, setResponse] = useState<ProductionLotListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [oils, setOils] = useState<LookupOption[]>([]);
  const [products, setProducts] = useState<LookupOption[]>([]);
  const [storageTanks, setStorageTanks] = useState<LookupOption[]>([]);
  const [shipmentNumbers, setShipmentNumbers] = useState<LookupOption[]>([]);
  const [draftFilters, setDraftFilters] = useState<FilterFormState>(() =>
    getFiltersFromSearchParams(searchParams)
  );
  const activeFilters = useMemo(
    () => getFiltersFromSearchParams(searchParams),
    [searchParams]
  );
  const oilOptions = useMemo(() => toComboboxOptions(oils), [oils]);
  const productOptions = useMemo(() => toComboboxOptions(products), [products]);
  const storageTankOptions = useMemo(
    () => toComboboxOptions(storageTanks),
    [storageTanks]
  );
  const shipmentOptions = useMemo(
    () => toShipmentOptions(shipmentNumbers),
    [shipmentNumbers]
  );

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(searchParams.get("pageSize")))
    ? Number(searchParams.get("pageSize"))
    : 20;
  const activeFilterCount = useMemo(
    () =>
      Object.values(activeFilters).filter(
        (value) => Boolean(value) && value !== "all"
      ).length,
    [activeFilters]
  );
  const visibleCount = response?.items.length ?? 0;
  const closedCount = useMemo(
    () => response?.items.filter((item) => item.status === "Closed").length ?? 0,
    [response]
  );
  const bypassCount = useMemo(
    () => response?.items.filter((item) => item.bypassQaRequest).length ?? 0,
    [response]
  );

  useEffect(() => {
    setDraftFilters(getFiltersFromSearchParams(searchParams));
  }, [searchParams]);

  useEffect(() => {
    const fetchLookups = async () => {
      try {
        const lookups = await productionLotApi.getLookups();
        setOils(lookups.oils);
        setProducts(lookups.fgsItems);
        setStorageTanks(lookups.storageTanks);
        setShipmentNumbers(lookups.shipmentNumbers);
      } catch (error) {
        console.error("Error fetching production lot lookups:", error);
      }
    };

    fetchLookups();
  }, []);

  useEffect(() => {
    const fetchProductionLots = async () => {
      setLoading(true);
      setErrorMessage("");

      const params: ProductionLotListParams = {
        ...activeFilters,
        bypassQaRequest:
          activeFilters.bypassQaRequest === "all"
            ? undefined
            : activeFilters.bypassQaRequest === "true",
        page,
        pageSize,
      };

      try {
        const data = await productionLotApi.getList(params);
        setResponse(data);
      } catch (error) {
        console.error("Error fetching production lots:", error);
        setErrorMessage("Unable to load production lots.");
      } finally {
        setLoading(false);
      }
    };

    fetchProductionLots();
  }, [activeFilters, page, pageSize, refreshToken, searchParams]);

  const totalPages = useMemo(() => {
    if (!response) {
      return 1;
    }

    return Math.max(1, Math.ceil(response.totalCount / response.pageSize));
  }, [response]);

  const applyFilters = () => {
    const nextParams = new URLSearchParams();

    Object.entries(draftFilters).forEach(([key, value]) => {
      if (value && value !== "all") {
        nextParams.set(key, value);
      }
    });

    nextParams.set("page", "1");
    nextParams.set("pageSize", String(pageSize));
    setSearchParams(nextParams);
    setIsFilterSidebarOpen(false);
  };

  const clearFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setSearchParams({ page: "1", pageSize: String(pageSize) });
    setIsFilterSidebarOpen(false);
  };

  const refresh = () => {
    setRefreshToken((current) => current + 1);
  };

  const goToPage = (nextPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("page", String(nextPage));
    nextParams.set("pageSize", String(pageSize));
    setSearchParams(nextParams);
  };

  const updatePageSize = (nextPageSize: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("page", "1");
    nextParams.set("pageSize", String(nextPageSize));
    setSearchParams(nextParams);
  };

  const openEntry = (productionLotID?: number) => {
    const pathname = productionLotID
      ? `/ProductionLot?id=${productionLotID}`
      : "/ProductionLot?mode=new";

    navigate(pathname, {
      state: {
        returnTo: `${location.pathname}${location.search}`,
      },
    });
  };

  if (loading) {
    return (
      <div className="relative min-h-screen fade-in text-[13px] text-slate-700">
        <div className="rounded-[24px] border border-slate-200/80 bg-white/75 p-4 shadow-[0_18px_45px_-30px_rgba(15,23,42,0.55)] backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sky-700">
                Operations View
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Production Lot List</h2>
              <p className="text-[13px] text-slate-500">
                Track and reopen lots from a denser working list.
              </p>
            </div>
            <div className="flex gap-2">
              <div className="inline-flex h-9 items-center rounded-full border border-slate-200 bg-white/70 px-3 text-[12px] font-semibold text-slate-600 shadow-sm">
                Filter
              </div>
              <div className="inline-flex h-9 items-center rounded-full border border-emerald-300 bg-emerald-50 px-3 text-[12px] font-semibold text-emerald-800 shadow-sm">
                New Lot
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 flex-1">
          <SkeletonTable rows={8} columns={8} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative fade-in space-y-4 text-[13px] text-slate-700">
      <div className={`${sectionSurfaceClassName} overflow-hidden`}>
        <div className="border-b border-slate-200/80 bg-[linear-gradient(135deg,rgba(15,23,42,0.04),rgba(14,165,233,0.08),rgba(255,255,255,0.75))] px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-sky-700">
                Operations View
              </div>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Production Lot List</h2>
              <p className="mt-1 text-[13px] leading-5 text-slate-600">
                Review status, lab progress, tank allocation, and shipment grouping from one compact list.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setIsFilterSidebarOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-300 bg-white/80 px-3.5 text-[12px] font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-white"
              >
                <Filter className="h-3.5 w-3.5" />
                Filter
              </button>
              <button
                onClick={refresh}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 text-[12px] font-semibold text-sky-900 shadow-sm transition hover:bg-sky-100"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                Refresh
              </button>
              <button
                onClick={clearFilters}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-3.5 text-[12px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
              <button
                onClick={() => openEntry()}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 text-[12px] font-semibold text-emerald-900 shadow-sm transition hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" />
                New Lot
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <div className={metricCardClassName}>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                Total Records
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-950">{response?.totalCount ?? 0}</div>
            </div>
            <div className={metricCardClassName}>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                Visible On Page
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-950">{visibleCount}</div>
            </div>
            <div className={metricCardClassName}>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                Closed Lots
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-950">{closedCount}</div>
            </div>
            <div className={metricCardClassName}>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                QA Bypass
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-950">{bypassCount}</div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5">
          <span className="rounded-full border border-slate-200 bg-slate-100/80 px-3 py-1 text-[11px] font-medium text-slate-600">
            Active Filters: {activeFilterCount}
          </span>
          {activeFilters.status && activeFilters.status !== "all" ? (
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600">
              Status: {activeFilters.status}
            </span>
          ) : null}
          {activeFilters.lotNumber ? (
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600">
              Lot: {activeFilters.lotNumber}
            </span>
          ) : null}
          {activeFilters.shipmentNo ? (
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600">
              Shipment: {activeFilters.shipmentNo}
            </span>
          ) : null}
          {!activeFilterCount ? (
            <span className="rounded-full border border-dashed border-slate-200 px-3 py-1 text-[11px] text-slate-500">
              No filters applied
            </span>
          ) : null}
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-[20px] border border-rose-200 bg-rose-50/90 px-4 py-3 text-[13px] text-rose-700 shadow-sm">
          {errorMessage}
        </div>
      ) : null}

      <div className={`${sectionSurfaceClassName} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-[13px]">
            <thead className="bg-slate-900 text-slate-200">
              <tr>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Lot Number</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Oil</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Product</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Tank</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Qty MT</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Sample Date</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Lab</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Dioxin</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Nickel</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Production</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Locations</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Shipment</th>
                <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 bg-white/70">
              {response?.items.length ? (
                response.items.map((item: ProductionLotListItem) => (
                  <tr
                    key={item.productionLotID}
                    onClick={() => openEntry(item.productionLotID)}
                    className="group cursor-pointer align-top transition-colors hover:bg-sky-50/70"
                  >
                    <td className="px-3 py-3 align-top font-semibold text-slate-950">{item.lotNumber}</td>
                    <td className="px-3 py-3 align-top text-slate-700">{item.oilName || "-"}</td>
                    <td className="px-3 py-3 align-top text-slate-700">{item.fgsName || "-"}</td>
                    <td className="px-3 py-3 align-top text-slate-700">{item.storageTank}</td>
                    <td className="px-3 py-3 align-top font-medium text-slate-800">{formatDecimal(item.quantityMt, 3)}</td>
                    <td className="px-3 py-3 align-top text-slate-700">
                      <div>{formatDate(item.sampleSentDate)}</div>
                      <div className="text-[11px] text-slate-500">ETA {formatDate(item.estimatedResultDate)}</div>
                    </td>
                    <td className="px-3 py-3 align-top text-slate-700">{item.labType}</td>
                    <td className="px-3 py-3 align-top text-slate-700">{formatDecimal(item.dioxinResult, 4)}</td>
                    <td className="px-3 py-3 align-top text-slate-700">{formatDecimal(item.nickelResult, 4)}</td>
                    <td className="px-3 py-3 align-top text-slate-700">
                      <div>{formatDate(item.productionStartDate)}</div>
                      <div className="text-[11px] text-slate-500">to {formatDate(item.productionEndDate)}</div>
                    </td>
                    <td className="px-3 py-3 align-top text-slate-700">
                      {item.lines.length ? (
                        <div className="space-y-1">
                          {item.lines.map((line) => (
                            <div
                              key={`${item.productionLotID}-${line.shipmentNo}`}
                              className="rounded-lg bg-slate-100/70 px-2 py-1 text-[11px] text-slate-700"
                            >
                              {formatLocations(line)}
                            </div>
                          ))}
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-3 py-3 align-top text-slate-700">
                      {item.lines.length ? (
                        <div className="space-y-1">
                          {item.lines.map((line) => (
                            <div
                              key={`${item.productionLotID}-${line.shipmentNo}`}
                              className="rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-900"
                            >
                              {line.shipmentNo}
                            </div>
                          ))}
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="flex flex-col gap-1">
                        <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusClasses(item.status)}`}>
                          {item.status}
                        </span>
                        {item.bypassQaRequest ? (
                          <span className="inline-flex w-fit rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-800">
                            Bypass QA
                          </span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={13} className="px-4 py-12 text-center text-[13px] text-slate-500">
                    No production lots found for the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="text-[12px] text-slate-500">
            Page {response?.page ?? page} of {totalPages}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[12px] font-medium text-slate-600">
              Rows
              <select
                value={pageSize}
                onChange={(event) => updatePageSize(Number(event.target.value))}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              >
                {PAGE_SIZE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={() => goToPage(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <button
              onClick={() => goToPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {isFilterSidebarOpen ? (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setIsFilterSidebarOpen(false)}
          />
          <div className="relative ml-auto flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-slate-950 shadow-2xl slide-in-right">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sky-400">
                  Query Builder
                </div>
                <h3 className="text-lg font-semibold text-white">Filter Production Lots</h3>
                <p className="text-[13px] text-slate-400">Refine the list before opening a lot for edit.</p>
              </div>
              <button
                onClick={() => setIsFilterSidebarOpen(false)}
                className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Lot Number</label>
                <input
                  value={draftFilters.lotNumber}
                  onChange={(event) =>
                    setDraftFilters((current) => ({ ...current, lotNumber: event.target.value }))
                  }
                  className={darkInputClassName}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Oil Code</label>
                <SearchableCombobox
                  options={oilOptions}
                  value={draftFilters.oilCode}
                  onValueChange={(value) =>
                    setDraftFilters((current) => ({ ...current, oilCode: value }))
                  }
                  placeholder="All oils"
                  searchPlaceholder="Search oil"
                  emptyText="No oils found."
                  clearable
                  triggerClassName={darkComboboxTriggerClassName}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Product Code</label>
                <SearchableCombobox
                  options={productOptions}
                  value={draftFilters.fgsCode}
                  onValueChange={(value) =>
                    setDraftFilters((current) => ({ ...current, fgsCode: value }))
                  }
                  placeholder="All products"
                  searchPlaceholder="Search product"
                  emptyText="No products found."
                  clearable
                  triggerClassName={darkComboboxTriggerClassName}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Storage Tank</label>
                <SearchableCombobox
                  options={storageTankOptions}
                  value={draftFilters.storageTank}
                  onValueChange={(value) =>
                    setDraftFilters((current) => ({ ...current, storageTank: value }))
                  }
                  placeholder="All tanks"
                  searchPlaceholder="Search tank"
                  emptyText="No tanks found."
                  clearable
                  triggerClassName={darkComboboxTriggerClassName}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Lab</label>
                <select
                  value={draftFilters.labType}
                  onChange={(event) =>
                    setDraftFilters((current) => ({ ...current, labType: event.target.value }))
                  }
                  className={darkInputClassName}
                >
                  <option value="">All</option>
                  <option value="Internal">Internal</option>
                  <option value="External">External</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Status</label>
                <select
                  value={draftFilters.status}
                  onChange={(event) =>
                    setDraftFilters((current) => ({ ...current, status: event.target.value }))
                  }
                  className={darkInputClassName}
                >
                  <option value="">All</option>
                  <option value="New">New</option>
                  <option value="Confirm">Confirm</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Shipment No</label>
                <SearchableCombobox
                  options={shipmentOptions}
                  value={draftFilters.shipmentNo}
                  onValueChange={(value) =>
                    setDraftFilters((current) => ({ ...current, shipmentNo: value }))
                  }
                  placeholder="All shipments"
                  searchPlaceholder="Search shipment"
                  emptyText="No shipments found."
                  clearable
                  triggerClassName={darkComboboxTriggerClassName}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Bypass QA</label>
                <select
                  value={draftFilters.bypassQaRequest}
                  onChange={(event) =>
                    setDraftFilters((current) => ({ ...current, bypassQaRequest: event.target.value }))
                  }
                  className={darkInputClassName}
                >
                  <option value="all">All</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Production Start From</label>
                  <input
                    type="date"
                    value={draftFilters.productionStartFrom}
                    onChange={(event) =>
                      setDraftFilters((current) => ({
                        ...current,
                        productionStartFrom: event.target.value,
                      }))
                    }
                    className={darkInputClassName}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Production Start To</label>
                  <input
                    type="date"
                    value={draftFilters.productionStartTo}
                    onChange={(event) =>
                      setDraftFilters((current) => ({
                        ...current,
                        productionStartTo: event.target.value,
                      }))
                    }
                    className={darkInputClassName}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-800 px-5 py-4">
              <button
                onClick={clearFilters}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-[12px] font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Reset
              </button>
              <button
                onClick={applyFilters}
                className="rounded-xl bg-sky-500 px-4 py-2 text-[12px] font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}