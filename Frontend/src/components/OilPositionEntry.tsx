import { useState, useEffect } from "react";
import {
  oilPositionApi,
  type OilPositionHeader,
  type Product,
  type Category,
  type StockData,
  type StockValue,
} from "../services/api";
import { SkeletonCard } from "./Skeleton";

interface OilPositionEntryProps {
  entry: OilPositionHeader | null;
  mode: "edit" | "new";
  onBackToList: () => void; // Add a callback to navigate back to list
}

export default function OilPositionEntry({
  entry,
  mode,
  onBackToList,
}: OilPositionEntryProps) {
  const [entryDate, setEntryDate] = useState(
    entry
      ? entry.entryDate.split("T")[0]
      : new Date().toISOString().split("T")[0]
  );

  const [docNbr, setDocNbr] = useState(entry?.docNbr || "");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  // const [stockData, setStockData] = useState<StockData[]>([]); // This is used when editing existing entries
  const [loading, setLoading] = useState(true);

  // State for the data entry grid
  const [gridData, setGridData] = useState<
    Record<string, Record<string, number | null>>
  >({});

  // Sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);



  const fetchDocNo = async (date: string) => {
    const docNo = await oilPositionApi.getNextDocNo(date);
    setDocNbr(docNo);
  };

  // Fetch data when component mounts
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsData, categoriesData] = await Promise.all([
          oilPositionApi.getProducts(),
          oilPositionApi.getCategories(),
        ]);
        setProducts(productsData);
        setCategories(categoriesData);

        // For editing, load existing data
        if (entry && entry.entryID) {
          // Initialize grid with ALL products and categories
          initializeEmptyGrid(productsData, categoriesData);
          // Load existing data
          const stockData = await oilPositionApi.getStockDataByEntry(
            entry.entryID
          );
          updateGridWithExistingData(
            stockData,
            productsData,
            categoriesData
          );
        } else {
          // For new entries, initialize empty grid with all products
          initializeEmptyGrid(productsData, categoriesData);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [entry]); // eslint-disable-line react-hooks/exhaustive-deps



  // Initialize empty grid for new entry
  const initializeEmptyGrid = (products: Product[], categories: Category[]) => {
    const grid: Record<string, Record<string, number | null>> = {};

    categories.forEach((category) => {
      if (category.categoryID) {
        grid[category.categoryID] = {};
        products.forEach((product) => {
          if (product.productID) {
            grid[category.categoryID][product.productID] = null;
          }
        });
      }
    });

    setGridData(grid);
  };

  // Update grid with existing data for filtered products
  const updateGridWithExistingData = (
    stockData: StockData[],
    products: Product[],
    categories: Category[]
  ) => {
    setGridData(() => {
      const newGrid: Record<string, Record<string, number | null>> = {};

      // Step 1: Initialize ALL category/product combinations with NULL
      categories.forEach((category) => {
        if (category.categoryID) {
          newGrid[category.categoryID] = {};
          products.forEach((product) => {
            if (product.productID) {
              newGrid[category.categoryID][product.productID] = null;
            }
          });
        }
      });

      // Step 2: Fill in existing user-input values from database
      stockData.forEach((item) => {
        if (
          item.categoryID &&
          item.productID &&
          newGrid[item.categoryID] &&
          newGrid[item.categoryID][item.productID] !== undefined
        ) {
          const value = item.value !== undefined ? item.value : null;
          newGrid[item.categoryID][item.productID] = value;
        }
      });

      // Step 3: Perform FULL recalculation (all derived values)
      const calculatedGrid = recalculateAll(newGrid, products, categories);

      // ✅ Return the fully recalculated grid
      return calculatedGrid;
    });
  };

  // Fetch document number when entryDate changes (for new entries)
  useEffect(() => {
    if (mode === "new") {
      fetchDocNo(entryDate);
    }
  }, [entryDate, mode]);

  // Perform full recalculation of all derived values
  const recalculateAll = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // 1️⃣ Calculate totals for groups 1, 2, 3 (input groups FIRST)
    calculateRowTotalsForGroups(grid, ["1", "2", "3"], productsData, categoriesData);

    // 2️⃣ Calculate oil group products (uses 1.0, 3.0)
    calculateOilGroupProducts(grid, productsData, categoriesData);

    // 3️⃣ Calculate row-based products (uses 1.0, 3.0) → 4.1 = 21.9
    calculateRowBasedProducts(grid, productsData, categoriesData);

    // 4️⃣ Calculate totals for group 4 (sums 4.1 = 21.9)
    calculateRowTotalsForGroups(grid, ["4"], productsData, categoriesData);

    // 5️⃣ Calculate PFAD/O for rows 4.1 to 4.11 based on 4.0 total balance
    calculatePFADByGroupTotal(grid, productsData, categoriesData);

    // 6️⃣ Calculate percent-based products
    calculatePercentBasedProducts(grid, productsData, categoriesData);

    // 7️⃣ Recalculate totals for group 4 (now includes all calculated oil products)
    calculateRowTotalsForGroups(grid, ["4"], productsData, categoriesData);

    // 8️⃣ Calculate row 5.0 oil products based on row 4.0 values (BEFORE Total Oil)
    calculateRow5OilProducts(grid, productsData, categoriesData);

    // 9️⃣ Calculate group 6 totals (6.0 = sum of 6.1-6.8)
    calculateRowTotalsForGroups(grid, ["6"], productsData, categoriesData);

    // 🔟 Calculate row 6.1 & 6.2 oil products based on P(1.0+4.0+5.0) and P%(6.2)
    calculateRow6OilProducts(grid, productsData, categoriesData);

    // 🔟.5️⃣ Recalculate totals for group 6 (now includes all calculated oil products)
    calculateRowTotalsForGroups(grid, ["6"], productsData, categoriesData);

    // 🔟.75️⃣ Assign P product to rows 6.0 and 6.1 from row 1.0
    assignRow6PProductValues(grid, productsData, categoriesData);

    // 1️⃣1️⃣ Calculate row 7.0 (7.0 = 1.0 + 4.0 + 5.0 + 6.0)
    calculateRow7Total(grid, productsData, categoriesData);

    // 1️⃣2️⃣ Calculate Total Oil (now O and PFAD for all rows exist)
    calculateTotalOil(grid, productsData, categoriesData);

    // 1️⃣3️⃣ Calculate totals for group 8 (8.0 = sum of 8.1-8.8)
    calculateRowTotalsForGroups(grid, ["8"], productsData, categoriesData);

    // 1️⃣4️⃣ Calculate row 9.0 (9.0 = 7.0 + 8.0)
    calculateRow9Total(grid, productsData, categoriesData);

    return grid;
  };

  // Helper function to calculate row totals for specific groups
  const calculateRowTotalsForGroups = (
    grid: Record<string, Record<string, number | null>>,
    groupBases: string[],
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    productsData.forEach((product) => {
      groupBases.forEach((baseNo) => {
        const totalCategory = categoriesData.find((c) => c.no === `${baseNo}.0`);
        
        if (totalCategory && totalCategory.categoryID) {
          const sum = categoriesData
            .filter(
              (c) =>
                c.no && c.no.startsWith(`${baseNo}.`) &&
                c.no !== `${baseNo}.0` &&
                c.categoryID
            )
            .reduce(
              (acc, c) => acc + (grid[c.categoryID]?.[product.productID] || 0),
              0
            );

          if (!grid[totalCategory.categoryID]) {
            grid[totalCategory.categoryID] = {};
          }
          grid[totalCategory.categoryID][product.productID] = sum;

          if (sum > 0) {
            console.log(
              `Total ${totalCategory.no} - Product ${product.productCode}: ${sum.toFixed(2)}`
            );
          }
        }
      });
    });
  };

  // Step 2: Calculate row-based products (where category.productRow === productCode)
  const calculateRowBasedProducts = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // Find total categories for base 1 and 3
    const base1Total = categoriesData.find((c) => c.no === "1.0");
    const base3Total = categoriesData.find((c) => c.no === "3.0");

    if (base1Total && base3Total) {
      productsData.forEach((prod) => {
        categoriesData.forEach((category) => {
          if (
            category.productRow &&
            category.crudeFat !== null &&
            category.categoryID &&
            prod.productCode === category.productRow
          ) {
            const val1 = grid[base1Total.categoryID]?.[prod.productID] || 0;
            const val3 = grid[base3Total.categoryID]?.[prod.productID] || 0;
            const calculated = val1 + val3 * (category.crudeFat / 100);

            if (!grid[category.categoryID]) {
              grid[category.categoryID] = {};
            }
            grid[category.categoryID][prod.productID] = calculated;

            // ✅ DEBUG: Log row-based calculations with Crude Fat
            if (calculated > 0) {
              console.log(
                `${category.no} - Product ${prod.productCode}: ${calculated.toFixed(
                  2
                )} (Crude Fat: ${category.crudeFat}%)`
              );
            }
          }
        });
      });
    }
  };

  // Step 5: Calculate PFAD/O for rows 4.1 to 4.11 based on group 4 total balance
  const calculatePFADByGroupTotal = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // Find the 4.0 total row
    const totalCategory = categoriesData.find((c) => c.no === "4.0");
    if (!totalCategory || !totalCategory.categoryID) {
      console.log("❌ Group 4 total (4.0) not found!");
      return;
    }

    // Get PFAD and O products - search in ALL products to ensure they exist
    const pfadPercentProduct = productsData.find((p) => p.productCode === "PFAD%");
    const pfadProduct = productsData.find((p) => p.productCode === "PFAD");
    const oPercentProduct = productsData.find((p) => p.productCode === "O%");
    const oProduct = productsData.find((p) => p.productCode === "O");

    console.log(`🔍 Products status: PFAD%=${pfadPercentProduct?.productID}, PFAD=${pfadProduct?.productID}, O%=${oPercentProduct?.productID}, O=${oProduct?.productID}`);

    if (!pfadPercentProduct || !pfadProduct || !oPercentProduct || !oProduct) {
      console.log(`❌ Missing products - PFAD%: ${pfadPercentProduct ? "✓" : "✗"}, PFAD: ${pfadProduct ? "✓" : "✗"}, O%: ${oPercentProduct ? "✓" : "✗"}, O: ${oProduct ? "✓" : "✗"}`);
      console.log(`Available products: ${productsData.map(p => p.productCode).join(", ")}`);
      return;
    }

    // Get all rows in group 4 (4.1 to 4.11)
    const group4Rows = categoriesData.filter(
      (c) => c.no && c.no.startsWith("4.") && c.no !== "4.0"
    );

    console.log(`🔍 calculatePFADByGroupTotal: Processing ${group4Rows.length} rows`);

    // For each row 4.1 to 4.11, calculate PFAD and O based on the percentage and 4.0 total balance
    group4Rows.forEach((row) => {
      if (!row.categoryID || !row.productRow) {
        console.log(`⚠️ Row ${row.no} missing categoryID or productRow`);
        return;
      }

      // Find the base product for this row (e.g., CS825)
      const baseProduct = productsData.find((p) => p.productCode === row.productRow);
      if (!baseProduct) {
        console.log(`❌ Base product ${row.productRow} not found for row ${row.no}`);
        return;
      }

      // Get the balance from 4.0 row for this base product
      const totalBalance =
        grid[totalCategory.categoryID]?.[baseProduct.productID] || 0;

      console.log(
        `📍 Row ${row.no}: base product = ${row.productRow}, 4.0 balance = ${totalBalance}`
      );

      // Calculate PFAD for this row
      const pfadPercent =
        grid[row.categoryID]?.[pfadPercentProduct.productID] || 0;
      const pfadValue = (pfadPercent / 100) * totalBalance;

      if (!grid[row.categoryID]) {
        grid[row.categoryID] = {};
      }
      grid[row.categoryID][pfadProduct.productID] = pfadValue;

      if (pfadValue > 0) {
        console.log(
          `✅ ${row.no} - PFAD: ${pfadValue.toFixed(2)} (PFAD%: ${pfadPercent}% × ${row.productRow} 4.0 balance: ${totalBalance})`
        );
      }

      // Calculate O for this row
      const oPercent = grid[row.categoryID]?.[oPercentProduct.productID] || 0;
      const oValue = (oPercent / 100) * totalBalance;

      grid[row.categoryID][oProduct.productID] = oValue;

      if (oValue > 0) {
        console.log(
          `✅ ${row.no} - O: ${oValue.toFixed(2)} (O%: ${oPercent}% × ${row.productRow} 4.0 balance: ${totalBalance})`
        );
      }
    });
  };

  // State for calculated products (columns auto-calculated from %)
  const [calculatedProductCodes, setCalculatedProductCodes] = useState<
    string[]
  >([]);

  // After fetching products, populate calculatedProductCodes
  useEffect(() => {
    if (products.length === 0) return;

    const percentProducts = products.filter(
      (p): p is Product & { productCode: string } =>
        typeof p.productCode === "string" && (p.productCode.endsWith(" %") || p.productCode.endsWith("%"))
    );

    // Extract base names: "PFAD %" or "PFAD%" -> "PFAD"
    const codes = percentProducts.map((p) => 
      p.productCode.replace(/ %/, "").replace("%", "")
    );
  
    // Add PFAD and O as calculated products (read-only)
    codes.push("PFAD", "O", "Total Oil (PFAD Equivalent)");
    setCalculatedProductCodes(codes);
  }, [products]);

  // Step 3: Calculate all oil based on %
  const calculatePercentBasedProducts = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // 1️⃣ All % products (but exclude PFAD%, O% which are handled separately)
    const percentProducts = productsData.filter(
      (p): p is Product & { productCode: string } =>
        typeof p.productCode === "string" && 
        (p.productCode.endsWith(" %") || p.productCode.endsWith("%")) &&
        !["PFAD%", "O%", "PFAD %", "O %"].includes(p.productCode)  // ✅ Skip these
    );

    if (percentProducts.length === 0) return;

    categoriesData.forEach((category) => {
      if (
        !category.no?.startsWith("4.") ||
        !category.productRow ||
        !category.categoryID
      )
        return;

      const baseProduct = productsData.find(
        (p) => p.productCode === category.productRow
      );
      console.log(`Category ${category.no} (${category.productRow}): baseProduct =`, baseProduct, `| Crude Fat: ${category.crudeFat}`); // ✅ Added crudeFat
      if (!baseProduct) return;

      const categoryId = category.categoryID;
      const baseValue = grid[categoryId]?.[baseProduct.productID] ?? 0;

      grid[categoryId] ||= {};

      percentProducts.forEach((percentProduct) => {
        const oilCode = percentProduct.productCode.replace(/ %/, "").replace("%", "");

        const oilProduct = productsData.find((p) => p.productCode === oilCode);
        if (!oilProduct) return;

        const percentValue = grid[categoryId]?.[percentProduct.productID] ?? 0;

        grid[categoryId][oilProduct.productID] =
          percentValue && baseValue ? (percentValue / 100) * baseValue : 0;

        if (percentValue > 0) {
          console.log(
            `${category.no} - ${percentProduct.productCode} (${oilCode}): ${(
              (percentValue / 100) *
              baseValue
            ).toFixed(2)} (Crude Fat: ${category.crudeFat}%)`
          );
        }
      });
    });
  };

  // Step 4: Calculate oil group products
  const calculateOilGroupProducts = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    const base1Total = categoriesData.find((c) => c.no === "1.0");
    const base3Total = categoriesData.find((c) => c.no === "3.0");

    if (!base1Total || !base3Total) {
      console.log("❌ Base totals not found!");
      return;
    }

    categoriesData.forEach((category) => {
      if (category.categoryID && category.crudeFat !== null) {
        // ✅ Handle PFAD calculation
        const pfadPercentProduct = productsData.find((p) => p.productCode === "PFAD %");
        const pfadProduct = productsData.find((p) => p.productCode === "PFAD");

        if (pfadPercentProduct && pfadProduct) {
          const pfadPercent =
            grid[category.categoryID]?.[pfadPercentProduct.productID] || 0;
          const val1 =
            grid[base1Total.categoryID]?.[pfadProduct.productID] || 0;
          const val3 =
            grid[base3Total.categoryID]?.[pfadProduct.productID] || 0;

          const calculated =
            (pfadPercent / 100) * (val1 + val3 * ((category.crudeFat || 0) / 100));

          if (!grid[category.categoryID]) {
            grid[category.categoryID] = {};
          }
          grid[category.categoryID][pfadProduct.productID] = calculated;

          if (calculated > 0) {
            console.log(
              `✅ ${category.no} - PFAD: ${calculated.toFixed(2)} (PFAD%: ${pfadPercent}%, val1: ${val1}, val3: ${val3}, crudeFat: ${category.crudeFat}%)`
            );
          }
        }

        // ✅ Handle O calculation
        const oPercentProduct = productsData.find((p) => p.productCode === "O %");
        const oProduct = productsData.find((p) => p.productCode === "O");

        if (oPercentProduct && oProduct) {
          const oPercent =
            grid[category.categoryID]?.[oPercentProduct.productID] || 0;
          const val1 =
            grid[base1Total.categoryID]?.[oProduct.productID] || 0;
          const val3 =
            grid[base3Total.categoryID]?.[oProduct.productID] || 0;

          const calculated =
            (oPercent / 100) * (val1 + val3 * ((category.crudeFat || 0) / 100));

          if (!grid[category.categoryID]) {
            grid[category.categoryID] = {};
          }
          grid[category.categoryID][oProduct.productID] = calculated;

          if (calculated > 0) {
            console.log(
              `✅ ${category.no} - O: ${calculated.toFixed(2)} (O%: ${oPercent}%, val1: ${val1}, val3: ${val3}, crudeFat: ${category.crudeFat}%)`
            );
          }
        }
      }
    });
  };

  // Step 5: Calculate Total Oil (PFAD Equivalent) — scoped for rows 4 and 5.0
  const calculateTotalOil = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    const totalOilProduct = productsData.find(
      (p) => p.productCode === "Total Oil (PFAD Equivalent)"
    );
    const oProduct = productsData.find((p) => p.productCode === "O");
    const pfadProduct = productsData.find((p) => p.productCode === "PFAD");

    if (!totalOilProduct || !oProduct || !pfadProduct) return;

    categoriesData.forEach((category) => {
      if ((!category.no?.startsWith("4.") && category.no !== "5.0" && category.no !== "6.0" && category.no !== "6.1" && category.no !== "6.2" && category.no !== "7.0" && category.no !== "9.0") || !category.categoryID) return;

      const categoryId = category.categoryID;

      const oValue = grid[categoryId]?.[oProduct.productID] ?? 0;
      const pfadValue = grid[categoryId]?.[pfadProduct.productID] ?? 0;

      grid[categoryId] ||= {};
      grid[categoryId][totalOilProduct.productID] = oValue + pfadValue;

      // ✅ DEBUG: Log total oil calculations with Crude Fat
      const totalOil = oValue + pfadValue;
      if (totalOil > 0) {
        console.log(
          `${category.no} - Total Oil (PFAD Equivalent): ${totalOil.toFixed(
            2
          )} (Crude Fat: ${category.crudeFat}%)`
        );
      }
    });
  };

  // Step 8: Calculate row 5.0 oil products based on row 4.0 values
  const calculateRow5OilProducts = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // Find row 5.0
    const row5 = categoriesData.find((c) => c.no === "5.0");
    if (!row5 || !row5.categoryID) {
      return; // Row 5.0 doesn't exist
    }

    // Find row 4.0 for reference values
    const row4 = categoriesData.find((c) => c.no === "4.0");
    if (!row4 || !row4.categoryID) {
      console.log("❌ Row 4.0 not found for row 5.0 calculation");
      return;
    }

    // Get all oil % products
    const oilPercentProducts = productsData.filter(
      (p): p is Product & { productCode: string } =>
        typeof p.productCode === "string" &&
        (p.productCode.endsWith("%") || p.productCode.endsWith(" %")) &&
        (p.groupName?.includes("Oil") ?? false)
    );

    if (oilPercentProducts.length === 0) return;

    console.log(`🔍 calculateRow5OilProducts: Processing row 5.0 with ${oilPercentProducts.length} oil % products`);

    // For each oil % product in row 5.0, calculate the corresponding oil product
    oilPercentProducts.forEach((oilPercentProduct) => {
      // Extract base product code (e.g., "PFAD%" → "PFAD")
      const oilCode = oilPercentProduct.productCode
        .replace(/ %/, "")
        .replace("%", "");

      // Find the corresponding oil product
      const oilProduct = products.find((p) => p.productCode === oilCode);
      if (!oilProduct) return;

      // Get the oil % value from row 5.0
      const oilPercent =
        grid[row5.categoryID]?.[oilPercentProduct.productID] || 0;

      // Get the oil product value from row 4.0
      const oil4Value = grid[row4.categoryID]?.[oilProduct.productID] || 0;

      // Calculate: (oilPercent / 100) × oil4.0Value
      const oilValue = (oilPercent / 100) * oil4Value;

      if (!grid[row5.categoryID]) {
        grid[row5.categoryID] = {};
      }
      grid[row5.categoryID][oilProduct.productID] = oilValue;

      if (oilValue > 0) {
        console.log(
          `✅ 5.0 - ${oilCode}: ${oilValue.toFixed(2)} (${oilPercentProduct.productCode}: ${oilPercent}% × 4.0 balance: ${oil4Value})`
        );
      }
    });
  };

  // Step 9: Calculate row 6.1 & 6.2 oil products based on P(1.0+4.0+5.0) and P%(6.2)
  const calculateRow6OilProducts = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // Find rows 6.1 and 6.2
    const row6_1 = categoriesData.find((c) => c.no === "6.1");
    const row6_2 = categoriesData.find((c) => c.no === "6.2");
    if (!row6_1 || !row6_1.categoryID || !row6_2 || !row6_2.categoryID) {
      return; // Rows don't exist
    }

    // Find P product to calculate A = P(1.0) + P(4.0) + P(5.0)
    const pProduct = productsData.find((p) => p.productCode === "P");
    if (!pProduct) return;

    // Find rows 1.0, 4.0, 5.0 to sum P values
    const row1 = categoriesData.find((c) => c.no === "1.0");
    const row4 = categoriesData.find((c) => c.no === "4.0");
    const row5 = categoriesData.find((c) => c.no === "5.0");

    if (!row1 || !row1.categoryID || !row4 || !row4.categoryID || !row5 || !row5.categoryID) {
      console.log("❌ Required rows (1.0, 4.0, 5.0) not found for row 6 calculation");
      return;
    }

    // Calculate A = P(1.0) + P(4.0) + P(5.0)
    const pRow1 = grid[row1.categoryID]?.[pProduct.productID] || 0;
    const pRow4 = grid[row4.categoryID]?.[pProduct.productID] || 0;
    const pRow5 = grid[row5.categoryID]?.[pProduct.productID] || 0;
    const A = pRow1 + pRow4 + pRow5;

    // Get B = P%(6.2)
    const pPercentProduct = productsData.find((p) => p.productCode === "P%");
    if (!pPercentProduct) return;

    const B = grid[row6_2.categoryID]?.[pPercentProduct.productID] || 0;

    console.log(`🔍 calculateRow6OilProducts: A(P sum)=${A}, B(P%@6.2)=${B}`);

    // Guard against division by zero
    if (B === 0) {
      console.log("⚠️ P%(6.2) is 0, skipping row 6 oil calculations to avoid division by zero");
      return;
    }

    // Get PFAD and O products (only these two for row 6)
    const pfadPercentProduct = productsData.find((p) => p.productCode === "PFAD%");
    const pfadProduct = productsData.find((p) => p.productCode === "PFAD");
    const oPercentProduct = productsData.find((p) => p.productCode === "O%");
    const oProduct = productsData.find((p) => p.productCode === "O");

    if (!pfadPercentProduct || !pfadProduct || !oPercentProduct || !oProduct) {
      console.log("❌ Missing PFAD or O products for row 6 calculation");
      return;
    }

    // Process both rows 6.1 and 6.2
    const rows = [row6_1, row6_2];
    rows.forEach((row) => {
      if (!row.categoryID) return;

      // Calculate PFAD: (A / B) × PFAD%
      const pfadPercent = grid[row.categoryID]?.[pfadPercentProduct.productID] || 0;
      const pfadValue = (A / B) * pfadPercent;

      if (!grid[row.categoryID]) {
        grid[row.categoryID] = {};
      }
      grid[row.categoryID][pfadProduct.productID] = pfadValue;

      if (pfadValue > 0) {
        console.log(
          `✅ ${row.no} - PFAD: ${pfadValue.toFixed(2)} ((${pRow1}+${pRow4}+${pRow5})/${B} × ${pfadPercent}%)`
        );
      }

      // Calculate O: (A / B) × O%
      const oPercent = grid[row.categoryID]?.[oPercentProduct.productID] || 0;
      const oValue = (A / B) * oPercent * -1;

      grid[row.categoryID][oProduct.productID] = oValue;

      if (oValue > 0) {
        console.log(
          `✅ ${row.no} - O: ${oValue.toFixed(2)} ((${pRow1}+${pRow4}+${pRow5})/${B} × ${oPercent}%)`
        );
      }
    });
  };

  // Step 10.75: Assign P product to rows 6.0 and 6.1 from row 1.0
  const assignRow6PProductValues = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // Find P product
    const pProduct = productsData.find((p) => p.productCode === "P");
    if (!pProduct) return;

    // Find rows
    const row1 = categoriesData.find((c) => c.no === "1.0");
    const row6 = categoriesData.find((c) => c.no === "6.0");
    const row6_1 = categoriesData.find((c) => c.no === "6.1");

    if (!row1 || !row1.categoryID || !row6 || !row6.categoryID || !row6_1 || !row6_1.categoryID) {
      console.log("❌ Required rows (1.0, 6.0, 6.1) not found for P product assignment");
      return;
    }

    // Get P value from row 1.0
    const pValue = grid[row1.categoryID]?.[pProduct.productID] ?? 0;

    // Assign to row 6.0
    if (!grid[row6.categoryID]) {
      grid[row6.categoryID] = {};
    }
    grid[row6.categoryID][pProduct.productID] = pValue * -1;

    // Assign to row 6.1
    if (!grid[row6_1.categoryID]) {
      grid[row6_1.categoryID] = {};
    }
    grid[row6_1.categoryID][pProduct.productID] = pValue * -1;

    if (pValue > 0) {
      console.log(
        `✅ Row 6.0 & 6.1 - P: ${pValue.toFixed(2)} (from row 1.0)`
      );
    }
  };

  // Step 11: Calculate row 7.0 total (7.0 = 1.0 + 4.0 + 5.0 + 6.0)
  const calculateRow7Total = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // Find all required rows
    const row1 = categoriesData.find((c) => c.no === "1.0");
    const row4 = categoriesData.find((c) => c.no === "4.0");
    const row5 = categoriesData.find((c) => c.no === "5.0");
    const row6 = categoriesData.find((c) => c.no === "6.0");
    const row7 = categoriesData.find((c) => c.no === "7.0");

    if (!row1 || !row1.categoryID || !row4 || !row4.categoryID || 
        !row5 || !row5.categoryID || !row6 || !row6.categoryID || 
        !row7 || !row7.categoryID) {
      console.log("❌ Required rows (1.0, 4.0, 5.0, 6.0, 7.0) not found for row 7 calculation");
      return;
    }

    console.log(`🔍 calculateRow7Total: Summing rows 1.0 + 4.0 + 5.0 + 6.0 into row 7.0`);

    // For each product, sum the values from rows 1.0, 4.0, 5.0, 6.0
    productsData.forEach((product) => {
      if (!product.productID) return;

      const val1 = grid[row1.categoryID]?.[product.productID] || 0;
      const val4 = grid[row4.categoryID]?.[product.productID] || 0;
      const val5 = grid[row5.categoryID]?.[product.productID] || 0;
      const val6 = grid[row6.categoryID]?.[product.productID] || 0;

      const rowTotal = val1 + val4 + val5 + val6;

      if (!grid[row7.categoryID]) {
        grid[row7.categoryID] = {};
      }
      grid[row7.categoryID][product.productID] = rowTotal;

      if (rowTotal > 0) {
        console.log(
          `✅ 7.0 - Product ${product.productCode}: ${rowTotal.toFixed(2)} (${val1.toFixed(2)}+${val4.toFixed(2)}+${val5.toFixed(2)}+${val6.toFixed(2)})`
        );
      }
    });
  };

  // Step 14: Calculate row 9.0 total (9.0 = 7.0 + 8.0)
  const calculateRow9Total = (
    grid: Record<string, Record<string, number | null>>,
    productsData: Product[],
    categoriesData: Category[]
  ) => {
    // Find required rows
    const row7 = categoriesData.find((c) => c.no === "7.0");
    const row8 = categoriesData.find((c) => c.no === "8.0");
    const row9 = categoriesData.find((c) => c.no === "9.0");

    if (!row7 || !row7.categoryID || !row8 || !row8.categoryID || 
        !row9 || !row9.categoryID) {
      console.log("❌ Required rows (7.0, 8.0, 9.0) not found for row 9 calculation");
      return;
    }

    console.log(`🔍 calculateRow9Total: Summing rows 7.0 + 8.0 into row 9.0`);

    // For each product, sum the values from rows 7.0, 8.0
    productsData.forEach((product) => {
      if (!product.productID) return;

      const val7 = grid[row7.categoryID]?.[product.productID] || 0;
      const val8 = grid[row8.categoryID]?.[product.productID] || 0;

      const rowTotal = val7 + val8;

      if (!grid[row9.categoryID]) {
        grid[row9.categoryID] = {};
      }
      grid[row9.categoryID][product.productID] = rowTotal;

      if (rowTotal > 0) {
        console.log(
          `✅ 9.0 - Product ${product.productCode}: ${rowTotal.toFixed(2)} (${val7.toFixed(2)}+${val8.toFixed(2)})`
        );
      }
    });
  };

  // Handle cell value change
  const handleCellChange = (
    categoryId: number,
    productId: number,
    value: string
  ) => {
    const numValue = value === "" ? null : parseFloat(value) || null;

    setGridData((prev) => {
      const newGrid = {
        ...prev,
        [categoryId]: {
          ...prev[categoryId],
          [productId]: numValue,
        },
      };

      // Perform full recalculation after updating the input value
      return recalculateAll(newGrid, products, categories);
    });
  };

  const handleSave = async () => {
    try {
      // Convert grid data to save format (exclude total rows)
      const values: StockValue[] = [];

      Object.entries(gridData).forEach(([categoryIdStr, productData]) => {
        const categoryId = parseInt(categoryIdStr);
        const category = categories.find(
          (cat) => cat.categoryID === categoryId
        );

        // Skip total rows (ending with .0)
        if (category?.no?.endsWith(".0")) {
          return;
        }

        if (!category) return;

        Object.entries(productData).forEach(([productIdStr, value]) => {
          const productId = parseInt(productIdStr);
          const product = products.find((p) => p.productID === productId);
          const isCalculatedCell =
            (category.productRow &&
              category.crudeFat !== null &&
              product &&
              product.productCode === category.productRow) ||
            (product &&
              (product.productCode === "O" ||
                product.productCode === "PFAD" ||
                product.productCode === "Total Oil (PFAD Equivalent)"));

          if (value !== null && !isCalculatedCell) {
            values.push({
              CategoryID: categoryId,
              ProductID: productId,
              Value: value,
            });
          }
        });
      });

      const saveData = {
        EntryID: entry?.entryID || 0,
        DocNbr: docNbr,
        EntryDate: entryDate,
        Values: values,
      };

      const response = await oilPositionApi.saveEntry(saveData);
      console.log("Save response:", response);
      alert("Data saved successfully!");
    } catch (error) {
      console.error("Error saving data:", error);
      alert("Error saving data");
    }
  };

  // Helper: sort categories by their "no" (push ".0" totals to end of each base)
  const sortByCategoryNo = (a: Category, b: Category) => {
    const parse = (no?: string | null) => {
      if (!no) return { major: Number.MAX_SAFE_INTEGER, minor: Number.MAX_SAFE_INTEGER };
      const [majStr, minStr] = no.split(".");
      const major = Number(majStr);
      const minor = Number(minStr);
      return {
        major: Number.isNaN(major) ? Number.MAX_SAFE_INTEGER : major,
        minor:
          Number.isNaN(minor) ? Number.MAX_SAFE_INTEGER : minor === 0 ? 9999 : minor,
      };
    };
    const pa = parse(a.no);
    const pb = parse(b.no);
    return pa.major !== pb.major ? pa.major - pb.major : pa.minor - pb.minor;
  };

  if (loading) {
    return (
      <div className="relative min-h-screen fade-in">
        <div className="flex justify-between items-center p-4 bg-gray-50 border-b">
          <h2 className="text-xl font-bold text-gray-800">
            {mode === "new"
              ? "New Oil Position Entry"
              : "Edit Oil Position Entry"}
          </h2>
          <div className="flex gap-2">
            <div
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-gray-800 border border-indigo-500 hover:bg-gray-200 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation"
              onClick={onBackToList}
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
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Back to List
            </div>
            <div
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-green-800 border border-indigo-500 hover:bg-green-200 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation"
              onClick={handleSave}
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
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Save Entry
            </div>
            {/* <div
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-red-800 border border-indigo-500 hover:bg-red-200 hover:border-indigo-600 transition-colors shadow-lg btn-interactive ripple hover-lift focus-elevation"
              onClick={handleSave}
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              Cancel
            </div> */}
          </div>
        </div>
        <div className="p-4 space-y-4">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Header with title, pills, and buttons in one line (wraps on small screens) */}
      <div className="flex flex-wrap items-center gap-3 bg-white rounded-lg shadow-sm p-4 mb-4 border border-gray-200">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-800">
            {mode === "new"
              ? "New Oil Position Entry"
              : "Edit Oil Position Entry"}
          </h2>

          {/* Entry Pills inline with title */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 border border-indigo-500 hover:border-indigo-600 hover:bg-indigo-50 transition-colors"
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
                  d="M9 12h6m-3-3v6m-7 4h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              Doc No: {docNbr}
            </button>
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 border border-indigo-500 hover:border-indigo-600 hover:bg-indigo-50 transition-colors"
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
                  d="M8 7V3m8 4V3m-9 8h10m-11 4h12a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2z"
                />
              </svg>
              Entry Date: {entryDate}
            </button>
            {/* <button
              onClick={() => setIsSidebarOpen(true)}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-indigo-800 border border-indigo-500 hover:border-indigo-600 hover:bg-indigo-50 transition-colors"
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
                  d="M3 7h18M3 12h18m-9 5h9"
                />
              </svg>
              All Products
            </button> */}
          </div>
        </div>

        <div className="flex gap-2 ml-auto">
          <button
            className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-gray-800 border border-indigo-500 hover:bg-gray-200 hover:border-indigo-600 transition-colors shadow-sm btn-interactive ripple hover-lift focus-elevation"
            onClick={onBackToList}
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
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to List
          </button>
          <button
            className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-green-800 border border-indigo-500 hover:bg-green-200 hover:border-indigo-600 transition-colors shadow-sm btn-interactive ripple hover-lift focus-elevation"
            onClick={handleSave}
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
                d="M5 13l4 4L19 7"
              />
            </svg>
            Save Entry
          </button>
        </div>
      </div>

      {/* Main Content - Full Screen Table */}
      <div className="flex-1 min-h-0">
        {/* Data Entry Grid */}
        <div className="bg-white shadow overflow-hidden sm:rounded-md h-full mb-4">
          <div className="overflow-x-auto max-h-[calc(100vh-150px)]">
            {(() => {
              // Group all products by their groupName
              const groupOrder: string[] = [];
              const groupMap: Record<string, Product[]> = {};
              products.forEach((p) => {
                const group = p.groupName || "Other";
                if (!groupMap[group]) {
                  groupMap[group] = [];
                  groupOrder.push(group);
                }
                groupMap[group].push(p);
              });

              // Colors for groups
              const defaultColors = [
                "bg-red-100",
                "bg-yellow-100",
                "bg-purple-100",
                "bg-pink-100",
                "bg-indigo-100",
              ];

              return (
                <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-indigo-50 sticky top-0 z-20">
                {(() => {
                  return (
                    <>
                      <tr>
                        <th
                          className="px-8 py-3 text-left text-xs font-medium text-indigo-800 uppercase tracking-wider sticky left-0 z-30 bg-indigo-50"
                          rowSpan={2}
                        >
                          No
                        </th>
                        <th
                          className="px-8 py-3 text-left text-xs font-medium text-indigo-800 uppercase tracking-wider sticky left-20 z-30 bg-indigo-50"
                          rowSpan={2}
                        >
                          Description
                        </th>
                        <th
                          className="px-8 py-3 text-left text-xs font-medium text-indigo-800 uppercase tracking-wider z-20 bg-indigo-50"
                          rowSpan={2}
                        >
                          Product Row
                        </th>
                        <th
                          className="px-8 py-3 text-left text-xs font-medium text-indigo-800 uppercase tracking-wider z-20 bg-indigo-50"
                          rowSpan={2}
                        >
                          Crude Fat %
                        </th>
                        <th
                          className="px-8 py-3 text-left text-xs font-medium text-indigo-800 uppercase tracking-wider z-20 bg-indigo-50"
                          rowSpan={2}
                        >
                          UOM
                        </th>
                        {groupOrder.map((groupName, index) => (
                          <th
                            key={groupName}
                            colSpan={groupMap[groupName].length}
                            className={`px-8 py-3 text-center text-xs font-medium text-indigo-800 uppercase tracking-wider z-20 ${defaultColors[index % defaultColors.length]}`}
                          >
                            {groupName}
                          </th>
                        ))}
                      </tr>
                      <tr>
                        {groupOrder.map((groupName) =>
                          groupMap[groupName].map((product) => (
                            <th
                              key={product.productID}
                              className="px-8 py-3 text-left text-xs font-medium text-indigo-800 uppercase tracking-wider z-20 bg-indigo-50"
                            >
                              {product.productCode}
                            </th>
                          ))
                        )}
                      </tr>
                    </>
                  );
                })()}
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {(() => {
                  // Show all categories sorted by number
                  const allCategories = categories.sort(sortByCategoryNo);
                  return allCategories.map((category) => {
                    const isTotalRow = category.no?.endsWith(".0") || false;
                    return (
                      <tr
                        key={category.categoryID}
                        className={
                          isTotalRow
                            ? "bg-indigo-50 hover:bg-indigo-100"
                            : "hover:bg-gray-50"
                        }
                      >
                        <td
                          className={`px-8 py-4 whitespace-nowrap text-sm font-medium sticky left-0 z-10 ${
                            isTotalRow
                              ? "bg-indigo-50 text-indigo-800"
                              : "bg-white text-gray-900"
                          }`}
                        >
                          {category.no}
                        </td>
                        <td
                          className={`px-8 py-4 whitespace-nowrap text-sm sticky left-20 z-10 ${
                            isTotalRow
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-white text-gray-500"
                          }`}
                        >
                          {category.description}
                        </td>
                        <td
                          className={`px-8 py-4 whitespace-nowrap text-sm ${
                            isTotalRow ? "text-indigo-700" : "text-gray-500"
                          }`}
                        >
                          {category.productRow}
                        </td>
                        <td
                          className={`px-8 py-4 whitespace-nowrap text-sm ${
                            isTotalRow ? "text-indigo-700" : "text-gray-500"
                          }`}
                        >
                          {category.crudeFat}
                        </td>
                        <td
                          className={`px-8 py-4 whitespace-nowrap text-sm ${
                            isTotalRow ? "text-indigo-700" : "text-gray-500"
                          }`}
                        >
                          {category.uom}
                        </td>
                        {groupOrder.map((groupName) =>
                          groupMap[groupName].map((product) => {
                          const productCode = product.productCode ?? ""; // makesure string

                          // For rows 4.1+, 5.0, 6.1, 6.2 oil products without % are calculated (read-only)
                          // For rows 1-3, oil products are user inputs (editable)
                          const isOilProductCalculated = 
                            (category.no?.startsWith("4.") || category.no === "5.0" || category.no === "6.1" || category.no === "6.2") && calculatedProductCodes.includes(productCode);

                          // Special case: row 5.0 % columns should be editable (not treated as total row)
                          const isRow5OilPercent = 
                            category.no === "5.0" && (productCode.endsWith("%") || productCode.endsWith(" %"));

                          // Special case: rows 6.0 and 6.1 P column should be read-only (calculated from 1.0)
                          const isRow6PCalculated = 
                            (category.no === "6.0" || category.no === "6.1") && productCode === "P";

                          const isCalculatedCell =
                            (category.crudeFat !== null &&
                              product &&
                              product.productCode === category.productRow) ||
                            isOilProductCalculated ||
                            isRow6PCalculated;

                          return (
                            <td
                              key={`${category.categoryID}-${product.productID}`}
                              className="px-8 py-4 whitespace-nowrap text-sm text-gray-900"
                            >
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                disabled={Boolean(
                                  (isTotalRow && !isRow5OilPercent) || isCalculatedCell
                                )}
                                className={`border rounded-lg px-2 py-1 w-24 text-center focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                                  isTotalRow && !isRow5OilPercent
                                    ? "bg-indigo-100 text-indigo-800 font-medium cursor-not-allowed"
                                    : isCalculatedCell
                                    ? "bg-gray-100 text-gray-600 cursor-not-allowed"
                                    : ""
                                }`}
                                value={
                                  (gridData[category.categoryID]?.[product.productID] ?? null) != null
                                    ? ((isTotalRow && !isRow5OilPercent) || isCalculatedCell)
                                      ? String((gridData[category.categoryID]?.[product.productID] as number).toFixed(2))
                                      : String(gridData[category.categoryID]?.[product.productID])
                                    : ""
                                }
                                onChange={(e) =>
                                  handleCellChange(
                                    category.categoryID,
                                    product.productID,
                                    e.target.value
                                  )
                                }
                                onBlur={(e) => {
                                  const val = parseFloat(e.target.value);
                                  if (!isNaN(val)) {
                                    e.target.value = val.toFixed(2);
                                  }
                                }}
                              />
                            </td>
                          );
                        })
                        )}
                      </tr>
                    );
                  });
                })()}
              </tbody>
                </table>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Sidebar */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black bg-opacity-50"
            onClick={() => setIsSidebarOpen(false)}
          ></div>
          <div className="relative ml-auto w-96 bg-white shadow-xl rounded-l-lg">
            <div className="flex items-center justify-between p-4 border-b rounded-tl-lg">
              <h3 className="text-lg font-medium text-gray-900">
                Entry Settings
              </h3>
              <button
                onClick={() => setIsSidebarOpen(false)}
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
                <label htmlFor="doc-no" className="block text-sm font-medium text-gray-700 mb-1">
                  Doc No
                </label>
                <input
                  id="doc-no"
                  type="text"
                  className="w-full text-sm border rounded-lg px-3 py-1 bg-gray-100"
                  value={docNbr}
                  readOnly
                />
              </div>

              <div>
                <label htmlFor="entry-date" className="block text-sm font-medium text-gray-700 mb-1">
                  Entry Date
                </label>
                <input
                  id="entry-date"
                  type="date"
                  className="w-full text-sm border rounded-lg px-3 py-1 bg-gray-100"
                  value={entryDate}
                  onChange={async (e) => {
                    const newDate = e.target.value;
                    setEntryDate(newDate);

                    if (mode === "new") {
                      await fetchDocNo(newDate);
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
