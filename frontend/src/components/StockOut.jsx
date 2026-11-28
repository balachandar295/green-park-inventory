import React, { useState } from 'react';
import {
  ArrowUpFromLine,
  Plus,
  Search,
  Filter,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  CheckCircle2,
  UtensilsCrossed,
  ChefHat,
  Trash2,
  X,
  TrendingDown
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel, exportToCSV } from '../utils/exportUtils';

const USAGE_CATEGORIES = [
  'Kitchen Usage',
  'Food Preparation',
  'Wastage',
  'Damaged Items',
  'Other'
];

const StockOut = ({ isOpenNewModal, onCloseNewModal }) => {
  const { items, stockOutRecords, recordStockOut } = useInventory();

  const [search, setSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(isOpenNewModal || false);

  // Form State
  const [formData, setFormData] = useState({
    itemId: items[0]?.itemId || '',
    quantityUsed: '',
    usageDate: new Date().toISOString().slice(0, 10),
    usageCategory: 'Kitchen Usage',
    remarks: ''
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const currentSelectedItem = items.find((i) => i.itemId === formData.itemId) || items[0];
  const requestedQty = Number(formData.quantityUsed || 0);
  const exceedsStock = currentSelectedItem && requestedQty > currentSelectedItem.currentQuantity;

  const handleStockOutSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const targetItemId = currentSelectedItem?.itemId || formData.itemId;
    if (!targetItemId) {
      setErrorMessage('Please add an item in Inventory first before recording Stock Out.');
      return;
    }

    if (requestedQty <= 0) {
      setErrorMessage('Please enter a usage quantity greater than 0.');
      return;
    }

    if (exceedsStock) {
      setErrorMessage(
        `Usage rejected! Requested quantity (${requestedQty} ${currentSelectedItem.unit}) exceeds available stock (${currentSelectedItem.currentQuantity} ${currentSelectedItem.unit}).`
      );
      return;
    }

    const res = recordStockOut({
      itemId: targetItemId,
      quantityUsed: requestedQty,
      usageDate: formData.usageDate,
      usageCategory: formData.usageCategory,
      remarks: formData.remarks
    });

    if (!res.success) {
      setErrorMessage(res.error);
      return;
    }

    setSuccessMessage(res.message);
    setTimeout(() => {
      setShowModal(false);
      if (onCloseNewModal) onCloseNewModal();
      setSuccessMessage('');
      setFormData({
        itemId: items[0]?.itemId || '',
        quantityUsed: '',
        usageDate: new Date().toISOString().slice(0, 10),
        usageCategory: 'Kitchen Usage',
        remarks: ''
      });
    }, 1500);
  };

  // Filtered Stock Out history
  const filteredRecords = stockOutRecords.filter((r) => {
    const matchesSearch =
      r.itemName.toLowerCase().includes(search.toLowerCase()) ||
      r.transactionId.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategoryFilter === 'ALL' || r.usageCategory === selectedCategoryFilter;
    return matchesSearch && matchesCat;
  });

  // Metrics
  const totalUsedQty = stockOutRecords.reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);
  const totalWastageQty = stockOutRecords
    .filter((r) => r.usageCategory === 'Wastage' || r.usageCategory === 'Damaged Items')
    .reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);

  const handleExport = () => {
    const rows = filteredRecords.map((r) => ({
      'Transaction ID': r.transactionId,
      'Item Name': r.itemName,
      'Qty Used': r.quantityUsed,
      Unit: r.unit,
      'Usage Date': r.usageDate,
      Category: r.usageCategory,
      Remarks: r.remarks
    }));
    exportToExcel(`StockOut_Usage_${new Date().toISOString().slice(0, 10)}`, rows, 'Stock Out Usage');
  };

  return (
    <div className="space-y-6">
      {/* Top Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Total Operational Usage
          </span>
          <div className="text-2xl font-black text-gray-900 mt-2">
            {totalUsedQty.toLocaleString()} units
          </div>
          <div className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <UtensilsCrossed size={12} /> {stockOutRecords.length} kitchen disbursements
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium">
          <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
            Wastage & Damaged
          </span>
          <div className="text-2xl font-black text-amber-600 mt-2">
            {totalWastageQty.toLocaleString()} units
          </div>
          <div className="text-xs text-gray-500 font-medium mt-1">Tracked for cost reduction</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Quick Action
            </span>
            <div className="text-xs text-gray-500 mt-1">Log ingredient usage or preparation</div>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="mt-2 w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-all shadow-md flex items-center justify-center gap-1.5"
          >
            <Plus size={16} /> Record Stock Usage
          </button>
        </div>
      </div>

      {/* Filter and Actions Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-premium flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex-1 relative max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Item, Transaction ID..."
            className="w-full bg-[#F8FAF9] text-sm text-gray-800 pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="ALL">All Usage Types</option>
            {USAGE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            onClick={handleExport}
            className="p-2.5 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200 text-xs font-semibold flex items-center gap-1.5"
            title="Export to Excel"
          >
            <FileSpreadsheet size={16} />
            <span className="hidden sm:inline">Export Log</span>
          </button>
        </div>
      </div>

      {/* Stock Out Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Transaction ID</th>
                <th className="py-3.5 px-4">Item Name</th>
                <th className="py-3.5 px-4 text-right">Quantity Used</th>
                <th className="py-3.5 px-4">Unit</th>
                <th className="py-3.5 px-4">Usage Category</th>
                <th className="py-3.5 px-4">Usage Date</th>
                <th className="py-3.5 px-4">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filteredRecords.length > 0 ? (
                filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-forest-50/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-gray-700 text-[11px]">
                      {rec.transactionId}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900 text-sm">{rec.itemName}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-amber-700">
                      -{rec.quantityUsed}
                    </td>
                    <td className="py-3 px-4 text-gray-500">{rec.unit}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          rec.usageCategory === 'Wastage' || rec.usageCategory === 'Damaged Items'
                            ? 'bg-red-100 text-red-800'
                            : rec.usageCategory === 'Food Preparation'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {rec.usageCategory}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500">{rec.usageDate}</td>
                    <td className="py-3 px-4 text-gray-600 italic max-w-xs truncate">
                      {rec.remarks || '—'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No Stock Out usage records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECORD STOCK USAGE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <ArrowUpFromLine size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Record Ingredient Usage</h3>
                  <p className="text-xs text-gray-400">
                    Log stock consumed in kitchen, banquets or wastage
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowModal(false);
                  if (onCloseNewModal) onCloseNewModal();
                }}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            {errorMessage && (
              <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle size={14} className="flex-shrink-0" /> {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="mt-3 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-xs flex items-center gap-2">
                <CheckCircle2 size={14} /> {successMessage}
              </div>
            )}

            <form onSubmit={handleStockOutSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Ingredient / Item *</label>
                <select
                  value={formData.itemId}
                  onChange={(e) => setFormData({ ...formData, itemId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm font-semibold"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.itemId}>
                      {it.name} (Available: {it.currentQuantity} {it.unit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Automatic Stock Calculation & Exceeding Validation Box with Item Image */}
              {currentSelectedItem && (
                <div
                  className={`p-3.5 rounded-xl border text-xs transition-colors ${
                    exceedsStock
                      ? 'bg-red-50 border-red-300 text-red-900'
                      : 'bg-forest-50/70 border-forest-200/80 text-forest-900'
                  }`}
                >
                  <div className="flex items-center space-x-3 mb-2.5 pb-2.5 border-b border-gray-200/60">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-gray-200 flex-shrink-0 shadow-sm">
                      {currentSelectedItem.image ? (
                        <img
                          src={currentSelectedItem.image}
                          alt={currentSelectedItem.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-gray-700">
                          {currentSelectedItem.name[0]}
                        </div>
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-gray-900 text-sm block">
                        {currentSelectedItem.name}
                      </span>
                      <span className="text-[11px] text-gray-500 font-medium">
                        Available in Kitchen: <strong className="text-gray-900">{currentSelectedItem.currentQuantity} {currentSelectedItem.unit}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="font-bold flex items-center justify-between mb-1">
                    <span>Stock Calculation Preview:</span>
                    {exceedsStock && (
                      <span className="text-red-600 font-extrabold flex items-center gap-1">
                        <AlertTriangle size={12} /> Exceeds Available Stock!
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center mt-2">
                    <div className="bg-white p-2 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-gray-400 block">Previous Stock</span>
                      <span className="font-bold text-gray-800 text-sm">
                        {currentSelectedItem.currentQuantity} {currentSelectedItem.unit}
                      </span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-amber-700 block">- Used</span>
                      <span className="font-bold text-amber-700 text-sm">
                        -{requestedQty} {currentSelectedItem.unit}
                      </span>
                    </div>
                    <div
                      className={`p-2 rounded-lg shadow-sm ${
                        exceedsStock ? 'bg-red-600 text-white' : 'bg-emerald-700 text-white'
                      }`}
                    >
                      <span className="text-[10px] block opacity-80">= Remaining Stock</span>
                      <span className="font-bold text-sm">
                        {Math.max(0, currentSelectedItem.currentQuantity - requestedQty)}{' '}
                        {currentSelectedItem.unit}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Quantity Used *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.01"
                    required
                    placeholder="e.g. 5"
                    value={formData.quantityUsed}
                    onChange={(e) => setFormData({ ...formData, quantityUsed: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 ${
                      exceedsStock
                        ? 'border-red-400 focus:ring-red-400 bg-red-50/50'
                        : 'border-gray-200 focus:ring-emerald-500/30'
                    }`}
                  />
                  {currentSelectedItem && (
                    <span className="text-[11px] text-gray-400 mt-1 block">
                      Max available: {currentSelectedItem.currentQuantity} {currentSelectedItem.unit}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Usage Category *</label>
                  <select
                    value={formData.usageCategory}
                    onChange={(e) => setFormData({ ...formData, usageCategory: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  >
                    {USAGE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Usage Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.usageDate}
                    onChange={(e) => setFormData({ ...formData, usageDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Remarks / Dish Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Banquet mutton gravy, damaged pack"
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    if (onCloseNewModal) onCloseNewModal();
                  }}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={exceedsStock || requestedQty <= 0}
                  className={`px-5 py-2 rounded-xl font-semibold text-white shadow-md transition-all ${
                    exceedsStock || requestedQty <= 0
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-emerald-700 hover:bg-emerald-800 shadow-emerald-900/20'
                  }`}
                >
                  Confirm & Deduct Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockOut;
