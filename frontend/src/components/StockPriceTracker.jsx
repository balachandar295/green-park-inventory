import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  CalendarDays,
  CalendarRange,
  DollarSign,
  ArrowUpDown,
  Filter,
  Search,
  FileSpreadsheet,
  Boxes,
  BarChart3,
  Minus,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Activity,
  Gauge,
  IndianRupee
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
  LineChart,
  Line
} from 'recharts';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel } from '../utils/exportUtils';

const StockPriceTracker = () => {
  const { items, stockInRecords, stockOutRecords, categories, getRateAnalytics } = useInventory();

  const [timeframe, setTimeframe] = useState('daily');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('value-desc');

  // Compute per-item price and stock analytics
  const itemAnalytics = useMemo(() => {
    return items
      .filter((item) => {
        const matchesCat = selectedCategory === 'ALL' || item.categoryName === selectedCategory;
        const matchesSearch =
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.itemId.toLowerCase().includes(search.toLowerCase());
        return matchesCat && matchesSearch;
      })
      .map((item) => {
        const totalValue = Number(item.currentQuantity) * Number(item.purchasePrice);

        // Calculate usage trends from stockOutRecords
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

        // Daily usage (today)
        const todayUsage = stockOutRecords
          .filter((r) => r.itemId === item.itemId && r.usageDate === todayStr)
          .reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);

        // Weekly usage (last 7 days)
        const weekAgo = new Date();
        weekAgo.setDate(now.getDate() - 7);
        const weeklyUsage = stockOutRecords
          .filter((r) => {
            if (r.itemId !== item.itemId) return false;
            const d = new Date(r.usageDate);
            return d >= weekAgo && d <= now;
          })
          .reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);

        // Monthly usage (last 30 days)
        const monthAgo = new Date();
        monthAgo.setDate(now.getDate() - 30);
        const monthlyUsage = stockOutRecords
          .filter((r) => {
            if (r.itemId !== item.itemId) return false;
            const d = new Date(r.usageDate);
            return d >= monthAgo && d <= now;
          })
          .reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);

        // Weekly purchase spend
        const weeklyPurchase = stockInRecords
          .filter((r) => {
            if (r.itemId !== item.itemId) return false;
            const d = new Date(r.purchaseDate);
            return d >= weekAgo && d <= now;
          })
          .reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);

        // Monthly purchase spend
        const monthlyPurchase = stockInRecords
          .filter((r) => {
            if (r.itemId !== item.itemId) return false;
            const d = new Date(r.purchaseDate);
            return d >= monthAgo && d <= now;
          })
          .reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);

        // Days of stock remaining (based on daily average usage over last 7 days)
        const avgDailyUsage = weeklyUsage / 7;
        const daysRemaining =
          avgDailyUsage > 0
            ? Math.round(Number(item.currentQuantity) / avgDailyUsage)
            : item.currentQuantity > 0
            ? 999
            : 0;

        return {
          ...item,
          totalValue,
          todayUsage,
          weeklyUsage,
          monthlyUsage,
          weeklyPurchase,
          monthlyPurchase,
          avgDailyUsage: avgDailyUsage.toFixed(1),
          daysRemaining
        };
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'value-desc':
            return b.totalValue - a.totalValue;
          case 'value-asc':
            return a.totalValue - b.totalValue;
          case 'price-desc':
            return b.purchasePrice - a.purchasePrice;
          case 'price-asc':
            return a.purchasePrice - b.purchasePrice;
          case 'usage-desc':
            return (timeframe === 'daily' ? b.todayUsage : timeframe === 'weekly' ? b.weeklyUsage : b.monthlyUsage) -
                   (timeframe === 'daily' ? a.todayUsage : timeframe === 'weekly' ? a.weeklyUsage : a.monthlyUsage);
          case 'stock-asc':
            return a.currentQuantity - b.currentQuantity;
          default:
            return a.name.localeCompare(b.name);
        }
      });
  }, [items, stockInRecords, stockOutRecords, selectedCategory, search, sortBy, timeframe]);

  // Aggregate KPI metrics
  const totalInventoryValue = itemAnalytics.reduce((acc, i) => acc + i.totalValue, 0);
  const totalDailyUsage = itemAnalytics.reduce((acc, i) => acc + i.todayUsage, 0);
  const totalWeeklyUsage = itemAnalytics.reduce((acc, i) => acc + i.weeklyUsage, 0);
  const totalMonthlyUsage = itemAnalytics.reduce((acc, i) => acc + i.monthlyUsage, 0);
  const totalWeeklySpend = itemAnalytics.reduce((acc, i) => acc + i.weeklyPurchase, 0);
  const totalMonthlySpend = itemAnalytics.reduce((acc, i) => acc + i.monthlyPurchase, 0);

  // Top 8 items by value for chart
  const topItemsChart = itemAnalytics.slice(0, 8).map((i) => ({
    name: i.name.length > 12 ? i.name.substring(0, 12) + '...' : i.name,
    value: i.totalValue,
    price: i.purchasePrice,
    stock: i.currentQuantity
  }));

  // Rate analytics for the chart section
  const rateAnalytics = getRateAnalytics(timeframe === 'daily' ? 'days' : timeframe === 'weekly' ? 'weeks' : 'monthly');

  // Usage label based on timeframe
  const getUsageLabel = () => {
    switch (timeframe) {
      case 'daily': return 'Today\'s Usage';
      case 'weekly': return 'Weekly Usage';
      case 'monthly': return 'Monthly Usage';
      default: return 'Usage';
    }
  };

  const getUsageValue = (item) => {
    switch (timeframe) {
      case 'daily': return item.todayUsage;
      case 'weekly': return item.weeklyUsage;
      case 'monthly': return item.monthlyUsage;
      default: return 0;
    }
  };

  const getSpendValue = () => {
    switch (timeframe) {
      case 'daily': return Math.round(totalMonthlySpend / 30);
      case 'weekly': return totalWeeklySpend;
      case 'monthly': return totalMonthlySpend;
      default: return 0;
    }
  };

  const getUsageTotal = () => {
    switch (timeframe) {
      case 'daily': return totalDailyUsage;
      case 'weekly': return totalWeeklyUsage;
      case 'monthly': return totalMonthlyUsage;
      default: return 0;
    }
  };

  // Export handler
  const handleExport = () => {
    const rows = itemAnalytics.map((i) => ({
      'Item ID': i.itemId,
      'Item Name': i.name,
      Category: i.categoryName,
      'Current Stock': i.currentQuantity,
      Unit: i.unit,
      'Purchase Price (₹)': i.purchasePrice,
      'Stock Value (₹)': i.totalValue,
      'Today Usage': i.todayUsage,
      'Weekly Usage': i.weeklyUsage,
      'Monthly Usage': i.monthlyUsage,
      'Weekly Purchase Spend (₹)': i.weeklyPurchase,
      'Monthly Purchase Spend (₹)': i.monthlyPurchase,
      'Avg Daily Usage': i.avgDailyUsage,
      'Days Remaining': i.daysRemaining === 999 ? 'N/A' : i.daysRemaining,
      Status: i.status
    }));
    exportToExcel(`StockPriceTracker_${timeframe}_${new Date().toISOString().slice(0, 10)}`, rows, 'Stock Price Tracker');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#DCFCE7] via-[#ECFDF5] to-[#D1FAE5] text-[#14532D] rounded-3xl p-5 sm:p-6 shadow-premium border border-emerald-300/70">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 text-[#1E824C] font-bold text-xs uppercase tracking-wider border border-emerald-200/80 shadow-sm">
              <Gauge size={15} /> Stock Price & Rate Tracker
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#14532D] mt-2">
              📊 Day, Weekly & Monthly Stock Prices
            </h2>
            <p className="text-xs text-[#166534]/80 mt-0.5 font-medium">
              Track stock prices, consumption rates, purchase spend and inventory velocity across daily, weekly and monthly timeframes
            </p>
          </div>

          {/* Timeframe Toggle */}
          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-white/85 border border-emerald-200 shadow-sm w-full md:w-auto">
            <button
              onClick={() => setTimeframe('daily')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                timeframe === 'daily'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                  : 'text-[#14532D]/75 hover:text-[#1E824C] hover:bg-emerald-50'
              }`}
            >
              <CalendarDays size={14} /> Daily
            </button>
            <button
              onClick={() => setTimeframe('weekly')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                timeframe === 'weekly'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                  : 'text-[#14532D]/75 hover:text-[#1E824C] hover:bg-emerald-50'
              }`}
            >
              <CalendarRange size={14} /> Weekly
            </button>
            <button
              onClick={() => setTimeframe('monthly')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                timeframe === 'monthly'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                  : 'text-[#14532D]/75 hover:text-[#1E824C] hover:bg-emerald-50'
              }`}
            >
              <Calendar size={14} /> Monthly
            </button>
          </div>
        </div>

        {/* KPI Cards Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-3.5 border border-emerald-200/80 shadow-sm">
            <span className="text-[11px] font-bold text-[#1E824C] uppercase tracking-wider block">
              Total Inventory Value
            </span>
            <div className="text-xl font-black text-[#14532D] mt-1">
              ₹{totalInventoryValue.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-emerald-700 font-medium mt-0.5">
              {items.length} items in catalog
            </div>
          </div>

          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-3.5 border border-emerald-200/80 shadow-sm">
            <span className="text-[11px] font-bold text-[#1E824C] uppercase tracking-wider block">
              {getUsageLabel()} (Units)
            </span>
            <div className="text-xl font-black text-[#14532D] mt-1">
              {getUsageTotal().toLocaleString()} units
            </div>
            <div className="text-[10px] text-emerald-700 font-medium mt-0.5 flex items-center gap-1">
              <Activity size={10} /> Kitchen consumption rate
            </div>
          </div>

          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-3.5 border border-emerald-200/80 shadow-sm">
            <span className="text-[11px] font-bold text-[#1E824C] uppercase tracking-wider block">
              {timeframe === 'daily' ? 'Daily' : timeframe === 'weekly' ? 'Weekly' : 'Monthly'} Purchase Spend
            </span>
            <div className="text-xl font-black text-[#14532D] mt-1">
              ₹{getSpendValue().toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-gray-600 font-medium mt-0.5">
              Supplier purchase costs
            </div>
          </div>

          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-3.5 border border-amber-200/80 shadow-sm">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">
              Average Item Price
            </span>
            <div className="text-xl font-black text-amber-600 mt-1">
              ₹{items.length > 0 ? Math.round(items.reduce((a, i) => a + Number(i.purchasePrice), 0) / items.length) : 0}
            </div>
            <div className="text-[10px] text-amber-700/80 font-medium mt-0.5">
              Across all inventory categories
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock In vs Stock Out Rate Chart */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-premium">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 text-sm">
                Stock In vs Out Rate ({timeframe.charAt(0).toUpperCase() + timeframe.slice(1)})
              </h3>
              <p className="text-xs text-gray-500">Purchase vs consumption comparison</p>
            </div>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg capitalize">
              {timeframe} View
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rateAnalytics.chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F3" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.08)'
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="stockIn" name="Stock In (Purchases)" fill="#4ADE80" radius={[6, 6, 0, 0]} />
                <Bar dataKey="stockOut" name="Stock Out (Usage)" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Items by Value Chart */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-premium">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 text-sm">Top Items by Stock Value</h3>
              <p className="text-xs text-gray-500">Highest value inventory items (Price × Qty)</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topItemsChart} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F3" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B7280' }} tickFormatter={(v) => `₹${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#374151' }} width={90} />
                <Tooltip
                  formatter={(val) => [`₹${val.toLocaleString()}`, 'Value']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB'
                  }}
                />
                <Bar dataKey="value" name="Stock Value (₹)" fill="#14532D" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filters and Actions */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-premium flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex-1 relative max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items by name or ID..."
            className="w-full bg-[#F8FAF9] text-sm text-gray-800 pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 placeholder:text-gray-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="value-desc">Sort by Value (High → Low)</option>
            <option value="value-asc">Sort by Value (Low → High)</option>
            <option value="price-desc">Sort by Price (High → Low)</option>
            <option value="price-asc">Sort by Price (Low → High)</option>
            <option value="usage-desc">Sort by Usage (Most Used)</option>
            <option value="stock-asc">Sort by Stock (Lowest First)</option>
            <option value="name">Sort by Name</option>
          </select>

          <button
            onClick={handleExport}
            className="p-2.5 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet size={16} />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Main Price & Stock Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Item</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Stock</th>
                <th className="py-3.5 px-4 text-right">Unit Price (₹)</th>
                <th className="py-3.5 px-4 text-right">Stock Value (₹)</th>
                <th className="py-3.5 px-4 text-right">{getUsageLabel()}</th>
                <th className="py-3.5 px-4 text-right">
                  {timeframe === 'daily' ? 'Daily' : timeframe === 'weekly' ? 'Weekly' : 'Monthly'} Spend (₹)
                </th>
                <th className="py-3.5 px-4 text-right">Days Left</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {itemAnalytics.length > 0 ? (
                itemAnalytics.map((item) => (
                  <tr key={item.id} className="hover:bg-forest-50/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-forest-50 border border-gray-200/80 flex-shrink-0">
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-emerald-700 text-xs font-bold">
                              {item.name[0]}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 text-[13px]">{item.name}</div>
                          <div className="text-[10px] font-mono text-gray-400">{item.itemId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[11px] font-medium">
                        {item.categoryName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-extrabold text-gray-900">{item.currentQuantity}</span>
                      <span className="text-gray-400 ml-0.5">{item.unit}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-gray-900">
                      ₹{item.purchasePrice}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-black text-emerald-800">
                        ₹{item.totalValue.toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {getUsageValue(item) > 0 ? (
                        <span className="font-bold text-amber-700 flex items-center justify-end gap-0.5">
                          <ArrowDown size={11} /> {getUsageValue(item)} {item.unit}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {(timeframe === 'weekly' ? item.weeklyPurchase : item.monthlyPurchase) > 0 ? (
                        <span className="font-semibold text-gray-800">
                          ₹{(timeframe === 'weekly' ? item.weeklyPurchase : item.monthlyPurchase).toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {item.daysRemaining === 999 ? (
                        <span className="text-emerald-600 font-bold text-[11px]">∞ Safe</span>
                      ) : item.daysRemaining === 0 ? (
                        <span className="text-red-600 font-extrabold text-[11px] animate-pulse">0 days!</span>
                      ) : item.daysRemaining <= 3 ? (
                        <span className="text-red-600 font-bold text-[11px]">{item.daysRemaining}d</span>
                      ) : item.daysRemaining <= 7 ? (
                        <span className="text-amber-600 font-bold text-[11px]">{item.daysRemaining}d</span>
                      ) : (
                        <span className="text-gray-600 font-semibold text-[11px]">{item.daysRemaining}d</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'Available'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'Low Stock'
                            ? 'bg-amber-100 text-amber-800 animate-pulse'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400">
                    <Boxes className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    No items match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-[#F8FAF9] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div>
            Showing <span className="font-bold text-gray-800">{itemAnalytics.length}</span> of{' '}
            <span className="font-bold text-gray-800">{items.length}</span> items
          </div>
          <div className="flex items-center gap-6">
            <div>
              <span className="text-gray-400">Total Stock Value:</span>{' '}
              <span className="font-black text-emerald-800">
                ₹{totalInventoryValue.toLocaleString('en-IN')}
              </span>
            </div>
            <div>
              <span className="text-gray-400">{getUsageLabel()}:</span>{' '}
              <span className="font-bold text-amber-700">{getUsageTotal()} units</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockPriceTracker;
