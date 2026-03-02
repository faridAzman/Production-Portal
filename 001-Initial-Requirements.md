# Project name: Modern WPortal Production.
- Database name: WTSDB

# Tech Stack Requirements.

| Layer                | Technology Choice                              | Reason                                                                   |
|----------------------|------------------------------------------------|--------------------------------------------------------------------------|
| Frontend             | React 18 + TypeScript + Vite + Tailwind CSS    | Fast, beautiful, fully responsive, modern UI                             |
| UI Component Library | Shadcn/ui + Radix UI + Headless UI             | Clean, accessible, fully customizable, lightweight                       |
| Backend              | ASP.NET Core 8 Web API (C# 12)                 | Best integration with MSSQL, enterprise-grade, very fast                 |
| Authentication       | JWT + ASP.NET Core Identity                    | Secure, easy role management (Guard / Staff / Admin)                     |
| Database             | Microsoft SQL Server 2014 and above            | As required                                                              |
| Real-time (optional) | SignalR                                        | Live update on guard dashboard                                           |
| Hosting              | IIS or Azure App Service (Windows)             | Easy deployment in factory LAN environment                               |


# UI Consistency Rules (Must Follow)

- All containers/cards/modals: p-8 space-y-6 minimum
- Never let content touch screen border → min 1.5rem (24px) margin mobile, 4rem desktop
- Inputs: rounded-lg border-gray-300 focus:ring-2 focus:ring-blue-600
- Primary button: bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg
- Font: Inter or Roboto (Google Fonts)
- Shadows: soft shadow-lg, borders border border-gray-200


# Requirements:
1. This is a web application for erp system to their own profile to view the below.
- To view the production module.
- Allow them to view and insert data in Oil Position Entry.

2. Privacy is very important.
- Due to the data is private & confidential, make sure user cannot see other screen, Oil Position, Oil Blending, etc. Admin will control user able / unable to access screen.

3. Two kinds of role in this web application.
- Admin: IT who responsible to feed the data into the web application. They also responsible to manage the user information.
- Staff: Staff of company is defined as user.

4. Most of the data are pulling from ERP system, which database name is WTSDB. Do not touch anything in WTSDB.

# Pages:
   
2. Oil Position List page.
   Show the Doc no, Entry Date and User ID in the table / grid view. Table has been created in database named OP_StockEntryHeader. Button New, Edit are needed to jump into Oil Position Entry Page.

3. Oil Position Entry page.
   User may insert or edit data. If User click New from listing page, Doc no and Entry Date need to be created and show in this page. Table used are :
   - OP_Products : to show column in table / grid view
   - OP_StockCategories : to show row in table / grid view
   - OP_StockEntryHeader : to show Doc no and Entry Date
   - OP_StockValues : to store and show data

4. Oil Position Maintenance page.
   This page is to create column and row in table / grid view. Table used are OP_Products and OP_StockCategories.

##PLEASE REFER TO THE CODE PROVIDED IN THIS PROJECT. THIS CODE CREATED FROM VISUAL STUDIO. TECH STACK GIVEN AS A PURPOSE TO DEVELOP MODERN WEB APP AND UI.
