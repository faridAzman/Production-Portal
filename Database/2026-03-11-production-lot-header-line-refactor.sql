USE [WTSDB]
GO

/*
    Manual refactor script for existing Production Lot data.
    This creates the detail line table, migrates header shipment/location data into detail rows,
    then drops the v1 header columns.

    Important: v1 stored shipment numbers and locations independently on the header.
    When a record contains multiple shipments and multiple locations, the original pairings are unknown.
    This script preserves all values by generating every shipment/location combination for that lot.
*/

SET XACT_ABORT ON;
GO

BEGIN TRANSACTION;

IF OBJECT_ID(N'[dbo].[PR_ProductionLotLine]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[PR_ProductionLotLine]
    (
        [ProductionLotLineID] INT IDENTITY(1,1) NOT NULL,
        [ProductionLotID] INT NOT NULL,
        [ShipmentNo] NVARCHAR(100) NOT NULL,
        [Location] NVARCHAR(50) NOT NULL,
        [CreatedBy] NVARCHAR(100) NOT NULL,
        [CreatedAt] DATETIME2(0) NOT NULL CONSTRAINT [DF_PR_ProductionLotLine_CreatedAt] DEFAULT (SYSUTCDATETIME()),
        [UpdatedBy] NVARCHAR(100) NULL,
        [UpdatedAt] DATETIME2(0) NULL,
        CONSTRAINT [PK_PR_ProductionLotLine] PRIMARY KEY CLUSTERED ([ProductionLotLineID] ASC),
        CONSTRAINT [FK_PR_ProductionLotLine_ProductionLot] FOREIGN KEY ([ProductionLotID])
            REFERENCES [dbo].[PR_ProductionLot] ([ProductionLotID]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'UX_PR_ProductionLotLine_ProductionLotID_ShipmentNo_Location'
        AND object_id = OBJECT_ID(N'[dbo].[PR_ProductionLotLine]')
)
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UX_PR_ProductionLotLine_ProductionLotID_ShipmentNo_Location]
        ON [dbo].[PR_ProductionLotLine] ([ProductionLotID], [ShipmentNo], [Location]);
END;

IF COL_LENGTH(N'dbo.PR_ProductionLot', N'ShipmentNo') IS NOT NULL
   AND COL_LENGTH(N'dbo.PR_ProductionLot', N'Locations') IS NOT NULL
BEGIN
    IF EXISTS
    (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_PR_ProductionLot_Status_ProductionStartDate'
          AND object_id = OBJECT_ID(N'[dbo].[PR_ProductionLot]')
    )
    BEGIN
        DROP INDEX [IX_PR_ProductionLot_Status_ProductionStartDate] ON [dbo].[PR_ProductionLot];
    END;

    ;WITH ProductionLotShipment AS
    (
        SELECT DISTINCT
            productionLot.ProductionLotID,
            LTRIM(RTRIM(shipmentNode.value(N'.', N'nvarchar(100)'))) AS ShipmentNo,
            productionLot.CreatedBy,
            productionLot.CreatedAt,
            productionLot.UpdatedBy,
            productionLot.UpdatedAt
        FROM [dbo].[PR_ProductionLot] AS productionLot
        CROSS APPLY
        (
            SELECT TRY_CAST(
                N'<root><value>' +
                REPLACE(
                    REPLACE(
                        REPLACE(
                            REPLACE(
                                REPLACE(COALESCE(productionLot.ShipmentNo, N''), N'&', N'&amp;'),
                                N'<', N'&lt;'
                            ),
                            N'>', N'&gt;'
                        ),
                        N'"', N'&quot;'
                    ),
                    N'|', N'</value><value>'
                ) +
                N'</value></root>' AS XML
            ) AS ShipmentXml
        ) AS shipmentSource
        CROSS APPLY shipmentSource.ShipmentXml.nodes(N'/root/value') AS shipment(shipmentNode)
        WHERE LTRIM(RTRIM(shipmentNode.value(N'.', N'nvarchar(100)'))) <> N''
    ),
    ProductionLotLocation AS
    (
        SELECT DISTINCT
            productionLot.ProductionLotID,
            LTRIM(RTRIM(locationNode.value(N'.', N'nvarchar(50)'))) AS [Location]
        FROM [dbo].[PR_ProductionLot] AS productionLot
        CROSS APPLY
        (
            SELECT TRY_CAST(
                N'<root><value>' +
                REPLACE(
                    REPLACE(
                        REPLACE(
                            REPLACE(
                                REPLACE(COALESCE(productionLot.Locations, N''), N'&', N'&amp;'),
                                N'<', N'&lt;'
                            ),
                            N'>', N'&gt;'
                        ),
                        N'"', N'&quot;'
                    ),
                    N'|', N'</value><value>'
                ) +
                N'</value></root>' AS XML
            ) AS LocationXml
        ) AS locationSource
        CROSS APPLY locationSource.LocationXml.nodes(N'/root/value') AS location(locationNode)
        WHERE LTRIM(RTRIM(locationNode.value(N'.', N'nvarchar(50)'))) <> N''
    )
    INSERT INTO [dbo].[PR_ProductionLotLine]
    (
        [ProductionLotID],
        [ShipmentNo],
        [Location],
        [CreatedBy],
        [CreatedAt],
        [UpdatedBy],
        [UpdatedAt]
    )
    SELECT
        shipment.ProductionLotID,
        shipment.ShipmentNo,
        location.[Location],
        shipment.CreatedBy,
        shipment.CreatedAt,
        shipment.UpdatedBy,
        shipment.UpdatedAt
    FROM ProductionLotShipment AS shipment
    INNER JOIN ProductionLotLocation AS location
        ON location.ProductionLotID = shipment.ProductionLotID
    WHERE NOT EXISTS
    (
        SELECT 1
        FROM [dbo].[PR_ProductionLotLine] AS line
        WHERE line.ProductionLotID = shipment.ProductionLotID
          AND line.ShipmentNo = shipment.ShipmentNo
          AND line.[Location] = location.[Location]
    );

    DECLARE @dropShipmentNoDefaultSql nvarchar(max);
    DECLARE @dropLocationsDefaultSql nvarchar(max);

    SELECT @dropShipmentNoDefaultSql =
        N'ALTER TABLE [dbo].[PR_ProductionLot] DROP CONSTRAINT [' + defaultConstraint.name + N']'
    FROM sys.default_constraints AS defaultConstraint
    INNER JOIN sys.columns AS columnInfo
        ON columnInfo.default_object_id = defaultConstraint.object_id
    WHERE defaultConstraint.parent_object_id = OBJECT_ID(N'[dbo].[PR_ProductionLot]')
      AND columnInfo.name = N'ShipmentNo';

    IF @dropShipmentNoDefaultSql IS NOT NULL
    BEGIN
        EXEC sp_executesql @dropShipmentNoDefaultSql;
    END;

    SELECT @dropLocationsDefaultSql =
        N'ALTER TABLE [dbo].[PR_ProductionLot] DROP CONSTRAINT [' + defaultConstraint.name + N']'
    FROM sys.default_constraints AS defaultConstraint
    INNER JOIN sys.columns AS columnInfo
        ON columnInfo.default_object_id = defaultConstraint.object_id
    WHERE defaultConstraint.parent_object_id = OBJECT_ID(N'[dbo].[PR_ProductionLot]')
      AND columnInfo.name = N'Locations';

    IF @dropLocationsDefaultSql IS NOT NULL
    BEGIN
        EXEC sp_executesql @dropLocationsDefaultSql;
    END;

    ALTER TABLE [dbo].[PR_ProductionLot] DROP COLUMN [ShipmentNo];
    ALTER TABLE [dbo].[PR_ProductionLot] DROP COLUMN [Locations];

    IF NOT EXISTS
    (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_PR_ProductionLot_Status_ProductionStartDate'
          AND object_id = OBJECT_ID(N'[dbo].[PR_ProductionLot]')
    )
    BEGIN
        CREATE NONCLUSTERED INDEX [IX_PR_ProductionLot_Status_ProductionStartDate]
            ON [dbo].[PR_ProductionLot] ([Status] ASC, [ProductionStartDate] DESC)
            INCLUDE ([LotNumber], [OilCode], [FgsCode], [UpdatedAt]);
    END;
END;

COMMIT TRANSACTION;
GO