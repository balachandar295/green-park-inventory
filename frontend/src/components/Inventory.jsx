import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Download,
  Edit2,
  Trash2,
  Eye,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Calendar,
  X,
  FileSpreadsheet,
  FileText,
  Boxes,
  Tag,
  Scale,
  DollarSign,
  Truck,
  Info,
  Upload,
  Image as ImageIcon,
  Sparkles,
  Camera
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel, exportToCSV } from '../utils/exportUtils';

const PRESET_IMAGES = [
  { name: 'Basmati Rice', url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&auto=format&fit=crop&q=80' },
  { name: 'Tomatoes', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&auto=format&fit=crop&q=80' },
  { name: 'Onions', url: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=400&auto=format&fit=crop&q=80' },
  { name: 'Cooking Oil', url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&auto=format&fit=crop&q=80' },
  { name: 'Paneer / Dairy', url: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&auto=format&fit=crop&q=80' },
  { name: 'Chicken Cut', url: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400&auto=format&fit=crop&q=80' },
  { name: 'Prawns / Seafood', url: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400&auto=format&fit=crop&q=80' },
  { name: 'Spices & Chilli', url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&auto=format&fit=crop&q=80' },
];

const Inventory = ({ onOpenStockIn, onOpenStockOut }) => {
  const {
    items,
    categories,
    units,
    suppliers,
    settings,
    addItem,
    updateItem,
    deleteItem
  } = useInventory();

  // Filters & Sorting state
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState('name');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Form State (includes image field)
  const [formData, setFormData] = useState({
    name: '',
    categoryName: 'Vegetables',
    currentQuantity: 0,
    unit: 'Kg',
    minimumStockLevel: settings.defaultMinStock || 5,
    purchasePrice: 0,
    supplierName: '',
    expiryDate: '',
    image: '',
    description: ''
  });
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);

  // Handle local image file upload & convert to base64 Data URL
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFormError('Image size exceeds 2MB limit. Please upload a smaller image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setFormData((prev) => ({ ...prev, image: event.target.result }));
      setFormError('');
    };
    reader.readAsDataURL(file);
  };

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        const matchesSearch =
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.itemId.toLowerCase().includes(search.toLowerCase()) ||
          (item.supplierName && item.supplierName.toLowerCase().includes(search.toLowerCase()));

        const matchesCat = selectedCategory === 'ALL' || item.categoryName === selectedCategory;
        const matchesStatus = selectedStatus === 'ALL' || item.status === selectedStatus;

        return matchesSearch && matchesCat && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'qty-asc') return a.currentQuantity - b.currentQuantity;
        if (sortBy === 'qty-desc') return b.currentQuantity - a.currentQuantity;
        if (sortBy === 'price-desc') return b.purchasePrice - a.purchasePrice;
        return 0;
      });
  }, [items, search, selectedCategory, selectedStatus, sortBy]);

  // Handle Add Item submit
  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Please enter an item name.');
      return;
    }
    const res = addItem(formData);
    if (!res.success) {
      setFormError(res.error);
      return;
    }
    setShowAddModal(false);
    resetForm();
  };

  // Handle Edit Item submit
  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Please enter an item name.');
      return;
    }
    const res = updateItem(selectedItem.itemId, formData);
    if (!res.success) {
      setFormError(res.error);
      return;
    }
    setShowEditModal(false);
    resetForm();
  };

  // Handle Delete confirm
  const handleDeleteConfirm = () => {
    if (selectedItem) {
      deleteItem(selectedItem.itemId);
      setShowDeleteModal(false);
      setSelectedItem(null);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      categoryName: 'Vegetables',
      currentQuantity: 0,
      unit: 'Kg',
      minimumStockLevel: settings.defaultMinStock || 5,
      purchasePrice: 0,
      supplierName: '',
      expiryDate: '',
      image: '',
      description: ''
    });
    setFormError('');
  };

  const openEdit = (item) => {
    setSelectedItem(item);
    setFormData({
      name: item.name,
      categoryName: item.categoryName,
      currentQuantity: item.currentQuantity,
      unit: item.unit,
      minimumStockLevel: item.minimumStockLevel,
      purchasePrice: item.purchasePrice,
      supplierName: item.supplierName || '',
      expiryDate: item.expiryDate || '',
      image: item.image || '',
      description: item.description || ''
    });
    setFormError('');
    setShowEditModal(true);
  };

  const openDetails = (item) => {
    setSelectedItem(item);
    setShowDetailsModal(true);
  };

  const openDelete = (item) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  // Export handlers
  const handleExportCSV = () => {
    const rows = filteredItems.map((i) => ({
      'Item ID': i.itemId,
      'Item Name': i.name,
      Category: i.categoryName,
      'Current Stock': i.currentQuantity,
      Unit: i.unit,
      'Min Stock Level': i.minimumStockLevel,
      'Purchase Price (INR)': i.purchasePrice,
      'Stock Valuation (INR)': i.currentQuantity * i.purchasePrice,
      Status: i.status,
      Supplier: i.supplierName || 'N/A',
      'Expiry Date': i.expiryDate || 'N/A',
      'Last Updated': i.lastUpdatedDate
    }));
    exportToCSV(`GreenPark_Inventory_${new Date().toISOString().slice(0, 10)}`, rows);
  };

  const handleExportExcel = () => {
    const rows = filteredItems.map((i) => ({
      'Item ID': i.itemId,
      'Item Name': i.name,
      Category: i.categoryName,
      'Current Stock': i.currentQuantity,
      Unit: i.unit,
      'Min Stock Level': i.minimumStockLevel,
      'Purchase Price': i.purchasePrice,
      'Total Valuation': i.currentQuantity * i.purchasePrice,
      Status: i.status,
      Supplier: i.supplierName || 'N/A',
      'Expiry Date': i.expiryDate || 'N/A',
      'Last Updated': i.lastUpdatedDate
    }));
    exportToExcel(`GreenPark_Inventory_${new Date().toISOString().slice(0, 10)}`, rows, 'Restaurant Inventory');
  };

  return (
    <div className="space-y-6">
      {/* Top Filter and Actions Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-premium flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Left: Search input */}
        <div className="flex-1 relative max-w-lg">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items by name, ID, or supplier..."
            className="w-full bg-[#F8FAF9] text-sm text-gray-800 pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600 transition-all placeholder:text-gray-400"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Right: Category, Status, Sort & Export */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="ALL">All Stock Status</option>
            <option value="Available">Available (Green)</option>
            <option value="Low Stock">Low Stock (≤ 5 units)</option>
            <option value="Out of Stock">Out of Stock (0 units)</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-[#F8FAF9] text-xs font-semibold text-gray-700 px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="name">Sort by Item Name</option>
            <option value="qty-asc">Sort by Qty (Lowest First)</option>
            <option value="qty-desc">Sort by Qty (Highest First)</option>
            <option value="price-desc">Sort by Price (High to Low)</option>
          </select>

          {/* Export Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleExportExcel}
              className="p-2.5 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200 text-xs font-semibold transition-all flex items-center gap-1"
              title="Export filtered items to Excel (.xlsx)"
            >
              <FileSpreadsheet size={16} />
              <span className="hidden sm:inline">Excel</span>
            </button>
            <button
              onClick={handleExportCSV}
              className="p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 text-xs font-semibold transition-all flex items-center gap-1"
              title="Export to CSV"
            >
              <Download size={16} />
              <span className="hidden sm:inline">CSV</span>
            </button>
          </div>

          {/* Add Item Button */}
          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-all shadow-md shadow-emerald-900/20 flex items-center gap-1.5"
          >
            <Plus size={16} />
            <span>Add New Item</span>
          </button>
        </div>
      </div>

      {/* Main Inventory Table with Product Images */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Item</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Current Stock</th>
                <th className="py-3.5 px-4">Unit</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Purchase Price</th>
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4">Expiry Date</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-forest-50/40 transition-colors group"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        {/* Item Image Thumbnail */}
                        <div
                          onClick={() => openDetails(item)}
                          className="w-11 h-11 rounded-xl overflow-hidden bg-forest-50 border border-gray-200/80 flex-shrink-0 cursor-pointer shadow-sm relative group-hover:scale-105 transition-transform"
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-emerald-700 bg-forest-100 font-bold text-xs">
                              <ImageIcon size={18} />
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 text-sm group-hover:text-emerald-700 transition-colors">
                            {item.name}
                          </div>
                          <div className="text-[11px] font-mono text-gray-400">{item.itemId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[11px] font-medium">
                        {item.categoryName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-sm font-extrabold text-gray-900">
                        {item.currentQuantity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500 font-medium">{item.unit}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm ${
                          item.status === 'Available'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'Low Stock'
                            ? 'bg-amber-100 text-amber-800 animate-pulse'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {item.status === 'Available' && <CheckCircle2 size={12} />}
                        {item.status === 'Low Stock' && <AlertTriangle size={12} />}
                        {item.status === 'Out of Stock' && <XCircle size={12} />}
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-gray-900">
                      ₹{item.purchasePrice}
                    </td>
                    <td className="py-3 px-4 text-gray-600 truncate max-w-[140px]">
                      {item.supplierName || '—'}
                    </td>
                    <td className="py-3 px-4 text-gray-500">
                      {item.expiryDate ? (
                        <span className="text-[11px] font-medium">{item.expiryDate}</span>
                      ) : (
                        <span className="text-gray-300">Non-perishable</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          onClick={() => openDetails(item)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-700 hover:bg-forest-50 transition-colors"
                          title="View Details"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Edit Item"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => openDelete(item)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete Item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400">
                    <Boxes className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    No inventory items match the current search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info bar */}
        <div className="p-4 border-t border-gray-100 bg-[#F8FAF9] flex items-center justify-between text-xs text-gray-500">
          <div>
            Showing <span className="font-bold text-gray-800">{filteredItems.length}</span> of{' '}
            <span className="font-bold text-gray-800">{items.length}</span> total items
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Available (&gt; 5)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span> Low Stock (≤ 5)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500"></span> Out of Stock (0)
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ADD ITEM MODAL (WITH IMAGE UPLOAD / DROPZONE) */}
      {/* ========================================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <Plus size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Add New Inventory Item</h3>
                  <p className="text-xs text-gray-400">Upload a picture, set stock levels and details</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle size={14} /> {formError}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4 mt-4 text-xs">
              {/* IMAGE UPLOAD & PREVIEW SECTION */}
              <div>
                <label className="block font-semibold text-gray-700 mb-1.5">
                  Item Picture / Photo (Upload Image or Paste URL)
                </label>
                
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  {/* Image Preview Box */}
                  <div className="w-24 h-24 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0 relative group">
                    {formData.image ? (
                      <>
                        <img
                          src={formData.image}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, image: '' })}
                          className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[11px] font-bold"
                        >
                          Remove
                        </button>
                      </>
                    ) : (
                      <div className="text-center p-2 text-gray-400">
                        <Camera size={24} className="mx-auto mb-1 text-gray-300" />
                        <span className="text-[10px] block leading-tight">No Photo</span>
                      </div>
                    )}
                  </div>

                  {/* Upload Controls */}
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                      >
                        <Upload size={14} /> Upload from Computer
                      </button>
                      {formData.image && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, image: '' })}
                          className="text-gray-400 hover:text-red-600 text-xs font-semibold"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <input
                      type="url"
                      placeholder="Or paste an image web link (http://...)"
                      value={formData.image.startsWith('data:') ? '' : formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />

                    {/* Quick Food Presets */}
                    <div className="flex items-center gap-1 overflow-x-auto py-1">
                      <span className="text-[10px] text-gray-400 font-medium">Quick Presets:</span>
                      {PRESET_IMAGES.slice(0, 4).map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => setFormData({ ...formData, image: preset.url })}
                          className="text-[10px] bg-gray-100 hover:bg-forest-100 text-gray-600 hover:text-forest-900 px-2 py-0.5 rounded-md font-medium truncate"
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kashmiri Saffron Grade 1"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Category *</label>
                  <select
                    value={formData.categoryName}
                    onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Unit of Measurement *</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  >
                    {units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Opening Stock</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.currentQuantity}
                    onChange={(e) =>
                      setFormData({ ...formData, currentQuantity: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Min Stock Level (Alert)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.minimumStockLevel}
                    onChange={(e) =>
                      setFormData({ ...formData, minimumStockLevel: parseFloat(e.target.value) || 5 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Purchase Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.purchasePrice}
                    onChange={(e) =>
                      setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Supplier Name</label>
                  <select
                    value={formData.supplierName}
                    onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  >
                    <option value="">Select Supplier (Optional)</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional usage instructions, grade details..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md shadow-emerald-900/20"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EDIT ITEM MODAL (WITH IMAGE UPDATE / UPLOAD) */}
      {/* ========================================================================= */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                  <Edit2 size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Edit {selectedItem?.name}</h3>
                  <p className="text-xs text-gray-400">Item ID: {selectedItem?.itemId}</p>
                </div>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle size={14} /> {formError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4 mt-4 text-xs">
              {/* Image update section */}
              <div>
                <label className="block font-semibold text-gray-700 mb-1.5">Item Picture / Photo</label>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-20 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {formData.image ? (
                      <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera size={20} className="text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Upload size={14} /> Change Image
                    </button>
                    <input
                      type="url"
                      placeholder="Or update image URL"
                      value={formData.image.startsWith('data:') ? '' : formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-xl border border-gray-200 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Category *</label>
                  <select
                    value={formData.categoryName}
                    onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Unit of Measurement *</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  >
                    {units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Current Stock</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.currentQuantity}
                    onChange={(e) =>
                      setFormData({ ...formData, currentQuantity: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Min Stock Level (Alert)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.minimumStockLevel}
                    onChange={(e) =>
                      setFormData({ ...formData, minimumStockLevel: parseFloat(e.target.value) || 5 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Purchase Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.purchasePrice}
                    onChange={(e) =>
                      setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  <label className="block font-semibold text-gray-700 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-xs"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md"
                >
                  Update Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW ITEM DETAILS MODAL (WITH FEATURED IMAGE BANNER) */}
      {/* ========================================================================= */}
      {showDetailsModal && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Featured Image Header */}
            {selectedItem.image ? (
              <div className="h-48 w-full relative overflow-hidden bg-forest-900">
                <img
                  src={selectedItem.image}
                  alt={selectedItem.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors"
                >
                  <X size={16} />
                </button>
                <div className="absolute bottom-3 left-4 right-4">
                  <span className="text-[11px] font-mono font-bold text-emerald-300">
                    {selectedItem.itemId}
                  </span>
                  <h3 className="font-extrabold text-white text-xl leading-tight">
                    {selectedItem.name}
                  </h3>
                </div>
              </div>
            ) : (
              <div className="p-5 border-b border-gray-100 flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-mono font-bold text-gray-400">
                    {selectedItem.itemId}
                  </span>
                  <h3 className="font-extrabold text-gray-900 text-lg">{selectedItem.name}</h3>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  <X size={18} />
                </button>
              </div>
            )}

            <div className="p-6 pt-4">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-forest-100 text-forest-800">
                  {selectedItem.categoryName}
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                    selectedItem.status === 'Available'
                      ? 'bg-green-100 text-green-700'
                      : selectedItem.status === 'Low Stock'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {selectedItem.status}
                </span>
              </div>

              {/* Stock Level Gauge */}
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-600">Current Stock Level</span>
                  <span className="text-xs font-bold text-gray-500">
                    Min Threshold: {selectedItem.minimumStockLevel} {selectedItem.unit}
                  </span>
                </div>

                <div className="text-3xl font-black text-gray-900 mt-1">
                  {selectedItem.currentQuantity}{' '}
                  <span className="text-sm font-semibold text-gray-500">{selectedItem.unit}</span>
                </div>

                {/* Progress meter */}
                <div className="w-full bg-gray-200 rounded-full h-2.5 mt-3 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-500 ${
                      selectedItem.currentQuantity <= 0
                        ? 'bg-red-500'
                        : selectedItem.currentQuantity <= selectedItem.minimumStockLevel
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        (selectedItem.currentQuantity / (selectedItem.minimumStockLevel * 3)) * 100
                      )}%`
                    }}
                  ></div>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 block mb-0.5 font-medium">Purchase Price</span>
                  <span className="font-bold text-gray-900 text-sm">₹{selectedItem.purchasePrice}</span> / {selectedItem.unit}
                </div>
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 block mb-0.5 font-medium">Total Stock Value</span>
                  <span className="font-bold text-emerald-700 text-sm">
                    ₹{(selectedItem.currentQuantity * selectedItem.purchasePrice).toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 block mb-0.5 font-medium">Assigned Supplier</span>
                  <span className="font-bold text-gray-800 truncate block">
                    {selectedItem.supplierName || 'Not Assigned'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 block mb-0.5 font-medium">Expiry Tracking</span>
                  <span className="font-bold text-gray-800">
                    {selectedItem.expiryDate || 'No Expiry Set'}
                  </span>
                </div>
              </div>

              {selectedItem.description && (
                <div className="mt-4 p-3 rounded-xl bg-forest-50/50 border border-forest-100 text-xs">
                  <span className="font-bold text-forest-900 block mb-1">Item Description:</span>
                  <p className="text-forest-800">{selectedItem.description}</p>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-4 border-t border-gray-100 mt-4">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={24} />
            </div>
            <h3 className="font-bold text-gray-900 text-base text-center">Confirm Item Deletion</h3>
            <p className="text-xs text-gray-500 text-center mt-2 leading-relaxed">
              Are you sure you want to delete <span className="font-bold text-gray-800">"{selectedItem.name}"</span> (
              {selectedItem.itemId})? This will remove it from the active inventory catalog and record an audit log.
            </p>

            <div className="flex items-center justify-center space-x-3 mt-6">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shadow-md shadow-red-600/30"
              >
                Yes, Delete Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
