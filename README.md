# Green Park Restaurant – Smart Store Inventory & Operations System

A complete, responsive, **100% frontend** Store Inventory & Staff Operations web application built for **Green Park Restaurant** using React, Vite, Tailwind CSS, and browser `localStorage` persistence.

![Green Park Theme](https://img.shields.io/badge/Theme-Light%20Green%20Botanical-1E824C?style=for-the-badge)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-16A34A?style=for-the-badge)
![Tailwind](https://img.shields.io/badge/Styling-Tailwind%20CSS-15803D?style=for-the-badge)

---

## Key Features

- **Store Dashboard & Rate Analytics:**
  - Live KPI cards for Total Items, Available Stock, Low Stock, Out of Stock, Today's In, and clickable **Today's Out** item list modal.
  - Interactive **Days / Weeks / Monthly** Stock In vs Stock Out velocity charts (`recharts`).
- **Camera Bill Scanner (`BillScanner`):**
  - Capture purchase bills with your device camera or upload an image to parse items and update inventory in one batch.
- **Stock Price Tracker (`StockPriceTracker`):**
  - Track item prices, inventory valuation, consumption rates, and purchase spend across **Daily, Weekly, and Monthly** timeframes with Excel export.
- **Staff Attendance & Shift Clock (`Attendance`):**
  - 1-click **Present / Absent / Late / Half Day / Leave** marking, **Edit Mode** for inline shift/time/remark updates, plus full **Add, Modify, and Delete** support for both attendance logs and staff roster.
- **Interactive Full Month Calendar:**
  - Click the live Date & Time badge in the header to open a full-month calendar with attendance and stock movement indicators and direct jump-to-date attendance access.
- **Complete Inventory, Suppliers, Expiry & Reports:**
  - Full CRUD for inventory items and suppliers, low stock threshold alerts, 7-day expiry tracking, and **Excel (`.xlsx`), CSV, and PDF** exports.
- **Responsive Across All Devices:**
  - Mobile slide-over drawer navigation, mobile attendance cards, and adaptive layouts for mobile, tablet, laptop, and desktop.

---

## Getting Started

```bash
cd frontend
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser. All sample data is pre-seeded and persisted automatically in `localStorage`.
