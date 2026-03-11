USE [WTSDB]
GO

/*
    Manual status and performance update for the Production Lot module.
    - Maps legacy Pending/Hold rows to New
    - Replaces the status check constraint with New/Confirm/Closed
    - Adds an index to speed shipment allocation balance lookups
*/

SET XACT_ABORT ON;
GO

BEGIN TRANSACTION;

IF OBJECT_ID(N'[dbo].[PR_ProductionLot]', N'U') IS NOT NULL
BEGIN
    UPDATE [dbo].[PR_ProductionLot]
    SET [Status] = N'New'
    WHERE [Status] IN (N'Pending', N'Hold');

    IF EXISTS (
        SELECT 1
        FROM sys.check_constraints
        WHERE name = N'CK_PR_ProductionLot_Status'
          AND parent_object_id = OBJECT_ID(N'[dbo].[PR_ProductionLot]')
    )
    BEGIN
        ALTER TABLE [dbo].[PR_ProductionLot] DROP CONSTRAINT [CK_PR_ProductionLot_Status];
    END;

    ALTER TABLE [dbo].[PR_ProductionLot]
        WITH CHECK ADD CONSTRAINT [CK_PR_ProductionLot_Status]
        CHECK ([Status] IN (N'New', N'Confirm', N'Closed'));

    ALTER TABLE [dbo].[PR_ProductionLot]
        CHECK CONSTRAINT [CK_PR_ProductionLot_Status];
END;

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
END;

COMMIT TRANSACTION;
GO