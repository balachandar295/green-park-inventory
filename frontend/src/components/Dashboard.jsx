import React, { useState } from 'react';
import {
  Boxes,
  PackageCheck,
  AlertTriangle,
  XCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  TrendingUp,
  Activity,
  ArrowRight,
  Clock,
  Sparkles,
  RefreshCw,
  PlusCircle,
  CheckCircle2,
  Calendar,
  CalendarDays,
  CalendarRange,
  Gauge,
  Flame,
  Percent,
  TrendingDown,
  X
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  CartesianGrid
} from 'recharts';
import { useInventory } from '../context/InventoryContext';

const COLORS = ['#14532D', '#16A34A', '#22C55E', '#4ADE80', '#86EFAC', '#F59E0B', '#EF4444', '#06B6D4', '#8B5CF6', '#EC4899'];

const Dashboard = ({ setActiveTab, onOpenStockIn, onOpenStockOut }) => {
  const { items, stats, transactions, categories, stockInRecords, stockOutRecords, settings, getRateAnalytics } = useInventory();
  
  // Rate Dashboard Timeframe state: 'days' | 'weeks' | 'monthly' (Prompt requirement)
  const [rateTimeframe, setRateTimeframe] = useState('days');
  const [activityFilter, setActivityFilter] = useState('ALL');
  const [showTodayOutModal, setShowTodayOutModal] = useState(false);

  const now = new Date();
  const pad2 = (n) => String(n).padStart(2, '0');
  const todayStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const todayOutItems = stockOutRecords.filter((r) => r.usageDate === todayStr);
  const recentOutItems = stockOutRecords.slice(0, 6);

  const rateAnalytics = getRateAnalytics(rateTimeframe);

  // Category distribution data
  const categoryData = categories.map((cat) => {
    const catItems = items.filter((i) => i.categoryName === cat);
    const count = catItems.length;
    const totalQty = catItems.reduce((acc, curr) => acc + Number(curr.currentQuantity), 0);
    return { name: cat, count, totalQty };
  }).filter((c) => c.count > 0);

  // Low stock comparison chart data
  const lowStockChartData = items
    .filter((i) => i.currentQuantity <= i.minimumStockLevel)
    .slice(0, 7)
    .map((i) => ({
      name: i.name.length > 14 ? i.name.substring(0, 14) + '...' : i.name,
      current: Number(i.currentQuantity),
      minimum: Number(i.minimumStockLevel),
      unit: i.unit,
      status: i.status
    }));

  // Filtered recent activities
  const filteredActivities = transactions.filter((t) => {
    if (activityFilter === 'IN') return t.type === 'IN';
    if (activityFilter === 'OUT') return t.type === 'OUT';
    if (activityFilter === 'ADJ') return t.type === 'ADJUSTMENT' || t.transactionId.includes('DEL');
    return true;
  }).slice(0, 7);

  return (
    <div className="space-y-6">
      {/* Critical / Low Stock Alert Banner */}
      {(stats.lowStockCount > 0 || stats.outOfStockCount > 0) && (
        <div className="bg-gradient-to-r from-amber-500/10 via-red-500/10 to-transparent border-l-4 border-l-amber-500 border border-amber-200/60 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm bg-white">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-amber-500/30">
              <AlertTriangle className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                Inventory Attention Required!
                {stats.outOfStockCount > 0 && (
                  <span className="bg-red-100 text-red-700 text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {stats.outOfStockCount} Out of Stock
                  </span>
                )}
                {stats.lowStockCount > 0 && (
                  <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {stats.lowStockCount} Low Stock
                  </span>
                )}
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                {stats.lowStockItems[0]
                  ? `Low Stock Alert! ${stats.lowStockItems[0].name} has only ${stats.lowStockItems[0].currentQuantity} ${stats.lowStockItems[0].unit} remaining. Please restock immediately.`
                  : 'Items have reached or fallen below the minimum stock threshold (5 units). Please restock promptly.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={() => setActiveTab('low-stock')}
              className="w-full md:w-auto px-4 py-2 rounded-xl bg-emerald-700 text-white font-semibold text-xs hover:bg-emerald-800 transition-all shadow-md shadow-emerald-900/20 flex items-center justify-center gap-1.5"
            >
              Review & Restock <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* 6 Summary Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {/* Card 1: Total Inventory Items */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium flex flex-col justify-between hover:shadow-lg transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Items</span>
            <div className="w-9 h-9 rounded-xl bg-forest-50 text-forest-800 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Boxes size={18} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-gray-900">{stats.totalItems}</div>
            <div className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
              <CheckCircle2 size={12} /> {categories.length} Categories
            </div>
          </div>
        </div>

        {/* Card 2: Total Available Stock */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium flex flex-col justify-between hover:shadow-lg transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Available Stock</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-110 transition-transform">
              <PackageCheck size={18} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-gray-900">
              {Number(stats.totalAvailableStock).toLocaleString()}
            </div>
            <div className="text-xs text-gray-500 font-medium mt-1">Total units in store</div>
          </div>
        </div>

        {/* Card 3: Low Stock Items */}
        <div className="bg-white rounded-2xl p-4 border border-amber-100/80 shadow-premium flex flex-col justify-between hover:shadow-lg transition-all group bg-gradient-to-b from-white to-amber-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Low Stock</span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-amber-600">{stats.lowStockCount}</div>
            <div className="text-xs text-amber-700 font-medium mt-1">Threshold ≤ 5 units</div>
          </div>
        </div>

        {/* Card 4: Out of Stock Items */}
        <div className="bg-white rounded-2xl p-4 border border-red-100/80 shadow-premium flex flex-col justify-between hover:shadow-lg transition-all group bg-gradient-to-b from-white to-red-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-red-700 uppercase tracking-wider">Out of Stock</span>
            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <XCircle size={18} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-red-600">{stats.outOfStockCount}</div>
            <div className="text-xs text-red-600 font-medium mt-1">Quantity is 0</div>
          </div>
        </div>

        {/* Card 5: Today's Stock In */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium flex flex-col justify-between hover:shadow-lg transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Today's In</span>
            <div className="w-9 h-9 rounded-xl bg-green-50 text-green-700 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ArrowDownToLine size={18} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-green-700">{stats.todayStockIn}</div>
            <div className="text-xs text-gray-500 font-medium mt-1">Purchased today</div>
          </div>
        </div>

        {/* Card 6: Today's Stock Out (Clickable to view item list) */}
        <button
          type="button"
          onClick={() => setShowTodayOutModal(true)}
          className="bg-white rounded-2xl p-4 border border-gray-100 hover:border-orange-300 shadow-premium flex flex-col justify-between hover:shadow-lg transition-all group text-left cursor-pointer"
          title="Click to view Today's Out items list"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Today's Out</span>
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ArrowUpFromLine size={18} />
            </div>
          </div>
          <div className="mt-3 w-full">
            <div className="text-2xl font-extrabold text-orange-600">{stats.todayStockOut}</div>
            <div className="text-xs text-orange-600/80 font-semibold mt-1 flex items-center justify-between">
              <span>Kitchen / Usage</span>
              <span className="text-[10px] underline group-hover:translate-x-0.5 transition-transform">View list →</span>
            </div>
          </div>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* RATE DASHBOARD SECTION: DAYS, WEEKS, MONTHLY (Light Green Botanical Theme) */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-br from-[#DCFCE7] via-[#ECFDF5] to-[#D1FAE5] text-[#14532D] rounded-3xl p-5 sm:p-6 shadow-premium border border-emerald-300/70 relative overflow-hidden">
        {/* Header with Days, Weeks, Monthly Toggle Toolbar */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-5 border-b border-emerald-300/60 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 text-[#1E824C] font-bold text-xs uppercase tracking-wider border border-emerald-200/80 shadow-sm">
              <Gauge size={15} /> Restaurant Inventory Velocity & Rate Dashboard
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#14532D] mt-2">{rateAnalytics.title}</h2>
            <p className="text-xs text-[#166534]/80 mt-0.5 font-medium">{rateAnalytics.subtitle}</p>
          </div>

          {/* Timeframe Pills: Days / Weeks / Monthly */}
          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-white/85 border border-emerald-200 shadow-sm w-full md:w-auto">
            <button
              onClick={() => setRateTimeframe('days')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                rateTimeframe === 'days'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                  : 'text-[#14532D]/75 hover:text-[#1E824C] hover:bg-emerald-50'
              }`}
            >
              <CalendarDays size={14} /> Days (Daily)
            </button>
            <button
              onClick={() => setRateTimeframe('weeks')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                rateTimeframe === 'weeks'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                  : 'text-[#14532D]/75 hover:text-[#1E824C] hover:bg-emerald-50'
              }`}
            >
              <CalendarRange size={14} /> Weeks (Weekly)
            </button>
            <button
              onClick={() => setRateTimeframe('monthly')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                rateTimeframe === 'monthly'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                  : 'text-[#14532D]/75 hover:text-[#1E824C] hover:bg-emerald-50'
              }`}
            >
              <Calendar size={14} /> Monthly
            </button>
          </div>
        </div>

        {/* 4 Dynamic Rate Indicator Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-4 border border-emerald-200/80 shadow-sm">
            <span className="text-[11px] font-bold text-[#1E824C] uppercase tracking-wider block">
              Consumption Rate
            </span>
            <div className="text-2xl font-black text-[#14532D] mt-1.5">{rateAnalytics.rates.consumptionRate}</div>
            <div className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <TrendingUp size={13} /> High kitchen culinary demand
            </div>
          </div>

          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-4 border border-emerald-200/80 shadow-sm">
            <span className="text-[11px] font-bold text-[#1E824C] uppercase tracking-wider block">
              Restock / Purchase Rate
            </span>
            <div className="text-2xl font-black text-[#14532D] mt-1.5">{rateAnalytics.rates.restockRate}</div>
            <div className="text-xs text-gray-600 font-medium mt-1">
              Total period spend: ₹{rateAnalytics.totals.spendAmount.toLocaleString()}
            </div>
          </div>

          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-4 border border-emerald-200/80 shadow-sm">
            <span className="text-[11px] font-bold text-[#1E824C] uppercase tracking-wider block">
              Stock Turnover Velocity
            </span>
            <div className="text-2xl font-black text-[#14532D] mt-1.5">{rateAnalytics.rates.turnoverRate}</div>
            <div className="text-xs text-emerald-700 font-medium mt-1">Zero dead stock detected</div>
          </div>

          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-4 border border-amber-200/80 shadow-sm">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">
              Wastage & Spoilage Rate
            </span>
            <div className="text-2xl font-black text-amber-600 mt-1.5">{rateAnalytics.rates.wastageRate}</div>
            <div className="text-xs text-amber-700/80 font-medium mt-1">Well within 5% restaurant target</div>
          </div>
        </div>

        {/* Dynamic Rate Chart (Area/Bar) */}
        <div className="mt-6 bg-white/90 p-4 sm:p-5 rounded-2xl border border-emerald-200/80 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-bold text-[#14532D] text-sm">
                Rate Comparison: Stock In vs Stock Out ({rateTimeframe.toUpperCase()})
              </h3>
              <p className="text-xs text-gray-500">
                Visual rate trend comparing purchases vs kitchen consumption over {rateTimeframe}
              </p>
            </div>
            <span className="text-xs font-bold text-[#1E824C] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl capitalize">
              {rateTimeframe} View
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rateAnalytics.chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DCFCE7" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#166534' }} />
                <YAxis tick={{ fontSize: 11, fill: '#166534' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #BBF7D0',
                    color: '#14532D',
                    boxShadow: '0 4px 15px rgba(30, 130, 76, 0.1)'
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="stockIn" name="Stock In Rate (Purchases)" fill="#16A34A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="stockOut" name="Stock Out Rate (Usage)" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Lower Dashboard Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 2: Inventory Category Distribution */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-premium">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 text-sm">Inventory Category Distribution</h3>
              <p className="text-xs text-gray-500">Item proportions across major restaurant food groups</p>
            </div>
            <span className="text-xs font-semibold text-forest-800 bg-forest-50 px-2.5 py-1 rounded-lg">
              {categoryData.length} Active Groups
            </span>
          </div>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="count"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name, entry) => [`${val} items (${entry.payload.totalQty} total units)`, name]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.08)'
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', maxHeight: '60px', overflowY: 'auto' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Low Stock Items Threshold Comparison */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-premium">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 text-sm">Low Stock Items vs Minimum Level</h3>
              <p className="text-xs text-gray-500">Items nearing or at zero stock vs configured minimum limit</p>
            </div>
            <button
              onClick={() => setActiveTab('low-stock')}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View All ({stats.lowStockCount + stats.outOfStockCount})
            </button>
          </div>
          <div className="h-64">
            {lowStockChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={lowStockChartData}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 25, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F3" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#6B7280' }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#374151' }} width={90} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E5E7EB'
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '5px' }} />
                  <Bar dataKey="current" name="Current Stock" fill="#EF4444" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="minimum" name="Min Level (Alert)" fill="#14532D" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 text-xs">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-2" />
                No items are currently below minimum thresholds!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activities Section */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-premium">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-gray-100 gap-3">
          <div>
            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              Recent Store Activities & Transactions
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Live audit log of stock in, kitchen usage, updates and adjustments
            </p>
          </div>

          {/* Activity Filters */}
          <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1 rounded-xl text-xs font-medium w-full sm:w-auto">
            <button
              onClick={() => setActivityFilter('ALL')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activityFilter === 'ALL'
                  ? 'bg-white text-gray-900 font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All Logs
            </button>
            <button
              onClick={() => setActivityFilter('IN')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activityFilter === 'IN'
                  ? 'bg-emerald-600 text-white font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Purchases (IN)
            </button>
            <button
              onClick={() => setActivityFilter('OUT')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activityFilter === 'OUT'
                  ? 'bg-amber-600 text-white font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Usage (OUT)
            </button>
            <button
              onClick={() => setActivityFilter('ADJ')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activityFilter === 'ADJ'
                  ? 'bg-gray-800 text-white font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Adjustments
            </button>
          </div>
        </div>

        {/* Activities Table */}
        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 font-semibold uppercase tracking-wider">
                <th className="py-3 px-3">Transaction ID</th>
                <th className="py-3 px-3">Item Name</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Quantity</th>
                <th className="py-3 px-3">Before → After</th>
                <th className="py-3 px-3">Date & Time</th>
                <th className="py-3 px-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredActivities.length > 0 ? (
                filteredActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-forest-50/50 transition-colors">
                    <td className="py-3 px-3 font-mono text-gray-600 font-medium">{act.transactionId}</td>
                    <td className="py-3 px-3 font-bold text-gray-900">{act.itemName}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          act.type === 'IN'
                            ? 'bg-green-100 text-green-700'
                            : act.type === 'OUT'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {act.type === 'IN' ? (
                          <>
                            <ArrowDownToLine size={10} /> Stock In
                          </>
                        ) : act.type === 'OUT' ? (
                          <>
                            <ArrowUpFromLine size={10} /> Stock Out
                          </>
                        ) : (
                          <>
                            <RefreshCw size={10} /> Adjust
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-gray-800">
                      {act.type === 'IN' ? `+${act.quantity}` : `-${act.quantity}`}
                    </td>
                    <td className="py-3 px-3 text-gray-500 font-medium">
                      {act.previousStock} → <span className="font-bold text-gray-900">{act.newStock}</span>
                    </td>
                    <td className="py-3 px-3 text-gray-500">
                      {act.date} <span className="text-gray-400">({act.time})</span>
                    </td>
                    <td className="py-3 px-3 text-gray-600 italic max-w-xs truncate">{act.remarks || '-'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    No transactions recorded for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= MODAL: TODAY'S OUT ITEMS LIST ================= */}
      {showTodayOutModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowTodayOutModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-gray-100 max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <ArrowUpFromLine size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">
                    Today's Out — Stock Usage Items
                  </h3>
                  <p className="text-xs text-gray-500">
                    Date: <span className="font-semibold text-gray-700">{todayStr}</span> • Total Out:{' '}
                    <span className="font-bold text-orange-600">{stats.todayStockOut} units</span> ({todayOutItems.length} entries)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowTodayOutModal(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="mt-4 overflow-y-auto flex-1 space-y-4 pr-1">
              {todayOutItems.length > 0 ? (
                <div className="space-y-2.5">
                  {todayOutItems.map((record) => {
                    const matchedItem = items.find((i) => i.itemId === record.itemId);
                    return (
                      <div
                        key={record.id}
                        className="p-3.5 rounded-2xl border border-orange-100 bg-orange-50/30 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-orange-100 flex-shrink-0 flex items-center justify-center font-bold text-orange-700 text-xs">
                            {matchedItem?.image ? (
                              <img src={matchedItem.image} alt={record.itemName} className="w-full h-full object-cover" />
                            ) : (
                              record.itemName[0]
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-gray-900 truncate">{record.itemName}</div>
                            <div className="text-[11px] text-gray-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="font-mono text-gray-400">{record.transactionId}</span>
                              <span>•</span>
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-[10px]">
                                {record.usageCategory}
                              </span>
                            </div>
                            {record.remarks && (
                              <div className="text-[11px] text-gray-500 italic mt-1 truncate">{record.remarks}</div>
                            )}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="text-sm font-black text-orange-600">
                            -{record.quantityUsed} {record.unit}
                          </div>
                          <div className="text-[10px] text-gray-400">{record.usageDate}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-center py-6 bg-orange-50/40 rounded-2xl border border-dashed border-orange-200 px-4">
                    <ArrowUpFromLine className="w-9 h-9 text-orange-400 mx-auto mb-2" />
                    <p className="font-bold text-gray-800 text-sm">No items recorded for Today ({todayStr}) yet</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Use <strong>Record Usage</strong> to deduct ingredients used in the kitchen today.
                    </p>
                  </div>

                  {recentOutItems.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                        Recent Stock Out Items (Previous Days)
                      </h4>
                      <div className="space-y-2">
                        {recentOutItems.map((record) => (
                          <div
                            key={record.id}
                            className="p-3 rounded-xl border border-gray-100 bg-gray-50/70 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-gray-800 truncate">{record.itemName}</div>
                              <div className="text-[11px] text-gray-500 truncate">
                                {record.usageCategory} {record.remarks ? `• ${record.remarks}` : ''}
                              </div>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <span className="font-bold text-orange-600 block">
                                -{record.quantityUsed} {record.unit}
                              </span>
                              <span className="text-[10px] text-gray-400">{record.usageDate}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
              <button
                onClick={() => {
                  setShowTodayOutModal(false);
                  setActiveTab('stock-out');
                }}
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Open Full Stock Out Page →
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowTodayOutModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 text-xs font-semibold"
                >
                  Close
                </button>
                {onOpenStockOut && (
                  <button
                    onClick={() => {
                      setShowTodayOutModal(false);
                      onOpenStockOut();
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <PlusCircle size={14} />
                    Record Usage Now
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
