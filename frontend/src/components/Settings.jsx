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
  ShieldCheck,
  Lock,
  KeyRound,
  AlertTriangle
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import {
  getSecurityConfig,
  saveSecurityConfig,
  hashPin,
  getSecurityLogs,
  logSecurityEvent
} from './SecurityLock';

const Settings = ({ onLockApp }) => {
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

  // Security & PIN Lock state
  const [securityCfg, setSecurityCfg] = useState(() => getSecurityConfig());
  const [securityLogs, setSecurityLogs] = useState(() => getSecurityLogs());
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const handleTogglePinLock = () => {
    const next = saveSecurityConfig({ ...securityCfg, pinEnabled: !securityCfg.pinEnabled });
    setSecurityCfg(next);
    logSecurityEvent(next.pinEnabled ? 'PIN Lock enabled' : 'PIN Lock disabled', 'info');
    setSecurityLogs(getSecurityLogs());
    setSuccessMsg(next.pinEnabled ? 'PIN Lock enabled!' : 'PIN Lock disabled.');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleAutoLockChange = (mins) => {
    const next = saveSecurityConfig({ ...securityCfg, autoLockMinutes: Number(mins) });
    setSecurityCfg(next);
    logSecurityEvent(`Auto-lock timer set to ${mins === '0' ? 'Off' : `${mins} mins`}`, 'info');
    setSecurityLogs(getSecurityLogs());
  };

  const handleChangePin = (e) => {
    e.preventDefault();
    setPinError('');
    if (hashPin(currentPinInput) !== securityCfg.pinHash) {
      setPinError('Current PIN is incorrect.');
      return;
    }
    if (!/^\d{4,6}$/.test(newPinInput)) {
      setPinError('New PIN must be 4 to 6 digits (numbers only).');
      return;
    }
    const next = saveSecurityConfig({
      ...securityCfg,
      pinHash: hashPin(newPinInput),
      isDefaultPin: false,
      pinEnabled: true
    });
    setSecurityCfg(next);
    setCurrentPinInput('');
    setNewPinInput('');
    logSecurityEvent('Security PIN updated', 'success');
    setSecurityLogs(getSecurityLogs());
    setSuccessMsg('Security PIN changed successfully!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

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

      {/* Security & Frontend PIN Lock */}
      <div className="bg-white rounded-2xl p-6 border border-emerald-200/80 shadow-premium space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#1E824C] flex items-center justify-center font-bold">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base">Security & PIN Access Lock</h3>
              <p className="text-xs text-gray-400">Protect store inventory & staff attendance with a frontend PIN screen</p>
            </div>
          </div>

          {onLockApp && (
            <button
              type="button"
              onClick={onLockApp}
              className="px-4 py-2 rounded-xl bg-[#1E824C] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Lock size={14} />
              <span>Lock Screen Now</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* PIN Lock Toggle & Idle Timer */}
          <div className="space-y-3 bg-[#F8FAF9] p-4 rounded-2xl border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-bold text-gray-800 block">Require PIN on Startup</span>
                <span className="text-[11px] text-gray-500">
                  {securityCfg.isDefaultPin ? 'Currently using default PIN (1234)' : 'Custom PIN active'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleTogglePinLock}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  securityCfg.pinEnabled
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-gray-200 text-gray-600 border-gray-300'
                }`}
              >
                {securityCfg.pinEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            <div className="pt-2 border-t border-gray-200/70 flex items-center justify-between gap-2">
              <div>
                <span className="font-bold text-gray-800 block">Auto-Lock Idle Timer</span>
                <span className="text-[11px] text-gray-500">Automatically lock when away</span>
              </div>
              <select
                value={securityCfg.autoLockMinutes}
                onChange={(e) => handleAutoLockChange(e.target.value)}
                className="bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-700 focus:outline-none"
              >
                <option value={0}>Off</option>
                <option value={5}>5 mins</option>
                <option value={15}>15 mins</option>
                <option value={30}>30 mins</option>
              </select>
            </div>
          </div>

          {/* Change Security PIN */}
          <form onSubmit={handleChangePin} className="space-y-3 bg-[#F8FAF9] p-4 rounded-2xl border border-gray-100">
            <div className="font-bold text-gray-800 flex items-center gap-1.5">
              <KeyRound size={14} className="text-[#1E824C]" />
              <span>Change Security PIN</span>
            </div>

            {pinError && (
              <div className="text-[11px] font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1">
                <AlertTriangle size={12} /> {pinError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="Current PIN"
                value={currentPinInput}
                onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, ''))}
                className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                required
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="New PIN (4-6 digits)"
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm transition-colors"
            >
              Update Security PIN
            </button>
          </form>
        </div>

        {/* Recent Security Activity */}
        {securityLogs.length > 0 && (
          <div className="pt-2 border-t border-gray-100">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
              Recent Security Activity
            </span>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {securityLogs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between text-[11px] bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100"
                >
                  <span className="font-semibold text-gray-700">{log.action}</span>
                  <span className="text-gray-400 font-mono">{log.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}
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
