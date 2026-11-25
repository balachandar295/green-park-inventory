import React, { useState } from 'react';
import {
  CalendarClock,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Trash2,
  UtensilsCrossed,
  Filter,
  ArrowRight,
  FileSpreadsheet
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel } from '../utils/exportUtils';

const ExpiryManagement = ({ onOpenStockOut }) => {
  const { items, recordStockOut } = useInventory();
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'EXPIRED' | 'EXPIRING_SOON' | 'FRESH'

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Compute expiry metadata for all items with an expiryDate
  const trackedItems = items
    .filter((i) => Boolean(i.expiryDate))
    .map((item) => {
      const exp = new Date(item.expiryDate);
      exp.setHours(0, 0, 0, 0);
      const diffTime = exp.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let expiryStatus = 'Fresh / Safe';
      let badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-200';

      if (diffDays < 0) {
        expiryStatus = 'Expired';
        badgeClass = 'bg-red-100 text-red-800 border-red-300 animate-pulse';
      } else if (diffDays <= 7) {
        expiryStatus = 'Expiring Soon';
        badgeClass = 'bg-amber-100 text-amber-800 border-amber-300';
      }

      return {
        ...item,
        diffDays,
        expiryStatus,
        badgeClass
      };
    });

  const expiredItems = trackedItems.filter((i) => i.diffDays < 0);
  const expiringSoonItems = trackedItems.filter((i) => i.diffDays >= 0 && i.diffDays <= 7);
  const freshItems = trackedItems.filter((i) => i.diffDays > 7);

  const displayedItems = trackedItems.filter((item) => {
    if (filterStatus === 'EXPIRED') return item.diffDays < 0;
    if (filterStatus === 'EXPIRING_SOON') return item.diffDays >= 0 && item.diffDays <= 7;
    if (filterStatus === 'FRESH') return item.diffDays > 7;
    return true;
  });

  // Action: Mark Expired Item as Discarded / Wastage
  const handleDisposeExpired = (item) => {
    if (item.currentQuantity <= 0) return;
    recordStockOut({
      itemId: item.itemId,
      quantityUsed: item.currentQuantity,
      usageCategory: 'Damaged Items',
      remarks: `Disposed due to expiry on ${item.expiryDate}`
    });
  };

  const handleExport = () => {
    const rows = displayedItems.map((i) => ({
      'Item ID': i.itemId,
      'Item Name': i.name,
      Category: i.categoryName,
      'Current Stock': i.currentQuantity,
      Unit: i.unit,
      'Expiry Date': i.expiryDate,
      'Days Remaining': i.diffDays < 0 ? `Expired ${Math.abs(i.diffDays)} days ago` : `${i.diffDays} days left`,
      Status: i.expiryStatus,
      Supplier: i.supplierName || 'N/A'
    }));
    exportToExcel(`Expiry_Tracking_${new Date().toISOString().slice(0, 10)}`, rows, 'Expiry Tracking');
  };

  return (
    <div className="space-y-6">
      {/* Top Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Expired Items Card */}
        <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-red-700 font-bold text-xs uppercase tracking-wider">
              <XCircle size={15} /> Expired Items
            </div>
            <div className="text-3xl font-black text-red-700 mt-1">{expiredItems.length}</div>
            <div className="text-xs text-red-600 mt-0.5">Do NOT use in kitchen! Dispose safely.</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center font-bold">
            <XCircle size={26} />
          </div>
        </div>

        {/* Expiring Within 7 Days Card */}
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-amber-700 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle size={15} /> Expiring Within 7 Days
            </div>
            <div className="text-3xl font-black text-amber-700 mt-1">{expiringSoonItems.length}</div>
            <div className="text-xs text-amber-600 mt-0.5">Priority consumption recommended</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
            <CalendarClock size={26} />
          </div>
        </div>

        {/* Fresh / Safe Items Card */}
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 size={15} /> Fresh / Safe Ingredients
            </div>
            <div className="text-3xl font-black text-emerald-800 mt-1">{freshItems.length}</div>
            <div className="text-xs text-emerald-700 mt-0.5">More than 7 days shelf life</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <CheckCircle2 size={26} />
          </div>
        </div>
      </div>

      {/* Prominent Expired Warning Banner */}
      {expiredItems.length > 0 && (
        <div className="p-4 bg-red-600 text-white rounded-2xl shadow-md flex items-center justify-between">
          <div className="flex items-center gap-3">
            <XCircle size={24} className="animate-bounce" />
            <div>
              <h4 className="font-bold text-sm">Critical Quality Warning!</h4>
              <p className="text-xs opacity-90">
                {expiredItems.length} ingredient(s) have passed their expiration date. Discard immediately to protect food safety standards.
              </p>
            </div>
          </div>
          <button
            onClick={() => setFilterStatus('EXPIRED')}
            className="px-3.5 py-1.5 rounded-xl bg-white text-red-700 font-bold text-xs hover:bg-gray-100 transition-colors shadow-sm"
          >
            Filter Expired
          </button>
        </div>
      )}

      {/* Main Expiry Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1 rounded-xl text-xs font-semibold w-full sm:w-auto">
            <button
              onClick={() => setFilterStatus('ALL')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterStatus === 'ALL'
                  ? 'bg-white text-gray-900 font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All Tracked ({trackedItems.length})
            </button>
            <button
              onClick={() => setFilterStatus('EXPIRED')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterStatus === 'EXPIRED'
                  ? 'bg-red-600 text-white font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Expired ({expiredItems.length})
            </button>
            <button
              onClick={() => setFilterStatus('EXPIRING_SOON')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterStatus === 'EXPIRING_SOON'
                  ? 'bg-amber-600 text-white font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Expiring Soon ({expiringSoonItems.length})
            </button>
            <button
              onClick={() => setFilterStatus('FRESH')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterStatus === 'FRESH'
                  ? 'bg-emerald-700 text-white font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Fresh ({freshItems.length})
            </button>
          </div>

          <button
            onClick={handleExport}
            className="p-2 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet size={15} />
            <span>Export Expiry Sheet</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Item Name & ID</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Available Stock</th>
                <th className="py-3.5 px-4">Expiry Date</th>
                <th className="py-3.5 px-4">Countdown</th>
                <th className="py-3.5 px-4">Expiry Status</th>
                <th className="py-3.5 px-4 text-center">Safety Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {displayedItems.length > 0 ? (
                displayedItems.map((item) => (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      item.diffDays < 0 ? 'bg-red-50/40 hover:bg-red-50/70' : 'hover:bg-forest-50/40'
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div
                        className={`font-bold text-sm ${
                          item.diffDays < 0 ? 'text-red-700 font-extrabold' : 'text-gray-900'
                        }`}
                      >
                        {item.name}
                      </div>
                      <div className="text-[11px] font-mono text-gray-400">{item.itemId}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[11px]">
                        {item.categoryName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-bold text-gray-800 text-sm">
                        {item.currentQuantity} {item.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-700">
                      {item.expiryDate}
                    </td>
                    <td className="py-3.5 px-4">
                      {item.diffDays < 0 ? (
                        <span className="text-red-600 font-extrabold">
                          Expired {Math.abs(item.diffDays)} day(s) ago
                        </span>
                      ) : item.diffDays === 0 ? (
                        <span className="text-amber-600 font-extrabold animate-pulse">Expires Today!</span>
                      ) : (
                        <span
                          className={`font-semibold ${
                            item.diffDays <= 7 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {item.diffDays} days remaining
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${item.badgeClass}`}
                      >
                        {item.diffDays < 0 ? <XCircle size={11} /> : <CheckCircle2 size={11} />}
                        {item.expiryStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {item.diffDays < 0 ? (
                        item.currentQuantity > 0 ? (
                          <button
                            onClick={() => handleDisposeExpired(item)}
                            className="px-3 py-1 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm flex items-center gap-1 mx-auto"
                            title="Discard expired quantity and log damage"
                          >
                            <Trash2 size={13} /> Dispose All
                          </button>
                        ) : (
                          <span className="text-gray-400 text-xs italic">Already zero</span>
                        )
                      ) : item.diffDays <= 7 ? (
                        <button
                          onClick={onOpenStockOut}
                          className="px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm flex items-center gap-1 mx-auto"
                          title="Record immediate usage"
                        >
                          <UtensilsCrossed size={13} /> Cook Today
                        </button>
                      ) : (
                        <span className="text-emerald-700 text-xs font-semibold">Safe</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No items found for the selected expiry filter.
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

export default ExpiryManagement;
