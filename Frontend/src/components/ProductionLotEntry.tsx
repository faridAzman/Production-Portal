import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, FlaskConical, PackagePlus, Save } from "lucide-react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  productionLotApi,
  type LookupOption,
  type ProductionLotLineGroup,
  type ProductionLot,
  type SaveProductionLotRequest,
} from "../services/api";
import { SkeletonCard } from "./Skeleton";
import {
  SearchableCombobox,
  SearchableMultiCombobox,
  type SearchableComboboxOption,
} from "./ui/searchable-combobox";

type ProductionLotFormState = {
  lotNumber: string;
  oilCode: string;
  oilName: string;
  fgsCode: string;
  fgsName: string;
  storageTank: string;
  quantityMt: string;
  sampleSentDate: string;
  estimatedResultDate: string;
  labType: string;
  testMethod: string;
  dioxinResult: string;
  nickelResult: string;
  productionStartDate: string;
  productionEndDate: string;
  status: string;
  bypassQaRequest: boolean;
  lines: ProductionLotLineGroup[];
};

type AuditState = {
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
};

type ValidationErrors = Record<string, string>;

function createEmptyLine(): ProductionLotLineGroup {
  return {
    productionLotShipmentID: undefined,
    shipmentNo: "",
    qtyShip: 0,
    allocatedQtyMt: 0,
    shipmentRemainingQtyMt: 0,
    locations: [],
  };
}

function isMeaningfulLine(line: ProductionLotLineGroup): boolean {
  return Boolean(
    line.shipmentNo.trim() || line.locations.length > 0 || Number(line.allocatedQtyMt || 0) > 0
  );
}

const EMPTY_FORM: ProductionLotFormState = {
  lotNumber: "",
  oilCode: "",
  oilName: "",
  fgsCode: "",
  fgsName: "",
  storageTank: "",
  quantityMt: "",
  sampleSentDate: "",
  estimatedResultDate: "",
  labType: "Internal",
  testMethod: "Normal",
  dioxinResult: "",
  nickelResult: "",
  productionStartDate: "",
  productionEndDate: "",
  status: "New",
  bypassQaRequest: false,
  lines: [createEmptyLine()],
};

function toDateInputValue(value: string | null | undefined): string {
  return value ? value.split("T")[0] : "";
}

function parseApiDate(value: string): Date {
  const hasExplicitTimeZone = /[zZ]|[+-]\d{2}:\d{2}$/.test(value);
  return new Date(hasExplicitTimeZone ? value : `${value}Z`);
}

