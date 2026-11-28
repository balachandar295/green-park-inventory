import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  Bell,
  Calendar,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  X,
  ExternalLink,
  Menu,
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  Clock,
  Lock
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

const Header = ({ activeTab, setActiveTab, onOpenMobileMenu, onOpenStockIn, onOpenStockOut, onLockApp }) => {
  const {
    items,
    notifications,
    markNotificationRead,
    clearAllNotifications,
    attendanceRecords,
    stockInRecords,
    stockOutRecords,
    selectedCalendarDate,
    setSelectedCalendarDate
  } = useInventory();

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Calendar view month/year state
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const calendarRef = useRef(null);

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchResults(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (calendarRef.current && !calendarRef.current.contains(e.target)) {
        setShowCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredItems = searchQuery.trim()
    ? items.filter(
        (i) =>
          i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          i.itemId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          i.categoryName.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5)
    : [];

  const unreadNotifs = notifications.filter((n) => !n.isRead);

  const getPageTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Store Dashboard & Overview';
      case 'inventory':
        return 'Restaurant Inventory Catalog';
      case 'stock-in':
        return 'Stock In & Purchases';
      case 'stock-out':
        return 'Stock Out & Usage';
      case 'low-stock':
        return 'Low Stock & Critical Alerts';
      case 'suppliers':
        return 'Supplier Directory';
      case 'reports':
        return 'Reports & Analytics';
      case 'expiry':
        return 'Expiry Date Tracking';
      case 'settings':
        return 'System & Restaurant Settings';
      case 'bill-scanner':
        return 'Camera Bill Scanner & Auto Stock Update';
      case 'stock-prices':
        return 'Stock Price Tracker (Day / Weekly / Monthly)';
      case 'attendance':
        return 'Staff Attendance & Work Hours';
      default:
        return 'Green Park Restaurant';
    }
  };

  // ---------------- FULL MONTH CALENDAR HELPERS ----------------
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const pad2 = (n) => String(n).padStart(2, '0');
  const todayStr = `${currentTime.getFullYear()}-${pad2(currentTime.getMonth() + 1)}-${pad2(currentTime.getDate())}`;

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(calendarYear, calendarMonth, 0).getDate();

    const cells = [];

    // Leading days from previous month
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const prevMonth = calendarMonth === 0 ? 11 : calendarMonth - 1;
      const prevYear = calendarMonth === 0 ? calendarYear - 1 : calendarYear;
      cells.push({
        day: dayNum,
        dateStr: `${prevYear}-${pad2(prevMonth + 1)}-${pad2(dayNum)}`,
        isCurrentMonth: false
      });
    }

    // Days in current month
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        dateStr: `${calendarYear}-${pad2(calendarMonth + 1)}-${pad2(d)}`,
        isCurrentMonth: true
      });
    }

    // Trailing days to complete 42 cells (6 weeks) or 35 cells
    const totalCells = cells.length > 35 ? 42 : 35;
    let nextDay = 1;
    while (cells.length < totalCells) {
      const nextMonth = calendarMonth === 11 ? 0 : calendarMonth + 1;
      const nextYear = calendarMonth === 11 ? calendarYear + 1 : calendarYear;
      cells.push({
        day: nextDay,
        dateStr: `${nextYear}-${pad2(nextMonth + 1)}-${pad2(nextDay)}`,
        isCurrentMonth: false
      });
      nextDay++;
    }

    return cells;
  }, [calendarMonth, calendarYear]);

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear((y) => y - 1);
    } else {
      setCalendarMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear((y) => y + 1);
    } else {
      setCalendarMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setCalendarMonth(now.getMonth());
    setCalendarYear(now.getFullYear());
    setSelectedCalendarDate(todayStr);
  };

  // Precompute activity sets for calendar dots
  const attendanceDateSet = useMemo(() => {
    const map = {};
    attendanceRecords.forEach((r) => {
      if (!map[r.date]) map[r.date] = { present: 0, absent: 0, total: 0 };
      map[r.date].total += 1;
      if (r.status === 'Present' || r.status === 'Late') map[r.date].present += 1;
      if (r.status === 'Absent') map[r.date].absent += 1;
    });
    return map;
  }, [attendanceRecords]);

  const stockActivityDateSet = useMemo(() => {
    const map = {};
    stockInRecords.forEach((r) => {
      if (!map[r.purchaseDate]) map[r.purchaseDate] = { inCount: 0, outCount: 0 };
      map[r.purchaseDate].inCount += 1;
    });
    stockOutRecords.forEach((r) => {
      if (!map[r.usageDate]) map[r.usageDate] = { inCount: 0, outCount: 0 };
      map[r.usageDate].outCount += 1;
    });
    return map;
  }, [stockInRecords, stockOutRecords]);

  const selectedDateAtt = attendanceDateSet[selectedCalendarDate];
  const selectedDateStock = stockActivityDateSet[selectedCalendarDate];

  return (
    <header className="bg-white/85 backdrop-blur-md border-b border-emerald-200/80 sticky top-0 z-30 shadow-sm">
      <div className="h-16 sm:h-20 px-3 sm:px-6 flex items-center justify-between gap-2">
        {/* Left: Mobile Menu Button & Page Title */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1 md:flex-initial">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-xl text-[#1E824C] hover:bg-emerald-50 transition-colors flex-shrink-0"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-lg lg:text-xl font-bold text-[#14532D] tracking-tight truncate">
              {getPageTitle()}
            </h1>
            <p className="text-[11px] text-[#1E824C]/80 font-medium flex items-center gap-1.5 mt-0.5 truncate">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block flex-shrink-0"></span>
              <span className="truncate">Green Park Restaurant Store System</span>
            </p>
          </div>
        </div>

        {/* Center: Global Search Bar (Desktop & Tablet) */}
        <div className="relative w-64 lg:w-80 max-w-md hidden md:block" ref={searchRef}>
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchResults(true);
              }}
              onFocus={() => setShowSearchResults(true)}
              placeholder="Quick search items, ID, category..."
              className="w-full bg-[#F2FBF5] text-sm text-gray-800 pl-10 pr-8 py-2 rounded-xl border border-emerald-200/80 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all placeholder:text-emerald-700/40"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Search Results Dropdown */}
          {showSearchResults && searchQuery.trim() && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 p-2 z-50">
              <div className="text-[11px] font-semibold text-gray-400 px-3 py-1 uppercase tracking-wider">
                Matching Inventory ({filteredItems.length})
              </div>
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setActiveTab('inventory');
                      setShowSearchResults(false);
                    }}
                    className="px-3 py-2 hover:bg-forest-50/70 rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-forest-100 flex-shrink-0">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs font-bold text-forest-800">
                            {item.name[0]}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-gray-800 truncate">{item.name}</div>
                        <div className="text-xs text-gray-400 truncate">
                          {item.itemId} • {item.categoryName}
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <div className="text-sm font-bold text-gray-900">
                        {item.currentQuantity} {item.unit}
                      </div>
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          item.status === 'Available'
                            ? 'bg-green-100 text-green-700'
                            : item.status === 'Low Stock'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-3 text-center text-xs text-gray-500">No items found</div>
              )}
            </div>
          )}
        </div>

        {/* Right: Quick Actions, Alerts Bell & Clickable Date/Calendar */}
        <div className="flex items-center space-x-1.5 sm:space-x-2.5 flex-shrink-0">
          {/* Mobile Search Button */}
          <button
            onClick={() => setShowMobileSearch(!showMobileSearch)}
            className="md:hidden p-2 rounded-xl text-gray-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
            title="Search Inventory"
          >
            <Search size={19} />
          </button>

          {/* Quick Stock In / Stock Out Buttons */}
          <button
            onClick={onOpenStockIn}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold transition-all shadow-sm"
            title="Stock In"
          >
            <ArrowDownToLine size={14} />
            <span className="hidden lg:inline">Stock In</span>
          </button>

          <button
            onClick={onOpenStockOut}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 text-xs font-semibold transition-all shadow-sm"
            title="Record Usage"
          >
            <ArrowUpFromLine size={14} />
            <span className="hidden lg:inline">Record Usage</span>
          </button>

          {/* Lock App Button */}
          {onLockApp && (
            <button
              onClick={onLockApp}
              className="p-2 rounded-xl text-emerald-700 hover:text-emerald-900 bg-emerald-50/80 hover:bg-emerald-100 border border-emerald-200/80 transition-colors"
              title="Lock Screen (Security PIN)"
            >
              <Lock size={17} />
            </button>
          )}

          {/* Notifications Bell */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowCalendar(false);
              }}
              className="relative p-2 rounded-xl text-gray-600 hover:text-emerald-700 hover:bg-emerald-50/60 transition-colors"
              title="Notifications & Alerts"
            >
              <Bell size={20} />
              {unreadNotifs.length > 0 && (
                <span className="absolute top-1 right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-red-600 text-[10px] font-bold text-white items-center justify-center">
                    {unreadNotifs.length}
                  </span>
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 p-3 z-50">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100 px-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-gray-900">Store Alerts</span>
                    <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                      {notifications.length} Total
                    </span>
                  </div>
                  {notifications.length > 0 && (
                    <button
                      onClick={clearAllNotifications}
                      className="text-xs text-gray-400 hover:text-red-600 transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto mt-2 space-y-2">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => markNotificationRead(notif.id)}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          notif.type === 'OUT_OF_STOCK'
                            ? 'bg-red-50/60 border-red-200 text-red-900'
                            : notif.type === 'LOW_STOCK'
                            ? 'bg-amber-50/60 border-amber-200 text-amber-900'
                            : 'bg-emerald-50/40 border-emerald-200 text-emerald-900'
                        } ${!notif.isRead ? 'shadow-sm' : 'opacity-70'}`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-1.5 font-bold">
                            <AlertTriangle
                              size={14}
                              className={
                                notif.type === 'OUT_OF_STOCK'
                                  ? 'text-red-600'
                                  : notif.type === 'LOW_STOCK'
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                              }
                            />
                            <span>{notif.title}</span>
                          </div>
                          <span className="text-[10px] text-gray-400">{notif.time?.split(' ')[1] || ''}</span>
                        </div>
                        <p className="mt-1 text-gray-600 leading-relaxed">{notif.message}</p>
                      </div>
                    ))
                  ) : (
                    <div className="py-6 text-center text-xs text-gray-400 flex flex-col items-center">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-1" />
                      All stock levels are optimal! No pending alerts.
                    </div>
                  )}
                </div>

                <div className="mt-2 pt-2 border-t border-gray-100 text-center">
                  <button
                    onClick={() => {
                      setActiveTab('low-stock');
                      setShowNotifications(false);
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center justify-center gap-1 w-full py-1"
                  >
                    View Low Stock Management Page <ExternalLink size={12} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Clickable Live Date / Time Badge -> Full Month Calendar */}
          <div className="relative" ref={calendarRef}>
            <button
              onClick={() => {
                setShowCalendar(!showCalendar);
                setShowNotifications(false);
              }}
              className={`flex items-center gap-1.5 text-xs px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border transition-all cursor-pointer ${
                showCalendar
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-md'
                  : 'bg-emerald-50/70 hover:bg-emerald-100/80 text-gray-700 border-emerald-200/80 shadow-sm'
              }`}
              title="Click to open Full Month Calendar"
            >
              <Calendar size={15} className={showCalendar ? 'text-white' : 'text-emerald-600'} />
              <span className="font-bold whitespace-nowrap">
                <span className="sm:hidden">
                  {currentTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
                <span className="hidden sm:inline">
                  {currentTime.toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  })}
                </span>
                <span className={`hidden md:inline font-medium ml-1.5 ${showCalendar ? 'text-emerald-100' : 'text-gray-500'}`}>
                  • {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </span>
            </button>

            {/* FULL MONTH CALENDAR POPUP */}
            {showCalendar && (
              <div className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[360px] bg-white rounded-3xl shadow-2xl border border-gray-200 p-4 z-50">
                {/* Calendar Header */}
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Calendar size={16} />
                    </div>
                    <div>
                      <h3 className="font-black text-gray-900 text-sm">
                        {monthNames[calendarMonth]} {calendarYear}
                      </h3>
                      <p className="text-[10px] text-gray-400 flex items-center gap-1">
                        <Clock size={10} />
                        {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={handlePrevMonth}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
                      title="Previous Month"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      onClick={handleJumpToday}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold transition-colors"
                    >
                      Today
                    </button>
                    <button
                      onClick={handleNextMonth}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
                      title="Next Month"
                    >
                      <ChevronRight size={16} />
                    </button>
                    <button
                      onClick={() => setShowCalendar(false)}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 sm:hidden"
                      aria-label="Close calendar"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 mt-3 text-center">
                  {dayHeaders.map((day) => (
                    <div key={day} className="text-[10px] font-bold text-gray-400 uppercase py-1">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Full Month Date Grid */}
                <div className="grid grid-cols-7 gap-1 mt-1">
                  {calendarDays.map((cell) => {
                    const isToday = cell.dateStr === todayStr;
                    const isSelected = cell.dateStr === selectedCalendarDate;
                    const hasAtt = !!attendanceDateSet[cell.dateStr];
                    const hasStock = !!stockActivityDateSet[cell.dateStr];

                    return (
                      <button
                        key={cell.dateStr}
                        onClick={() => setSelectedCalendarDate(cell.dateStr)}
                        className={`relative h-10 rounded-xl flex flex-col items-center justify-center text-xs transition-all ${
                          isToday
                            ? 'bg-emerald-600 text-white font-black shadow-md'
                            : isSelected
                            ? 'bg-emerald-100 text-emerald-900 font-extrabold ring-2 ring-emerald-500'
                            : cell.isCurrentMonth
                            ? 'text-gray-800 hover:bg-gray-100 font-semibold'
                            : 'text-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <span>{cell.day}</span>
                        {/* Activity indicator dots */}
                        {(hasAtt || hasStock) && (
                          <div className="flex items-center gap-0.5 mt-0.5">
                            {hasAtt && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isToday ? 'bg-white' : 'bg-emerald-500'
                                }`}
                              />
                            )}
                            {hasStock && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isToday ? 'bg-amber-300' : 'bg-amber-500'
                                }`}
                              />
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-center gap-4 text-[10px] text-gray-500">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Attendance Logged
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span> Stock Movement
                  </span>
                </div>

                {/* Selected Date Summary + Quick Jump */}
                <div className="mt-3 bg-[#F8FAF9] rounded-2xl p-3 border border-gray-200/80 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">
                      {new Date(selectedCalendarDate + 'T00:00:00').toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                    {selectedCalendarDate === todayStr && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        Today
                      </span>
                    )}
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white rounded-xl p-2 border border-gray-100">
                      <span className="text-gray-400 block text-[10px]">Attendance</span>
                      <span className="font-bold text-gray-800">
                        {selectedDateAtt
                          ? `${selectedDateAtt.present} Present / ${selectedDateAtt.absent} Absent`
                          : 'Not marked'}
                      </span>
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-gray-100">
                      <span className="text-gray-400 block text-[10px]">Stock Activity</span>
                      <span className="font-bold text-gray-800">
                        {selectedDateStock
                          ? `${selectedDateStock.inCount} In / ${selectedDateStock.outCount} Out`
                          : 'No logs'}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setActiveTab('attendance');
                      setShowCalendar(false);
                    }}
                    className="mt-2.5 w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm"
                  >
                    <CalendarCheck size={14} />
                    <span>Open Staff Attendance for this Date</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      {showMobileSearch && (
        <div className="md:hidden px-3 pb-3 border-t border-gray-100 bg-white relative" ref={searchRef}>
          <div className="relative mt-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchResults(true);
              }}
              placeholder="Search items, ID, category..."
              autoFocus
              className="w-full bg-[#F8FAF9] text-sm text-gray-800 pl-10 pr-8 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <button
              onClick={() => {
                setSearchQuery('');
                setShowMobileSearch(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={15} />
            </button>
          </div>

          {showSearchResults && searchQuery.trim() && (
            <div className="mt-2 bg-white rounded-xl shadow-xl border border-gray-100 p-2 max-h-60 overflow-y-auto">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setActiveTab('inventory');
                      setShowSearchResults(false);
                      setShowMobileSearch(false);
                    }}
                    className="px-3 py-2 hover:bg-forest-50/70 rounded-lg cursor-pointer flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-gray-800 truncate">{item.name}</div>
                      <div className="text-xs text-gray-400">{item.itemId} • {item.categoryName}</div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 ml-2 whitespace-nowrap">
                      {item.currentQuantity} {item.unit}
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-3 text-center text-xs text-gray-500">No items found</div>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
