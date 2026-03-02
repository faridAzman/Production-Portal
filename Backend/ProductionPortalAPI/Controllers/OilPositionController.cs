using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProductionPortalAPI.Data;
using ProductionPortalAPI.Models;
using Microsoft.Data.SqlClient;
using System.Data;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace ProductionPortalAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class OilPositionController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public OilPositionController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/OilPosition/list
        [HttpGet("list")]
        public async Task<IActionResult> GetList()
        {
            var headers = await _context.OP_StockEntryHeaders
                .OrderByDescending(h => h.EntryDate)
                .Select(h => new { h.EntryID, h.DocNbr, h.EntryDate, h.UserID })
                .ToListAsync();
            return Ok(headers);
        }

        // GET: api/OilPosition/data
        [HttpGet("data")]
        public async Task<IActionResult> GetStockData()
        {
            var connectionString = _context.Database.GetConnectionString();
            var data = new List<Dictionary<string, object>>();

            using (var connection = new SqlConnection(connectionString))
            {
                await connection.OpenAsync();
                using (var command = new SqlCommand("sp_OP_GetStockData", connection))
                {
                    command.CommandType = CommandType.StoredProcedure;
                    using (var reader = await command.ExecuteReaderAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            var row = new Dictionary<string, object>();
                            for (int i = 0; i < reader.FieldCount; i++)
                            {
                                row[reader.GetName(i)] = reader.GetValue(i);
                            }
                            data.Add(row);
                        }
                    }
                }
            }

            return Ok(data);
        }

        // GET: api/OilPosition/data/{entryId}
        [HttpGet("data/{entryId}")]
        public async Task<IActionResult> GetData(int entryId)
        {
            var stockValues = await _context.OP_StockValues
                .Where(v => v.EntryID == entryId)
                .Select(v => new {
                    v.ValueID,
                    v.CategoryID,
                    v.ProductID,
                    v.Value,
                    v.UserID,
                    v.EntryID
                })
                .ToListAsync();

            return Ok(stockValues);
        }

        // GET: api/OilPosition/next-doc-no?entryDate=2025-12-22
        [HttpGet("next-doc-no")]
        public async Task<IActionResult> GetNextDocNo([FromQuery] DateTime entryDate)
        {
            var dateStr = entryDate.ToString("yyMMdd");
            // find last DocNbr for the same date
            var lastDocNbr = await _context.OP_StockEntryHeaders
                .Where(x => x.EntryDate.HasValue && x.EntryDate.Value.Date == entryDate.Date)
                .OrderByDescending(x => x.DocNbr)
                .Select(x => x.DocNbr)
                .FirstOrDefaultAsync();

            int nextRunningNo = 1;

            if (!string.IsNullOrEmpty(lastDocNbr))
            {
                // Check if the date part matches before extracting the number
                var expectedPrefix = $"OP{dateStr}-";
                if (lastDocNbr.StartsWith(expectedPrefix) && lastDocNbr.Length >= 4)
                {
                    // pick last 4 digits and increment by 1
                    var lastNoStr = lastDocNbr.Substring(lastDocNbr.Length - 4);
                    if (int.TryParse(lastNoStr, out int parsedNo))
                    {
                        nextRunningNo = parsedNo + 1;
                    }
                }
            }

            var docNbr = $"OP{dateStr}-{nextRunningNo:D4}";

            return Ok(docNbr);
        }

        // POST: api/OilPosition/save
        [HttpPost("save")]
        public async Task<IActionResult> Save([FromBody] SaveRequest request)
        {
            try
            {
                // determine current user from the JWT claims
                var currentUser = User.FindFirst(ClaimTypes.Name)?.Value ?? User.FindFirst("sub")?.Value ?? User.Identity?.Name ?? string.Empty;

                // If this is a new entry (EntryID == 0), create a new header
                if (request.EntryID == 0)
                {
                    var newHeader = new OP_StockEntryHeader
                    {
                        DocNbr = request.DocNbr,
                        EntryDate = request.EntryDate,
                        UserID = currentUser,
                        CreatedAt = DateTime.Now
                    };

                    _context.OP_StockEntryHeaders.Add(newHeader);
                    await _context.SaveChangesAsync();

                    // Update the EntryID to the newly created header's ID
                    request.EntryID = newHeader.EntryID;

                    // Save the stock values
                    foreach (var value in request.Values)
                    {
                        var stockValue = new OP_StockValue
                        {
                            CategoryID = value.CategoryID,
                            ProductID = value.ProductID,
                            Value = value.Value,
                            UserID = currentUser,
                            EntryID = newHeader.EntryID
                        };
                        _context.OP_StockValues.Add(stockValue);
                    }

                    await _context.SaveChangesAsync();
                }
                else
                {
                    // Update existing entry
                    var existingHeader = await _context.OP_StockEntryHeaders.FindAsync(request.EntryID);
                    if (existingHeader == null)
                    {
                        return NotFound($"Entry with ID {request.EntryID} not found");
                    }

                    // Update the header information
                    existingHeader.DocNbr = request.DocNbr;
                    existingHeader.EntryDate = request.EntryDate;
                    // update last-user who modified the header
                    existingHeader.UserID = currentUser;

                    // Update stock values for existing entry
                    // Instead of deleting all, only update/insert the values being sent
                    foreach (var value in request.Values)
                    {
                        var existingValue = await _context.OP_StockValues
                            .FirstOrDefaultAsync(v => v.EntryID == request.EntryID &&
                                                     v.CategoryID == value.CategoryID &&
                                                     v.ProductID == value.ProductID);

                        if (existingValue != null)
                        {
                            // Update existing value
                            existingValue.Value = value.Value;
                            existingValue.UserID = currentUser; // Update user
                        }
                        else
                        {
                            // Insert new value
                            var stockValue = new OP_StockValue
                            {
                                CategoryID = value.CategoryID,
                                ProductID = value.ProductID,
                                Value = value.Value,
                                UserID = currentUser,
                                EntryID = request.EntryID
                            };
                            _context.OP_StockValues.Add(stockValue);
                        }
                    }

                    await _context.SaveChangesAsync();
                }

                return Ok(new { message = "Data saved successfully", entryID = request.EntryID });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error saving data", error = ex.Message });
            }
        }

        // GET: api/OilPosition/products
        [HttpGet("products")]
        public async Task<IActionResult> GetProducts()
        {
            var products = await _context.OP_Products.ToListAsync();
            return Ok(products);
        }

        // GET: api/OilPosition/product-groups
        [HttpGet("product-groups")]
        public async Task<IActionResult> GetProductGroups()
        {
            var groups = await _context.OP_Products
                .Where(p => p.GroupName != null)
                .Select(p => p.GroupName)
                .Distinct()
                .OrderBy(g => g)
                .ToListAsync();
            return Ok(groups);
        }

        // GET: api/OilPosition/products-by-group?groupName=Hydro%20Product%20(004)
        [HttpGet("products-by-group")]
        public async Task<IActionResult> GetProductsByGroup([FromQuery] string groupName)
        {
            var products = await _context.OP_Products
                .Where(p => p.GroupName == groupName)
                .ToListAsync();
            return Ok(products);
        }

        // POST: api/OilPosition/products
        [HttpPost("products")]
        public async Task<IActionResult> CreateProduct([FromBody] OP_Product product)
        {
            try
            {
                var currentUser = User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value ?? User.FindFirst("sub")?.Value ?? User.Identity?.Name ?? string.Empty;
                product.CreatedBy = string.IsNullOrEmpty(product.CreatedBy) ? currentUser : product.CreatedBy;
                product.CreatedAt = product.CreatedAt ?? DateTime.Now;
                _context.OP_Products.Add(product);
                await _context.SaveChangesAsync();
                return Ok(new { message = "Product created successfully", product });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error creating product", error = ex.Message });
            }
        }

        // PUT: api/OilPosition/products/{id}
        [HttpPut("products/{id}")]
        public async Task<IActionResult> UpdateProduct(int id, [FromBody] OP_Product product)
        {
            try
            {
                var existingProduct = await _context.OP_Products.FindAsync(id);
                if (existingProduct == null)
                {
                    return NotFound($"Product with ID {id} not found");
                }

                existingProduct.ProductCode = product.ProductCode;
                existingProduct.GroupName = product.GroupName;
                existingProduct.IsTrial = product.IsTrial;
                var currentUser = User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value ?? User.FindFirst("sub")?.Value ?? User.Identity?.Name ?? string.Empty;
                existingProduct.UpdatedBy = currentUser;
                existingProduct.UpdatedAt = DateTime.Now;

                await _context.SaveChangesAsync();
                return Ok(new { message = "Product updated successfully", product = existingProduct });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error updating product", error = ex.Message });
            }
        }

        // DELETE: api/OilPosition/products/{id}
        [HttpDelete("products/{id}")]
        public async Task<IActionResult> DeleteProduct(int id)
        {
            try
            {
                var product = await _context.OP_Products.FindAsync(id);
                if (product == null)
                {
                    return NotFound($"Product with ID {id} not found");
                }

                _context.OP_Products.Remove(product);
                await _context.SaveChangesAsync();
                return Ok(new { message = "Product deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error deleting product", error = ex.Message });
            }
        }

        // GET: api/OilPosition/categories
        [HttpGet("categories")]
        public async Task<IActionResult> GetCategories()
        {
            var categories = await _context.OP_StockCategories.ToListAsync();
            return Ok(categories);
        }

        // POST: api/OilPosition/categories
        [HttpPost("categories")]
        public async Task<IActionResult> CreateCategory([FromBody] OP_StockCategory category)
        {
            try
            {
                var currentUser = User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value ?? User.FindFirst("sub")?.Value ?? User.Identity?.Name ?? string.Empty;
                category.CreatedBy = string.IsNullOrEmpty(category.CreatedBy) ? currentUser : category.CreatedBy;
                category.CreatedAt = category.CreatedAt ?? DateTime.Now;
                _context.OP_StockCategories.Add(category);
                await _context.SaveChangesAsync();
                return Ok(new { message = "Category created successfully", category });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error creating category", error = ex.Message });
            }
        }

        // PUT: api/OilPosition/categories/{id}
        [HttpPut("categories/{id}")]
        public async Task<IActionResult> UpdateCategory(int id, [FromBody] OP_StockCategory category)
        {
            try
            {
                var existingCategory = await _context.OP_StockCategories.FindAsync(id);
                if (existingCategory == null)
                {
                    return NotFound($"Category with ID {id} not found");
                }

                existingCategory.No = category.No;
                existingCategory.Description = category.Description;
                existingCategory.ProductRow = category.ProductRow;
                existingCategory.CrudeFat = category.CrudeFat;
                existingCategory.UOM = category.UOM;
                var currentUser = User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value ?? User.FindFirst("sub")?.Value ?? User.Identity?.Name ?? string.Empty;
                existingCategory.UpdatedBy = currentUser;
                existingCategory.UpdatedAt = DateTime.Now;

                await _context.SaveChangesAsync();
                return Ok(new { message = "Category updated successfully", category = existingCategory });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error updating category", error = ex.Message });
            }
        }

        // DELETE: api/OilPosition/categories/{id}
        [HttpDelete("categories/{id}")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            try
            {
                var category = await _context.OP_StockCategories.FindAsync(id);
                if (category == null)
                {
                    return NotFound($"Category with ID {id} not found");
                }

                _context.OP_StockCategories.Remove(category);
                await _context.SaveChangesAsync();
                return Ok(new { message = "Category deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error deleting category", error = ex.Message });
            }
        }

        public class SaveRequest
        {
            public int EntryID { get; set; }
            public string DocNbr { get; set; } = string.Empty;
            public DateTime EntryDate { get; set; }
            public List<StockValue> Values { get; set; } = new();
        }

        public class StockValue
        {
            public int CategoryID { get; set; }
            public int ProductID { get; set; }
            public decimal Value { get; set; }
        }
    }
}
