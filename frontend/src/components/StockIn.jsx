import React, { useState } from 'react';
import {
  ArrowDownToLine,
  Plus,
  Search,
  Filter,
  FileSpreadsheet,
  Download,
  Calendar,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  Receipt,
  Truck,
  X,
  AlertCircle
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel, exportToCSV } from '../utils/exportUtils';

const StockIn = ({ isOpenNewModal, onCloseNewModal }) => {
  const { items, stockInRecords, suppliers, addStockIn } = useInventory();

  const [search, setSearch] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState('ALL');
  const [showModal, setShowModal] = useState(isOpenNewModal || false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    itemId: items[0]?.itemId || '',
    quantityPurchased: '',
    purchasePrice: items[0]?.purchasePrice || 0,
    supplierName: items[0]?.supplierName || '',
    invoiceNumber: '',
    purchaseDate: new Date().toISOString().slice(0, 10),
    remarks: ''
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Selected item object for live calculation
  const currentSelectedItem = items.find((i) => i.itemId === formData.itemId) || items[0];

  const handleItemSelect = (e) => {
    const it = items.find((i) => i.itemId === e.target.value);
    if (it) {
      setFormData({
        ...formData,
        itemId: it.itemId,
        purchasePrice: it.purchasePrice || 0,
        supplierName: it.supplierName || ''
      });
    }
  };

  const handlePurchaseSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const targetItemId = currentSelectedItem?.itemId || formData.itemId;
    if (!targetItemId) {
      setErrorMessage('Please add at least one item in Inventory before recording Stock In.');
      return;
    }

    if (!formData.quantityPurchased || Number(formData.quantityPurchased) <= 0) {
      setErrorMessage('Please enter a valid quantity purchased greater than 0.');
      return;
    }

    const res = addStockIn({
      itemId: targetItemId,
      quantityPurchased: Number(formData.quantityPurchased),
      purchasePrice: Number(formData.purchasePrice),
      supplierName: formData.supplierName,
      invoiceNumber: formData.invoiceNumber,
      purchaseDate: formData.purchaseDate,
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
        quantityPurchased: '',
        purchasePrice: items[0]?.purchasePrice || 0,
        supplierName: items[0]?.supplierName || '',
        invoiceNumber: '',
        purchaseDate: new Date().toISOString().slice(0, 10),
        remarks: ''
      });
    }, 1500);
  };

  // Filtered Stock In history
  const filteredRecords = stockInRecords.filter((r) => {
    const matchesSearch =
      r.itemName.toLowerCase().includes(search.toLowerCase()) ||
      r.purchaseId.toLowerCase().includes(search.toLowerCase()) ||
      (r.invoiceNumber && r.invoiceNumber.toLowerCase().includes(search.toLowerCase()));
    const matchesSupplier = selectedSupplier === 'ALL' || r.supplierName === selectedSupplier;
    return matchesSearch && matchesSupplier;
  });

  // Summary Metrics
  const totalPurchasedAmount = stockInRecords.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);
  const totalPurchasedQty = stockInRecords.reduce((acc, curr) => acc + Number(curr.quantityPurchased || 0), 0);

  const handleExport = () => {
    const rows = filteredRecords.map((r) => ({
      'Purchase ID': r.purchaseId,
      'Item Name': r.itemName,
      'Qty Purchased': r.quantityPurchased,
      Unit: r.unit,
      'Price Per Unit (INR)': r.purchasePrice,
      'Total Amount (INR)': r.totalAmount,
      Supplier: r.supplierName,
      'Invoice No': r.invoiceNumber,
      'Purchase Date': r.purchaseDate,
      Remarks: r.remarks
    }));
    exportToExcel(`StockIn_Purchases_${new Date().toISOString().slice(0, 10)}`, rows, 'Stock In Log');
  };

  return (
    <div className="space-y-6">
      {/* Top Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Total Purchase Spend
          </span>
          <div className="text-2xl font-black text-gray-900 mt-2">
            ₹{totalPurchasedAmount.toLocaleString()}
          </div>
          <div className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <CheckCircle2 size={12} /> {stockInRecords.length} recorded purchases
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Total Units Added
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-2">
            {totalPurchasedQty.toLocaleString()}
          </div>
          <div className="text-xs text-gray-500 font-medium mt-1">Across all ingredients & supplies</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Quick Action
            </span>
            <div className="text-xs text-gray-500 mt-1">Record supplier delivery & restock</div>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="mt-2 w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-all shadow-md flex items-center justify-center gap-1.5"
          >
            <Plus size={16} /> New Stock Purchase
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
            placeholder="Search by Item, Purchase ID, Invoice..."
            className="w-full bg-[#F8FAF9] text-sm text-gray-800 pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedSupplier}
            onChange={(e) => setSelectedSupplier(e.target.value)}
            className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="ALL">All Suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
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

      {/* Stock In Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Purchase ID</th>
                <th className="py-3.5 px-4">Item Name</th>
                <th className="py-3.5 px-4 text-right">Qty Purchased</th>
                <th className="py-3.5 px-4">Unit</th>
                <th className="py-3.5 px-4 text-right">Unit Price</th>
                <th className="py-3.5 px-4 text-right">Total Amount</th>
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4">Invoice No</th>
                <th className="py-3.5 px-4">Purchase Date</th>
                <th className="py-3.5 px-4 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filteredRecords.length > 0 ? (
                filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-forest-50/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-gray-700 text-[11px]">
                      {rec.purchaseId}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900 text-sm">{rec.itemName}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-emerald-700">
                      +{rec.quantityPurchased}
                    </td>
                    <td className="py-3 px-4 text-gray-500">{rec.unit}</td>
                    <td className="py-3 px-4 text-right text-gray-700">₹{rec.purchasePrice}</td>
                    <td className="py-3 px-4 text-right font-bold text-gray-900">₹{rec.totalAmount}</td>
                    <td className="py-3 px-4 text-gray-600 truncate max-w-xs">{rec.supplierName}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-gray-500">
                      {rec.invoiceNumber || '—'}
                    </td>
                    <td className="py-3 px-4 text-gray-500">{rec.purchaseDate}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setSelectedReceipt(rec)}
                        className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
                        title="View Purchase Voucher"
                      >
                        <Receipt size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-gray-400">
                    No Stock In records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW STOCK IN PURCHASE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <ArrowDownToLine size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Record Stock In Purchase</h3>
                  <p className="text-xs text-gray-400">
                    Restock items & automatically update restaurant inventory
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
                <AlertCircle size={14} /> {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="mt-3 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-xs flex items-center gap-2">
                <CheckCircle2 size={14} /> {successMessage}
              </div>
            )}

            <form onSubmit={handlePurchaseSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Item to Restock *</label>
                <select
                  value={formData.itemId}
                  onChange={handleItemSelect}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm font-semibold"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.itemId}>
                      {it.name} (Current Stock: {it.currentQuantity} {it.unit} - {it.status})
                    </option>
                  ))}
                </select>
              </div>

              {/* Automatic Stock Calculation Live Preview Banner with Item Image */}
              {currentSelectedItem && (
                <div className="p-3.5 rounded-xl bg-forest-50/70 border border-forest-200/80 text-xs">
                  <div className="flex items-center space-x-3 mb-2.5 pb-2.5 border-b border-forest-200/60">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-forest-200 flex-shrink-0 shadow-sm">
                      {currentSelectedItem.image ? (
                        <img
                          src={currentSelectedItem.image}
                          alt={currentSelectedItem.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-forest-800 font-bold">
                          {currentSelectedItem.name[0]}
                        </div>
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-forest-900 text-sm block">
                        {currentSelectedItem.name}
                      </span>
                      <span className="text-[11px] text-emerald-700 font-medium">
                        Category: {currentSelectedItem.categoryName} • Unit: {currentSelectedItem.unit}
                      </span>
                    </div>
                  </div>

                  <div className="font-bold text-forest-900 mb-1 flex items-center justify-between">
                    <span>Stock Calculation Preview:</span>
                    <span className="text-[11px] text-emerald-700 font-mono">
                      Current = Opening + In - Out
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center mt-2">
                    <div className="bg-white p-2 rounded-lg border border-forest-100">
                      <span className="text-[10px] text-gray-400 block">Previous Stock</span>
                      <span className="font-bold text-gray-800 text-sm">
                        {currentSelectedItem.currentQuantity} {currentSelectedItem.unit}
                      </span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-forest-100">
                      <span className="text-[10px] text-emerald-700 block">+ Purchased</span>
                      <span className="font-bold text-emerald-700 text-sm">
                        +{Number(formData.quantityPurchased) || 0} {currentSelectedItem.unit}
                      </span>
                    </div>
                    <div className="bg-emerald-600 text-white p-2 rounded-lg shadow-sm">
                      <span className="text-[10px] text-emerald-100 block">= Updated Stock</span>
                      <span className="font-bold text-white text-sm">
                        {currentSelectedItem.currentQuantity + (Number(formData.quantityPurchased) || 0)}{' '}
                        {currentSelectedItem.unit}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Quantity Purchased *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.01"
                    required
                    placeholder="e.g. 20"
                    value={formData.quantityPurchased}
                    onChange={(e) => setFormData({ ...formData, quantityPurchased: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Purchase Price / Unit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm"
                  />
                </div>
              </div>

              {/* Total Amount Auto-calculation Display */}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                <span className="text-gray-600 font-semibold">Total Purchase Amount:</span>
                <span className="text-base font-extrabold text-emerald-800">
                  ₹{(Number(formData.quantityPurchased || 0) * Number(formData.purchasePrice || 0)).toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Supplier Name</label>
                  <select
                    value={formData.supplierName}
                    onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Invoice / Bill Number</label>
                  <input
                    type="text"
                    placeholder="e.g. INV-9842"
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Purchase Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Remarks</label>
                  <input
                    type="text"
                    placeholder="Batch, quality, delivery notes"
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
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md shadow-emerald-900/20"
                >
                  Save & Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VOUCHER / RECEIPT DETAILS MODAL */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Receipt className="text-emerald-700" size={20} />
                <h3 className="font-bold text-gray-900 text-base">Purchase Voucher</h3>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 bg-forest-50/50 p-4 rounded-xl border border-forest-100 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Purchase ID:</span>
                <span className="font-mono font-bold text-gray-900">{selectedReceipt.purchaseId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Invoice Number:</span>
                <span className="font-mono font-bold text-gray-800">{selectedReceipt.invoiceNumber || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Item:</span>
                <span className="font-bold text-gray-900">{selectedReceipt.itemName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Quantity Added:</span>
                <span className="font-bold text-emerald-800">
                  {selectedReceipt.quantityPurchased} {selectedReceipt.unit}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Price Per Unit:</span>
                <span className="font-bold text-gray-800">₹{selectedReceipt.purchasePrice}</span>
              </div>
              <div className="flex justify-between border-t border-forest-200 pt-2 text-sm">
                <span className="font-bold text-gray-800">Total Billed:</span>
                <span className="font-black text-emerald-900">₹{selectedReceipt.totalAmount}</span>
              </div>
            </div>

            <div className="mt-4 text-xs text-gray-500 space-y-1">
              <div><span className="font-semibold text-gray-700">Supplier:</span> {selectedReceipt.supplierName}</div>
              <div><span className="font-semibold text-gray-700">Date:</span> {selectedReceipt.purchaseDate}</div>
              {selectedReceipt.remarks && (
                <div><span className="font-semibold text-gray-700">Remarks:</span> {selectedReceipt.remarks}</div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockIn;
