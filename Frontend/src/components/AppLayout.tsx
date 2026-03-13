import { useState } from "react";
import { Link, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { PanelLeftOpen, PanelLeftClose } from "lucide-react";
import OilPositionList from "./OilPositionList";
import OilPositionEntry from "./OilPositionEntry";
import OilPositionMaintenance from "./OilPositionMaintenance";
import InventoryPlanList from "./InventoryPlanList";
import InventoryPlanEntry from "./InventoryPlanEntry";
import Register from "./Register";
import ProductionLotModule from "./ProductionLotModule";
import Home from "./Home";
import HolidayManagement from "./HolidayManagement";
import type { OilPositionHeader } from "../services/api";

const UserProfile = ({ userId, role, sidebarExpanded, onLogout, onToggleSidebar }: { userId: string; role: string; sidebarExpanded: boolean; onLogout: () => void; onToggleSidebar: () => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const initials = userId.split(".").map(p => p[0].toUpperCase()).join("");

  return (
    <div className="relative w-full flex flex-col gap-2">
      {/* Profile Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center px-3 py-2 rounded-lg hover:bg-indigo-100 transition-colors duration-150 w-full ${
          sidebarExpanded ? "" : "justify-center"
        }`}
      >
        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
          {initials}
        </div>
        {sidebarExpanded && (
          <div className="ml-2 flex-1 text-left">
            <p className="text-xs font-semibold text-gray-900">{userId.split(".").join(" ").toUpperCase()}</p>
            <p className="text-xs text-gray-500 capitalize">{role}</p>
          </div>
        )}
      </button>

      {/* Collapse/Expand Button Below Profile */}
      <button
        onClick={onToggleSidebar}
        className={`flex items-center px-3 py-2 rounded-lg text-gray-600 hover:text-indigo-700 hover:bg-indigo-100 transition-colors duration-150 w-full ${
          sidebarExpanded ? "" : "justify-center"
        }`}
        title={sidebarExpanded ? "Collapse" : "Expand"}
      >
        {sidebarExpanded ? (
          <PanelLeftClose className="h-5 w-5 flex-shrink-0" />
        ) : (
          <PanelLeftOpen className="h-5 w-5" />
        )}
        {sidebarExpanded && (
          <span className="ml-2 text-sm font-medium text-gray-700">Collapse</span>
        )}
      </button>

      {/* Profile Info Modal - Positioned outside sidebar when collapsed */}
      {isOpen && (
        <div
          className={`bg-white border border-gray-200 rounded-lg shadow-lg py-2 z-50 ${
            sidebarExpanded
              ? "absolute bottom-full mb-2 left-0 right-0"
              : "fixed left-24 bottom-24"
          }`}
        >
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-semibold text-gray-900">{userId}</p>

            <span className="inline-block mt-2 px-2 py-1 text-xs font-semibold text-indigo-600 bg-indigo-50 rounded">
              {role}
            </span>
          </div>
          <button className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
            <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            Profile Settings
          </button>
          <button
            onClick={() => {
              setIsOpen(false);
              onLogout();
            }}
            className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
          >
            <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

interface AppLayoutProps {
  userId: string;
  role: string;
  token: string;
  onLogout: () => void;
}

const Tooltip = ({ text, children }: { text: string; children: React.ReactNode }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-sm rounded whitespace-nowrap pointer-events-none z-50">
          {text}
          <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
        </div>
      )}
    </div>
  );
};

function AppLayout({ userId, role, token, onLogout }: AppLayoutProps) {
  const [selectedEntry, setSelectedEntry] = useState<OilPositionHeader | null>(null);
  const [entryMode, setEntryMode] = useState<"edit" | "new">("new");
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    oilPosition: false,
    inventoryPlan: false,
  });
  const location = useLocation();
  const navigate = useNavigate();

  const handleBackToList = () => {
    setSelectedEntry(null);
    navigate("/OilPositionList");
  };

  const handleNewEntry = () => {
    setSelectedEntry(null);
    setEntryMode("new");
    navigate("/OilPositionEntry");
  };

  const handleEditEntry = (entry: OilPositionHeader) => {
    setSelectedEntry(entry);
    setEntryMode("edit");
    navigate("/OilPositionEntry");
  };

  return (
    <div className="h-screen bg-gray-50 flex overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`bg-[#EEF2FF] border-r border-indigo-200 shadow-sm transition-all duration-300 ${
          sidebarExpanded ? "w-64" : "w-20"
        } flex flex-col h-screen`}
      >
        {/* Header */}
        <div className={`px-4 py-4 border-b border-indigo-200 flex items-center ${
          sidebarExpanded ? "justify-start" : "justify-center"
        }`}>
          {sidebarExpanded && (
            <div className="flex items-center gap-2">
              <svg className="h-6 w-6 text-indigo-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <h1 className="text-sm font-bold text-indigo-600 tracking-wide uppercase">
                Production Portal
              </h1>
            </div>
          )}
          {!sidebarExpanded && (
            <svg className="h-6 w-6 text-indigo-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          )}
        </div>

        {/* Navigation */}
        <nav className={`flex-1 mt-4 px-3 space-y-1 flex flex-col ${sidebarExpanded ? "items-start" : "items-center"} transition-all duration-300`}>
          {/* Menu Label */}
          {/* {sidebarExpanded && (
            <div className="w-full px-3 py-2 mb-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
              Menu
            </div>
          )} */}
          
          {/* Home */}
          <Tooltip text="Home">
            <Link
              to="/home"
              className={`flex items-center py-2 rounded-lg text-sm font-medium transition-all duration-300 ${sidebarExpanded ? "w-full px-3" : "w-12 justify-center items-center"} ${
                location.pathname === "/home"
                  ? `bg-white text-indigo-700 shadow-sm ${
                      sidebarExpanded
                        ? "border-l-4 border-indigo-600 pl-2.5"
                        : ""
                    }`
                  : "text-gray-700 hover:text-indigo-700 hover:bg-white/50"
              }`}
            >
              <svg
                className={`h-5 w-5 flex-shrink-0 ${
                  sidebarExpanded ? "mr-3" : ""
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 12l2-3m0 0l7-4 7 4M5 9v10a1 1 0 001 1h12a1 1 0 001-1V9m-9 3l4 4"
                />
              </svg>
              {sidebarExpanded && "Home"}
            </Link>
          </Tooltip>

          {/* Oil Position Section (Collapsible) */}
          <div className="mt-2 w-full transition-all duration-300">
            <Tooltip text="Oil Position">
              <button
                onClick={() => {
                  if (!sidebarExpanded) {
                    navigate("/OilPositionList");
                  } else {
                    setExpandedSections((prev) => ({
                      ...prev,
                      oilPosition: !prev.oilPosition,
                    }));
                  }
                }}
                className={`flex items-center py-2 rounded-lg text-sm font-medium transition-all duration-150 ${sidebarExpanded ? "w-full px-3" : "w-12 justify-center items-center"} ${
                  location.pathname === "/OilPositionList" || location.pathname === "/OilPositionEntry" || location.pathname === "/OilPositionMaintenance"
                    ? `bg-white text-indigo-700 shadow-sm ${
                        sidebarExpanded
                          ? "border-l-4 border-indigo-600 pl-2.5"
                          : ""
                      }`
                    : "text-gray-700 hover:text-indigo-700 hover:bg-white/50"
                }`}
              >
                {sidebarExpanded ? (
                  <>
                    <div className="flex items-center flex-1 gap-3">
                      <svg
                        className="h-5 w-5 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m7 0a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span>Oil Position</span>
                    </div>
                    <svg
                      className={`h-4 w-4 transition-all duration-300 text-gray-400 ml-auto flex-shrink-0 ${
                        expandedSections.oilPosition ? "transform rotate-90" : ""
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </>
                ) : (
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m7 0a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                )}
              </button>
            </Tooltip>

            {/* Oil Position Sub-items */}
            <div
              className={`overflow-hidden transition-all duration-300 ${
                expandedSections.oilPosition ? "max-h-56 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <Link
                to="/OilPositionList"
                className={`w-full flex items-center pl-8 pr-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 mt-1 ${
                  location.pathname === "/OilPositionList"
                    ? "bg-indigo-50 text-indigo-700 border-l-4 border-indigo-500"
                    : "text-gray-600 hover:text-indigo-700 hover:bg-indigo-25"
                }`}
              >
                {sidebarExpanded && "Oil Position List"}
              </Link>
              {/* <Link
                to="/OilPositionEntry"
                className={`w-full flex items-center pl-8 pr-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 mt-1 ${
                  location.pathname === "/OilPositionEntry"
                    ? "bg-indigo-50 text-indigo-700 border-l-4 border-indigo-500"
                    : "text-gray-600 hover:text-indigo-700 hover:bg-indigo-25"
                }`}
              >
                {sidebarExpanded && "Oil Position Entry"}
              </Link> */}
              <Link
                to="/OilPositionMaintenance"
                className={`w-full flex items-center pl-8 pr-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 mt-1 ${
                  location.pathname === "/OilPositionMaintenance"
                    ? "bg-indigo-50 text-indigo-700 border-l-4 border-indigo-500"
                    : "text-gray-600 hover:text-indigo-700 hover:bg-indigo-25"
                }`}
              >
                {sidebarExpanded && "Oil Position Maintenance"}
              </Link>
            </div>
          </div>

          {/* Inventory Plan Section (Collapsible) */}
          <div className="mt-2 w-full transition-all duration-300">
            <Tooltip text="Inventory Plan">
              <button
                onClick={() => {
                  if (!sidebarExpanded) {
                    navigate("/InventoryPlanList");
                  } else {
                    setExpandedSections((prev) => ({
                      ...prev,
                      inventoryPlan: !prev.inventoryPlan,
                    }));
                  }
                }}
                className={`flex items-center py-2 rounded-lg text-sm font-medium transition-all duration-150 ${sidebarExpanded ? "w-full px-3" : "w-12 justify-center items-center"} ${
                  location.pathname === "/InventoryPlanList" || location.pathname === "/InventoryPlanEntry"
                    ? `bg-white text-indigo-700 shadow-sm ${
                        sidebarExpanded
                          ? "border-l-4 border-indigo-600 pl-2.5"
                          : ""
                      }`
                    : "text-gray-700 hover:text-indigo-700 hover:bg-white/50"
                }`}
              >
                {sidebarExpanded ? (
                  <>
                    <div className="flex items-center flex-1 gap-3">
                      <svg
                        className="h-5 w-5 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                        />
                      </svg>
                      <span>Inventory Plan</span>
                    </div>
                    <svg
                      className={`h-4 w-4 transition-all duration-300 text-gray-400 ml-auto flex-shrink-0 ${
                        expandedSections.inventoryPlan ? "transform rotate-90" : ""
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </>
                ) : (
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                    />
                  </svg>
                )}
              </button>
            </Tooltip>

            {/* Inventory Plan Sub-items */}
            <div
              className={`overflow-hidden transition-all duration-300 ${
                expandedSections.inventoryPlan ? "max-h-40 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <Link
                to="/InventoryPlanList"
                className={`w-full flex items-center pl-8 pr-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 mt-1 ${
                  location.pathname === "/InventoryPlanList"
                    ? "bg-indigo-50 text-indigo-700 border-l-4 border-indigo-500"
                    : "text-gray-600 hover:text-indigo-700 hover:bg-indigo-25"
                }`}
              >
                {sidebarExpanded && "Inventory Plan List"}
              </Link>
              {/* <Link
                to="/InventoryPlanEntry"
                className={`w-full flex items-center pl-8 pr-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 mt-1 ${
                  location.pathname === "/InventoryPlanEntry"
                    ? "bg-indigo-50 text-indigo-700 border-l-4 border-indigo-500"
                    : "text-gray-600 hover:text-indigo-700 hover:bg-indigo-25"
                }`}
              >
                {sidebarExpanded && "Inventory Plan Entry"}
              </Link> */}
            </div>
          </div>

          {/* Production Lot */}
          <Tooltip text="Production Lot">
            <Link
              to="/ProductionLot"
              className={`flex items-center py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                sidebarExpanded ? "w-full px-3" : "w-12 justify-center items-center"
              } ${
                location.pathname.startsWith("/ProductionLot")
                  ? `bg-white text-indigo-700 shadow-sm ${
                      sidebarExpanded
                        ? "border-l-4 border-indigo-600 pl-2.5"
                        : ""
                    }`
                  : "text-gray-700 hover:text-indigo-700 hover:bg-white/50"
              }`}
            >
              <svg
                className={`h-5 w-5 flex-shrink-0 ${
                  sidebarExpanded ? "mr-3" : ""
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              {sidebarExpanded && "Production Lot"}
            </Link>
          </Tooltip>


          {role === "admin" && (
            <>
              <Tooltip text="Manage Holidays">
                <Link
                  to="/HolidayManagement"
                  className={`flex items-center py-2 rounded-lg text-sm font-medium transition-all duration-150 ${sidebarExpanded ? "w-full px-3" : "w-12 justify-center items-center"} ${
                    location.pathname === "/HolidayManagement"
                      ? `bg-white text-indigo-700 shadow-sm ${
                          sidebarExpanded
                            ? "border-l-4 border-indigo-600 pl-2.5"
                            : ""
                        }`
                      : "text-gray-700 hover:text-indigo-700 hover:bg-white/50"
                  }`}
                >
                  <svg
                    className={`h-5 w-5 flex-shrink-0 ${
                      sidebarExpanded ? "mr-3" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  {sidebarExpanded && "Manage Holidays"}
                </Link>
              </Tooltip>

              <Tooltip text="Register User">
                <Link
                  to="/register"
                  className={`flex items-center py-2 rounded-lg text-sm font-medium transition-all duration-150 ${sidebarExpanded ? "w-full px-3" : "w-12 justify-center items-center"} ${
                    location.pathname === "/register"
                      ? `bg-white text-indigo-700 shadow-sm ${
                          sidebarExpanded
                            ? "border-l-4 border-indigo-600 pl-2.5"
                            : ""
                        }`
                      : "text-gray-700 hover:text-indigo-700 hover:bg-white/50"
                  }`}
                >
                  <svg
                    className={`h-5 w-5 flex-shrink-0 ${
                      sidebarExpanded ? "mr-3" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                    />
                  </svg>
                  {sidebarExpanded && "Register User"}
                </Link>
              </Tooltip>
            </>
          )}
        </nav>

        {/* User Profile - Fixed at bottom */}
        <div className="p-4 border-t border-indigo-200">
          <UserProfile userId={userId} role={role} sidebarExpanded={sidebarExpanded} onLogout={onLogout} onToggleSidebar={() => {
            setSidebarExpanded(!sidebarExpanded);
            if (sidebarExpanded) {
              setExpandedSections({ oilPosition: false, inventoryPlan: false });
            }
          }} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto p-6 contain-layout">
        <Routes>
          {/* Home page */}
          <Route
            path="home"
            element={<Home token={token} />}
          />

          {/* Oil Position Routes */}
          <Route
            path="OilPositionList"
            element={<OilPositionList onEdit={handleEditEntry} onNew={handleNewEntry} />}
          />
          <Route
            path="OilPositionEntry"
            element={
              <OilPositionEntry
                entry={selectedEntry}
                mode={entryMode}
                onBackToList={handleBackToList}
              />
            }
          />
          <Route
            path="OilPositionMaintenance"
            element={<OilPositionMaintenance />}
          />

          {/* Inventory Plan Routes */}
          <Route
            path="InventoryPlanList"
            element={<InventoryPlanList />}
          />
          <Route
            path="InventoryPlanEntry"
            element={<InventoryPlanEntry />}
          />

          {/* Production Lot Route */}
          <Route
            path="ProductionLot"
            element={<ProductionLotModule />}
          />

          {/* Holiday Management Route */}
          <Route
            path="HolidayManagement"
            element={
              role === "admin" ? (
                <HolidayManagement />
              ) : (
                <Navigate to="/home" replace />
              )
            }
          />

          {/* Register Route */}
          <Route
            path="register"
            element={
              role === "admin" ? (
                <Register token={token} onSuccess={() => {}} />
              ) : (
                <Navigate to="/home" replace />
              )
            }
          />

          {/* Catch-all redirect to home */}
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default AppLayout;
