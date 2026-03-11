import { useState } from "react";
import { Link, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import OilPositionList from "./OilPositionList";
import OilPositionEntry from "./OilPositionEntry";
import OilPositionMaintenance from "./OilPositionMaintenance";
import InventoryPlanList from "./InventoryPlanList";
import InventoryPlanEntry from "./InventoryPlanEntry";
import Register from "./Register";
import type { OilPositionHeader } from "../services/api";

interface DashboardProps {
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

function Dashboard({ userId, role, token, onLogout }: DashboardProps) {
  const [selectedEntry, setSelectedEntry] = useState<OilPositionHeader | null>(null);
  const [entryMode, setEntryMode] = useState<"edit" | "new">("new");
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    list: true,
    entry: true,
    maintenance: true,
  });
  const location = useLocation();
  const navigate = useNavigate();

  const handleBackToList = () => {
    setSelectedEntry(null);
    navigate("/dashboard/OilPositionList");
  };

  const handleNewEntry = () => {
    setSelectedEntry(null);
    setEntryMode("new");
    navigate("/dashboard/OilPositionEntry");
  };

  const handleEditEntry = (entry: OilPositionHeader) => {
    setSelectedEntry(entry);
    setEntryMode("edit");
    navigate("/dashboard/OilPositionEntry");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside
        className={`bg-white shadow-lg transition-all duration-500 rounded-r-lg ${
          sidebarExpanded ? "w-64" : "w-20"
        } flex flex-col h-screen`}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {sidebarExpanded && (
              <h1 className="text-lg font-semibold text-gray-900 truncate">
                Production Portal
              </h1>
            )}
            <Tooltip text={sidebarExpanded ? "Collapse" : "Expand"}>
              <button
                onClick={() => setSidebarExpanded(!sidebarExpanded)}
                className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  {sidebarExpanded ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  )}
                </svg>
              </button>
            </Tooltip>
          </div>
        </div>

        {/* User Info */}
        {sidebarExpanded && (
          <div className="px-4 py-3 border-b border-gray-200">
            <p className="text-sm text-gray-600">Welcome,</p>
            <p className="text-sm font-medium text-gray-900 truncate">
              {userId}
            </p>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 mt-4 px-4 space-y-2">
          {/* Dashboard */}
          <Tooltip text="Dashboard">
            <Link
              to="/dashboard"
              className={`w-full flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                location.pathname === "/dashboard"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              <svg
                className="h-5 w-5 mr-3 flex-shrink-0"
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
              {sidebarExpanded && "Dashboard"}
            </Link>
          </Tooltip>

          {/* List Section (Collapsible) */}
          <div>
            <Tooltip text="List">
              <button
                onClick={() =>
                  setExpandedSections((prev) => ({
                    ...prev,
                    list: !prev.list,
                  }))
                }
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === "/dashboard/OilPositionList"
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <div className="flex items-center">
                  <svg
                    className="h-5 w-5 mr-3 flex-shrink-0"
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
                  {sidebarExpanded && "List"}
                </div>
                {sidebarExpanded && (
                  <svg
                    className={`h-4 w-4 transition-all duration-500 ${
                      expandedSections.list ? "transform rotate-90" : ""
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
                )}
              </button>
            </Tooltip>

            {/* List Sub-items */}
            <div
              className={`overflow-hidden transition-all duration-500 ${
                expandedSections.list ? "max-h-32 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <Link
                to="/dashboard/OilPositionList"
                className={`w-full flex items-center px-8 py-2 rounded-md text-sm font-medium transition-colors mt-1 ${
                  location.pathname === "/dashboard/OilPositionList"
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                {sidebarExpanded && "Oil Position List"}
              </Link>
              <Link
                to="/dashboard/InventoryPlanList"
                className={`w-full flex items-center px-8 py-2 rounded-md text-sm font-medium transition-colors mt-1 ${
                  location.pathname === "/dashboard/InventoryPlanList"
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                {sidebarExpanded && "Inventory Plan List"}
              </Link>
            </div>
          </div>

          {/* Maintenance Section (Collapsible) */}
          <div>
            <Tooltip text="Maintenance">
              <button
                onClick={() =>
                  setExpandedSections((prev) => ({
                    ...prev,
                    maintenance: !prev.maintenance,
                  }))
                }
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === "/dashboard/OilPositionMaintenance"
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <div className="flex items-center">
                  <svg
                    className="h-5 w-5 mr-3 flex-shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  {sidebarExpanded && "Maintenance"}
                </div>
                {sidebarExpanded && (
                  <svg
                    className={`h-4 w-4 transition-all duration-500 ${
                      expandedSections.maintenance ? "transform rotate-90" : ""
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
                )}
              </button>
            </Tooltip>

            {/* Maintenance Sub-items */}
            <div
              className={`overflow-hidden transition-all duration-500 ${
                expandedSections.maintenance
                  ? "max-h-20 opacity-100"
                  : "max-h-0 opacity-0"
              }`}
            >
              <Link
                to="/dashboard/OilPositionMaintenance"
                className={`w-full flex items-center px-8 py-2 rounded-md text-sm font-medium transition-colors mt-1 ${
                  location.pathname === "/dashboard/OilPositionMaintenance"
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                {sidebarExpanded && "Oil Position Maintenance"}
              </Link>
            </div>
          </div>

          {/* Entry Section (Collapsible) */}
          <div>
            <Tooltip text="Entry">
              <button
                onClick={() =>
                  setExpandedSections((prev) => ({
                    ...prev,
                    entry: !prev.entry,
                  }))
                }
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === "/dashboard/InventoryPlanEntry"
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <div className="flex items-center">
                  <svg
                    className="h-5 w-5 mr-3 flex-shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  {sidebarExpanded && "Entry"}
                </div>
                {sidebarExpanded && (
                  <svg
                    className={`h-4 w-4 transition-all duration-500 ${
                      expandedSections.entry ? "transform rotate-90" : ""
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
                )}
              </button>
            </Tooltip>

            {/* Entry Sub-items */}
            <div
              className={`overflow-hidden transition-all duration-500 ${
                expandedSections.entry
                  ? "max-h-20 opacity-100"
                  : "max-h-0 opacity-0"
              }`}
            >
              <Link
                to="/dashboard/InventoryPlanEntry"
                className={`w-full flex items-center px-8 py-2 rounded-md text-sm font-medium transition-colors mt-1 ${
                  location.pathname === "/dashboard/InventoryPlanEntry"
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                {sidebarExpanded && "Inventory Plan Entry"}
              </Link>
            </div>
          </div>

          {/* Register User (Admin only) */}
          <Tooltip text="Production Lot">
            <Link
              to="/ProductionLot"
              className={`w-full flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                location.pathname.startsWith("/ProductionLot")
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              <svg
                className="h-5 w-5 mr-3 flex-shrink-0"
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

          {/* Register User (Admin only) */}
          {role === "admin" && (
            <Tooltip text="Register User">
              <Link
                to="/dashboard/register"
                className={`w-full flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === "/dashboard/register"
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <svg
                  className="h-5 w-5 mr-3 flex-shrink-0"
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
          )}
        </nav>

        {/* Logout Button - Fixed at bottom */}
        <div className="p-4 border-t border-gray-200">
          <Tooltip text="Logout">
            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:text-red-800 hover:bg-red-50 transition-colors"
            >
              <svg
                className="h-5 w-5 mr-2 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              {sidebarExpanded && "Logout"}
            </button>
          </Tooltip>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden p-6">
        <Routes>
          {/* Dashboard home page */}
          <Route
            path="/"
            element={
              <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <h1 className="text-4xl font-bold text-gray-900 mb-4">
                    Welcome to Production Portal
                  </h1>
                  <p className="text-lg text-gray-600 mb-8">
                    Select an option from the sidebar to get started
                  </p>
                  {/* <Link
                    to="OilPositionList"
                    className="inline-flex items-center px-6 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
                  >
                    <svg
                      className="h-5 w-5 mr-2"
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
                    Go to Oil Position List
                  </Link> */}
                </div>
              </div>
            }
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
          {/* Register Route */}
          <Route
            path="register"
            element={
              role === "admin" ? (
                <Register token={token} onSuccess={() => {}} />
              ) : (
                <Navigate to="/dashboard" replace />
              )
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default Dashboard;
