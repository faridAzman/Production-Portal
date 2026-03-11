# Project name: Modern WPortal Production.

- Database name: WTSDB

# Tech Stack Requirements.

| Layer                | Technology Choice                           | Reason                                                   |
| -------------------- | ------------------------------------------- | -------------------------------------------------------- |
| Frontend             | React 18 + TypeScript + Vite + Tailwind CSS | Fast, beautiful, fully responsive, modern UI             |
| UI Component Library | Shadcn/ui + Radix UI + Headless UI          | Clean, accessible, fully customizable, lightweight       |
| Backend              | ASP.NET Core 8 Web API (C# 12)              | Best integration with MSSQL, enterprise-grade, very fast |
| Authentication       | JWT + ASP.NET Core Identity                 | Secure, easy role management (Guard / Staff / Admin)     |
| Database             | Microsoft SQL Server 2014 and above         | As required                                              |
| Real-time (optional) | SignalR                                     | Live update on guard dashboard                           |
| Hosting              | IIS or Azure App Service (Windows)          | Easy deployment in factory LAN environment               |

# UI Consistency Rules (Must Follow)

- All containers/cards/modals: p-8 space-y-6 minimum
- Never let content touch screen border → min 1.5rem (24px) margin mobile, 4rem desktop
- Inputs: rounded-lg border-gray-300 focus:ring-2 focus:ring-blue-600
- Primary button: bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg
- Font: Inter or Roboto (Google Fonts)
- Shadows: soft shadow-lg, borders border border-gray-200

# Table:

1. OP_Products :
   USE [WTSDB]
   GO

   /**\*\*** Object: Table [dbo].[OP_Products] Script Date: 18/12/2025 11:47:33 AM **\*\***/
   USE [WTSDB]
   GO

/**\*\*** Object: Table [dbo].[OP_Products] Script Date: 22/12/2025 12:16:49 PM **\*\***/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[OP_Products](
[ProductID] [int] IDENTITY(1,1) NOT NULL,
[ProductCode] [varchar](50) NULL,
[GroupName] [varchar](50) NULL,
[IsTrial] [bit] NULL,
PRIMARY KEY CLUSTERED
(
[ProductID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY],
CONSTRAINT [UQ_ProductCode_Group] UNIQUE NONCLUSTERED
(
[ProductCode] ASC,
[GroupName] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO

ALTER TABLE [dbo].[OP_Products] ADD DEFAULT ((0)) FOR [IsTrial]
GO

2. OP_StockCategories :
   USE [WTSDB]
   GO

/**\*\*** Object: Table [dbo].[OP_StockCategories] Script Date: 22/12/2025 12:17:49 PM **\*\***/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[OP_StockCategories](
[CategoryID] [int] IDENTITY(1,1) NOT NULL,
[No] [varchar](10) NULL,
[Description] [varchar](200) NULL,
[ProductRow] [varchar](200) NULL,
[CrudeFat] [decimal](18, 2) NULL,
[UOM] [varchar](10) NULL,
CONSTRAINT [PK__OP_Stock__19093A2B6C084FC3] PRIMARY KEY CLUSTERED
(
[CategoryID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO

3. OP_StockEntryHeader :
   USE [WTSDB]
   GO

/**\*\*** Object: Table [dbo].[OP_StockEntryHeader] Script Date: 22/12/2025 12:18:22 PM **\*\***/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[OP_StockEntryHeader](
[EntryID] [int] IDENTITY(1,1) NOT NULL,
[DocNbr] [varchar](50) NULL,
[EntryDate] [datetime] NULL,
[UserID] [varchar](30) NULL,
[CreatedAt] [datetime] NOT NULL,
CONSTRAINT [PK__OP_Stock__F57BD2D78CA94EE6] PRIMARY KEY CLUSTERED
(
[EntryID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO

ALTER TABLE [dbo].[OP_StockEntryHeader] ADD CONSTRAINT [DF__OP_StockE__Creat__58AD9F6D] DEFAULT (getdate()) FOR [CreatedAt]
GO

4. OP_StockValues :
   USE [WTSDB]
   GO

ALTER TABLE [dbo].[OP_StockValues] DROP CONSTRAINT [FK_OP_StockValues_OP_StockEntryHeader]
GO

ALTER TABLE [dbo].[OP_StockValues] DROP CONSTRAINT [FK_OP_StockValues_OP_StockCategories]
GO

ALTER TABLE [dbo].[OP_StockValues] DROP CONSTRAINT [FK_OP_StockValues_OP_Products]
GO

/**\*\*** Object: Table [dbo].[OP_StockValues] Script Date: 22/12/2025 12:18:51 PM **\*\***/
DROP TABLE [dbo].[OP_StockValues]
GO

/**\*\*** Object: Table [dbo].[OP_StockValues] Script Date: 22/12/2025 12:18:51 PM **\*\***/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[OP_StockValues](
[ValueID] [int] IDENTITY(1,1) NOT NULL,
[CategoryID] [int] NULL,
[ProductID] [int] NULL,
[Value] [decimal](18, 2) NULL,
[UserID] [varchar](30) NOT NULL,
[EntryID] [int] NULL,
PRIMARY KEY CLUSTERED
(
[ValueID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY],
CONSTRAINT [UQ_OP_StockValues_Cell] UNIQUE NONCLUSTERED
(
[EntryID] ASC,
[CategoryID] ASC,
[ProductID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO

ALTER TABLE [dbo].[OP_StockValues] WITH CHECK ADD CONSTRAINT [FK_OP_StockValues_OP_Products] FOREIGN KEY([ProductID])
REFERENCES [dbo].[OP_Products] ([ProductID])
GO

ALTER TABLE [dbo].[OP_StockValues] CHECK CONSTRAINT [FK_OP_StockValues_OP_Products]
GO

ALTER TABLE [dbo].[OP_StockValues] WITH CHECK ADD CONSTRAINT [FK_OP_StockValues_OP_StockCategories] FOREIGN KEY([CategoryID])
REFERENCES [dbo].[OP_StockCategories] ([CategoryID])
GO

ALTER TABLE [dbo].[OP_StockValues] CHECK CONSTRAINT [FK_OP_StockValues_OP_StockCategories]
GO

ALTER TABLE [dbo].[OP_StockValues] WITH CHECK ADD CONSTRAINT [FK_OP_StockValues_OP_StockEntryHeader] FOREIGN KEY([EntryID])
REFERENCES [dbo].[OP_StockEntryHeader] ([EntryID])
GO

ALTER TABLE [dbo].[OP_StockValues] CHECK CONSTRAINT [FK_OP_StockValues_OP_StockEntryHeader]
GO

# Stored Procedure

1. sp_OP_GetStockData :
   USE [WTSDB]
   GO

/**\*\*** Object: StoredProcedure [dbo].[sp_OP_GetStockData] Script Date: 22/12/2025 12:19:51 PM **\*\***/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE PROCEDURE [dbo].[sp_OP_GetStockData]
AS
BEGIN

    DECLARE @columns NVARCHAR(MAX) = '';
    -- Combine GroupName + '_' + ProductCode as unique column name
    SELECT @columns = STUFF((SELECT ',' + QUOTENAME(GroupName + '_' + ProductCode)
                             FROM OP_Products
                             FOR XML PATH(''), TYPE).value('.', 'NVARCHAR(MAX)'), 1, 1, '');

    IF @columns = '' BEGIN
        SELECT No, Description, ProductRow, CrudeFat, UOM FROM OP_StockCategories ORDER BY No;
        RETURN;
    END

    DECLARE @sql NVARCHAR(MAX) = '
    SELECT No, Description, ProductRow, CrudeFat, UOM, ' + @columns + '
    FROM (
        SELECT c.No, c.Description, c.ProductRow, c.CrudeFat, c.UOM, p.GroupName + ''_'' + p.ProductCode AS PivotColumn, v.Value
        FROM OP_StockCategories c
        LEFT JOIN OP_StockValues v ON c.CategoryID = v.CategoryID
        LEFT JOIN OP_Products p ON v.ProductID = p.ProductID
    ) AS src
    PIVOT (

        MAX(Value) FOR PivotColumn IN (' + @columns + ')
    ) AS pvt
    ORDER BY No;';

    EXEC sp_executesql @sql;

END

    --EXEC sp_OP_GetStockData

GO

2. sp_OP_GetStockDataByEntryID :
   USE [WTSDB]
   GO

/**\*\*** Object: StoredProcedure [dbo].[sp_OP_GetStockDataByEntryID] Script Date: 22/12/2025 12:20:26 PM **\*\***/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE PROCEDURE [dbo].[sp_OP_GetStockDataByEntryID]
@EntryID INT = NULL
AS
BEGIN
SET NOCOUNT ON;

    DECLARE @columns NVARCHAR(MAX) = '';
    SELECT @columns = STUFF((SELECT ',' + QUOTENAME(GroupName + '_' + ProductCode)
                             FROM OP_Products
                             FOR XML PATH(''), TYPE).value('.', 'NVARCHAR(MAX)'), 1, 1, '');

    IF @columns = '' BEGIN
        SELECT No, Description, ProductRow, CrudeFat, UOM FROM OP_StockCategories ORDER BY No;
        RETURN;
    END

    DECLARE @sql NVARCHAR(MAX) = '
    SELECT No, Description, ProductRow, CrudeFat, UOM, ' + @columns + '
    FROM (
        SELECT c.No, c.Description, c.ProductRow, c.CrudeFat, c.UOM, p.GroupName + ''_'' + p.ProductCode AS PivotColumn, v.Value
        FROM OP_StockCategories c
        LEFT JOIN OP_StockValues v ON c.CategoryID = v.CategoryID ' + CASE WHEN @EntryID IS NOT NULL THEN ' AND v.EntryID = @EntryID ' ELSE '' END + '
        LEFT JOIN OP_Products p ON v.ProductID = p.ProductID
    ) AS src
    PIVOT (
        MAX(Value) FOR PivotColumn IN (' + @columns + ')
    ) AS pvt
    ORDER BY No;';

    IF @EntryID IS NOT NULL
        EXEC sp_executesql @sql, N'@EntryID int', @EntryID;
    ELSE
        EXEC sp_executesql @sql;

END

GO

# Production Lot Module

- SQL creation script: `Database/2026-03-10-production-lot-module.sql`
- SQL alteration script for existing databases: `Database/2026-03-10-production-lot-shipmentno-multi.sql`
- Manual execution only. The application does not apply this script automatically.
- New objects introduced:
    - `dbo.PR_ProductionLot`
    - `dbo.PR_LookupOption`
- Production lot lookup sources:
    - Oil: `dbo.cv_IV_ItemRegister_OIL` using `InvtCode` and `InvtDesc`
    - FGS: `dbo.cv_IV_ItemRegister_FGS` using `InvtCode` and `InvtDesc`
    - Tank: `SELECT TankID, Description FROM dbo.Stk_TankMaster WHERE Active = 1`
    - Rack locations and shipment numbers remain in `PR_LookupOption`
- `PR_ProductionLot.Locations` stores multiple rack values as a single `|` separated string in v1.
- `PR_ProductionLot.ShipmentNo` stores multiple shipment numbers as a single `|` separated string in v1.
