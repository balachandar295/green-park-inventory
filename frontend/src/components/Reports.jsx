import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Calendar,
  Filter,
  FileSpreadsheet,
  Download,
  FileText,
  Printer,
  DollarSign,
  TrendingDown,
  TrendingUp,
  PackageCheck,
  AlertTriangle,
  Boxes
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel, exportToCSV, exportToPDF } from '../utils/exportUtils';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily Stock Report' },
  { id: 'weekly', label: 'Weekly Stock Report' },
  { id: 'monthly', label: 'Monthly Stock Report' },
  { id: 'purchase', label: 'Stock Purchase Report' },
  { id: 'usage', label: 'Stock Usage Report' },
  { id: 'low-stock', label: 'Low Stock Report' },
  { id: 'out-of-stock', label: 'Out of Stock Report' },
  { id: 'supplier', label: 'Supplier Purchase Report' },
  { id: 'valuation', label: 'Inventory Valuation Report' },
  { id: 'wastage', label: 'Wastage & Loss Report' },
];

const Reports = () => {
  const { items, categories, suppliers, stockInRecords, stockOutRecords, settings } = useInventory();

  const [activeReport, setActiveReport] = useState('valuation');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Date filtering logic
  const isDateInRange = (dateStr) => {
    if (!startDate && !endDate) return true;
    const d = new Date(dateStr);
    if (startDate && d < new Date(startDate)) return false;
    if (endDate && d > new Date(endDate)) return false;
    return true;
  };

  // Compute metrics based on selected filters
  const reportData = useMemo(() => {
    let rows = [];
    let columns = [];

    switch (activeReport) {
      case 'valuation': {
        columns = ['Item ID', 'Item Name', 'Category', 'Current Stock', 'Unit', 'Unit Price (₹)', 'Total Valuation (₹)', 'Status'];
        rows = items
          .filter((i) => selectedCategory === 'ALL' || i.categoryName === selectedCategory)
          .map((i) => ({
            id: i.itemId,
            name: i.name,
            category: i.categoryName,
            stock: i.currentQuantity,
            unit: i.unit,
            unitPrice: i.purchasePrice,
            total: i.currentQuantity * i.purchasePrice,
            status: i.status
          }));
        break;
      }

      case 'purchase': {
        columns = ['Purchase ID', 'Item Name', 'Qty Purchased', 'Unit', 'Unit Price (₹)', 'Total Amount (₹)', 'Supplier', 'Date'];
        rows = stockInRecords
          .filter((r) => isDateInRange(r.purchaseDate))
          .map((r) => ({
            id: r.purchaseId,
            name: r.itemName,
            qty: r.quantityPurchased,
            unit: r.unit,
            unitPrice: r.purchasePrice,
            total: r.totalAmount,
            supplier: r.supplierName,
            date: r.purchaseDate
          }));
        break;
      }

      case 'usage': {
        columns = ['Transaction ID', 'Item Name', 'Qty Used', 'Unit', 'Category', 'Date', 'Remarks'];
        rows = stockOutRecords
          .filter((r) => isDateInRange(r.usageDate))
          .map((r) => ({
            id: r.transactionId,
            name: r.itemName,
            qty: r.quantityUsed,
            unit: r.unit,
            category: r.usageCategory,
            date: r.usageDate,
            remarks: r.remarks || '—'
          }));
        break;
      }

      case 'wastage': {
        columns = ['Transaction ID', 'Item Name', 'Wastage Qty', 'Unit', 'Reason/Type', 'Date', 'Remarks'];
        rows = stockOutRecords
          .filter((r) => (r.usageCategory === 'Wastage' || r.usageCategory === 'Damaged Items') && isDateInRange(r.usageDate))
          .map((r) => ({
            id: r.transactionId,
            name: r.itemName,
            qty: r.quantityUsed,
            unit: r.unit,
            category: r.usageCategory,
            date: r.usageDate,
            remarks: r.remarks || '—'
          }));
        break;
      }

      case 'low-stock': {
        columns = ['Item ID', 'Item Name', 'Category', 'Current Stock', 'Min Level', 'Required Replenish', 'Unit', 'Status'];
        rows = items
          .filter((i) => i.currentQuantity > 0 && i.currentQuantity <= i.minimumStockLevel)
          .map((i) => ({
            id: i.itemId,
            name: i.name,
            category: i.categoryName,
            stock: i.currentQuantity,
            minLevel: i.minimumStockLevel,
            required: Math.max(1, i.minimumStockLevel * 2 - i.currentQuantity),
            unit: i.unit,
            status: i.status
          }));
        break;
      }

      case 'out-of-stock': {
        columns = ['Item ID', 'Item Name', 'Category', 'Current Stock', 'Min Level', 'Supplier', 'Status'];
        rows = items
          .filter((i) => i.currentQuantity <= 0)
          .map((i) => ({
            id: i.itemId,
            name: i.name,
            category: i.categoryName,
            stock: 0,
            minLevel: i.minimumStockLevel,
            supplier: i.supplierName || 'N/A',
            status: 'Out of Stock'
          }));
        break;
      }

      case 'supplier': {
        columns = ['Supplier Name', 'Phone', 'Categories', 'Total Purchase Orders', 'Total Spend (₹)'];
        rows = suppliers.map((s) => {
          const sPurchases = stockInRecords.filter((p) => p.supplierName?.toLowerCase() === s.name.toLowerCase());
          const spent = sPurchases.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);
          return {
            name: s.name,
            phone: s.contactNumber,
            categories: s.suppliedCategories || 'General',
            orders: sPurchases.length,
            spent: spent
          };
        });
        break;
      }

      case 'daily':
      case 'weekly':
      case 'monthly':
      default: {
        columns = ['Item ID', 'Item Name', 'Category', 'Opening Stock', 'Current Stock', 'Unit', 'Valuation (₹)', 'Status'];
        rows = items
          .filter((i) => selectedCategory === 'ALL' || i.categoryName === selectedCategory)
          .map((i) => ({
            id: i.itemId,
            name: i.name,
            category: i.categoryName,
            opening: i.openingStock,
            stock: i.currentQuantity,
            unit: i.unit,
            valuation: i.currentQuantity * i.purchasePrice,
            status: i.status
          }));
        break;
      }
    }

    return { columns, rows };
  }, [activeReport, selectedCategory, startDate, endDate, items, stockInRecords, stockOutRecords, suppliers]);

  // Overall KPI metrics
  const totalValuation = items.reduce((acc, curr) => acc + curr.currentQuantity * curr.purchasePrice, 0);
  const totalPurchasesSpend = stockInRecords.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);
  const totalUsageCount = stockOutRecords.reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);
  const totalWastageCount = stockOutRecords
    .filter((r) => r.usageCategory === 'Wastage' || r.usageCategory === 'Damaged Items')
    .reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);

  // Export handlers
  const handleExportCSV = () => {
    if (!reportData.rows.length) return;
    exportToCSV(`GreenPark_${activeReport}_Report_${new Date().toISOString().slice(0, 10)}`, reportData.rows);
  };

  const handleExportExcel = () => {
    if (!reportData.rows.length) return;
    exportToExcel(`GreenPark_${activeReport}_Report_${new Date().toISOString().slice(0, 10)}`, reportData.rows, 'Report');
  };

  const handleExportPDF = () => {
    if (!reportData.rows.length) return;
    const activeLabel = REPORT_TYPES.find((r) => r.id === activeReport)?.label || 'Report';
    const pdfRows = reportData.rows.map((row) => Object.values(row));
    exportToPDF(activeLabel, reportData.columns, pdfRows, `GreenPark_${activeReport}_Report`);
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Total Inventory Valuation
          </span>
          <div className="text-2xl font-black text-emerald-800 mt-2">
            ₹{totalValuation.toLocaleString()}
          </div>
          <div className="text-xs text-gray-500 mt-1">Value of current live store inventory</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Total Purchases Spend
          </span>
          <div className="text-2xl font-black text-gray-900 mt-2">
            ₹{totalPurchasesSpend.toLocaleString()}
          </div>
          <div className="text-xs text-emerald-600 font-semibold mt-1">
            {stockInRecords.length} recorded invoices
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Total Operational Usage
          </span>
          <div className="text-2xl font-black text-gray-900 mt-2">
            {totalUsageCount.toLocaleString()} units
          </div>
          <div className="text-xs text-gray-500 mt-1">Kitchen & preparation consumption</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium">
          <span className="text-xs font-semibold text-red-700 uppercase tracking-wider">
            Total Recorded Wastage
          </span>
          <div className="text-2xl font-black text-red-600 mt-2">
            {totalWastageCount.toLocaleString()} units
          </div>
          <div className="text-xs text-red-600/80 mt-1">Spoilage & damaged ingredients</div>
        </div>
      </div>

      {/* Report Selector Pills */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium overflow-x-auto">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2.5">
          Select Analytical Report Type:
        </span>
        <div className="flex flex-wrap gap-2">
          {REPORT_TYPES.map((rep) => (
            <button
              key={rep.id}
              onClick={() => setActiveReport(rep.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeReport === rep.id
                  ? 'bg-emerald-700 text-white shadow-md shadow-emerald-900/20'
                  : 'bg-gray-100 text-gray-700 hover:bg-forest-50 hover:text-emerald-800'
              }`}
            >
              {rep.label}
            </button>
          ))}
        </div>
      </div>

      {/* Date & Category Filters + Export Controls */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-premium flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Category Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-gray-500">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Date range filters */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-gray-500">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-2.5 py-1.5 rounded-xl border border-gray-200"
            />
            <span className="text-xs font-semibold text-gray-500">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-2.5 py-1.5 rounded-xl border border-gray-200"
            />
            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-[11px] text-gray-400 hover:text-red-600 font-semibold"
              >
                Reset Dates
              </button>
            )}
          </div>
        </div>

        {/* 3 Export Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="px-3 py-2 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200 text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <FileSpreadsheet size={15} />
            <span>Excel (.xlsx)</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Download size={15} />
            <span>CSV</span>
          </button>
          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-900/20"
          >
            <Printer size={15} />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Reports Data Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-gray-900 text-sm">
            {REPORT_TYPES.find((r) => r.id === activeReport)?.label}
          </h3>
          <span className="text-xs text-gray-400">
            {reportData.rows.length} total report records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                {reportData.columns.map((col, idx) => (
                  <th key={idx} className="py-3.5 px-4">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {reportData.rows.length > 0 ? (
                reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-forest-50/40 transition-colors">
                    {Object.values(row).map((val, cIdx) => (
                      <td key={cIdx} className="py-3 px-4 text-gray-800">
                        {typeof val === 'number' && cIdx >= 4
                          ? `₹${val.toLocaleString()}`
                          : val}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={reportData.columns.length} className="py-12 text-center text-gray-400">
                    No records found for the selected report filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
