using ProductionPortalAPI.Data;
using ProductionPortalAPI.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using ProductionPortalAPI.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddJsonFile("config.json", optional: true, reloadOnChange: true);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.Configure<ProductionLotRackLocationOptions>(
    builder.Configuration.GetSection(ProductionLotRackLocationOptions.SectionName));

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", builder =>
        builder.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
});

// SSO Configuration - Register token validator service
builder.Services.AddScoped<ISsoTokenValidator, SsoTokenValidator>();

// Add logging configuration
builder.Services.AddLogging(options =>
{
    options.AddConsole();
    options.SetMinimumLevel(LogLevel.Information);
    // Log SSO operations at Information level
    options.AddFilter("ProductionPortalAPI.Auth", LogLevel.Information);
    options.AddFilter("ProductionPortalAPI.Controllers", LogLevel.Information);
});

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"] ?? "DefaultSecretKey123456789"))
        };
    });

var app = builder.Build();

// Seed initial admin user
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    context.Database.EnsureCreated();
    
    // Check if Users table exists and create if not
    try
    {
        context.Database.ExecuteSqlRaw(@"
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
            CREATE TABLE [dbo].[Users] (
                [Id] INT IDENTITY(1,1) NOT NULL,
                [Username] NVARCHAR(50) NOT NULL,
                [PasswordHash] NVARCHAR(MAX) NOT NULL,
                [Role] NVARCHAR(20) NOT NULL,
                CONSTRAINT [PK_Users] PRIMARY KEY CLUSTERED ([Id] ASC)
            );
        ");
    }
    catch { } // Ignore if table already exists or error
    // Add audit columns for products and categories if they don't exist
    try
    {
        context.Database.ExecuteSqlRaw(@"
            IF COL_LENGTH('dbo.OP_Products','CreatedBy') IS NULL
                ALTER TABLE dbo.OP_Products ADD CreatedBy NVARCHAR(100) NULL;
            IF COL_LENGTH('dbo.OP_Products','CreatedAt') IS NULL
                ALTER TABLE dbo.OP_Products ADD CreatedAt DATETIME2 NULL;
            IF COL_LENGTH('dbo.OP_Products','UpdatedBy') IS NULL
                ALTER TABLE dbo.OP_Products ADD UpdatedBy NVARCHAR(100) NULL;
            IF COL_LENGTH('dbo.OP_Products','UpdatedAt') IS NULL
                ALTER TABLE dbo.OP_Products ADD UpdatedAt DATETIME2 NULL;

            IF COL_LENGTH('dbo.OP_StockCategories','CreatedBy') IS NULL
                ALTER TABLE dbo.OP_StockCategories ADD CreatedBy NVARCHAR(100) NULL;
            IF COL_LENGTH('dbo.OP_StockCategories','CreatedAt') IS NULL
                ALTER TABLE dbo.OP_StockCategories ADD CreatedAt DATETIME2 NULL;
            IF COL_LENGTH('dbo.OP_StockCategories','UpdatedBy') IS NULL
                ALTER TABLE dbo.OP_StockCategories ADD UpdatedBy NVARCHAR(100) NULL;
            IF COL_LENGTH('dbo.OP_StockCategories','UpdatedAt') IS NULL
                ALTER TABLE dbo.OP_StockCategories ADD UpdatedAt DATETIME2 NULL;
        ");
    }
    catch { }

    // Create PublicHoliday table if it doesn't exist
    try
    {
        context.Database.ExecuteSqlRaw(@"
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='PublicHoliday' AND xtype='U')
            CREATE TABLE [dbo].[PublicHoliday] (
                [Id] INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
                [HolidayDate] DATE NOT NULL,
                [HolidayName] NVARCHAR(255) NOT NULL,
                [Country] NVARCHAR(100) NOT NULL,
                [State] NVARCHAR(100) NULL,
                [IsRecurring] BIT NOT NULL DEFAULT 0,
                [CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
        ");
    }
    catch { }
    
    if (!context.Users.Any())
    {
        var adminUser = new User
        {
            UserID = "admin",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"),
            Role = "admin"
        };
        context.Users.Add(adminUser);
        context.SaveChanges();
    }
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Only use HTTPS redirection if not explicitly disabled
// For HTTP-only deployment, set environment variable ASPNETCORE_DISABLE_HTTPS_REDIRECTION=true
if (Environment.GetEnvironmentVariable("ASPNETCORE_DISABLE_HTTPS_REDIRECTION") != "true")
{
    app.UseHttpsRedirection();
}

app.UseCors("AllowAll");

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.Run();