function formatAuditDateTime(value: string | null | undefined): string {
  if (!value) {
    return "";
  }

  const date = parseApiDate(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Singapore",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value || "";

  return `${getPart("day")}-${getPart("month")}-${getPart("year")} ${getPart("hour")}:${getPart("minute")} UTC+8`;
}

function normalizeValidationErrors(errors?: Record<string, string>): ValidationErrors {
  if (!errors) {
    return {};
  }

  return Object.entries(errors).reduce<ValidationErrors>((current, [key, value]) => {
    if (!value) {
      return current;
    }

    const normalizedKey = key ? `${key.charAt(0).toLowerCase()}${key.slice(1)}` : key;
    current[normalizedKey] = value;
    return current;
  }, {});
}

function mapProductionLotToForm(productionLot: ProductionLot): ProductionLotFormState {
  return {
    lotNumber: productionLot.lotNumber,
    oilCode: productionLot.oilCode,
    oilName: productionLot.oilName,
    fgsCode: productionLot.fgsCode,
    fgsName: productionLot.fgsName,
    storageTank: productionLot.storageTank,
    quantityMt: productionLot.quantityMt.toString(),
    sampleSentDate: toDateInputValue(productionLot.sampleSentDate),
    estimatedResultDate: toDateInputValue(productionLot.estimatedResultDate),
    labType: productionLot.labType,
    testMethod: productionLot.testMethod || "Normal",
    dioxinResult:
      productionLot.dioxinResult === null || productionLot.dioxinResult === undefined
        ? ""
        : productionLot.dioxinResult.toString(),
    nickelResult:
      productionLot.nickelResult === null || productionLot.nickelResult === undefined
        ? ""
        : productionLot.nickelResult.toString(),
    productionStartDate: toDateInputValue(productionLot.productionStartDate),
    productionEndDate: toDateInputValue(productionLot.productionEndDate),
    status: productionLot.status,
    bypassQaRequest: productionLot.bypassQaRequest,
    lines: productionLot.lines.length ? productionLot.lines : [createEmptyLine()],
  };
}

function getLookupName(options: LookupOption[], code: string): string {
  const match = options.find(
    (option) => option.lookupCode.toLowerCase() === code.trim().toLowerCase()
  );

  return match?.lookupName || "";
}

function toCodeDescriptionOptions(options: LookupOption[]): SearchableComboboxOption[] {
  return options.map((option) => ({
    value: option.lookupCode,
    label: option.lookupCode,
    secondaryText: option.lookupName || undefined,
    searchText: `${option.lookupCode} ${option.lookupName || ""}`,
  }));
}

function toShipmentOptions(options: LookupOption[]): SearchableComboboxOption[] {
  return options.map((option) => ({
    value: option.lookupCode,
    label: option.lookupCode,
    secondaryText:
      option.lookupName || option.qtyShip !== undefined || option.remainingQtyMt !== undefined
        ? `${option.lookupName || ""}${option.lookupName ? " | " : ""}Qty ${Number(option.qtyShip || 0).toFixed(3)} | Bal ${Number(option.remainingQtyMt || 0).toFixed(3)}`
        : undefined,
    searchText: `${option.lookupCode} ${option.lookupName || ""}`,
  }));
}

function toLocationOptions(options: LookupOption[]): SearchableComboboxOption[] {
  return options.map((option) => ({
    value: option.lookupCode,
    label: option.lookupCode,
    searchText: option.lookupCode,
  }));
}

function matchesSelectedProduct(option: LookupOption, selectedProductName: string): boolean {
  if (!selectedProductName.trim()) {
    return true;
  }

  return (option.lookupName || "").trim().toLowerCase() === selectedProductName.trim().toLowerCase();
}

const sectionSurfaceClassName =
  "rounded-[24px] border border-slate-200/80 bg-white/82 p-5 shadow-[0_18px_45px_-30px_rgba(15,23,42,0.55)] backdrop-blur";
const labelClassName =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500";
const inputClassName =
  "h-10 w-full rounded-xl border border-slate-200 bg-white/80 px-3 text-[13px] text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100";
const readOnlyInputClassName =
  "h-10 w-full rounded-xl border border-slate-200 bg-slate-100/90 px-3 text-[13px] text-slate-500 shadow-sm";
const comboboxTriggerClassName =
  "h-10 rounded-xl border-slate-200 bg-white/80 pr-12 text-[13px] text-slate-900 shadow-sm hover:border-slate-300 focus:ring-sky-200";

const STATUS_NEW = "New";
const STATUS_CONFIRM = "Confirm";
const STATUS_CLOSED = "Closed";

function getStatusBadgeClassName(status: string): string {
  switch (status) {
    case STATUS_CLOSED:
      return "border border-emerald-200 bg-emerald-50 text-emerald-800";
    case STATUS_CONFIRM:
      return "border border-amber-200 bg-amber-50 text-amber-800";
    default:
      return "border border-sky-200 bg-sky-50 text-sky-800";
  }
}

export default function ProductionLotEntry() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const productionLotID = searchParams.get("id");
  const isEditMode = Boolean(productionLotID);
  const [form, setForm] = useState<ProductionLotFormState>(EMPTY_FORM);
  const [audit, setAudit] = useState<AuditState>({
    createdBy: "",
    createdAt: "",
    updatedBy: "",
    updatedAt: "",
  });
  const [lookups, setLookups] = useState({
    oils: [] as LookupOption[],
    fgsItems: [] as LookupOption[],
    storageTanks: [] as LookupOption[],
    rackLocations: [] as LookupOption[],
    shipmentNumbers: [] as LookupOption[],
  });
  const [loading, setLoading] = useState(true);
  const [lookupsLoading, setLookupsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});

  const returnTo = useMemo(() => {
    return (location.state as { returnTo?: string } | null)?.returnTo || "/ProductionLot";
  }, [location.state]);

  const oilOptions = useMemo(() => toCodeDescriptionOptions(lookups.oils), [lookups.oils]);
  const productOptions = useMemo(
    () => toCodeDescriptionOptions(lookups.fgsItems),
    [lookups.fgsItems]
  );
  const storageTankOptions = useMemo(
    () => toCodeDescriptionOptions(lookups.storageTanks),
    [lookups.storageTanks]
  );
  const locationOptions = useMemo(
    () => toLocationOptions(lookups.rackLocations),
    [lookups.rackLocations]
  );
  const filteredShipmentNumbers = useMemo(
    () =>
      lookups.shipmentNumbers.filter((option) =>
        matchesSelectedProduct(option, form.fgsName)
      ),
    [form.fgsName, lookups.shipmentNumbers]
  );
  const shipmentOptions = useMemo(
    () => toShipmentOptions(filteredShipmentNumbers),
    [filteredShipmentNumbers]
  );
  const totalAllocatedQtyMt = useMemo(
    () => form.lines.reduce((sum, line) => sum + Number(line.allocatedQtyMt || 0), 0),
    [form.lines]
  );
  const remainingLotQtyMt = useMemo(
    () => Math.max(0, Number(form.quantityMt || 0) - totalAllocatedQtyMt),
    [form.quantityMt, totalAllocatedQtyMt]
  );
  const isNewStatus = form.status === STATUS_NEW;
  const isConfirmedStatus = form.status === STATUS_CONFIRM;
  const isClosedStatus = form.status === STATUS_CLOSED;
  const isHeaderEditable = !isEditMode || isNewStatus;
  const areLinesEnabled = isEditMode && isConfirmedStatus;
  const canConfirm = isEditMode && isNewStatus;
  const canCloseLot = isEditMode && isConfirmedStatus;
  const hasConfiguredRackLocations = lookups.rackLocations.length > 0;
  const hasMeaningfulLines = form.lines.some(isMeaningfulLine);

  useEffect(() => {
    if (!form.lines.length) {
      return;
    }

    const allowedShipmentNos = new Set(
      filteredShipmentNumbers.map((option) => option.lookupCode)
    );

    const nextLines = form.lines.map((line) =>
      line.shipmentNo && !allowedShipmentNos.has(line.shipmentNo)
        ? {
            ...line,
            shipmentNo: "",
            qtyShip: 0,
            allocatedQtyMt: 0,
            shipmentRemainingQtyMt: 0,
          }
        : line
    );

    if (
      nextLines.some((line, index) => line.shipmentNo !== form.lines[index]?.shipmentNo)
    ) {
      updateForm("lines", nextLines);
    }
  }, [filteredShipmentNumbers, form.lines]);

  useEffect(() => {
    setForm((current) => {
      let changed = false;
      const nextLines = current.lines.map((line) => {
        if (!line.shipmentNo) {
          return line;
        }

        const shipment = lookups.shipmentNumbers.find(
          (option) => option.lookupCode === line.shipmentNo
        );
        if (!shipment) {
          return line;
        }

        const qtyShip = Number(shipment.qtyShip || 0);
        const shipmentRemainingQtyMt = Math.max(
          0,
          Number(shipment.remainingQtyMt || 0) + Number(line.allocatedQtyMt || 0)
        );

        if (line.qtyShip === qtyShip && line.shipmentRemainingQtyMt === shipmentRemainingQtyMt) {
          return line;
        }

        changed = true;
        return {
          ...line,
          qtyShip,
          shipmentRemainingQtyMt,
        };
      });

      return changed ? { ...current, lines: nextLines } : current;
    });
  }, [lookups.shipmentNumbers]);

  useEffect(() => {
    let isCancelled = false;

    const fetchLookups = async () => {
      setLookupsLoading(true);

      try {
        const lookupsResponse = await productionLotApi.getLookups();
        if (!isCancelled) {
          setLookups(lookupsResponse);
        }
      } catch (error) {
        console.error("Error loading production lot lookups:", error);
        if (!isCancelled && !isEditMode) {
          setErrorMessage("Unable to load the production lot entry screen.");
        }
      } finally {
        if (!isCancelled) {
          setLookupsLoading(false);
        }
      }
    };

    const fetchProductionLot = async () => {
      if (!productionLotID) {
        setForm(EMPTY_FORM);
        setAudit({ createdBy: "", createdAt: "", updatedBy: "", updatedAt: "" });
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage("");

      try {
        const productionLot = await productionLotApi.getById(Number(productionLotID));
        if (isCancelled) {
          return;
        }

        setForm(mapProductionLotToForm(productionLot));
        setAudit({
          createdBy: productionLot.createdBy,
          createdAt: productionLot.createdAt,
          updatedBy: productionLot.updatedBy || "",
          updatedAt: productionLot.updatedAt || "",
        });
      } catch (error) {
        console.error("Error loading production lot entry:", error);
        if (!isCancelled) {
          setErrorMessage("Unable to load the production lot entry screen.");
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    if (!productionLotID) {
      setLoading(true);
    }

    void Promise.all([fetchLookups(), fetchProductionLot()]);

    return () => {
      isCancelled = true;
    };
  }, [isEditMode, productionLotID]);

  useEffect(() => {
    const refreshLookups = async () => {
      try {
        const latestLookups = await productionLotApi.getLookups();
        setLookups(latestLookups);
      } catch (error) {
        console.error("Error refreshing production lot lookups:", error);
      }
    };

    const handleWindowFocus = () => {
      void refreshLookups();
    };

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, []);

  const refreshEntryData = async (id: number) => {
    const [productionLot, latestLookups] = await Promise.all([
      productionLotApi.getById(id),
      productionLotApi.getLookups(),
    ]);

    setForm(mapProductionLotToForm(productionLot));
    setAudit({
      createdBy: productionLot.createdBy,
      createdAt: productionLot.createdAt,
      updatedBy: productionLot.updatedBy || "",
      updatedAt: productionLot.updatedAt || "",
    });
    setLookups(latestLookups);
  };

  const updateForm = <K extends keyof ProductionLotFormState>(
    key: K,
    value: ProductionLotFormState[K]
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setValidationErrors((current) => {
      if (!current[key]) {
        return current;
      }

      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleOilCodeChange = (nextOilCode: string) => {
    updateForm("oilCode", nextOilCode);
    updateForm("oilName", nextOilCode ? getLookupName(lookups.oils, nextOilCode) : "");
  };

  const handleProductCodeChange = (nextProductCode: string) => {
    updateForm("fgsCode", nextProductCode);
    const nextProductName = nextProductCode
      ? getLookupName(lookups.fgsItems, nextProductCode)
      : "";

    updateForm("fgsName", nextProductName);
  };

  const buildRequest = (overrideStatus?: string): SaveProductionLotRequest => ({
    lotNumber: form.lotNumber.trim(),
    oilCode: form.oilCode.trim(),
    oilName: form.oilName.trim(),
    fgsCode: form.fgsCode.trim(),
    fgsName: form.fgsName.trim(),
    storageTank: form.storageTank.trim(),
    quantityMt: Number(form.quantityMt),
    sampleSentDate: form.sampleSentDate || null,
    estimatedResultDate: form.estimatedResultDate || null,
    labType: form.labType,
    testMethod: form.testMethod.trim() || "Normal",
    dioxinResult: form.dioxinResult ? Number(form.dioxinResult) : null,
    nickelResult: form.nickelResult ? Number(form.nickelResult) : null,
    productionStartDate: form.productionStartDate || null,
    productionEndDate: form.productionEndDate || null,
    status: overrideStatus || form.status,
    bypassQaRequest: form.bypassQaRequest,
    lines: form.lines
      .map((line) => ({
        productionLotShipmentID: line.productionLotShipmentID,
        shipmentNo: line.shipmentNo.trim(),
        allocatedQtyMt: Number(line.allocatedQtyMt || 0),
        locations: line.locations,
      }))
      .filter(
        (line) => line.shipmentNo || line.locations.length > 0 || line.allocatedQtyMt > 0
      ),
  });

  const updateLine = (index: number, nextLine: ProductionLotLineGroup) => {
    updateForm(
      "lines",
      form.lines.map((line, lineIndex) => (lineIndex === index ? nextLine : line))
    );
  };

  const addLine = () => {
    updateForm("lines", [...form.lines, createEmptyLine()]);
  };

  const removeLine = (index: number) => {
    const nextLines = form.lines.filter((_, lineIndex) => lineIndex !== index);
    updateForm("lines", nextLines.length ? nextLines : [createEmptyLine()]);
  };

  const getShipmentOptionsForLine = (currentShipmentNo: string): SearchableComboboxOption[] => {
    const usedShipmentNos = new Set(
      form.lines
        .map((line) => line.shipmentNo)
        .filter((shipmentNo) => shipmentNo && shipmentNo !== currentShipmentNo)
    );

    return shipmentOptions.filter(
      (option) => option.value === currentShipmentNo || !usedShipmentNos.has(option.value)
    );
  };

  const getLotRemainingBeforeLine = (lineIndex: number): number => {
    const lotQty = Number(form.quantityMt || 0);
    const allocatedElsewhere = form.lines.reduce(
      (sum, line, index) => sum + (index === lineIndex ? 0 : Number(line.allocatedQtyMt || 0)),
      0
    );

    return Math.max(0, lotQty - allocatedElsewhere);
  };

  const handleShipmentChange = (index: number, nextShipmentNo: string) => {
    const currentLine = form.lines[index];
    if (!currentLine) {
      return;
    }

    if (!nextShipmentNo) {
      updateLine(index, {
        ...currentLine,
        shipmentNo: "",
        qtyShip: 0,
        allocatedQtyMt: 0,
        shipmentRemainingQtyMt: 0,
      });
      return;
    }

    const shipment = lookups.shipmentNumbers.find(
      (option) => option.lookupCode === nextShipmentNo
    );
    const lotRemainingQtyMt = getLotRemainingBeforeLine(index);
    const shipmentRemainingQtyMt = Math.max(
      0,
      Number(shipment?.remainingQtyMt || 0) +
        (nextShipmentNo === currentLine.shipmentNo ? Number(currentLine.allocatedQtyMt || 0) : 0)
    );
    const nextAllocatedQtyMt = nextShipmentNo === currentLine.shipmentNo
      ? Number(currentLine.allocatedQtyMt || 0)
      : Math.min(lotRemainingQtyMt, shipmentRemainingQtyMt);

    updateLine(index, {
      ...currentLine,
      shipmentNo: nextShipmentNo,
      qtyShip: Number(shipment?.qtyShip || 0),
      allocatedQtyMt: nextAllocatedQtyMt,
      shipmentRemainingQtyMt,
    });
  };

  const handleSave = async (closeAfterSave: boolean, overrideStatus?: string) => {
    setSaving(true);
    setErrorMessage("");
    setValidationErrors({});

    try {
      const request = buildRequest(overrideStatus);
      const response = productionLotID
        ? await productionLotApi.update(Number(productionLotID), request)
        : await productionLotApi.create(request);

      if (closeAfterSave) {
        navigate(returnTo);
      } else if (!productionLotID) {
        navigate(`/ProductionLot?id=${response.productionLotID}`, {
          state: { returnTo },
          replace: true,
        });
        window.alert("Production lot created successfully.");
      } else {
        await refreshEntryData(response.productionLotID);
        window.alert("Production lot saved successfully.");
      }
    } catch (error: unknown) {
      console.error("Error saving production lot:", error);

      const axiosError = error as {
        response?: {
          data?: {
            message?: string;
            errors?: Record<string, string>;
          };
        };
      };

      const nextValidationErrors = normalizeValidationErrors(
        axiosError.response?.data?.errors
      );
      const hasValidationErrors = Object.keys(nextValidationErrors).length > 0;

      setErrorMessage(
        hasValidationErrors
          ? "Please correct the highlighted fields and try again."
          : axiosError.response?.data?.message || "Unable to save the production lot."
      );
      setValidationErrors(nextValidationErrors);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNew = () => {
    navigate("/ProductionLot?mode=new", {
      state: { returnTo },
    });
  };

  if (loading) {
    return (
      <div className="fade-in space-y-4 text-[13px] text-slate-700">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  return (
    <div className="fade-in space-y-4 text-[13px] text-slate-700">
      <div className={`${sectionSurfaceClassName} overflow-hidden p-0`}>
        <div className="flex flex-wrap items-start justify-between gap-4 bg-[linear-gradient(135deg,rgba(15,23,42,0.05),rgba(14,165,233,0.09),rgba(255,255,255,0.72))] px-5 py-5">
          <div className="max-w-3xl">
            <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-sky-700">
              Data Entry Workspace
            </div>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">
              {isEditMode ? "Production Lot Entry" : "New Production Lot"}
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-slate-600">
              Maintain raw material details, lab outcomes, production timing, and grouped shipment lines in one compact layout.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600">
                {isEditMode ? "Edit mode" : "Create mode"}
              </span>
              <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${getStatusBadgeClassName(form.status)}`}>
                {form.status}
              </span>
              <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600">
                Shipment Lines: {form.lines.length}
              </span>
              <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600">
                Remaining Lot: {remainingLotQtyMt.toFixed(3)} MT
              </span>
            </div>
          </div>
          <div className="min-w-[260px] rounded-2xl border border-white/70 bg-white/70 p-4 text-[12px] text-slate-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
              Audit Trail
            </div>
            <div className="mt-2 space-y-1.5">
              <div>
                Status: <span className="font-semibold text-slate-900">{form.status}</span>
              </div>
              {audit.createdAt ? (
                <div>Created: {formatAuditDateTime(audit.createdAt)} by {audit.createdBy}</div>
              ) : null}
              {audit.updatedAt ? (
                <div>Updated: {formatAuditDateTime(audit.updatedAt)} by {audit.updatedBy}</div>
              ) : null}
            </div>
          </div>
        </div>
        <div className="border-t border-slate-200/50 px-5 py-4">
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              onClick={() => navigate(returnTo)}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to List
            </button>
            <button
              onClick={handleCreateNew}
              disabled={saving}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-3.5 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              New
            </button>
            <button
              onClick={() => handleSave(false)}
              disabled={saving || isClosedStatus}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 text-[12px] font-semibold text-sky-900 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              Save
            </button>
            <button
              onClick={() => handleSave(true)}
              disabled={saving || isClosedStatus}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-sky-600 px-3.5 text-[12px] font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              Save & Close
            </button>
            <button
              onClick={() => handleSave(false, STATUS_CONFIRM)}
              disabled={saving || !canConfirm}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3.5 text-[12px] font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm
            </button>
            <button
              onClick={() => handleSave(true, STATUS_CLOSED)}
              disabled={saving || !canCloseLot}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-emerald-600 px-3.5 text-[12px] font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Close Lot
            </button>
          </div>
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-[20px] border border-rose-200 bg-rose-50/90 px-4 py-3 text-[13px] text-rose-700 shadow-sm">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={sectionSurfaceClassName}>
          <div className="mb-4 flex items-center gap-2">
            <PackagePlus className="h-4 w-4 text-sky-700" />
            <h3 className="text-base font-semibold text-slate-950">Lot & Material</h3>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className={labelClassName}>Lot Number</label>
              <input
                value={form.lotNumber}
                onChange={(event) => updateForm("lotNumber", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
              {validationErrors.lotNumber ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.lotNumber}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Storage Tank</label>
              <SearchableCombobox
                options={storageTankOptions}
                value={form.storageTank}
                onValueChange={(value) => updateForm("storageTank", value)}
                disabled={!isHeaderEditable || lookupsLoading}
                placeholder="Select tank"
                searchPlaceholder="Search tank"
                emptyText="No tanks found."
                clearable
                triggerClassName={comboboxTriggerClassName}
              />
              {validationErrors.storageTank ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.storageTank}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Oil Code</label>
              <SearchableCombobox
                options={oilOptions}
                value={form.oilCode}
                onValueChange={handleOilCodeChange}
                disabled={!isHeaderEditable || lookupsLoading}
                placeholder="Select oil code"
                searchPlaceholder="Search oil"
                emptyText="No oils found."
                clearable
                triggerClassName={comboboxTriggerClassName}
              />
              {validationErrors.oilCode ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.oilCode}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Oil Name</label>
              <input value={form.oilName} disabled readOnly className={readOnlyInputClassName} />
              {validationErrors.oilName ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.oilName}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Product Code</label>
              <SearchableCombobox
                options={productOptions}
                value={form.fgsCode}
                onValueChange={handleProductCodeChange}
                disabled={!isHeaderEditable || lookupsLoading}
                placeholder="Select product code"
                searchPlaceholder="Search product"
                emptyText="No products found."
                clearable
                triggerClassName={comboboxTriggerClassName}
              />
              {validationErrors.fgsCode ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.fgsCode}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Product Name</label>
              <input value={form.fgsName} disabled readOnly className={readOnlyInputClassName} />
              {validationErrors.fgsName ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.fgsName}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Quantity (MT)</label>
              <input
                type="number"
                step="0.001"
                value={form.quantityMt}
                onChange={(event) => updateForm("quantityMt", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
              {validationErrors.quantityMt ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.quantityMt}</p>
              ) : null}
            </div>
          </div>
        </section>

        <section className={sectionSurfaceClassName}>
          <div className="mb-4 flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-sky-700" />
            <h3 className="text-base font-semibold text-slate-950">Lab & QA</h3>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className={labelClassName}>Send Out Sample Date</label>
              <input
                type="date"
                value={form.sampleSentDate}
                onChange={(event) => updateForm("sampleSentDate", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>Estimate Result Date</label>
              <input
                type="date"
                value={form.estimatedResultDate}
                onChange={(event) => updateForm("estimatedResultDate", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
              {validationErrors.estimatedResultDate ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.estimatedResultDate}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Lab</label>
              <select
                value={form.labType}
                onChange={(event) => updateForm("labType", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              >
                <option value="Internal">Internal</option>
                <option value="External">External</option>
              </select>
              {validationErrors.labType ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.labType}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Test Method</label>
              <input
                value={form.testMethod}
                onChange={(event) => updateForm("testMethod", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>Dioxin Result</label>
              <input
                type="number"
                step="0.0001"
                value={form.dioxinResult}
                onChange={(event) => updateForm("dioxinResult", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>Nickel Result</label>
              <input
                type="number"
                step="0.0001"
                value={form.nickelResult}
                onChange={(event) => updateForm("nickelResult", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
            </div>
            <div className="md:col-span-2">
              <label className="inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-[13px] font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.bypassQaRequest}
                  onChange={(event) => updateForm("bypassQaRequest", event.target.checked)}
                  disabled={!isHeaderEditable}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Bypass QA Request
              </label>
            </div>
          </div>
        </section>

        <section className={`${sectionSurfaceClassName} xl:col-span-2`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-950">Production & Shipment Lines</h3>
              <p className="mt-1 text-[12px] text-slate-500">
                One shipment per line. Each shipment can contain multiple rack locations.
              </p>
            </div>
            <button
              type="button"
              onClick={addLine}
              disabled={!areLinesEnabled || !hasConfiguredRackLocations}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 text-[12px] font-semibold text-sky-900 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Add Shipment Line
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 border-b border-slate-200/80 pb-5 lg:grid-cols-3">
            <div>
              <label className={labelClassName}>Production Start Date</label>
              <input
                type="date"
                value={form.productionStartDate}
                onChange={(event) => updateForm("productionStartDate", event.target.value)}
                disabled={!isHeaderEditable}
                className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>Production End Date</label>
              <input
                type="date"
                value={form.productionEndDate}
                  onChange={(event) => updateForm("productionEndDate", event.target.value)}
                  disabled={!isHeaderEditable}
                  className={isHeaderEditable ? inputClassName : readOnlyInputClassName}
              />
              {validationErrors.productionEndDate ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.productionEndDate}</p>
              ) : null}
            </div>
            <div>
              <label className={labelClassName}>Status</label>
              <input value={form.status} readOnly disabled className={readOnlyInputClassName} />
              {validationErrors.status ? (
                <p className="mt-1 text-[11px] text-rose-600">{validationErrors.status}</p>
              ) : null}
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Lot Qty</div>
                <div className="mt-1 text-lg font-semibold text-slate-950">{Number(form.quantityMt || 0).toFixed(3)} MT</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Allocated</div>
                <div className="mt-1 text-lg font-semibold text-slate-950">{totalAllocatedQtyMt.toFixed(3)} MT</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Remaining</div>
                <div className="mt-1 text-lg font-semibold text-slate-950">{remainingLotQtyMt.toFixed(3)} MT</div>
              </div>
            </div>

            {validationErrors.lines ? (
              <p className="mb-3 text-[11px] text-rose-600">{validationErrors.lines}</p>
            ) : null}

            {!areLinesEnabled ? (
              <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
                {isClosedStatus
                  ? "Line details are locked because this lot is already closed."
                  : "Confirm this lot first to enable line details and shipment allocation."}
              </div>
            ) : null}

            {hasConfiguredRackLocations ? (
              <div className="space-y-3">
                {(areLinesEnabled || hasMeaningfulLines ? form.lines : []).map((line, index) => (
                  <div
                    key={`${index}-${line.shipmentNo || "new"}`}
                    className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                        Line {index + 1}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        disabled={!areLinesEnabled}
                        className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,0.7fr))] xl:items-start">
                      <div>
                        <label className={labelClassName}>Shipment No</label>
                        <SearchableCombobox
                          options={getShipmentOptionsForLine(line.shipmentNo)}
                          value={line.shipmentNo}
                          onValueChange={(value) => handleShipmentChange(index, value)}
                          disabled={!areLinesEnabled || lookupsLoading}
                          placeholder="Select shipment number"
                          searchPlaceholder="Search shipments"
                          emptyText="No shipments found."
                          clearable
                          triggerClassName={comboboxTriggerClassName}
                        />
                      </div>
                      <div>
                        <label className={labelClassName}>Qty Ship</label>
                        <input
                          value={line.qtyShip.toFixed(3)}
                          readOnly
                          disabled
                          className={readOnlyInputClassName}
                        />
                      </div>
                      <div>
                        <label className={labelClassName}>Shipment Balance</label>
                        <input
                          value={line.shipmentRemainingQtyMt.toFixed(3)}
                          readOnly
                          disabled
                          className={readOnlyInputClassName}
                        />
                      </div>
                      <div>
                        <label className={labelClassName}>Allocated Qty</label>
                        <input
                          type="number"
                          step="0.001"
                          value={line.allocatedQtyMt}
                          onChange={(event) =>
                            updateLine(index, {
                              ...line,
                              allocatedQtyMt: Number(event.target.value || 0),
                            })
                          }
                          disabled={!areLinesEnabled}
                          className={areLinesEnabled ? inputClassName : readOnlyInputClassName}
                        />
                      </div>
                    </div>

                    <div className="mt-4">
                      <div>
                        <label className={labelClassName}>Locations</label>
                        <SearchableMultiCombobox
                          options={locationOptions}
                          values={line.locations}
                          onValuesChange={(value) =>
                            updateLine(index, { ...line, locations: value })
                          }
                          disabled={!areLinesEnabled}
                          placeholder="Select locations"
                          searchPlaceholder="Search location"
                          emptyText="No configured locations found."
                          clearable
                          triggerClassName={comboboxTriggerClassName}
                        />

                        <p className="mt-2 text-[11px] text-slate-500">
                          This line can allocate up to {Math.min(getLotRemainingBeforeLine(index), line.shipmentRemainingQtyMt).toFixed(3)} MT based on current lot and shipment balance.
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

              </div>
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
                No rack locations are configured for the production lot screen.
              </div>
            )}
          </div>
        </section>
      </div>

    </div>
  );
}