import React, { useState } from 'react';
import {
  Truck,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Tag,
  Building,
  Edit2,
  Trash2,
  Eye,
  FileSpreadsheet,
  X,
  Receipt,
  CheckCircle2,
  History
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel } from '../utils/exportUtils';

const Suppliers = () => {
  const { suppliers, stockInRecords, addSupplier, updateSupplier, deleteSupplier } = useInventory();

  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    contactNumber: '',
    email: '',
    address: '',
    suppliedCategories: '',
    gstNumber: ''
  });
  const [formError, setFormError] = useState('');

  const filteredSuppliers = suppliers.filter((s) => {
    return (
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.supplierId.toLowerCase().includes(search.toLowerCase()) ||
      (s.suppliedCategories && s.suppliedCategories.toLowerCase().includes(search.toLowerCase()))
    );
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.contactNumber.trim()) {
      setFormError('Supplier name and contact number are required.');
      return;
    }
    addSupplier(formData);
    setShowAddModal(false);
    resetForm();
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.contactNumber.trim()) {
      setFormError('Supplier name and contact number are required.');
      return;
    }
    updateSupplier(selectedSupplier.supplierId, formData);
    setShowEditModal(false);
    resetForm();
  };

  const handleDeleteConfirm = () => {
    if (selectedSupplier) {
      deleteSupplier(selectedSupplier.supplierId);
      setShowDeleteModal(false);
      setSelectedSupplier(null);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      contactNumber: '',
      email: '',
      address: '',
      suppliedCategories: '',
      gstNumber: ''
    });
    setFormError('');
  };

  const openEdit = (sup) => {
    setSelectedSupplier(sup);
    setFormData({
      name: sup.name,
      contactNumber: sup.contactNumber,
      email: sup.email,
      address: sup.address,
      suppliedCategories: sup.suppliedCategories,
      gstNumber: sup.gstNumber
    });
    setShowEditModal(true);
  };

  const openDetails = (sup) => {
    setSelectedSupplier(sup);
    setShowDetailsModal(true);
  };

  const openDelete = (sup) => {
    setSelectedSupplier(sup);
    setShowDeleteModal(true);
  };

  // Get purchase history for a supplier
  const getSupplierPurchases = (supplierName) => {
    return stockInRecords.filter((r) => r.supplierName?.toLowerCase() === supplierName?.toLowerCase());
  };

  const handleExport = () => {
    const rows = filteredSuppliers.map((s) => ({
      'Supplier ID': s.supplierId,
      Name: s.name,
      Phone: s.contactNumber,
      Email: s.email || 'N/A',
      Address: s.address || 'N/A',
      'Categories Supplied': s.suppliedCategories || 'N/A',
      'GST Number': s.gstNumber || 'N/A',
      'Total Orders': getSupplierPurchases(s.name).length
    }));
    exportToExcel(`Suppliers_Directory_${new Date().toISOString().slice(0, 10)}`, rows, 'Suppliers');
  };

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-premium flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex-1 relative max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suppliers by name, ID or category..."
            className="w-full bg-[#F8FAF9] text-sm text-gray-800 pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="p-2.5 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet size={16} />
            <span className="hidden sm:inline">Export Excel</span>
          </button>
          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-all shadow-md flex items-center gap-1.5"
          >
            <Plus size={16} /> Add New Supplier
          </button>
        </div>
      </div>

      {/* Suppliers Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredSuppliers.map((sup) => {
          const purchases = getSupplierPurchases(sup.name);
          const totalSpent = purchases.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);

          return (
            <div
              key={sup.id}
              className="bg-white rounded-2xl p-5 border border-gray-100 shadow-premium hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-forest-50 text-emerald-700 flex items-center justify-center font-bold">
                      <Truck size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm leading-tight">{sup.name}</h3>
                      <span className="text-[11px] font-mono text-gray-400">{sup.supplierId}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => openDetails(sup)}
                      className="p-1.5 text-gray-400 hover:text-emerald-700 hover:bg-forest-50 rounded-lg transition-colors"
                      title="View Details & Purchase History"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      onClick={() => openEdit(sup)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit Supplier"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => openDelete(sup)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Supplier"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-gray-600">
                  <div className="flex items-center gap-2">
                    <Phone size={13} className="text-emerald-600 flex-shrink-0" />
                    <span>{sup.contactNumber}</span>
                  </div>
                  {sup.email && (
                    <div className="flex items-center gap-2">
                      <Mail size={13} className="text-emerald-600 flex-shrink-0" />
                      <span className="truncate">{sup.email}</span>
                    </div>
                  )}
                  {sup.address && (
                    <div className="flex items-start gap-2">
                      <MapPin size={13} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                      <span className="truncate">{sup.address}</span>
                    </div>
                  )}
                </div>

                {sup.suppliedCategories && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {sup.suppliedCategories.split(',').map((cat, i) => (
                      <span
                        key={i}
                        className="text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md font-medium"
                      >
                        {cat.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[11px] text-gray-400 block">Orders Fulfilled</span>
                  <span className="font-bold text-gray-800">{purchases.length} deliveries</span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-gray-400 block">Total Spend</span>
                  <span className="font-extrabold text-emerald-800">₹{totalSpent.toLocaleString()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ADD SUPPLIER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-base">Add New Supplier</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 p-1">
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mt-3 p-3 rounded-xl bg-red-50 text-red-700 text-xs">{formError}</div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Supplier / Vendor Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Coimbatore Coconut Grove Supplies"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Contact Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98765 00000"
                    value={formData.contactNumber}
                    onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    placeholder="orders@vendor.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Office / Warehouse Address</label>
                <input
                  type="text"
                  placeholder="Market Street, Chennai"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Supplied Categories</label>
                  <input
                    type="text"
                    placeholder="Vegetables, Dairy"
                    value={formData.suppliedCategories}
                    onChange={(e) => setFormData({ ...formData, suppliedCategories: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">GST Number (Optional)</label>
                  <input
                    type="text"
                    placeholder="33XXXXX1234X1ZX"
                    value={formData.gstNumber}
                    onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT SUPPLIER MODAL */}
      {showEditModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-base">Edit Supplier: {selectedSupplier.name}</h3>
              <button onClick={() => setShowEditModal(false)} className="text-gray-400 p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Supplier Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Contact Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.contactNumber}
                    onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Supplied Categories</label>
                  <input
                    type="text"
                    value={formData.suppliedCategories}
                    onChange={(e) => setFormData({ ...formData, suppliedCategories: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">GST Number</label>
                  <input
                    type="text"
                    value={formData.gstNumber}
                    onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-gray-100">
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
                  Update Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW SUPPLIER DETAILS & PURCHASE HISTORY MODAL */}
      {showDetailsModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between pb-3 border-b border-gray-100">
              <div>
                <span className="font-mono text-xs font-bold text-gray-400">{selectedSupplier.supplierId}</span>
                <h3 className="font-extrabold text-gray-900 text-lg">{selectedSupplier.name}</h3>
                <span className="text-xs text-gray-500">{selectedSupplier.address || 'Chennai'}</span>
              </div>
              <button onClick={() => setShowDetailsModal(false)} className="text-gray-400 p-1">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-400 block mb-0.5">Phone</span>
                <span className="font-bold text-gray-800">{selectedSupplier.contactNumber}</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-400 block mb-0.5">GST Number</span>
                <span className="font-bold text-gray-800">{selectedSupplier.gstNumber || 'Unregistered'}</span>
              </div>
            </div>

            {/* Purchase History */}
            <div className="mt-5">
              <h4 className="font-bold text-gray-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <History size={14} className="text-emerald-700" />
                Purchase & Delivery History
              </h4>
              <div className="max-h-56 overflow-y-auto border border-gray-100 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAF9] text-gray-500 font-semibold border-b border-gray-100">
                    <tr>
                      <th className="py-2.5 px-3">Purchase ID</th>
                      <th className="py-2.5 px-3">Item</th>
                      <th className="py-2.5 px-3">Qty</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                      <th className="py-2.5 px-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {getSupplierPurchases(selectedSupplier.name).length > 0 ? (
                      getSupplierPurchases(selectedSupplier.name).map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 px-3 font-mono font-medium text-gray-600">{p.purchaseId}</td>
                          <td className="py-2 px-3 font-bold text-gray-800">{p.itemName}</td>
                          <td className="py-2 px-3 font-semibold text-emerald-800">
                            {p.quantityPurchased} {p.unit}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-gray-900">₹{p.totalAmount}</td>
                          <td className="py-2 px-3 text-gray-500">{p.purchaseDate}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-gray-400">
                          No past purchases from this supplier.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full border border-gray-100 p-6 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="font-bold text-gray-900 text-base text-center">Delete Supplier</h3>
            <p className="text-xs text-gray-500 text-center mt-2 leading-relaxed">
              Are you sure you want to delete <span className="font-bold text-gray-800">{selectedSupplier.name}</span>?
            </p>
            <div className="flex justify-center space-x-3 mt-5">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shadow-md"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suppliers;
