using System.Linq.Expressions;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using ProductionPortalAPI.Data;
using ProductionPortalAPI.Models;

namespace ProductionPortalAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ProductionLotController : ControllerBase
    {
        private const string StatusNew = "New";
        private const string StatusConfirm = "Confirm";
        private const string StatusClosed = "Closed";
        private const string LegacyStatusPending = "Pending";
        private const string LegacyStatusHold = "Hold";

        private static readonly string[] AllowedLabTypes = ["Internal", "External"];
        private static readonly string[] AllowedStatuses = [StatusNew, StatusConfirm, StatusClosed];

        private readonly ApplicationDbContext _context;
        private readonly ILogger<ProductionLotController> _logger;
        private readonly IOptionsMonitor<ProductionLotRackLocationOptions> _rackLocationOptions;

        public ProductionLotController(
            ApplicationDbContext context,
            ILogger<ProductionLotController> logger,
            IOptionsMonitor<ProductionLotRackLocationOptions> rackLocationOptions)
        {
            _context = context;
            _logger = logger;
            _rackLocationOptions = rackLocationOptions;
        }

        [HttpGet("list")]
        public async Task<IActionResult> GetList([FromQuery] ProductionLotListQuery query)
        {
            try
            {
                var page = query.Page <= 0 ? 1 : query.Page;
                var pageSize = query.PageSize <= 0 ? 20 : Math.Min(query.PageSize, 200);

                IQueryable<PR_ProductionLot> productionLots = _context.PR_ProductionLots.AsNoTracking();

                if (!string.IsNullOrWhiteSpace(query.LotNumber))
                {
                    var lotNumber = query.LotNumber.Trim();
                    productionLots = productionLots.Where(item => item.LotNumber.Contains(lotNumber));
                }

                if (!string.IsNullOrWhiteSpace(query.OilCode))
                {
                    var oilCode = query.OilCode.Trim();
                    productionLots = productionLots.Where(item => item.OilCode.Contains(oilCode));
                }

                if (!string.IsNullOrWhiteSpace(query.FgsCode))
                {
                    var fgsCode = query.FgsCode.Trim();
                    productionLots = productionLots.Where(item => item.FgsCode.Contains(fgsCode));
                }

                if (!string.IsNullOrWhiteSpace(query.StorageTank))
                {
                    var storageTank = query.StorageTank.Trim();
                    productionLots = productionLots.Where(item => item.StorageTank == storageTank);
                }

                if (!string.IsNullOrWhiteSpace(query.LabType))
                {
                    var labType = query.LabType.Trim();
                    productionLots = productionLots.Where(item => item.LabType == labType);
                }

                if (!string.IsNullOrWhiteSpace(query.Status))
                {
                    var status = query.Status.Trim();
                    productionLots = productionLots.Where(item => item.Status == status);
                }

                if (!string.IsNullOrWhiteSpace(query.ShipmentNo))
                {
                    var shipmentNo = query.ShipmentNo.Trim();
                    productionLots = productionLots.Where(item => item.Shipments.Any(shipment => shipment.ShipmentNo == shipmentNo));
                }

                if (query.BypassQaRequest.HasValue)
                {
                    productionLots = productionLots.Where(item => item.BypassQaRequest == query.BypassQaRequest.Value);
                }

                if (query.ProductionStartFrom.HasValue)
                {
                    var productionStartFrom = query.ProductionStartFrom.Value.Date;
                    productionLots = productionLots.Where(item => item.ProductionStartDate.HasValue && item.ProductionStartDate.Value.Date >= productionStartFrom);
                }

                if (query.ProductionStartTo.HasValue)
                {
                    var productionStartTo = query.ProductionStartTo.Value.Date;
                    productionLots = productionLots.Where(item => item.ProductionStartDate.HasValue && item.ProductionStartDate.Value.Date <= productionStartTo);
                }

                var totalCount = await productionLots.CountAsync();

                var items = await productionLots
                    .OrderByDescending(item => item.UpdatedAt ?? item.CreatedAt)
                    .ThenByDescending(item => item.ProductionLotID)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .Select(item => new ProductionLotListItemResponse
                    {
                        ProductionLotID = item.ProductionLotID,
                        LotNumber = item.LotNumber,
                        OilCode = item.OilCode,
                        OilName = item.OilName,
                        FgsCode = item.FgsCode,
                        FgsName = item.FgsName,
                        StorageTank = item.StorageTank,
                        QuantityMt = item.QuantityMt,
                        SampleSentDate = item.SampleSentDate,
                        EstimatedResultDate = item.EstimatedResultDate,
                        LabType = item.LabType,
                        TestMethod = item.TestMethod,
                        DioxinResult = item.DioxinResult,
                        NickelResult = item.NickelResult,
                        ProductionStartDate = item.ProductionStartDate,
                        ProductionEndDate = item.ProductionEndDate,
                        Status = item.Status,
                        BypassQaRequest = item.BypassQaRequest,
                        CreatedBy = item.CreatedBy,
                        CreatedAt = item.CreatedAt,
                        UpdatedBy = item.UpdatedBy,
                        UpdatedAt = item.UpdatedAt
                    })
                    .ToListAsync();

                await PopulateShipmentGroupsAsync(items, false);

                _logger.LogInformation(
                    "Production lot list requested by {UserId}. Page {Page} size {PageSize} returned {Count} of {TotalCount} rows.",
                    GetCurrentUserId(),
                    page,
                    pageSize,
                    items.Count,
                    totalCount);

                return Ok(new ProductionLotListResponse
                {
                    Items = items,
                    Page = page,
                    PageSize = pageSize,
                    TotalCount = totalCount
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to load production lot list for user {UserId}.", GetCurrentUserId());
                return StatusCode(500, new { message = "Unable to load production lots at this time." });
            }
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var productionLot = await _context.PR_ProductionLots
                    .AsNoTracking()
                    .Where(item => item.ProductionLotID == id)
                    .Select(item => new ProductionLotDetailResponse
                    {
                        ProductionLotID = item.ProductionLotID,
                        LotNumber = item.LotNumber,
                        OilCode = item.OilCode,
                        OilName = item.OilName,
                        FgsCode = item.FgsCode,
                        FgsName = item.FgsName,
                        StorageTank = item.StorageTank,
                        QuantityMt = item.QuantityMt,
                        SampleSentDate = item.SampleSentDate,
                        EstimatedResultDate = item.EstimatedResultDate,
                        LabType = item.LabType,
                        TestMethod = item.TestMethod,
                        DioxinResult = item.DioxinResult,
                        NickelResult = item.NickelResult,
                        ProductionStartDate = item.ProductionStartDate,
                        ProductionEndDate = item.ProductionEndDate,
                        Status = item.Status,
                        BypassQaRequest = item.BypassQaRequest,
                        CreatedBy = item.CreatedBy,
                        CreatedAt = item.CreatedAt,
                        UpdatedBy = item.UpdatedBy,
                        UpdatedAt = item.UpdatedAt
                    })
                    .FirstOrDefaultAsync();

                if (productionLot == null)
                {
                    return NotFound(new { message = "Production lot not found." });
                }

                await PopulateShipmentGroupsAsync([productionLot], true);

                return Ok(productionLot);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to load production lot {ProductionLotID} for user {UserId}.", id, GetCurrentUserId());
                return StatusCode(500, new { message = "Unable to load the production lot at this time." });
            }
        }

        [HttpGet("lookups")]
        public async Task<IActionResult> GetLookups()
        {
            var oils = await _context.PR_ItemRegisterOils
                .AsNoTracking()
                .Where(item => item.InvtCode != null)
                .OrderBy(item => item.InvtCode)
                .Select(item => new LookupOptionResponse
                {
                    LookupOptionID = 0,
                    LookupType = ProductionLotLookupTypes.Oil,
                    LookupCode = item.InvtCode ?? string.Empty,
                    LookupName = string.IsNullOrWhiteSpace(item.ShortName) ? item.InvtDesc : item.ShortName
                })
                .ToListAsync();

            var fgsItems = await _context.PR_ItemRegisterFgs
                .AsNoTracking()
                .Where(item => item.InvtCode != null)
                .OrderBy(item => item.InvtCode)
                .Select(item => new LookupOptionResponse
                {
                    LookupOptionID = 0,
                    LookupType = ProductionLotLookupTypes.Fgs,
                    LookupCode = item.InvtCode ?? string.Empty,
                    LookupName = string.IsNullOrWhiteSpace(item.ShortName) ? item.InvtDesc : item.ShortName
                })
                .ToListAsync();

            var storageTanks = await _context.PR_TankLookups
                .AsNoTracking()
                .Where(item => item.Active && item.TankID != null)
                .OrderBy(item => item.TankID)
                .Select(item => new LookupOptionResponse
                {
                    LookupOptionID = 0,
                    LookupType = ProductionLotLookupTypes.StorageTank,
                    LookupCode = item.TankID ?? string.Empty,
                    LookupName = item.Description
                })
                .ToListAsync();

            var shipmentNumbers = await BuildShipmentLookupOptionsAsync();

            return Ok(new ProductionLotLookupsResponse
            {
                Oils = oils,
                FgsItems = fgsItems,
                StorageTanks = storageTanks,
                RackLocations = BuildRackLocationLookupOptions(),
                ShipmentNumbers = shipmentNumbers
            });
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveProductionLotRequest request)
        {
            request.Status = StatusNew;

            var validationErrors = await ValidateRequestAsync(request, null);
            if (validationErrors.Count > 0)
            {
                return BadRequest(new { message = "Validation failed.", errors = validationErrors });
            }

            var currentUser = GetCurrentUserId();
            var now = DateTime.UtcNow;

            var entity = new PR_ProductionLot
            {
                BypassQaRequest = request.BypassQaRequest,
                CreatedBy = currentUser,
                CreatedAt = now,
                UpdatedBy = currentUser,
                UpdatedAt = now
            };

            ApplyHeaderFields(entity, request);
            entity.Status = StatusNew;

            await using var transaction = await _context.Database.BeginTransactionAsync();

            try
            {
                _context.PR_ProductionLots.Add(entity);
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                _logger.LogInformation(
                    "Production lot {LotNumber} created by {UserId} with id {ProductionLotID} in status {Status}.",
                    entity.LotNumber,
                    currentUser,
                    entity.ProductionLotID,
                    entity.Status);

                return Ok(new { message = "Production lot created successfully.", productionLotID = entity.ProductionLotID });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                _logger.LogError(ex, "Failed to create production lot {LotNumber} for user {UserId}.", entity.LotNumber, currentUser);
                return StatusCode(500, new { message = "Unable to create production lot at this time." });
            }
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveProductionLotRequest request)
        {
            var entity = await _context.PR_ProductionLots
                .Include(item => item.Shipments)
                .ThenInclude(item => item.Locations)
                .FirstOrDefaultAsync(item => item.ProductionLotID == id);
            if (entity == null)
            {
                return NotFound(new { message = "Production lot not found." });
            }

            request.Status = CanonicalizeStatus(request.Status);
            if (IsStatus(request.Status, StatusClosed) && !request.ProductionEndDate.HasValue)
            {
                request.ProductionEndDate = DateTime.Today;
            }

            var validationErrors = await ValidateRequestAsync(request, entity);
            if (validationErrors.Count > 0)
            {
                return BadRequest(new { message = "Validation failed.", errors = validationErrors });
            }

            var currentUser = GetCurrentUserId();
            var now = DateTime.UtcNow;
            var currentWorkflowStatus = NormalizeExistingStatusForWorkflow(entity.Status);
            var canEditHeader = IsStatus(currentWorkflowStatus, StatusNew);
            var shouldReplaceShipments = IsStatus(request.Status, StatusConfirm);

            if (canEditHeader)
            {
                ApplyHeaderFields(entity, request);
            }

            if (IsStatus(request.Status, StatusClosed))
            {
                entity.ProductionEndDate = request.ProductionEndDate ?? entity.ProductionEndDate ?? DateTime.Today;
            }

            entity.Status = request.Status;
            entity.UpdatedBy = currentUser;
            entity.UpdatedAt = now;

            await using var transaction = await _context.Database.BeginTransactionAsync();

            try
            {
                var replacementShipments = new List<PR_ProductionLotShipment>();
                if (shouldReplaceShipments)
                {
                    if (entity.Shipments.Count > 0)
                    {
                        _context.PR_ProductionLotShipments.RemoveRange(entity.Shipments);
                        await _context.SaveChangesAsync();
                    }

                    replacementShipments = await BuildShipmentEntitiesAsync(request.Lines, id, currentUser, now);
                    if (replacementShipments.Count > 0)
                    {
                        _context.PR_ProductionLotShipments.AddRange(replacementShipments);
                    }
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                _logger.LogInformation(
                    "Production lot {LotNumber} updated by {UserId} with id {ProductionLotID}, status {Status}, and {ShipmentCount} shipment allocations.",
                    entity.LotNumber,
                    currentUser,
                    entity.ProductionLotID,
                    entity.Status,
                    replacementShipments.Count);

                return Ok(new { message = "Production lot updated successfully.", productionLotID = entity.ProductionLotID });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                _logger.LogError(ex, "Failed to update production lot {ProductionLotID} for user {UserId}.", id, currentUser);
                return StatusCode(500, new { message = "Unable to update production lot at this time." });
            }
        }

        private async Task PopulateShipmentGroupsAsync(IEnumerable<ProductionLotListItemResponse> items, bool excludeCurrentLotFromShipmentRemaining)
        {
            var itemList = items.ToList();
            if (itemList.Count == 0)
            {
                return;
            }

            var productionLotIds = itemList.Select(item => item.ProductionLotID).Distinct().ToList();

            var shipments = await _context.PR_ProductionLotShipments
                .AsNoTracking()
                .Include(item => item.Locations)
                .Where(BuildProductionLotShipmentFilter(productionLotIds))
                .OrderBy(item => item.ShipmentNo)
                .ToListAsync();

            if (shipments.Count == 0)
            {
                foreach (var item in itemList)
                {
                    item.Lines = [];
                    item.AllocatedQtyMt = 0;
                    item.RemainingQtyMt = item.QuantityMt;
                }

                return;
            }

            var shipmentNos = shipments.Select(item => item.ShipmentNo).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            var shipmentsMissingQty = shipments
                .Where(item => !item.QtyShip.HasValue)
                .Select(item => item.ShipmentNo)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
            var lookupByShipmentNo = shipmentsMissingQty.Count > 0
                ? await GetShipmentLookupDictionaryAsync(shipmentsMissingQty)
                : new Dictionary<string, PR_ShipmentScheduleLookup>(StringComparer.OrdinalIgnoreCase);
            var allocatedByShipment = await GetShipmentAllocatedTotalsAsync(shipmentNos, null);

            var linesByLot = shipments
                .GroupBy(item => item.ProductionLotID)
                .ToDictionary(
                    group => group.Key,
                    group => group.OrderBy(item => item.ShipmentNo, StringComparer.OrdinalIgnoreCase)
                        .Select(item =>
                        {
                            var allocatedQty = item.AllocatedQtyMt ?? 0m;
                            var qtyShip = item.QtyShip ?? lookupByShipmentNo.GetValueOrDefault(item.ShipmentNo)?.Qty ?? 0m;
                            var allocatedAcrossLots = allocatedByShipment.GetValueOrDefault(item.ShipmentNo, 0m);
                            var currentLineAllowance = excludeCurrentLotFromShipmentRemaining ? allocatedQty : 0m;

                            return new ProductionLotLineGroupResponse
                            {
                                ProductionLotShipmentID = item.ProductionLotShipmentID,
                                ShipmentNo = item.ShipmentNo,
                                QtyShip = qtyShip,
                                AllocatedQtyMt = allocatedQty,
                                ShipmentRemainingQtyMt = Math.Max(0m, qtyShip - allocatedAcrossLots + currentLineAllowance),
                                Locations = item.Locations
                                    .Select(location => location.Location)
                                    .Distinct(StringComparer.OrdinalIgnoreCase)
                                    .OrderBy(location => location)
                                    .ToList()
                            };
                        })
                        .ToList());

            foreach (var item in itemList)
            {
                var lines = linesByLot.GetValueOrDefault(item.ProductionLotID, []);
                var allocatedQty = lines.Sum(line => line.AllocatedQtyMt);
                item.Lines = lines;
                item.AllocatedQtyMt = allocatedQty;
                item.RemainingQtyMt = Math.Max(0m, item.QuantityMt - allocatedQty);
            }
        }

        private static Expression<Func<PR_ProductionLotShipment, bool>> BuildProductionLotShipmentFilter(IReadOnlyCollection<int> productionLotIds)
        {
            if (productionLotIds.Count == 0)
            {
                return _ => false;
            }

            var parameter = Expression.Parameter(typeof(PR_ProductionLotShipment), "shipment");
            Expression? body = null;

            foreach (var productionLotId in productionLotIds)
            {
                var equality = Expression.Equal(
                    Expression.Property(parameter, nameof(PR_ProductionLotShipment.ProductionLotID)),
                    Expression.Constant(productionLotId));

                body = body == null ? equality : Expression.OrElse(body, equality);
            }

            return Expression.Lambda<Func<PR_ProductionLotShipment, bool>>(body!, parameter);
        }

        private static Expression<Func<PR_ShipmentScheduleLookup, bool>> BuildShipmentScheduleFilter(IReadOnlyCollection<string> shipmentNos)
        {
            if (shipmentNos.Count == 0)
            {
                return _ => false;
            }

            var parameter = Expression.Parameter(typeof(PR_ShipmentScheduleLookup), "shipment");
            Expression? body = null;

            foreach (var shipmentNo in shipmentNos)
            {
                var equality = Expression.Equal(
                    Expression.Property(parameter, nameof(PR_ShipmentScheduleLookup.ContractNbr)),
                    Expression.Constant(shipmentNo, typeof(string)));

                body = body == null ? equality : Expression.OrElse(body, equality);
            }

            return Expression.Lambda<Func<PR_ShipmentScheduleLookup, bool>>(body!, parameter);
        }

        private static Expression<Func<PR_ProductionLotShipment, bool>> BuildShipmentAllocationFilter(IReadOnlyCollection<string> shipmentNos)
        {
            if (shipmentNos.Count == 0)
            {
                return _ => false;
            }

            var parameter = Expression.Parameter(typeof(PR_ProductionLotShipment), "shipment");
            Expression? body = null;

            foreach (var shipmentNo in shipmentNos)
            {
                var equality = Expression.Equal(
                    Expression.Property(parameter, nameof(PR_ProductionLotShipment.ShipmentNo)),
                    Expression.Constant(shipmentNo, typeof(string)));

                body = body == null ? equality : Expression.OrElse(body, equality);
            }

            return Expression.Lambda<Func<PR_ProductionLotShipment, bool>>(body!, parameter);
        }

        private async Task<Dictionary<string, string>> ValidateRequestAsync(SaveProductionLotRequest request, PR_ProductionLot? existingEntity)
        {
            var errors = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            var requestedStatus = CanonicalizeStatus(request.Status);

            if (string.IsNullOrWhiteSpace(request.LotNumber))
            {
                errors[nameof(request.LotNumber)] = "Lot number is required.";
            }
            else if (request.LotNumber.Trim().Length > 50)
            {
                errors[nameof(request.LotNumber)] = "Lot number cannot exceed 50 characters.";
            }

            if (string.IsNullOrWhiteSpace(request.OilCode))
            {
                errors[nameof(request.OilCode)] = "Oil code is required.";
            }

            if (string.IsNullOrWhiteSpace(request.OilName))
            {
                errors[nameof(request.OilName)] = "Oil name is required.";
            }

            if (string.IsNullOrWhiteSpace(request.FgsCode))
            {
                errors[nameof(request.FgsCode)] = "Product code is required.";
            }

            if (string.IsNullOrWhiteSpace(request.FgsName))
            {
                errors[nameof(request.FgsName)] = "Product name is required.";
            }

            if (string.IsNullOrWhiteSpace(request.StorageTank))
            {
                errors[nameof(request.StorageTank)] = "Storage tank is required.";
            }

            if (request.QuantityMt <= 0)
            {
                errors[nameof(request.QuantityMt)] = "Quantity must be greater than zero.";
            }

            if (string.IsNullOrWhiteSpace(request.LabType) || !AllowedLabTypes.Contains(request.LabType.Trim(), StringComparer.OrdinalIgnoreCase))
            {
                errors[nameof(request.LabType)] = "Lab must be Internal or External.";
            }

            if (string.IsNullOrWhiteSpace(requestedStatus) || !AllowedStatuses.Contains(requestedStatus, StringComparer.OrdinalIgnoreCase))
            {
                errors[nameof(request.Status)] = "Status must be New, Confirm, or Closed.";
            }
            else if (existingEntity == null)
            {
                if (!IsStatus(requestedStatus, StatusNew))
                {
                    errors[nameof(request.Status)] = "New production lots must be saved with New status first.";
                }
            }
            else
            {
                var currentWorkflowStatus = NormalizeExistingStatusForWorkflow(existingEntity.Status);

                if (IsStatus(currentWorkflowStatus, StatusClosed))
                {
                    errors[nameof(request.Status)] = "Closed lots cannot be amended.";
                }
                else if (IsStatus(currentWorkflowStatus, StatusNew))
                {
                    if (!IsStatus(requestedStatus, StatusNew) && !IsStatus(requestedStatus, StatusConfirm))
                    {
                        errors[nameof(request.Status)] = "New lots can only be saved as New or confirmed to Confirm.";
                    }
                }
                else if (IsStatus(currentWorkflowStatus, StatusConfirm))
                {
                    if (!IsStatus(requestedStatus, StatusConfirm) && !IsStatus(requestedStatus, StatusClosed))
                    {
                        errors[nameof(request.Status)] = "Confirmed lots can only remain Confirm or move to Closed.";
                    }
                }

                if (!errors.ContainsKey(nameof(request.Status)) &&
                    !IsStatus(currentWorkflowStatus, StatusNew) &&
                    HasLockedHeaderChanges(existingEntity, request, requestedStatus))
                {
                    errors[nameof(request.Status)] = "Header cannot be amended after confirmation.";
                }
            }

            if (request.SampleSentDate.HasValue && request.EstimatedResultDate.HasValue && request.EstimatedResultDate.Value.Date < request.SampleSentDate.Value.Date)
            {
                errors[nameof(request.EstimatedResultDate)] = "Estimated result date cannot be earlier than the sample sent date.";
            }

            if (request.ProductionStartDate.HasValue && request.ProductionEndDate.HasValue && request.ProductionEndDate.Value.Date < request.ProductionStartDate.Value.Date)
            {
                errors[nameof(request.ProductionEndDate)] = "Production end date cannot be earlier than the production start date.";
            }

            var normalizedLines = NormalizeLineGroups(request.Lines);
            if (IsStatus(requestedStatus, StatusNew))
            {
                if (normalizedLines.Count > 0)
                {
                    errors[nameof(request.Lines)] = "Line details can only be added after the lot is confirmed.";
                }
            }
            else if (normalizedLines.Count > 0)
            {
                var allowedLocationCodes = BuildRackLocationLookupOptions()
                    .Select(item => item.LookupCode)
                    .ToHashSet(StringComparer.OrdinalIgnoreCase);

                if (normalizedLines.GroupBy(line => line.ShipmentNo, StringComparer.OrdinalIgnoreCase).Any(group => group.Count() > 1))
                {
                    errors[nameof(request.Lines)] = "Each shipment number can only appear once in line details.";
                }

                var shipmentNos = normalizedLines.Select(line => line.ShipmentNo).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                var shipmentLookupByNo = await GetShipmentLookupDictionaryAsync(shipmentNos);
                var allocatedByShipment = await GetShipmentAllocatedTotalsAsync(
                    shipmentNos,
                    existingEntity?.ProductionLotID);
                decimal totalAllocatedQty = 0m;

                foreach (var line in normalizedLines)
                {
                    if (string.IsNullOrWhiteSpace(line.ShipmentNo))
                    {
                        errors[nameof(request.Lines)] = "Each line must contain a shipment number.";
                        break;
                    }

                    if (line.ShipmentNo.Length > 100)
                    {
                        errors[nameof(request.Lines)] = "Shipment number cannot exceed 100 characters.";
                        break;
                    }

                    if (line.AllocatedQtyMt <= 0)
                    {
                        errors[nameof(request.Lines)] = "Each shipment line must allocate a quantity greater than zero.";
                        break;
                    }

                    if (line.Locations.Count == 0)
                    {
                        errors[nameof(request.Lines)] = "Each shipment line must contain at least one location.";
                        break;
                    }

                    if (line.Locations.Any(location => location.Length > 50))
                    {
                        errors[nameof(request.Lines)] = "Location codes cannot exceed 50 characters.";
                        break;
                    }

                    if (line.Locations.Any(location => !allowedLocationCodes.Contains(location)))
                    {
                        errors[nameof(request.Lines)] = "One or more selected rack locations are not configured.";
                        break;
                    }

                    if (!shipmentLookupByNo.TryGetValue(line.ShipmentNo, out var shipmentLookup) || !shipmentLookup.Qty.HasValue || shipmentLookup.Qty.Value <= 0)
                    {
                        errors[nameof(request.Lines)] = $"Shipment {line.ShipmentNo} is not available for allocation.";
                        break;
                    }

                    var shipmentRemainingQty = Math.Max(0m, shipmentLookup.Qty.Value - allocatedByShipment.GetValueOrDefault(line.ShipmentNo, 0m));
                    if (line.AllocatedQtyMt > shipmentRemainingQty)
                    {
                        errors[nameof(request.Lines)] = $"Shipment {line.ShipmentNo} only has {shipmentRemainingQty:0.###} MT remaining.";
                        break;
                    }

                    totalAllocatedQty += line.AllocatedQtyMt;
                }

                if (!errors.ContainsKey(nameof(request.Lines)) && totalAllocatedQty > request.QuantityMt)
                {
                    errors[nameof(request.Lines)] = $"Allocated quantity {totalAllocatedQty:0.###} MT exceeds lot quantity {request.QuantityMt:0.###} MT.";
                }
            }

            if (IsStatus(requestedStatus, StatusClosed) && !request.ProductionEndDate.HasValue)
            {
                errors[nameof(request.ProductionEndDate)] = "Production end date is required when closing a lot.";
            }

            if (!string.IsNullOrWhiteSpace(request.LotNumber))
            {
                var lotNumber = request.LotNumber.Trim();
                var duplicateExists = await _context.PR_ProductionLots
                    .AsNoTracking()
                    .AnyAsync(item => item.LotNumber == lotNumber && (existingEntity == null || item.ProductionLotID != existingEntity.ProductionLotID));

                if (duplicateExists)
                {
                    errors[nameof(request.LotNumber)] = "Lot number already exists.";
                }
            }

            return errors;
        }

        private async Task<List<LookupOptionResponse>> BuildShipmentLookupOptionsAsync()
        {
            var today = DateTime.Today;

            var shipments = await _context.PR_ShipmentScheduleLookups
                .AsNoTracking()
                .Where(item =>
                    item.ClosingTime.HasValue &&
                    item.ClosingTime.Value.Date >= today &&
                    !string.IsNullOrWhiteSpace(item.ContractNbr) &&
                    !EF.Functions.Like(item.ContractNbr!, "FC%"))
                .OrderBy(item => item.ContractNbr)
                .Select(item => new
                {
                    ContractNbr = item.ContractNbr!,
                    ProductAlias = item.ProductAlias,
                    QtyShip = item.Qty ?? 0m
                })
                .ToListAsync();

            var allocatedByShipment = await GetShipmentAllocatedTotalsAsync(shipments.Select(item => item.ContractNbr).ToList(), null);

            return shipments.Select((shipment, index) =>
            {
                var allocatedQty = allocatedByShipment.GetValueOrDefault(shipment.ContractNbr, 0m);

                return new LookupOptionResponse
                {
                    LookupOptionID = 0,
                    LookupType = ProductionLotLookupTypes.ShipmentNo,
                    LookupCode = shipment.ContractNbr,
                    LookupName = shipment.ProductAlias,
                    QtyShip = shipment.QtyShip,
                    AllocatedQtyMt = allocatedQty,
                    RemainingQtyMt = Math.Max(0m, shipment.QtyShip - allocatedQty),
                    SortOrder = index + 1
                };
            }).ToList();
        }

        private async Task<Dictionary<string, PR_ShipmentScheduleLookup>> GetShipmentLookupDictionaryAsync(IEnumerable<string> shipmentNos)
        {
            var shipmentNoList = shipmentNos
                .Where(shipmentNo => !string.IsNullOrWhiteSpace(shipmentNo))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (shipmentNoList.Count == 0)
            {
                return new Dictionary<string, PR_ShipmentScheduleLookup>(StringComparer.OrdinalIgnoreCase);
            }

            var today = DateTime.Today;

            var shipmentLookups = await _context.PR_ShipmentScheduleLookups
                .AsNoTracking()
                .Where(item =>
                    item.ClosingTime.HasValue &&
                    item.ClosingTime.Value.Date >= today &&
                    !string.IsNullOrWhiteSpace(item.ContractNbr) &&
                    !EF.Functions.Like(item.ContractNbr!, "FC%"))
                .Where(BuildShipmentScheduleFilter(shipmentNoList))
                .ToListAsync();

            return shipmentLookups
                .GroupBy(item => item.ContractNbr ?? string.Empty, StringComparer.OrdinalIgnoreCase)
                .Where(group => !string.IsNullOrWhiteSpace(group.Key))
                .ToDictionary(group => group.Key, group => group.First(), StringComparer.OrdinalIgnoreCase);
        }

        private async Task<Dictionary<string, decimal>> GetShipmentAllocatedTotalsAsync(IEnumerable<string> shipmentNos, int? excludeProductionLotId)
        {
            var shipmentNoList = shipmentNos
                .Where(shipmentNo => !string.IsNullOrWhiteSpace(shipmentNo))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (shipmentNoList.Count == 0)
            {
                return new Dictionary<string, decimal>(StringComparer.OrdinalIgnoreCase);
            }

            var allocations = await _context.PR_ProductionLotShipments
                .AsNoTracking()
                .Where(BuildShipmentAllocationFilter(shipmentNoList))
                .Where(item => !excludeProductionLotId.HasValue || item.ProductionLotID != excludeProductionLotId.Value)
                .GroupBy(item => item.ShipmentNo)
                .Select(group => new
                {
                    ShipmentNo = group.Key,
                    AllocatedQtyMt = group.Sum(item => item.AllocatedQtyMt ?? 0m)
                })
                .ToListAsync();

            return allocations.ToDictionary(item => item.ShipmentNo, item => item.AllocatedQtyMt, StringComparer.OrdinalIgnoreCase);
        }

        private async Task<List<PR_ProductionLotShipment>> BuildShipmentEntitiesAsync(
            IEnumerable<ProductionLotLineGroupRequest> lineGroups,
            int productionLotId,
            string currentUser,
            DateTime now)
        {
            var normalizedLines = NormalizeLineGroups(lineGroups);
            var lookupByShipmentNo = await GetShipmentLookupDictionaryAsync(normalizedLines.Select(line => line.ShipmentNo));

            return normalizedLines.Select(line => new PR_ProductionLotShipment
            {
                ProductionLotID = productionLotId,
                ShipmentNo = line.ShipmentNo,
                QtyShip = lookupByShipmentNo.GetValueOrDefault(line.ShipmentNo)?.Qty,
                AllocatedQtyMt = line.AllocatedQtyMt,
                CreatedBy = currentUser,
                CreatedAt = now,
                UpdatedBy = currentUser,
                UpdatedAt = now,
                Locations = line.Locations.Select(location => new PR_ProductionLotShipmentLocation
                {
                    Location = location,
                    CreatedBy = currentUser,
                    CreatedAt = now,
                    UpdatedBy = currentUser,
                    UpdatedAt = now
                }).ToList()
            }).ToList();
        }

        private static List<NormalizedProductionLotLineGroup> NormalizeLineGroups(IEnumerable<ProductionLotLineGroupRequest>? lineGroups)
        {
            if (lineGroups == null)
            {
                return [];
            }

            return lineGroups
                .Select(line => new NormalizedProductionLotLineGroup
                {
                    ProductionLotShipmentID = line.ProductionLotShipmentID,
                    ShipmentNo = line.ShipmentNo?.Trim() ?? string.Empty,
                    AllocatedQtyMt = line.AllocatedQtyMt,
                    Locations = (line.Locations ?? [])
                        .Where(location => !string.IsNullOrWhiteSpace(location))
                        .Select(location => location.Trim())
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .OrderBy(location => location)
                        .ToList()
                })
                .Where(line => !string.IsNullOrWhiteSpace(line.ShipmentNo) || line.Locations.Count > 0 || line.AllocatedQtyMt > 0)
                .ToList();
        }

        private static string CanonicalizeStatus(string? status)
        {
            if (string.IsNullOrWhiteSpace(status))
            {
                return string.Empty;
            }

            var trimmedStatus = status.Trim();

            if (string.Equals(trimmedStatus, StatusNew, StringComparison.OrdinalIgnoreCase))
            {
                return StatusNew;
            }

            if (string.Equals(trimmedStatus, StatusConfirm, StringComparison.OrdinalIgnoreCase))
            {
                return StatusConfirm;
            }

            if (string.Equals(trimmedStatus, StatusClosed, StringComparison.OrdinalIgnoreCase))
            {
                return StatusClosed;
            }

            if (string.Equals(trimmedStatus, LegacyStatusPending, StringComparison.OrdinalIgnoreCase))
            {
                return LegacyStatusPending;
            }

            if (string.Equals(trimmedStatus, LegacyStatusHold, StringComparison.OrdinalIgnoreCase))
            {
                return LegacyStatusHold;
            }

            return trimmedStatus;
        }

        private static string NormalizeExistingStatusForWorkflow(string? status)
        {
            var canonicalStatus = CanonicalizeStatus(status);

            return canonicalStatus switch
            {
                LegacyStatusPending => StatusNew,
                LegacyStatusHold => StatusNew,
                _ => canonicalStatus
            };
        }

        private static bool IsStatus(string? status, string expectedStatus)
        {
            return string.Equals(status?.Trim(), expectedStatus, StringComparison.OrdinalIgnoreCase);
        }

        private static bool SameText(string? left, string? right)
        {
            return string.Equals(left?.Trim(), right?.Trim(), StringComparison.OrdinalIgnoreCase);
        }

        private static bool SameDate(DateTime? left, DateTime? right)
        {
            if (!left.HasValue && !right.HasValue)
            {
                return true;
            }

            if (!left.HasValue || !right.HasValue)
            {
                return false;
            }

            return left.Value.Date == right.Value.Date;
        }

        private static bool HasLockedHeaderChanges(PR_ProductionLot entity, SaveProductionLotRequest request, string requestedStatus)
        {
            return !SameText(entity.LotNumber, request.LotNumber)
                || !SameText(entity.OilCode, request.OilCode)
                || !SameText(entity.OilName, request.OilName)
                || !SameText(entity.FgsCode, request.FgsCode)
                || !SameText(entity.FgsName, request.FgsName)
                || !SameText(entity.StorageTank, request.StorageTank)
                || entity.QuantityMt != request.QuantityMt
                || !SameDate(entity.SampleSentDate, request.SampleSentDate)
                || !SameDate(entity.EstimatedResultDate, request.EstimatedResultDate)
                || !SameText(entity.LabType, request.LabType)
                || !SameText(entity.TestMethod, request.TestMethod)
                || entity.DioxinResult != request.DioxinResult
                || entity.NickelResult != request.NickelResult
                || !SameDate(entity.ProductionStartDate, request.ProductionStartDate)
                || (!IsStatus(requestedStatus, StatusClosed) && !SameDate(entity.ProductionEndDate, request.ProductionEndDate))
                || entity.BypassQaRequest != request.BypassQaRequest;
        }

        private static void ApplyHeaderFields(PR_ProductionLot entity, SaveProductionLotRequest request)
        {
            entity.LotNumber = request.LotNumber.Trim();
            entity.OilCode = request.OilCode.Trim();
            entity.OilName = request.OilName.Trim();
            entity.FgsCode = request.FgsCode.Trim();
            entity.FgsName = request.FgsName.Trim();
            entity.StorageTank = request.StorageTank.Trim();
            entity.QuantityMt = request.QuantityMt;
            entity.SampleSentDate = request.SampleSentDate;
            entity.EstimatedResultDate = request.EstimatedResultDate;
            entity.LabType = request.LabType.Trim();
            entity.TestMethod = string.IsNullOrWhiteSpace(request.TestMethod) ? "Normal" : request.TestMethod.Trim();
            entity.DioxinResult = request.DioxinResult;
            entity.NickelResult = request.NickelResult;
            entity.ProductionStartDate = request.ProductionStartDate;
            entity.ProductionEndDate = request.ProductionEndDate;
            entity.BypassQaRequest = request.BypassQaRequest;
        }

        private string GetCurrentUserId()
        {
            return User.FindFirst(ClaimTypes.Name)?.Value
                ?? User.FindFirst("sub")?.Value
                ?? User.Identity?.Name
                ?? "system";
        }

        private List<LookupOptionResponse> BuildRackLocationLookupOptions()
        {
            var rackLocations = new List<LookupOptionResponse>();
            var seenCodes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var sortOrder = 1;

            foreach (var system in _rackLocationOptions.CurrentValue.Systems)
            {
                var rackCode = system.Code.Trim();
                var columns = system.Columns
                    .Where(column => !string.IsNullOrWhiteSpace(column))
                    .Select(column => column.Trim().ToUpperInvariant())
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();

                if (string.IsNullOrWhiteSpace(rackCode) || system.Rows <= 0 || columns.Count == 0)
                {
                    _logger.LogWarning(
                        "Skipping invalid production lot rack config entry. Code: {Code}, Rows: {Rows}, Columns: {ColumnsCount}.",
                        system.Code,
                        system.Rows,
                        system.Columns.Count);
                    continue;
                }

                for (var row = 1; row <= system.Rows; row++)
                {
                    foreach (var column in columns)
                    {
                        var locationCode = $"{rackCode}-{row:00}{column}";
                        if (!seenCodes.Add(locationCode))
                        {
                            _logger.LogWarning(
                                "Skipping duplicate production lot rack location {LocationCode} from config.",
                                locationCode);
                            continue;
                        }

                        rackLocations.Add(new LookupOptionResponse
                        {
                            LookupOptionID = 0,
                            LookupType = ProductionLotLookupTypes.RackLocation,
                            LookupCode = locationCode,
                            LookupName = locationCode,
                            SortOrder = sortOrder++
                        });
                    }
                }
            }

            return rackLocations;
        }

        private sealed class NormalizedProductionLotLineGroup
        {
            public int? ProductionLotShipmentID { get; set; }
            public string ShipmentNo { get; set; } = string.Empty;
            public decimal AllocatedQtyMt { get; set; }
            public List<string> Locations { get; set; } = [];
        }

        public static class ProductionLotLookupTypes
        {
            public const string Oil = "Oil";
            public const string Fgs = "FGS";
            public const string StorageTank = "StorageTank";
            public const string RackLocation = "RackLocation";
            public const string ShipmentNo = "ShipmentNo";
        }

        public class ProductionLotListQuery
        {
            public string? LotNumber { get; set; }
            public string? OilCode { get; set; }
            public string? FgsCode { get; set; }
            public string? StorageTank { get; set; }
            public string? LabType { get; set; }
            public string? Status { get; set; }
            public string? ShipmentNo { get; set; }
            public bool? BypassQaRequest { get; set; }
            public DateTime? ProductionStartFrom { get; set; }
            public DateTime? ProductionStartTo { get; set; }
            public int Page { get; set; } = 1;
            public int PageSize { get; set; } = 20;
        }

        public class ProductionLotListResponse
        {
            public List<ProductionLotListItemResponse> Items { get; set; } = [];
            public int Page { get; set; }
            public int PageSize { get; set; }
            public int TotalCount { get; set; }
        }

        public class ProductionLotListItemResponse
        {
            public int ProductionLotID { get; set; }
            public string LotNumber { get; set; } = string.Empty;
            public string OilCode { get; set; } = string.Empty;
            public string OilName { get; set; } = string.Empty;
            public string FgsCode { get; set; } = string.Empty;
            public string FgsName { get; set; } = string.Empty;
            public string StorageTank { get; set; } = string.Empty;
            public decimal QuantityMt { get; set; }
            public decimal AllocatedQtyMt { get; set; }
            public decimal RemainingQtyMt { get; set; }
            public DateTime? SampleSentDate { get; set; }
            public DateTime? EstimatedResultDate { get; set; }
            public string LabType { get; set; } = string.Empty;
            public string TestMethod { get; set; } = string.Empty;
            public decimal? DioxinResult { get; set; }
            public decimal? NickelResult { get; set; }
            public DateTime? ProductionStartDate { get; set; }
            public DateTime? ProductionEndDate { get; set; }
            public string Status { get; set; } = string.Empty;
            public bool BypassQaRequest { get; set; }
            public List<ProductionLotLineGroupResponse> Lines { get; set; } = [];
            public string CreatedBy { get; set; } = string.Empty;
            public DateTime CreatedAt { get; set; }
            public string? UpdatedBy { get; set; }
            public DateTime? UpdatedAt { get; set; }
        }

        public class ProductionLotDetailResponse : ProductionLotListItemResponse
        {
        }

        public class ProductionLotLineGroupResponse
        {
            public int ProductionLotShipmentID { get; set; }
            public string ShipmentNo { get; set; } = string.Empty;
            public decimal QtyShip { get; set; }
            public decimal AllocatedQtyMt { get; set; }
            public decimal ShipmentRemainingQtyMt { get; set; }
            public List<string> Locations { get; set; } = [];
        }

        public class SaveProductionLotRequest
        {
            public string LotNumber { get; set; } = string.Empty;
            public string OilCode { get; set; } = string.Empty;
            public string OilName { get; set; } = string.Empty;
            public string FgsCode { get; set; } = string.Empty;
            public string FgsName { get; set; } = string.Empty;
            public string StorageTank { get; set; } = string.Empty;
            public decimal QuantityMt { get; set; }
            public DateTime? SampleSentDate { get; set; }
            public DateTime? EstimatedResultDate { get; set; }
            public string LabType { get; set; } = string.Empty;
            public string TestMethod { get; set; } = "Normal";
            public decimal? DioxinResult { get; set; }
            public decimal? NickelResult { get; set; }
            public DateTime? ProductionStartDate { get; set; }
            public DateTime? ProductionEndDate { get; set; }
            public string Status { get; set; } = "New";
            public bool BypassQaRequest { get; set; }
            public List<ProductionLotLineGroupRequest> Lines { get; set; } = [];
        }

        public class ProductionLotLineGroupRequest
        {
            public int? ProductionLotShipmentID { get; set; }
            public string ShipmentNo { get; set; } = string.Empty;
            public decimal AllocatedQtyMt { get; set; }
            public List<string> Locations { get; set; } = [];
        }

        public class LookupOptionResponse
        {
            public int LookupOptionID { get; set; }
            public string LookupType { get; set; } = string.Empty;
            public string LookupCode { get; set; } = string.Empty;
            public string? LookupName { get; set; }
            public decimal? QtyShip { get; set; }
            public decimal? AllocatedQtyMt { get; set; }
            public decimal? RemainingQtyMt { get; set; }
            public int SortOrder { get; set; }
        }

        public class ProductionLotLookupsResponse
        {
            public List<LookupOptionResponse> Oils { get; set; } = [];
            public List<LookupOptionResponse> FgsItems { get; set; } = [];
            public List<LookupOptionResponse> StorageTanks { get; set; } = [];
            public List<LookupOptionResponse> RackLocations { get; set; } = [];
            public List<LookupOptionResponse> ShipmentNumbers { get; set; } = [];
        }
    }
}