import React from 'react';
import {
  LayoutDashboard,
  Boxes,
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertTriangle,
  Truck,
  BarChart3,
  CalendarClock,
  Settings as SettingsIcon,
  ChevronLeft,
  ChevronRight,
  Camera,
  TrendingUp,
  CalendarCheck,
  X
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import GreenParkLogo from './GreenParkLogo';

const Sidebar = ({ activeTab, setActiveTab, isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen }) => {
  const { stats, settings } = useInventory();
  const alertCount = (stats.lowStockCount || 0) + (stats.outOfStockCount || 0);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'stock-in', label: 'Stock In', icon: ArrowDownToLine },
    { id: 'stock-out', label: 'Stock Out', icon: ArrowUpFromLine },
    { id: 'bill-scanner', label: 'Bill Scanner', icon: Camera },
    { id: 'stock-prices', label: 'Stock Prices', icon: TrendingUp },
    {
      id: 'low-stock',
      label: 'Low Stock Alerts',
      icon: AlertTriangle,
      badge: alertCount > 0 ? alertCount : null,
      badgeColor: stats.outOfStockCount > 0 ? 'bg-red-500' : 'bg-amber-500',
    },
    { id: 'suppliers', label: 'Suppliers', icon: Truck },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'expiry', label: 'Expiry Management', icon: CalendarClock },
    { id: 'attendance', label: 'Staff Attendance', icon: CalendarCheck },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const handleNavClick = (id) => {
    setActiveTab(id);
    if (setIsMobileOpen) {
      setIsMobileOpen(false);
    }
  };

  return (
    <>
      {/* Mobile / Tablet Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-screen bg-gradient-to-b from-[#ECFDF5] via-[#E4FAEE] to-[#D6F6E2] text-[#14532D] border-r border-emerald-200/90 z-50 transition-all duration-300 flex flex-col justify-between shadow-xl shadow-emerald-900/5 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 w-72 max-w-[85vw] ${isCollapsed ? 'lg:w-20' : 'lg:w-64'}`}
      >
        {/* Top Branding */}
        <div className="flex flex-col flex-1 min-h-0">
          <div
            className="h-16 sm:h-20 flex items-center justify-between px-3.5 border-b border-emerald-200/80 bg-white/80 backdrop-blur-md flex-shrink-0"
          >
            {/* Logo + Name */}
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <GreenParkLogo size="md" showText={false} collapsed={false} />
              {(!isCollapsed || isMobileOpen) && (
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="font-extrabold text-[13px] leading-snug tracking-tight text-[#14532D] break-words">
                    {settings.restaurantName || 'Green Park Restaurant'}
                  </span>
                  <span className="text-[10px] font-semibold text-[#1E824C] flex items-center gap-1 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0"></span>
                    Smart Store System
                  </span>
                </div>
              )}
            </div>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden lg:flex p-1.5 rounded-lg hover:bg-emerald-100 text-[#1E824C] transition-colors flex-shrink-0 ml-1"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>

            {/* Mobile Close Button */}
            <button
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-emerald-100 text-[#1E824C] transition-colors flex-shrink-0 ml-1"
              aria-label="Close navigation menu"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation List */}
          <nav className="p-3 space-y-1.5 mt-1 overflow-y-auto flex-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const showLabel = !isCollapsed || isMobileOpen;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  title={item.label}
                  className={`w-full flex items-center px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 group relative ${
                    isActive
                      ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md shadow-emerald-600/25 border border-emerald-400/30'
                      : 'text-[#14532D]/80 hover:bg-white/85 hover:text-[#1E824C] hover:shadow-sm'
                  } ${!showLabel ? 'justify-center' : 'justify-between'}`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <Icon
                      className={`w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110 ${
                        isActive ? 'text-white' : 'text-[#1E824C]'
                      }`}
                    />
                    {showLabel && <span className="truncate">{item.label}</span>}
                  </div>

                  {showLabel && item.badge && (
                    <span
                      className={`${item.badgeColor} text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow-sm animate-pulse flex-shrink-0`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {/* Collapsed Badge Dot */}
                  {!showLabel && item.badge && (
                    <span
                      className={`absolute top-2 right-2 w-2.5 h-2.5 ${item.badgeColor} rounded-full ring-2 ring-emerald-50 animate-ping`}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
