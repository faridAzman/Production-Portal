import { useState, useEffect } from "react";
import { oilPositionApi, type OilPositionHeader } from "../services/api";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { SkeletonTable } from "./Skeleton";

interface OilPositionListProps {
  onEdit: (entry: OilPositionHeader) => void;
  onNew: () => void;
}

export default function OilPositionList({
  onEdit,
  onNew,
}: OilPositionListProps) {
  const [entries, setEntries] = useState<OilPositionHeader[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection state
  const [selectedEntry, setSelectedEntry] = useState<OilPositionHeader | null>(
    null
  );

  // Filter states
  const [docNoFilter, setDocNoFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);

  useEffect(() => {
    const fetchEntries = async () => {
      try {
        const data = await oilPositionApi.getList();
        setEntries(data);
      } catch (error) {
        console.error("Error fetching entries:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEntries();
  }, []);

  // Pagination helpers
  const paginate = <T,>(
    items: T[],
    currentPage: number,
    pageSize: number
  ): T[] => {
    const startIndex = (currentPage - 1) * pageSize;
    return items.slice(startIndex, startIndex + pageSize);
  };

  const totalPages = (totalItems: number, pageSize: number) => {
    return Math.ceil(totalItems / pageSize);
  };

  // Filter entries based on doc no and date
  const filteredEntries = entries.filter((entry) => {
    const matchesDocNo =
      !docNoFilter ||
      entry.docNbr.toLowerCase().includes(docNoFilter.toLowerCase());
    const matchesDate =
      !dateFilter ||
      (entry.entryDate && entry.entryDate.split("T")[0] === dateFilter);
    return matchesDocNo && matchesDate;
  });

  const handleEdit = () => {
    if (selectedEntry) {
      onEdit(selectedEntry);
    }
  };

  if (loading) {
    return (
      <div className="relative min-h-screen fade-in">
        <div className="p-4 bg-gray-50">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-800">
              Oil Position List
            </h2>
            <div className="flex gap-2 ml-auto">
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-gray-800 hover:bg-gray-200 border border-indigo-500 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation">
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
                Filter
              </div>
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 hover:bg-indigo-100 border border-indigo-500 hover:border-indigo-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg btn-interactive ripple hover-lift focus-elevation disabled:hover:transform-none">
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                Edit
              </div>
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-green-800 hover:bg-green-200 border border-indigo-500 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation">
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                New Entry
              </div>
            </div>
          </div>
        </div>
        <div className="flex-1">
          <SkeletonTable rows={8} columns={3} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="bg-white rounded-lg shadow-sm p-4 mb-4 border border-gray-200">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">Oil Position List</h2>
          <div className="flex gap-2 ml-auto">
            <button
              onClick={() => setIsFilterSidebarOpen(true)}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-gray-800 hover:bg-gray-200 border border-indigo-500 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation"
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              Filter
            </button>
            <button
              onClick={handleEdit}
              disabled={!selectedEntry}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 hover:bg-indigo-100 border border-indigo-500 hover:border-indigo-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg btn-interactive ripple hover-lift focus-elevation disabled:hover:transform-none"
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              Edit
            </button>
            <button
              onClick={onNew}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-green-800 hover:bg-green-200 border border-indigo-500 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation"
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              New Entry
            </button>
          </div>
        </div>
      </div>

      {/* Filter Sidebar */}
      {isFilterSidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black bg-opacity-50"
            onClick={() => setIsFilterSidebarOpen(false)}
          ></div>
          <div className="relative ml-auto w-96 bg-white shadow-xl rounded-l-lg">
            <div className="flex items-center justify-between p-4 border-b rounded-tl-lg">
              <h3 className="text-lg font-medium text-gray-900">
                Filter Entries
              </h3>
              <button
                onClick={() => setIsFilterSidebarOpen(false)}
                className="text-gray-400 hover:text-gray-600 rounded-full p-1 hover:bg-gray-100"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Doc No
                </label>
                <input
                  type="text"
                  className="w-full text-sm border rounded-lg px-3 py-1"
                  value={docNoFilter}
                  onChange={(e) => setDocNoFilter(e.target.value)}
                  placeholder="Search by Doc No..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Entry Date
                </label>
                <input
                  type="date"
                  className="w-full text-sm border rounded-lg px-3 py-1"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setDocNoFilter("");
                    setDateFilter("");
                  }}
                  className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Clear Filters
                </button>
                <button
                  onClick={() => setIsFilterSidebarOpen(false)}
                  className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content - Full Screen Table */}
      <div className="flex-1">
        {/* Table */}
        <div className="bg-white shadow overflow-hidden sm:rounded-md h-full">
          <div className="overflow-x-auto max-h-[calc(100vh-200px)]">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-indigo-50 sticky top-0">
                <tr>
                  <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Doc No
                  </th>
                  <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Entry Date
                  </th>
                  <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User ID
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginate(filteredEntries, currentPage, pageSize).map(
                  (entry) => (
                    <tr
                      key={entry.entryID}
                      className={`table-row-interactive cursor-pointer transition-smooth ${
                        selectedEntry?.entryID === entry.entryID
                          ? "bg-indigo-50 border-l-4 border-indigo-500 shadow-sm"
                          : ""
                      }`}
                      onClick={() => setSelectedEntry(entry)}
                    >
                      <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {entry.docNbr}
                      </td>
                      <td className="px-8 py-4 whitespace-nowrap text-sm text-gray-500">
                        {entry.entryDate ? entry.entryDate.split("T")[0] : ""}
                      </td>
                      <td className="px-8 py-4 whitespace-nowrap text-sm text-gray-500">
                        {entry.userID}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Bottom */}
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() =>
                  setCurrentPage(
                    Math.min(
                      totalPages(filteredEntries.length, pageSize),
                      currentPage + 1
                    )
                  )
                }
                disabled={
                  currentPage === totalPages(filteredEntries.length, pageSize)
                }
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing{" "}
                  <span className="font-medium">
                    {Math.min(
                      (currentPage - 1) * pageSize + 1,
                      filteredEntries.length
                    )}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min(currentPage * pageSize, filteredEntries.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium">{filteredEntries.length}</span>{" "}
                  results
                </p>
              </div>
              <div>
                <nav
                  className="isolate inline-flex -space-x-px rounded-md shadow-sm"
                  aria-label="Pagination"
                >
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <span className="sr-only">Previous</span>
                    <svg
                      className="h-5 w-5"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>

                  {[
                    ...Array(
                      totalPages(filteredEntries.length, pageSize)
                    ).keys(),
                  ].map((page) => (
                    <button
                      key={page + 1}
                      onClick={() => setCurrentPage(page + 1)}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        currentPage === page + 1
                          ? "z-10 bg-indigo-600 border-indigo-600 text-white"
                          : "border-gray-300 bg-white text-gray-900 hover:bg-gray-50"
                      }`}
                    >
                      {page + 1}
                    </button>
                  ))}

                  <button
                    onClick={() =>
                      setCurrentPage(
                        Math.min(
                          totalPages(filteredEntries.length, pageSize),
                          currentPage + 1
                        )
                      )
                    }
                    disabled={
                      currentPage ===
                      totalPages(filteredEntries.length, pageSize)
                    }
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <span className="sr-only">Next</span>
                    <svg
                      className="h-5 w-5"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </nav>
              </div>
              <div className="ml-4 flex items-center gap-2">
                <label
                  htmlFor="page-size"
                  className="mr-2 text-sm text-gray-700"
                >
                  Items per page:
                </label>
                <Select
                  value={pageSize.toString()}
                  onValueChange={(value: string) => {
                    setPageSize(Number(value));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="w-[60px]">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent className="rounded-lg">
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="30">30</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
