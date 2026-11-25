import React, { useState } from 'react';
import {
  AlertTriangle,
  XCircle,
  PackagePlus,
  RefreshCw,
  CheckCircle2,
  Sliders,
  X,
  Truck,
  ArrowRight,
  TrendingUp,
  FileSpreadsheet,
  Image as ImageIcon
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel } from '../utils/exportUtils';

const LowStockAlerts = () => {
  const { items, suppliers, quickRestock, updateItem } = useInventory();

  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'OUT_OF_STOCK' | 'LOW_STOCK'
  const [selectedRestockItem, setSelectedRestockItem] = useState(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockPrice, setRestockPrice] = useState('');
  const [restockSupplier, setRestockSupplier] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Threshold modal
  const [thresholdItem, setThresholdItem] = useState(null);
  const [newThreshold, setNewThreshold] = useState('');

  // Separate low stock and out of stock items
  const outOfStockItems = items.filter((i) => i.currentQuantity <= 0);
  const lowStockItems = items.filter((i) => i.currentQuantity > 0 && i.currentQuantity <= i.minimumStockLevel);

  const displayItems =
    activeTab === 'OUT_OF_STOCK'
      ? outOfStockItems
      : activeTab === 'LOW_STOCK'
      ? lowStockItems
      : [...outOfStockItems, ...lowStockItems];

  // Open Quick Restock Modal
  const openRestock = (item) => {
    setSelectedRestockItem(item);
    const suggested = Math.max(10, item.minimumStockLevel * 2 - item.currentQuantity);
    setRestockQty(suggested);
    setRestockPrice(item.purchasePrice || 0);
    setRestockSupplier(item.supplierName || suppliers[0]?.name || '');
    setSuccessMsg('');
  };

  const handleRestockSubmit = (e) => {
    e.preventDefault();
    if (!restockQty || Number(restockQty) <= 0) return;

    const res = quickRestock(
      selectedRestockItem.itemId,
      Number(restockQty),
      restockSupplier,
      Number(restockPrice)
    );

    if (res.success) {
      setSuccessMsg(res.message);
      setTimeout(() => {
        setSelectedRestockItem(null);
        setSuccessMsg('');
      }, 1500);
    }
  };

  // Open Threshold Customization Modal
  const openThreshold = (item) => {
    setThresholdItem(item);
    setNewThreshold(item.minimumStockLevel);
  };

  const handleThresholdSubmit = (e) => {
    e.preventDefault();
    if (!newThreshold || Number(newThreshold) < 1) return;
    updateItem(thresholdItem.itemId, { minimumStockLevel: Number(newThreshold) });
    setThresholdItem(null);
  };

  const handleExport = () => {
    const rows = displayItems.map((i) => ({
      'Item ID': i.itemId,
      'Item Name': i.name,
      Category: i.categoryName,
      'Available Stock': i.currentQuantity,
      Unit: i.unit,
      'Min Level': i.minimumStockLevel,
      'Required Quantity to Restock': Math.max(0, i.minimumStockLevel * 2 - i.currentQuantity),
      Status: i.status,
      Supplier: i.supplierName || 'N/A'
    }));
    exportToExcel(`LowStock_Alerts_${new Date().toISOString().slice(0, 10)}`, rows, 'Low Stock Alerts');
  };

  return (
    <div className="space-y-6">
      {/* Alert Header Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Out of Stock Card */}
        <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-red-700 font-bold text-xs uppercase tracking-wider">
              <XCircle size={15} /> Out of Stock (Critical)
            </div>
            <div className="text-3xl font-black text-red-700 mt-1">{outOfStockItems.length}</div>
            <div className="text-xs text-red-600 mt-0.5">Quantity is 0. Operation halted!</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center font-bold">
            <XCircle size={26} />
          </div>
        </div>

        {/* Low Stock Card */}
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-amber-700 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle size={15} /> Low Stock (Warning)
            </div>
            <div className="text-3xl font-black text-amber-700 mt-1">{lowStockItems.length}</div>
            <div className="text-xs text-amber-600 mt-0.5">Available stock ≤ 5 units</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
            <AlertTriangle size={26} />
          </div>
        </div>

        {/* Optimal Status Card */}
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 size={15} /> Healthy Stock
            </div>
            <div className="text-3xl font-black text-emerald-800 mt-1">
              {items.length - (outOfStockItems.length + lowStockItems.length)}
            </div>
            <div className="text-xs text-emerald-700 mt-0.5">Stock &gt; minimum threshold</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <CheckCircle2 size={26} />
          </div>
        </div>
      </div>

      {/* Prominent Real-time Alert Messages Banner with Thumbnails */}
      {displayItems.length > 0 && (
        <div className="space-y-2">
          {outOfStockItems.map((item) => (
            <div
              key={item.id}
              className="bg-red-50 border-l-4 border-l-red-600 border border-red-200 rounded-2xl p-3.5 flex items-center justify-between shadow-sm"
            >
              <div className="flex items-center gap-3 text-xs text-red-900 font-semibold">
                {/* Image Thumbnail */}
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-red-100 flex-shrink-0 border border-red-200 shadow-sm">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-red-700">
                      <ImageIcon size={16} />
                    </div>
                  )}
                </div>
                <span>
                  <strong className="font-bold">Critical Out of Stock Alert!</strong> {item.name} has{' '}
                  <span className="font-extrabold text-red-700">0 {item.unit}</span> remaining. Kitchen
                  preparations requiring this ingredient are blocked!
                </span>
              </div>
              <button
                onClick={() => openRestock(item)}
                className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 flex-shrink-0 ml-2"
              >
                <PackagePlus size={14} /> Restock
              </button>
            </div>
          ))}

          {lowStockItems.map((item) => (
            <div
              key={item.id}
              className="bg-amber-50 border-l-4 border-l-amber-500 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between shadow-sm"
            >
              <div className="flex items-center gap-3 text-xs text-amber-900 font-semibold">
                {/* Image Thumbnail */}
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-amber-100 flex-shrink-0 border border-amber-200 shadow-sm">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-amber-700">
                      <ImageIcon size={16} />
                    </div>
                  )}
                </div>
                <span>
                  <strong className="font-bold">Low Stock Alert!</strong> {item.name} has only{' '}
                  <span className="font-extrabold text-amber-700">
                    {item.currentQuantity} {item.unit}
                  </span>{' '}
                  remaining. Please restock immediately.
                </span>
              </div>
              <button
                onClick={() => openRestock(item)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 flex-shrink-0 ml-2"
              >
                <PackagePlus size={14} /> Restock
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Table and Tab Selector */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1 bg-gray-100 p-1 rounded-xl text-xs font-semibold w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'ALL'
                  ? 'bg-white text-gray-900 font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All Alerts ({outOfStockItems.length + lowStockItems.length})
            </button>
            <button
              onClick={() => setActiveTab('OUT_OF_STOCK')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'OUT_OF_STOCK'
                  ? 'bg-red-600 text-white font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Out of Stock ({outOfStockItems.length})
            </button>
            <button
              onClick={() => setActiveTab('LOW_STOCK')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'LOW_STOCK'
                  ? 'bg-amber-600 text-white font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Low Stock ({lowStockItems.length})
            </button>
          </div>

          <button
            onClick={handleExport}
            className="p-2 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet size={15} />
            <span>Export Alerts</span>
          </button>
        </div>

        {/* Table of items needing attention */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Item</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Available Stock</th>
                <th className="py-3.5 px-4 text-right">Min Stock Level</th>
                <th className="py-3.5 px-4 text-right">Required Restock</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Assigned Supplier</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {displayItems.length > 0 ? (
                displayItems.map((item) => {
                  const reqQty = Math.max(1, item.minimumStockLevel * 2 - item.currentQuantity);
                  return (
                    <tr key={item.id} className="hover:bg-forest-50/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-forest-50 border border-gray-200/80 flex-shrink-0 shadow-sm">
                            {item.image ? (
                              <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <ImageIcon size={16} />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 text-sm">{item.name}</div>
                            <div className="text-[11px] font-mono text-gray-400">{item.itemId}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[11px]">
                          {item.categoryName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`font-black text-sm ${
                            item.currentQuantity <= 0 ? 'text-red-600' : 'text-amber-600'
                          }`}
                        >
                          {item.currentQuantity} {item.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-gray-600 font-semibold">
                        {item.minimumStockLevel} {item.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                          +{reqQty} {item.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            item.currentQuantity <= 0
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.currentQuantity <= 0 ? (
                            <>
                              <XCircle size={11} /> Out of Stock
                            </>
                          ) : (
                            <>
                              <AlertTriangle size={11} /> Low Stock
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 truncate max-w-[140px]">
                        {item.supplierName || 'Not Assigned'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => openRestock(item)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm flex items-center gap-1"
                            title="Restock now"
                          >
                            <PackagePlus size={14} /> Restock
                          </button>
                          <button
                            onClick={() => openThreshold(item)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-700 hover:bg-forest-50 transition-colors"
                            title="Customize threshold level"
                          >
                            <Sliders size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                    All inventory items are well above minimum thresholds. Zero active alerts!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* QUICK RESTOCK MODAL (WITH PRODUCT IMAGE PREVIEW) */}
      {selectedRestockItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <PackagePlus size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Quick Restock Item</h3>
                  <p className="text-xs text-gray-400">Instantly replenish and resolve alert</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedRestockItem(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            {successMsg && (
              <div className="mt-3 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-xs flex items-center gap-2">
                <CheckCircle2 size={14} /> {successMsg}
              </div>
            )}

            <form onSubmit={handleRestockSubmit} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-forest-50 rounded-xl border border-forest-100 flex items-center space-x-3">
                {selectedRestockItem.image && (
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-gray-200 flex-shrink-0">
                    <img
                      src={selectedRestockItem.image}
                      alt={selectedRestockItem.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div>
                  <div className="font-bold text-gray-900 text-sm">{selectedRestockItem.name}</div>
                  <div className="text-gray-500 mt-0.5">
                    Current: <strong className="text-red-600">{selectedRestockItem.currentQuantity} {selectedRestockItem.unit}</strong> • Min: {selectedRestockItem.minimumStockLevel} {selectedRestockItem.unit}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Quantity to Restock ({selectedRestockItem.unit}) *
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="0.01"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm font-bold text-emerald-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Unit Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={restockPrice}
                    onChange={(e) => setRestockPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Total Bill (₹)</label>
                  <div className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 font-bold text-gray-800 text-xs">
                    ₹{(Number(restockQty || 0) * Number(restockPrice || 0)).toLocaleString()}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Supplier</label>
                <select
                  value={restockSupplier}
                  onChange={(e) => setRestockSupplier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSelectedRestockItem(null)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-md shadow-emerald-900/20"
                >
                  Confirm Restock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMIZE THRESHOLD MODAL */}
      {thresholdItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="font-bold text-gray-900 text-base">Customize Minimum Threshold</h3>
            <p className="text-xs text-gray-500 mt-1">
              Adjust minimum stock trigger level for <span className="font-bold">{thresholdItem.name}</span>
            </p>

            <form onSubmit={handleThresholdSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Alert Trigger Level ({thresholdItem.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm font-bold"
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  Alert will trigger when available stock is ≤ this number.
                </span>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setThresholdItem(null)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                >
                  Save Threshold
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LowStockAlerts;
