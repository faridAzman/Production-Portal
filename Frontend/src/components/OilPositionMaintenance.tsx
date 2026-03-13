import { useState, useEffect } from "react";
import * as React from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

import { oilPositionApi, type Product, type Category } from "../services/api";
import { SkeletonTable } from "./Skeleton";

function OilPositionMaintenance() {
  const [activeTab, setActiveTab] = useState<"rows" | "columns">("rows");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Refs for scrolling
  // const productFormRef = React.useRef<HTMLDivElement>(null);
  // const categoryFormRef = React.useRef<HTMLDivElement>(null);

  // Pagination states
  const [currentPageProducts, setCurrentPageProducts] = useState(1);
  const [currentPageCategories, setCurrentPageCategories] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form states for products
  const [productForm, setProductForm] = useState({
    productCode: "",
    groupName: "",
    isTrial: false,
  });
  const [editingProductId, setEditingProductId] = useState<number | null>(null);

  // Form states for categories
  const [categoryForm, setCategoryForm] = useState({
    no: "",
    description: "",
    productRow: "",
    crudeFat: null as number | null,
    uom: "",
  });
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(
    null
  );

  // Selected states for row selection
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"categories" | "products">(
    "categories"
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsData, categoriesData] = await Promise.all([
          oilPositionApi.getProducts(),
          oilPositionApi.getCategories(),
        ]);
        setProducts(productsData);
        setCategories(categoriesData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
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

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategoryId) {
        // Update existing category - check for duplicate no
        const existingNo = categories.find(
          (c) => c.no === categoryForm.no && c.categoryID !== editingCategoryId
        );
        if (existingNo) {
          alert(`⚠️ Warning: Category number "${categoryForm.no}" already exists!`);
          return;
        }

        const response = await oilPositionApi.updateCategory(
          editingCategoryId,
          categoryForm
        );
        setCategories(
          categories.map((c) =>
            c.categoryID === editingCategoryId ? response.category : c
          )
        );
        setEditingCategoryId(null);
      } else {
        // Create new category - check for duplicate no
        const existingNo = categories.find((c) => c.no === categoryForm.no);
        if (existingNo) {
          alert(`⚠️ Warning: Category number "${categoryForm.no}" already exists!`);
          return;
        }

        const response = await oilPositionApi.createCategory(categoryForm);
        setCategories([...categories, response.category]);
      }
      setCategoryForm({
        no: "",
        description: "",
        productRow: "",
        crudeFat: null,
        uom: "",
      });
      setIsSidebarOpen(false);
    } catch (error) {
      console.error("Error saving category:", error);
      alert("Error saving category");
    }
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProductId) {
        // Update existing product - check for duplicate code
        const existingCode = products.find(
          (p) => p.productCode === productForm.productCode && p.productID !== editingProductId
        );
        if (existingCode) {
          alert(`⚠️ Warning: Product code "${productForm.productCode}" already exists!`);
          return;
        }

        const response = await oilPositionApi.updateProduct(
          editingProductId,
          productForm
        );
        setProducts(
          products.map((p) =>
            p.productID === editingProductId ? response.product : p
          )
        );
        setEditingProductId(null);
      } else {
        // Create new product - check for duplicate code
        const existingCode = products.find(
          (p) => p.productCode === productForm.productCode
        );
        if (existingCode) {
          alert(`⚠️ Warning: Product code "${productForm.productCode}" already exists!`);
          return;
        }

        const response = await oilPositionApi.createProduct(productForm);
        setProducts([...products, response.product]);
      }
      setProductForm({
        productCode: "",
        groupName: "",
        isTrial: false,
      });
      setIsSidebarOpen(false);
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Error saving product");
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProductId(product.productID);
    setProductForm({
      productCode: product.productCode || "",
      groupName: product.groupName || "",
      isTrial: product.isTrial || false,
    });
    setSidebarTab("products");
    setIsSidebarOpen(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategoryId(category.categoryID);
    setCategoryForm({
      no: category.no || "",
      description: category.description || "",
      productRow: category.productRow || "",
      crudeFat: category.crudeFat,
      uom: category.uom || "",
    });
    setSidebarTab("categories");
    setIsSidebarOpen(true);
  };

  const handleCloseSidebar = () => {
    setIsSidebarOpen(false);
    setEditingCategoryId(null);
    setEditingProductId(null);
    setCategoryForm({
      no: "",
      description: "",
      productRow: "",
      crudeFat: null,
      uom: "",
    });
    setProductForm({
      productCode: "",
      groupName: "",
      isTrial: false,
    });
  };

  if (loading) {
    return (
      <div className="relative min-h-screen fade-in">
        <div className="p-4 bg-gray-50 border-b">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-800">
              Oil Position Maintenance
            </h2>
            <div className="flex gap-2 ml-auto">
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 hover:bg-indigo-100 disabled:bg-gray-100 disabled:text-gray-400 border border-indigo-500 hover:border-indigo-600 disabled:cursor-not-allowed transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation disabled:hover:transform-none">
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
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 hover:bg-indigo-100 border border-indigo-500 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation">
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
                Add Category
              </div>
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 hover:bg-indigo-100 border border-indigo-500 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation">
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
                Add Product
              </div>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button className="py-2 px-1 border-b-2 font-medium text-sm border-indigo-500 text-indigo-600">
              Categories (Rows)
            </button>
            <button className="py-2 px-1 border-b-2 font-medium text-sm border-transparent text-gray-500">
              Products (Columns)
            </button>
          </div>
        </div>
        <div className="flex-1">
          <SkeletonTable rows={8} columns={5} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col min-h-0 h-full">
      <div className="bg-white rounded-lg shadow-sm p-4 mb-4 border border-gray-200">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-8">
            <h2 className="text-xl font-bold text-gray-800">
              Oil Position Maintenance
            </h2>

            {/* Tabs - Inline with Title */}
            {/* <div className="flex space-x-1 border-b border-gray-300">
              <button
                onClick={() => {
                  setActiveTab("rows");
                  setSelectedProduct(null);
                }}
                className={`py-2 px-4 text-sm font-medium transition-colors ${
                  activeTab === "rows"
                    ? "border-b-2 border-indigo-600 text-indigo-600 bg-indigo-50"
                    : "border-b-2 border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                Categories (Rows)
              </button>
              <button
                onClick={() => {
                  setActiveTab("columns");
                  setSelectedCategory(null);
                }}
                className={`py-2 px-4 text-sm font-medium transition-colors ${
                  activeTab === "columns"
                    ? "border-b-2 border-indigo-600 text-indigo-600 bg-indigo-50"
                    : "border-b-2 border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                Products (Columns)
              </button>
            </div>
          </div> */}

            {/* Modern Tab Design */}
            <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => {
                  setActiveTab("rows");
                  setSelectedProduct(null);
                }}
                className={`py-2 px-4 text-sm font-semibold rounded-md transition-all duration-200 ${
                  activeTab === "rows"
                    ? "bg-white text-indigo-600 shadow-md"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <svg
                  className="w-4 h-4 inline-block mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                  />
                </svg>
                Categories (Rows)
              </button>
              <button
                onClick={() => {
                  setActiveTab("columns");
                  setSelectedCategory(null);
                }}
                className={`py-2 px-4 text-sm font-semibold rounded-md transition-all duration-200 ${
                  activeTab === "columns"
                    ? "bg-white text-indigo-600 shadow-md"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <svg
                  className="w-4 h-4 inline-block mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 7l-8-4-8 4m0 0l8-4 8 4m0 0v10l-8 4-8-4v-10m8 4l8-4m-8 4l-8-4m8 4v10m0-10l-8 4m8-4l8 4"
                  />
                </svg>
                Products (Columns)
              </button>
            </div>
          </div>

          <div className="flex gap-2 ml-auto">
            <button
              onClick={() => {
                if (activeTab === "rows" && selectedCategory) {
                  handleEditCategory(selectedCategory);
                } else if (activeTab === "columns" && selectedProduct) {
                  handleEditProduct(selectedProduct);
                }
              }}
              disabled={
                (activeTab === "rows" && !selectedCategory) ||
                (activeTab === "columns" && !selectedProduct)
              }
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 hover:bg-indigo-100 disabled:bg-gray-100 disabled:text-gray-400 border border-indigo-500 hover:border-indigo-600 disabled:cursor-not-allowed transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation disabled:hover:transform-none"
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
              onClick={() => {
                setSidebarTab("categories");
                setIsSidebarOpen(true);
              }}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 hover:bg-indigo-100 border border-indigo-500 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation"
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
              Add Category
            </button>
            <button
              onClick={() => {
                setSidebarTab("products");
                setIsSidebarOpen(true);
              }}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 hover:bg-indigo-100 border border-indigo-500 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation"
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
              Add Product
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={handleCloseSidebar}
          ></div>
          <div className="relative ml-auto w-96 bg-white shadow-xl rounded-l-lg flex flex-col h-full">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-medium text-gray-900">
                {sidebarTab === "categories"
                  ? editingCategoryId
                    ? "Edit Category"
                    : "Add New Category"
                  : editingProductId
                  ? "Edit Product"
                  : "Add New Product"}
              </h3>
              <button
                onClick={handleCloseSidebar}
                className="text-gray-400 hover:text-gray-600"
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
            <div className="p-6 overflow-y-auto flex-1">
              {sidebarTab === "categories" ? (
                <form onSubmit={handleCategorySubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      No
                    </label>
                    <input
                      type="text"
                      value={categoryForm.no}
                      onChange={(e) =>
                        setCategoryForm({ ...categoryForm, no: e.target.value })
                      }
                      className="w-full text-sm border rounded-lg px-3 py-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={categoryForm.description}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          description: e.target.value,
                        })
                      }
                      className="w-full text-sm border rounded-lg px-3 py-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Product Row
                    </label>
                    <input
                      type="text"
                      value={categoryForm.productRow}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          productRow: e.target.value,
                        })
                      }
                      className="w-full text-sm border rounded-lg px-3 py-1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Crude Fat %
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={categoryForm.crudeFat || ""}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          crudeFat: e.target.value
                            ? parseFloat(e.target.value)
                            : null,
                        })
                      }
                      className="w-full text-sm border rounded-lg px-3 py-1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      UOM
                    </label>
                    <input
                      type="text"
                      value={categoryForm.uom}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          uom: e.target.value,
                        })
                      }
                      className="w-full text-sm border rounded-lg px-3 py-1"
                    />
                  </div>
                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={handleCloseSidebar}
                      className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                      {editingCategoryId ? "Update" : "Create"}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleProductSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Product Code
                    </label>
                    <input
                      type="text"
                      value={productForm.productCode}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          productCode: e.target.value,
                        })
                      }
                      className="w-full text-sm border rounded-lg px-3 py-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Group Name
                    </label>
                    <input
                      type="text"
                      value={productForm.groupName}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          groupName: e.target.value,
                        })
                      }
                      className="w-full text-sm border rounded-lg px-3 py-1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Is Trial
                    </label>
                    <input
                      type="checkbox"
                      checked={productForm.isTrial}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          isTrial: e.target.checked,
                        })
                      }
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border rounded-lg px-3 py-1"
                    />
                  </div>
                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={handleCloseSidebar}
                      className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                      {editingProductId ? "Update" : "Create"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Categories Tab */}
      {activeTab === "rows" && (
        <div className="flex-1">
          {/* Categories Table with Pagination */}
          <div className="bg-white shadow overflow-hidden sm:rounded-md h-full">
            <div className="overflow-x-auto max-h-[calc(100vh-200px)]">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-indigo-50 sticky top-0">
                  <tr>
                    <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      No
                    </th>
                    <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product Row
                    </th>
                    <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Crude Fat %
                    </th>
                    <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      UOM
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginate(categories, currentPageCategories, pageSize).map(
                    (category) => (
                      <tr
                        key={category.categoryID}
                        className={`table-row-interactive cursor-pointer transition-smooth ${
                          selectedCategory?.categoryID === category.categoryID
                            ? "bg-indigo-50 border-l-4 border-indigo-500 shadow-sm"
                            : ""
                        }`}
                        onClick={() => setSelectedCategory(category)}
                      >
                        <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {category.no}
                        </td>
                        <td className="px-8 py-4 whitespace-nowrap text-sm text-gray-500">
                          {category.description}
                        </td>
                        <td className="px-8 py-4 whitespace-nowrap text-sm text-gray-500">
                          {category.productRow}
                        </td>
                        <td className="px-8 py-4 whitespace-nowrap text-sm text-gray-500">
                          {category.crudeFat}
                        </td>
                        <td className="px-8 py-4 whitespace-nowrap text-sm text-gray-500">
                          {category.uom}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination for Categories */}
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() =>
                    setCurrentPageCategories(
                      Math.max(1, currentPageCategories - 1)
                    )
                  }
                  disabled={currentPageCategories === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  Previous
                </button>
                <button
                  onClick={() =>
                    setCurrentPageCategories(
                      Math.min(
                        totalPages(categories.length, pageSize),
                        currentPageCategories + 1
                      )
                    )
                  }
                  disabled={
                    currentPageCategories ===
                    totalPages(categories.length, pageSize)
                  }
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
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
                        (currentPageCategories - 1) * pageSize + 1,
                        categories.length
                      )}
                    </span>{" "}
                    to{" "}
                    <span className="font-medium">
                      {Math.min(
                        currentPageCategories * pageSize,
                        categories.length
                      )}
                    </span>{" "}
                    of <span className="font-medium">{categories.length}</span>{" "}
                    results
                  </p>
                </div>
                <div>
                  <nav
                    className="isolate inline-flex -space-x-px rounded-md shadow-sm"
                    aria-label="Pagination"
                  >
                    <button
                      onClick={() =>
                        setCurrentPageCategories(
                          Math.max(1, currentPageCategories - 1)
                        )
                      }
                      disabled={currentPageCategories === 1}
                      className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                    >
                      <span className="sr-only">Previous</span>
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>

                    {/* Page numbers */}
                    {[
                      ...Array(totalPages(categories.length, pageSize)).keys(),
                    ].map((page) => (
                      <button
                        key={page + 1}
                        onClick={() => setCurrentPageCategories(page + 1)}
                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                          currentPageCategories === page + 1
                            ? "z-10 bg-indigo-600 text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                            : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                        }`}
                      >
                        {page + 1}
                      </button>
                    ))}

                    <button
                      onClick={() =>
                        setCurrentPageCategories(
                          Math.min(
                            totalPages(categories.length, pageSize),
                            currentPageCategories + 1
                          )
                        )
                      }
                      disabled={
                        currentPageCategories ===
                        totalPages(categories.length, pageSize)
                      }
                      className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                    >
                      <span className="sr-only">Next</span>
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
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
                      setCurrentPageCategories(1);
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
      )}

      {/* Products Tab */}
      {activeTab === "columns" && (
        <div className="flex-1">
          {/* Products Table with Pagination */}
          <div className="bg-white shadow overflow-hidden sm:rounded-md h-full">
            <div className="overflow-x-auto max-h-[calc(100vh-200px)]">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-indigo-50 sticky top-0">
                  <tr>
                    <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product Code
                    </th>
                    <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Group Name
                    </th>
                    <th className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Is Trial
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginate(products, currentPageProducts, pageSize).map(
                    (product) => (
                      <tr
                        key={product.productID}
                        className={`table-row-interactive cursor-pointer transition-smooth ${
                          selectedProduct?.productID === product.productID
                            ? "bg-indigo-50 border-l-4 border-indigo-500 shadow-sm"
                            : ""
                        }`}
                        onClick={() => setSelectedProduct(product)}
                      >
                        <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {product.productCode}
                        </td>
                        <td className="px-8 py-4 whitespace-nowrap text-sm text-gray-500">
                          {product.groupName}
                        </td>
                        <td className="px-8 py-4 whitespace-nowrap text-sm text-gray-500">
                          {product.isTrial ? "Yes" : "No"}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination for Products */}
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() =>
                    setCurrentPageProducts(Math.max(1, currentPageProducts - 1))
                  }
                  disabled={currentPageProducts === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  Previous
                </button>
                <button
                  onClick={() =>
                    setCurrentPageProducts(
                      Math.min(
                        totalPages(products.length, pageSize),
                        currentPageProducts + 1
                      )
                    )
                  }
                  disabled={
                    currentPageProducts ===
                    totalPages(products.length, pageSize)
                  }
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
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
                        (currentPageProducts - 1) * pageSize + 1,
                        products.length
                      )}
                    </span>{" "}
                    to{" "}
                    <span className="font-medium">
                      {Math.min(
                        currentPageProducts * pageSize,
                        products.length
                      )}
                    </span>{" "}
                    of <span className="font-medium">{products.length}</span>{" "}
                    results
                  </p>
                </div>
                <div>
                  <nav
                    className="isolate inline-flex -space-x-px rounded-md shadow-sm"
                    aria-label="Pagination"
                  >
                    <button
                      onClick={() =>
                        setCurrentPageProducts(
                          Math.max(1, currentPageProducts - 1)
                        )
                      }
                      disabled={currentPageProducts === 1}
                      className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                    >
                      <span className="sr-only">Previous</span>
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>

                    {/* Page numbers */}
                    {[
                      ...Array(totalPages(products.length, pageSize)).keys(),
                    ].map((page) => (
                      <button
                        key={page + 1}
                        onClick={() => setCurrentPageProducts(page + 1)}
                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                          currentPageProducts === page + 1
                            ? "z-10 bg-indigo-600 text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                            : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                        }`}
                      >
                        {page + 1}
                      </button>
                    ))}

                    <button
                      onClick={() =>
                        setCurrentPageProducts(
                          Math.min(
                            totalPages(products.length, pageSize),
                            currentPageProducts + 1
                          )
                        )
                      }
                      disabled={
                        currentPageProducts ===
                        totalPages(products.length, pageSize)
                      }
                      className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                    >
                      <span className="sr-only">Next</span>
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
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
                      setCurrentPageProducts(1);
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
      )}
    </div>
  );
}

export default OilPositionMaintenance;
