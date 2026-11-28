import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Building,
  Bell,
  Scale,
  Tag,
  CheckCircle2,
  Sliders,
  Plus,
  Trash2,
  Save,
  UtensilsCrossed,
  ShieldCheck
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

const Settings = () => {
  const {
    settings,
    updateSettings,
    categories,
    addCategory,
    removeCategory,
    units,
    items,
    updateItem,
    clearAllData
  } = useInventory();

  const [confirmClear, setConfirmClear] = useState(false);

  const [formState, setFormState] = useState({
    restaurantName: settings.restaurantName || 'Green Park Restaurant',
    defaultMinStock: settings.defaultMinStock || 5,
    currencySymbol: settings.currencySymbol || '₹',
    contactPhone: settings.contactPhone || '+91 98765 43210',
    contactEmail: settings.contactEmail || 'store@greenparkrestaurant.com',
    address: settings.address || '124 Green Park Avenue, Main Boulevard, Chennai, Tamil Nadu - 600028',
    enableDashboardAlerts: settings.enableDashboardAlerts ?? true,
    enableEmailAlerts: settings.enableEmailAlerts ?? false
  });

  const [newCatName, setNewCatName] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleGeneralSubmit = (e) => {
    e.preventDefault();
    updateSettings(formState);
    setSuccessMsg('Settings updated successfully!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory(newCatName.trim());
    setNewCatName('');
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Success Notification */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-green-50 border border-green-200 text-green-800 text-xs font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {/* Restaurant Profile & Branding */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-premium">
        <div className="flex items-center space-x-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-forest-50 text-emerald-800 flex items-center justify-center font-bold">
            <Building size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-base">Restaurant Branding & Identity</h3>
            <p className="text-xs text-gray-400">Manage brand name, contact and official store information</p>
          </div>
        </div>

        <form onSubmit={handleGeneralSubmit} className="space-y-4 mt-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Restaurant Name *</label>
              <input
                type="text"
                required
                value={formState.restaurantName}
                onChange={(e) => setFormState({ ...formState, restaurantName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Currency Symbol</label>
              <input
                type="text"
                value={formState.currencySymbol}
                onChange={(e) => setFormState({ ...formState, currencySymbol: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={formState.contactPhone}
                onChange={(e) => setFormState({ ...formState, contactPhone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Store Email</label>
              <input
                type="email"
                value={formState.contactEmail}
                onChange={(e) => setFormState({ ...formState, contactEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Restaurant Address</label>
            <input
              type="text"
              value={formState.address}
              onChange={(e) => setFormState({ ...formState, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs"
            />
          </div>

          {/* Stock Alert Defaults */}
          <div className="pt-4 border-t border-gray-100">
            <h4 className="font-bold text-gray-900 text-xs uppercase tracking-wider mb-3">
              Stock Alert Thresholds
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Default Minimum Stock Level (Units)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formState.defaultMinStock}
                  onChange={(e) =>
                    setFormState({ ...formState, defaultMinStock: parseFloat(e.target.value) || 5 })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-800"
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  Default threshold is 5 units per prompt requirement. Items at or below this level trigger alerts.
                </span>
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="pt-4 border-t border-gray-100">
            <h4 className="font-bold text-gray-900 text-xs uppercase tracking-wider mb-3">
              Notification Preferences
            </h4>
            <div className="space-y-3">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.enableDashboardAlerts}
                  onChange={(e) =>
                    setFormState({ ...formState, enableDashboardAlerts: e.target.checked })
                  }
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="text-gray-700 font-medium">
                  Enable Dashboard Alert Banners & Sidebar Badges for Low Stock
                </span>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.enableEmailAlerts}
                  onChange={(e) =>
                    setFormState({ ...formState, enableEmailAlerts: e.target.checked })
                  }
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="text-gray-700 font-medium">
                  Send Instant Restock Email Summaries to Store Manager
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-md shadow-emerald-900/20 flex items-center gap-1.5"
            >
              <Save size={15} /> Save Changes
            </button>
          </div>
        </form>
      </div>

      {/* Category Management */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-premium">
        <div className="flex items-center space-x-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-forest-50 text-emerald-800 flex items-center justify-center font-bold">
            <Tag size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-base">Inventory Categories</h3>
            <p className="text-xs text-gray-400">Manage standard food categories and supply groups</p>
          </div>
        </div>

        <form onSubmit={handleAddCategory} className="flex gap-2 mt-4">
          <input
            type="text"
            placeholder="New Category Name (e.g. Desserts & Sweets)"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1 shadow-sm"
          >
            <Plus size={15} /> Add
          </button>
        </form>

        <div className="flex flex-wrap gap-2 mt-4">
          {categories.map((c) => (
            <div
              key={c}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs font-medium text-gray-700"
            >
              <span>{c}</span>
              <button
                onClick={() => removeCategory(c)}
                className="text-gray-400 hover:text-red-600 ml-1"
                title="Remove category"
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Measurement Units Reference */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-premium">
        <div className="flex items-center space-x-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-forest-50 text-emerald-800 flex items-center justify-center font-bold">
            <Scale size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-base">Units of Measurement</h3>
            <p className="text-xs text-gray-400">Standard culinary measurement units active in system</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {units.map((u) => (
            <span
              key={u}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold"
            >
              {u}
            </span>
          ))}
        </div>
      </div>

      {/* Data Management / Reset All Data */}
      <div className="bg-white rounded-2xl p-6 border border-red-200/80 shadow-premium">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Trash2 size={18} className="text-red-600" />
              Data Management & Fresh Start
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Clear all inventory items, suppliers, stock logs, bills, and attendance data from this browser to start fresh.
            </p>
          </div>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-colors flex-shrink-0"
            >
              Clear All Data
            </button>
          ) : (
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-2 rounded-xl text-gray-600 hover:bg-gray-100 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllData();
                  setConfirmClear(false);
                  setSuccessMsg('All data cleared! You can now enter fresh data.');
                  setTimeout(() => setSuccessMsg(''), 3500);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm"
              >
                Confirm Clear Everything
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
