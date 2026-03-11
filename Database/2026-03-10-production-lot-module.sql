USE [WTSDB]
GO

/*
    Production Lot module SQL objects.
    Manual execution only. Do NOT auto-apply from the application.
*/

SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

IF OBJECT_ID(N'[dbo].[PR_ProductionLot]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[PR_ProductionLot]
    (
        [ProductionLotID] INT IDENTITY(1,1) NOT NULL,
        [LotNumber] NVARCHAR(50) NOT NULL,
        [OilCode] NVARCHAR(50) NOT NULL,
        [OilName] NVARCHAR(200) NOT NULL,
        [FgsCode] NVARCHAR(50) NOT NULL,
        [FgsName] NVARCHAR(200) NOT NULL,
        [StorageTank] NVARCHAR(100) NOT NULL,
        [QuantityMt] DECIMAL(18,3) NOT NULL,
        [SampleSentDate] DATE NULL,
        [EstimatedResultDate] DATE NULL,
        [LabType] NVARCHAR(20) NOT NULL,
        [TestMethod] NVARCHAR(50) NOT NULL CONSTRAINT [DF_PR_ProductionLot_TestMethod] DEFAULT (N'Normal'),
        [DioxinResult] DECIMAL(18,4) NULL,
        [NickelResult] DECIMAL(18,4) NULL,
        [ProductionStartDate] DATE NULL,
        [ProductionEndDate] DATE NULL,
        [Status] NVARCHAR(20) NOT NULL CONSTRAINT [DF_PR_ProductionLot_Status] DEFAULT (N'New'),
        [BypassQaRequest] BIT NOT NULL CONSTRAINT [DF_PR_ProductionLot_BypassQaRequest] DEFAULT (0),
        [CreatedBy] NVARCHAR(100) NOT NULL,
        [CreatedAt] DATETIME2(0) NOT NULL CONSTRAINT [DF_PR_ProductionLot_CreatedAt] DEFAULT (SYSUTCDATETIME()),
        [UpdatedBy] NVARCHAR(100) NULL,
        [UpdatedAt] DATETIME2(0) NULL,
        CONSTRAINT [PK_PR_ProductionLot] PRIMARY KEY CLUSTERED ([ProductionLotID] ASC),
        CONSTRAINT [UQ_PR_ProductionLot_LotNumber] UNIQUE NONCLUSTERED ([LotNumber] ASC),
        CONSTRAINT [CK_PR_ProductionLot_QuantityMt] CHECK ([QuantityMt] > 0),
        CONSTRAINT [CK_PR_ProductionLot_LabType] CHECK ([LabType] IN (N'Internal', N'External')),
        CONSTRAINT [CK_PR_ProductionLot_Status] CHECK ([Status] IN (N'New', N'Confirm', N'Closed'))
    );
END
GO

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
END
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_PR_ProductionLot_Status_ProductionStartDate'
        AND object_id = OBJECT_ID(N'[dbo].[PR_ProductionLot]')
)
BEGIN
    CREATE NONCLUSTERED INDEX [IX_PR_ProductionLot_Status_ProductionStartDate]
        ON [dbo].[PR_ProductionLot] ([Status] ASC, [ProductionStartDate] DESC)
    INCLUDE ([LotNumber], [OilCode], [FgsCode], [UpdatedAt]);
END
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_PR_ProductionLot_UpdatedAt'
        AND object_id = OBJECT_ID(N'[dbo].[PR_ProductionLot]')
)
BEGIN
    CREATE NONCLUSTERED INDEX [IX_PR_ProductionLot_UpdatedAt]
        ON [dbo].[PR_ProductionLot] ([UpdatedAt] DESC, [CreatedAt] DESC);
END
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'UX_PR_ProductionLotLine_ProductionLotID_ShipmentNo_Location'
        AND object_id = OBJECT_ID(N'[dbo].[PR_ProductionLotLine]')
)
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UX_PR_ProductionLotLine_ProductionLotID_ShipmentNo_Location]
        ON [dbo].[PR_ProductionLotLine] ([ProductionLotID] ASC, [ShipmentNo] ASC, [Location] ASC);
END
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_PR_ProductionLotLine_ShipmentNo'
        AND object_id = OBJECT_ID(N'[dbo].[PR_ProductionLotLine]')
)
BEGIN
    CREATE NONCLUSTERED INDEX [IX_PR_ProductionLotLine_ShipmentNo]
        ON [dbo].[PR_ProductionLotLine] ([ShipmentNo] ASC)
        INCLUDE ([ProductionLotID], [Location]);
END
GO

    IF OBJECT_ID(N'[dbo].[PR_ProductionLotShipment]', N'U') IS NOT NULL
       AND NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_PR_ProductionLotShipment_ShipmentNo'
        AND object_id = OBJECT_ID(N'[dbo].[PR_ProductionLotShipment]')
    )
    BEGIN
        CREATE NONCLUSTERED INDEX [IX_PR_ProductionLotShipment_ShipmentNo]
        ON [dbo].[PR_ProductionLotShipment] ([ShipmentNo] ASC)
        INCLUDE ([ProductionLotID], [AllocatedQtyMt]);
    END
    GO
