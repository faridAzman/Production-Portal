import { ArrowLeft, LogOut } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import ProductionLotEntry from "./ProductionLotEntry";
import ProductionLotList from "./ProductionLotList";

interface ProductionLotModuleProps {
  userId: string;
  onLogout: () => void;
}

export default function ProductionLotModule({ userId, onLogout }: ProductionLotModuleProps) {
  const [searchParams] = useSearchParams();
  const isEntryMode = Boolean(searchParams.get("id") || searchParams.get("mode"));

  return (
    <div className="production-lot-shell min-h-screen text-[13px] text-slate-700">
      <header className="border-b border-slate-200/70 bg-[linear-gradient(135deg,rgba(15,23,42,0.96),rgba(30,41,59,0.94),rgba(14,165,233,0.18))] text-slate-50 shadow-[0_16px_40px_-24px_rgba(15,23,42,0.8)]">
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center justify-between gap-4 px-4 py-4 lg:px-6">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-sky-300">
              Production Module
            </div>
            <h1 className="mt-1 text-[24px] font-semibold tracking-[0.01em] text-white">
              Production Lot
            </h1>
            <p className="mt-1 text-[13px] text-slate-300">
              Compact workspace for lot tracking, QA status, and shipment assignment.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[12px] font-medium text-slate-200">
              Signed in as {userId}
            </div>
            <Link
              to="/dashboard"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 text-[12px] font-semibold text-white transition hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
            <button
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-rose-300/40 bg-rose-400/10 px-3.5 text-[12px] font-semibold text-rose-100 transition hover:bg-rose-400/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[96rem] px-4 py-5 lg:px-6">
        {isEntryMode ? <ProductionLotEntry /> : <ProductionLotList />}
      </main>
    </div>
  );
}