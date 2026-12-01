import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  INITIAL_ITEMS,
  INITIAL_CATEGORIES,
  INITIAL_UNITS,
  INITIAL_SUPPLIERS,
  INITIAL_STOCK_IN,
  INITIAL_STOCK_OUT,
  INITIAL_TRANSACTIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
  INITIAL_STAFF,
  INITIAL_ATTENDANCE
} from '../data/initialData';

const InventoryContext = createContext();

export const useInventory = () => useContext(InventoryContext);

const CUSTOM_TIMING_STAFF = ['mojium', 'mojim', 'phaila', 'lala', 'sofia', 'sofiya'];
const AUTO_RECORD_START_DATE = '2026-12-01';
const AUTO_RECORD_TRACKER_KEY = 'gpr_auto_recorded_emp_by_date';

export const isWeekendDate = (dateStr) => {
  if (!dateStr) return false;
  const d = new Date(`${dateStr}T00:00:00`);
  const day = d.getDay();
  return day === 0 || day === 6;
};

export const getStaffScheduleForDate = (staff, dateStr) => {
  const nameLower = (staff?.name || '').toLowerCase();
  const isCustomStaff = CUSTOM_TIMING_STAFF.some((key) => nameLower.includes(key));

  if (isCustomStaff) {
    const weekend = isWeekendDate(dateStr);
    if (weekend) {
      return {
        isCustom: true,
        shift: 'Weekend (01:00 PM - 11:00 PM)',
        checkIn: '13:00',
        checkOut: '23:00',
        workingHours: 10.0,
        label: '1 PM - 11 PM (Weekend)'
      };
    }
    return {
      isCustom: true,
      shift: 'Weekday (12:00 PM - 10:00 PM)',
      checkIn: '12:00',
      checkOut: '22:00',
      workingHours: 10.0,
      label: '12 PM - 10 PM (Weekday)'
    };
  }

  const shiftStr = staff?.defaultShift || 'General (09:00 - 18:00)';
  if (shiftStr.includes('07:00')) {
    return { isCustom: false, shift: shiftStr, checkIn: '07:00', checkOut: '16:00', workingHours: 9.0, label: shiftStr };
  }
  if (shiftStr.includes('14:00')) {
    return { isCustom: false, shift: shiftStr, checkIn: '14:00', checkOut: '23:00', workingHours: 9.0, label: shiftStr };
  }
  if (shiftStr.includes('22:00')) {
    return { isCustom: false, shift: shiftStr, checkIn: '22:00', checkOut: '06:00', workingHours: 8.0, label: shiftStr };
  }
  return { isCustom: false, shift: shiftStr, checkIn: '09:00', checkOut: '18:00', workingHours: 9.0, label: shiftStr };
};

const DATA_STORAGE_KEYS = [
  'gpr_inventory_items',
  'gpr_suppliers',
  'gpr_stock_in',
  'gpr_stock_out',
  'gpr_transactions',
  'gpr_notifications',
  'gpr_users',
  'gpr_staff_list',
  'gpr_attendance',
  'gpr_scan_history',
  'gpr_categories',
  'gpr_units',
  'gpr_settings'
];

export const InventoryProvider = ({ children }) => {
  // Force clear ALL cached data so the app starts completely fresh.
  // Bump the version key (v2) to re-trigger on browsers that already ran v1.
  if (typeof window !== 'undefined' && !localStorage.getItem('gpr_fresh_start_v2')) {
    DATA_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    // Also remove any old version flags
    localStorage.removeItem('gpr_fresh_start_v1');
    localStorage.setItem('gpr_fresh_start_v2', 'true');
  }

  // Load from localStorage or use clean empty initial state
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('gpr_inventory_items');
    if (!saved) return INITIAL_ITEMS;
    try {
      const parsed = JSON.parse(saved);
      // Ensure all items have images from initial data if missing
      return parsed.map((item) => {
        if (!item.image) {
          const matched = INITIAL_ITEMS.find((init) => init.itemId === item.itemId || init.name === item.name);
          return matched ? { ...item, image: matched.image } : item;
        }
        return item;
      });
    } catch {
      return INITIAL_ITEMS;
    }
  });

  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem('gpr_categories');
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });

  const [units, setUnits] = useState(() => {
    const saved = localStorage.getItem('gpr_units');
    return saved ? JSON.parse(saved) : INITIAL_UNITS;
  });

  const [suppliers, setSuppliers] = useState(() => {
    const saved = localStorage.getItem('gpr_suppliers');
    return saved ? JSON.parse(saved) : INITIAL_SUPPLIERS;
  });

  const [stockInRecords, setStockInRecords] = useState(() => {
    const saved = localStorage.getItem('gpr_stock_in');
    return saved ? JSON.parse(saved) : INITIAL_STOCK_IN;
  });

  const [stockOutRecords, setStockOutRecords] = useState(() => {
    const saved = localStorage.getItem('gpr_stock_out');
    return saved ? JSON.parse(saved) : INITIAL_STOCK_OUT;
  });

  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('gpr_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('gpr_notifications');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('gpr_settings');
    return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
  });

  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('gpr_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [staffList, setStaffList] = useState(() => {
    const saved = localStorage.getItem('gpr_staff_list');
    return saved ? JSON.parse(saved) : INITIAL_STAFF;
  });

  const [attendanceRecords, setAttendanceRecords] = useState(() => {
    const saved = localStorage.getItem('gpr_attendance');
    return saved ? JSON.parse(saved) : INITIAL_ATTENDANCE;
  });

  // Shared calendar selected date (YYYY-MM-DD) for Header calendar & Attendance sync
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Persist to localStorage on change
  useEffect(() => {
    localStorage.setItem('gpr_staff_list', JSON.stringify(staffList));
  }, [staffList]);

  useEffect(() => {
    localStorage.setItem('gpr_attendance', JSON.stringify(attendanceRecords));
  }, [attendanceRecords]);

  // Persist to localStorage on change
  useEffect(() => {
    localStorage.setItem('gpr_inventory_items', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('gpr_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('gpr_units', JSON.stringify(units));
  }, [units]);

  useEffect(() => {
    localStorage.setItem('gpr_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('gpr_stock_in', JSON.stringify(stockInRecords));
  }, [stockInRecords]);

  useEffect(() => {
    localStorage.setItem('gpr_stock_out', JSON.stringify(stockOutRecords));
  }, [stockOutRecords]);

  useEffect(() => {
    localStorage.setItem('gpr_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('gpr_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('gpr_settings', JSON.stringify(settings));
  }, [settings]);

  // Real-time cross-tab sync via storage events
  useEffect(() => {
    const handleStorageSync = (e) => {
      if (!e.key || e.newValue === null) return;
      try {
        const parsed = JSON.parse(e.newValue);
        switch (e.key) {
          case 'gpr_inventory_items':
            setItems(parsed);
            break;
          case 'gpr_categories':
            setCategories(parsed);
            break;
          case 'gpr_units':
            setUnits(parsed);
            break;
          case 'gpr_suppliers':
            setSuppliers(parsed);
            break;
          case 'gpr_stock_in':
            setStockInRecords(parsed);
            break;
          case 'gpr_stock_out':
            setStockOutRecords(parsed);
            break;
          case 'gpr_transactions':
            setTransactions(parsed);
            break;
          case 'gpr_notifications':
            setNotifications(parsed);
            break;
          case 'gpr_settings':
            setSettings(parsed);
            break;
          case 'gpr_staff_list':
            setStaffList(parsed);
            break;
          case 'gpr_attendance':
            setAttendanceRecords(parsed);
            break;
          default:
            break;
        }
      } catch {
        // Ignore malformed storage payload
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // Helper to determine status
  const calculateStatus = (qty, minStock) => {
    const q = Number(qty);
    const m = Number(minStock);
    if (q <= 0) return 'Out of Stock';
    if (q <= m) return 'Low Stock';
    return 'Available';
  };

  const formatTimestamp = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };

  const getTodayDateStr = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  };

  // ----------------- AUTOMATIC STOCK IN -----------------
  const addStockIn = (data) => {
    const item = items.find((i) => i.itemId === data.itemId || i.name === data.itemName);
    if (!item) {
      return { success: false, error: 'Selected inventory item was not found.' };
    }

    const qtyPurchased = Number(data.quantityPurchased);
    if (qtyPurchased <= 0 || isNaN(qtyPurchased)) {
      return { success: false, error: 'Purchase quantity must be greater than zero.' };
    }

    const price = Number(data.purchasePrice || item.purchasePrice || 0);
    const totalAmount = Number(data.totalAmount || qtyPurchased * price);
    const purchaseId =
      data.purchaseId ||
      `PINV-${new Date().getFullYear()}-${String(stockInRecords.length + 1).padStart(4, '0')}`;
    const purchaseDate = data.purchaseDate || getTodayDateStr();

    const previousStock = Number(item.currentQuantity);
    const newStock = previousStock + qtyPurchased;
    const newStatus = calculateStatus(newStock, item.minimumStockLevel);

    // 1. Update item in inventory
    const updatedItems = items.map((i) => {
      if (i.itemId === item.itemId) {
        return {
          ...i,
          currentQuantity: newStock,
          purchasePrice: price > 0 ? price : i.purchasePrice,
          lastUpdatedDate: formatTimestamp(),
          status: newStatus
        };
      }
      return i;
    });
    setItems(updatedItems);

    // 2. Add StockIn record
    const newStockInRecord = {
      id: Date.now(),
      purchaseId,
      itemId: item.itemId,
      itemName: item.name,
      quantityPurchased: qtyPurchased,
      unit: item.unit,
      purchasePrice: price,
      totalAmount,
      supplierName: data.supplierName || item.supplierName || 'General Supplier',
      invoiceNumber: data.invoiceNumber || `INV-${Math.floor(1000 + Math.random() * 9000)}`,
      purchaseDate,
      remarks: data.remarks || 'Stock purchased & replenished'
    };
    setStockInRecords((prev) => [newStockInRecord, ...prev]);

    // 3. Add Transaction log
    const newTxn = {
      id: Date.now(),
      transactionId: `TXN-IN-${purchaseId}`,
      itemName: item.name,
      type: 'IN',
      quantity: qtyPurchased,
      previousStock,
      newStock,
      date: purchaseDate,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      remarks: `Purchased from ${data.supplierName || item.supplierName || 'Supplier'}`
    };
    setTransactions((prev) => [newTxn, ...prev]);

    // 4. Update Notifications: remove low stock alert if replenished above minimum
    if (newStock > item.minimumStockLevel) {
      setNotifications((prev) =>
        prev.filter((n) => !(n.title.includes(item.name) || n.message.includes(item.name)))
      );
    }

    return {
      success: true,
      purchaseId,
      itemName: item.name,
      newStock,
      message: `Successfully restocked ${qtyPurchased} ${item.unit} for ${item.name}. New available stock: ${newStock} ${item.unit}`
    };
  };

  // ----------------- SMART BATCH STOCK IN FROM BILL CAMERA SCANNER -----------------
  const batchStockInFromBill = ({
    invoiceNumber,
    supplierName,
    purchaseDate,
    billImageUrl,
    items: billItems
  }) => {
    if (!billItems || billItems.length === 0) {
      return { success: false, error: 'No items provided from bill scanner.' };
    }

    const pDate = purchaseDate || getTodayDateStr();
    const invNum = invoiceNumber || `INV-${Date.now().toString().slice(-6)}`;
    const supp = supplierName || 'General Supplier';

    let currentItemsList = [...items];
    const newStockInEntries = [];
    const newTxnEntries = [];
    let totalBatchAmount = 0;
    const addedSummaries = [];

    billItems.forEach((bItem, idx) => {
      const qty = Number(bItem.quantity || bItem.quantityPurchased || 0);
      if (qty <= 0) return;

      const price = Number(bItem.price || bItem.purchasePrice || 0);
      const lineTotal = Number(bItem.total || (qty * price));
      totalBatchAmount += lineTotal;

      // Find if item exists (by itemId or case-insensitive name)
      const existingIndex = currentItemsList.findIndex(
        (i) => (bItem.itemId && i.itemId === bItem.itemId) ||
               (i.name.trim().toLowerCase() === bItem.name.trim().toLowerCase())
      );

      let targetItem;
      const purchaseId = `PBILL-${Date.now().toString().slice(-5)}-${idx + 1}`;

      if (existingIndex !== -1) {
        // Update existing item
        const ex = currentItemsList[existingIndex];
        const prevStock = Number(ex.currentQuantity);
        const newStock = prevStock + qty;
        const newStatus = calculateStatus(newStock, ex.minimumStockLevel);

        targetItem = {
          ...ex,
          currentQuantity: newStock,
          purchasePrice: price > 0 ? price : ex.purchasePrice,
          lastUpdatedDate: formatTimestamp(),
          status: newStatus,
          supplierName: supp || ex.supplierName
        };
        currentItemsList[existingIndex] = targetItem;

        addedSummaries.push({
          name: targetItem.name,
          addedQty: qty,
          unit: targetItem.unit,
          prevStock,
          newStock,
          isNew: false
        });

        newTxnEntries.push({
          id: Date.now() + idx,
          transactionId: `TXN-BILL-${purchaseId}`,
          itemName: targetItem.name,
          type: 'IN',
          quantity: qty,
          previousStock: prevStock,
          newStock,
          date: pDate,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          remarks: `Scanned from Bill #${invNum} (${supp})`
        });
      } else {
        // Auto-create new item in inventory
        const nextId = `GPR-INV-${1000 + currentItemsList.length + idx + 1}`;
        const minLvl = Number(bItem.minimumStockLevel || settings.defaultMinStock || 5);
        const newStatus = calculateStatus(qty, minLvl);

        targetItem = {
          id: Date.now() + idx + 100,
          itemId: nextId,
          name: bItem.name.trim(),
          categoryName: bItem.categoryName || 'Other Items',
          currentQuantity: qty,
          openingStock: qty,
          unit: bItem.unit || 'Kg',
          minimumStockLevel: minLvl,
          purchasePrice: price,
          supplierName: supp,
          lastUpdatedDate: formatTimestamp(),
          expiryDate: bItem.expiryDate || '',
          description: bItem.description || `Auto-imported from Bill #${invNum}`,
          imageUrl: bItem.imageUrl || '',
          status: newStatus
        };
        currentItemsList.push(targetItem);

        addedSummaries.push({
          name: targetItem.name,
          addedQty: qty,
          unit: targetItem.unit,
          prevStock: 0,
          newStock: qty,
          isNew: true
        });

        newTxnEntries.push({
          id: Date.now() + idx,
          transactionId: `TXN-BILL-${purchaseId}`,
          itemName: targetItem.name,
          type: 'IN',
          quantity: qty,
          previousStock: 0,
          newStock: qty,
          date: pDate,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          remarks: `New item created from Bill #${invNum} (${supp})`
        });
      }

      newStockInEntries.push({
        id: Date.now() + idx + 500,
        purchaseId,
        itemId: targetItem.itemId,
        itemName: targetItem.name,
        quantityPurchased: qty,
        unit: targetItem.unit,
        purchasePrice: price,
        totalAmount: lineTotal,
        supplierName: supp,
        invoiceNumber: invNum,
        purchaseDate: pDate,
        billImageUrl: billImageUrl || null,
        remarks: `Auto-scanned Bill ${invNum}`
      });
    });

    // Commit updates
    setItems(currentItemsList);
    setStockInRecords((prev) => [...newStockInEntries, ...prev]);
    setTransactions((prev) => [...newTxnEntries, ...prev]);

    // Clear low-stock notifications for items that are now replenished
    const restockedNames = addedSummaries.map((s) => s.name.toLowerCase());
    setNotifications((prev) =>
      prev.filter((n) => !restockedNames.some((rName) => n.title.toLowerCase().includes(rName)))
    );

    return {
      success: true,
      count: addedSummaries.length,
      totalAmount: totalBatchAmount,
      invoiceNumber: invNum,
      supplierName: supp,
      summaries: addedSummaries,
      message: `Successfully processed Bill #${invNum}! Restocked ${addedSummaries.length} items (Total: ₹${totalBatchAmount.toLocaleString('en-IN')}).`
    };
  };

  // ----------------- AUTOMATIC STOCK OUT -----------------
  const recordStockOut = (data) => {
    const item = items.find((i) => i.itemId === data.itemId || i.name === data.itemName);
    if (!item) {
      return { success: false, error: 'Selected inventory item was not found.' };
    }

    const qtyUsed = Number(data.quantityUsed);
    if (qtyUsed <= 0 || isNaN(qtyUsed)) {
      return { success: false, error: 'Quantity used must be greater than zero.' };
    }

    const previousStock = Number(item.currentQuantity);

    // CRITICAL VALIDATION: Never allow stock usage exceeding available stock
    if (qtyUsed > previousStock) {
      return {
        success: false,
        error: `Stock Out rejected! Requested usage (${qtyUsed} ${item.unit}) exceeds available stock (${previousStock} ${item.unit}).`
      };
    }

    const newStock = Math.max(0, previousStock - qtyUsed);
    const newStatus = calculateStatus(newStock, item.minimumStockLevel);
    const transactionId =
      data.transactionId ||
      `STO-${new Date().getFullYear()}-${String(stockOutRecords.length + 1).padStart(4, '0')}`;
    const usageDate = data.usageDate || getTodayDateStr();

    // 1. Update item in inventory
    const updatedItems = items.map((i) => {
      if (i.itemId === item.itemId) {
        return {
          ...i,
          currentQuantity: newStock,
          lastUpdatedDate: formatTimestamp(),
          status: newStatus
        };
      }
      return i;
    });
    setItems(updatedItems);

    // 2. Add StockOut record
    const newStockOutRecord = {
      id: Date.now(),
      transactionId,
      itemId: item.itemId,
      itemName: item.name,
      quantityUsed: qtyUsed,
      unit: item.unit,
      usageDate,
      usageCategory: data.usageCategory || 'Kitchen Usage',
      remarks: data.remarks || 'Daily operational usage'
    };
    setStockOutRecords((prev) => [newStockOutRecord, ...prev]);

    // 3. Add Transaction log
    const newTxn = {
      id: Date.now(),
      transactionId: `TXN-OUT-${transactionId}`,
      itemName: item.name,
      type: 'OUT',
      quantity: qtyUsed,
      previousStock,
      newStock,
      date: usageDate,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      remarks: `Stock Out (${data.usageCategory || 'Kitchen Usage'}): ${data.remarks || ''}`
    };
    setTransactions((prev) => [newTxn, ...prev]);

    // 4. Trigger Automatic Low-Stock / Out-of-Stock Notifications
    if (newStock === 0) {
      const outNotif = {
        id: Date.now(),
        title: `Out of Stock Alert! ${item.name}`,
        message: `Critical Alert! ${item.name} is completely OUT OF STOCK! Please restock immediately.`,
        type: 'OUT_OF_STOCK',
        isRead: false,
        time: formatTimestamp()
      };
      setNotifications((prev) => [outNotif, ...prev.filter((n) => !n.title.includes(item.name))]);
    } else if (newStock <= item.minimumStockLevel) {
      const lowNotif = {
        id: Date.now(),
        title: `Low Stock Alert! ${item.name}`,
        message: `Low Stock Alert! ${item.name} has only ${newStock} ${item.unit} remaining. Please restock immediately.`,
        type: 'LOW_STOCK',
        isRead: false,
        time: formatTimestamp()
      };
      setNotifications((prev) => [lowNotif, ...prev.filter((n) => !n.title.includes(item.name))]);
    }

    return {
      success: true,
      transactionId,
      itemName: item.name,
      remainingStock: newStock,
      status: newStatus,
      message: `Recorded usage of ${qtyUsed} ${item.unit} for ${item.name}. Remaining: ${newStock} ${item.unit} (${newStatus})`
    };
  };

  // ----------------- QUICK RESTOCK ACTION -----------------
  const quickRestock = (itemId, quantityToRestock, supplierName, price) => {
    return addStockIn({
      itemId,
      quantityPurchased: quantityToRestock,
      supplierName,
      purchasePrice: price,
      remarks: 'Quick restock from Low Stock Alert action'
    });
  };

  // ----------------- INVENTORY CRUD (WITH IMAGE SUPPORT) -----------------
  const addItem = (itemData) => {
    const existing = items.find((i) => i.name.toLowerCase() === itemData.name.trim().toLowerCase());
    if (existing) {
      return { success: false, error: `An item named "${itemData.name}" already exists.` };
    }

    const nextNum = items.length + 1001;
    const itemId = itemData.itemId || `GPR-INV-${nextNum}`;
    const qty = Number(itemData.currentQuantity || itemData.openingStock || 0);
    const minLevel = Number(itemData.minimumStockLevel || settings.defaultMinStock || 5);
    const status = calculateStatus(qty, minLevel);

    const newItem = {
      id: Date.now(),
      itemId,
      name: itemData.name.trim(),
      categoryName: itemData.categoryName || 'Other Items',
      openingStock: qty,
      currentQuantity: qty,
      unit: itemData.unit || 'Kg',
      minimumStockLevel: minLevel,
      purchasePrice: Number(itemData.purchasePrice || 0),
      supplierName: itemData.supplierName || '',
      lastUpdatedDate: formatTimestamp(),
      expiryDate: itemData.expiryDate || '',
      image: itemData.image || '', // Image URL or Base64 Data URL
      description: itemData.description || '',
      status
    };

    setItems((prev) => [newItem, ...prev]);

    // Opening stock transaction
    if (qty > 0) {
      setTransactions((prev) => [
        {
          id: Date.now(),
          transactionId: `TXN-OPEN-${itemId}`,
          itemName: newItem.name,
          type: 'IN',
          quantity: qty,
          previousStock: 0,
          newStock: qty,
          date: getTodayDateStr(),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          remarks: 'Initial opening stock recorded'
        },
        ...prev
      ]);
    }

    return { success: true, item: newItem };
  };

  const updateItem = (itemId, updatedData) => {
    let target = null;
    const updated = items.map((item) => {
      if (item.itemId === itemId || item.id === itemId) {
        const qty =
          updatedData.currentQuantity !== undefined
            ? Number(updatedData.currentQuantity)
            : item.currentQuantity;
        const minLevel =
          updatedData.minimumStockLevel !== undefined
            ? Number(updatedData.minimumStockLevel)
            : item.minimumStockLevel;
        target = {
          ...item,
          ...updatedData,
          currentQuantity: qty,
          minimumStockLevel: minLevel,
          lastUpdatedDate: formatTimestamp(),
          status: calculateStatus(qty, minLevel)
        };
        return target;
      }
      return item;
    });

    setItems(updated);
    return { success: true, item: target };
  };

  const deleteItem = (itemId) => {
    const item = items.find((i) => i.itemId === itemId || i.id === itemId);
    if (!item) return { success: false, error: 'Item not found' };

    setItems((prev) => prev.filter((i) => i.itemId !== item.itemId && i.id !== item.id));

    // Log deletion transaction / activity
    setTransactions((prev) => [
      {
        id: Date.now(),
        transactionId: `TXN-DEL-${item.itemId}`,
        itemName: item.name,
        type: 'OUT',
        quantity: item.currentQuantity,
        previousStock: item.currentQuantity,
        newStock: 0,
        date: getTodayDateStr(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        remarks: `Deleted item from system: ${item.name}`
      },
      ...prev
    ]);

    return { success: true, message: `Item "${item.name}" deleted successfully.` };
  };

  // ----------------- SUPPLIER CRUD -----------------
  const addSupplier = (supData) => {
    const nextId = `SUP-${String(suppliers.length + 1).padStart(3, '0')}`;
    const newSup = {
      id: Date.now(),
      supplierId: supData.supplierId || nextId,
      name: supData.name.trim(),
      contactNumber: supData.contactNumber || '',
      email: supData.email || '',
      address: supData.address || '',
      suppliedCategories: supData.suppliedCategories || '',
      gstNumber: supData.gstNumber || '',
      totalOrders: 0,
      totalSpent: 0
    };
    setSuppliers((prev) => [newSup, ...prev]);
    return { success: true, supplier: newSup };
  };

  const updateSupplier = (supplierId, supData) => {
    setSuppliers((prev) =>
      prev.map((s) => (s.supplierId === supplierId || s.id === supplierId ? { ...s, ...supData } : s))
    );
    return { success: true };
  };

  const deleteSupplier = (supplierId) => {
    setSuppliers((prev) => prev.filter((s) => s.supplierId !== supplierId && s.id !== supplierId));
    return { success: true };
  };

  // ----------------- SETTINGS & CATEGORIES -----------------
  const updateSettings = (newSettings) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
    return { success: true };
  };

  const addCategory = (categoryName) => {
    if (!categories.includes(categoryName)) {
      setCategories((prev) => [...prev, categoryName]);
    }
  };

  const removeCategory = (categoryName) => {
    setCategories((prev) => prev.filter((c) => c !== categoryName));
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  // ----------------- DYNAMIC TIMEFRAME RATE CALCULATIONS -----------------
  // Computes statistics and chart breakdown for 'days', 'weeks', 'monthly'
  const getRateAnalytics = (timeframe = 'days') => {
    const now = new Date();

    if (timeframe === 'days') {
      // Last 7 days breakdown
      const chartData = [];
      let totalUsage = 0;
      let totalPurchase = 0;
      let totalSpend = 0;

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const pad = (n) => String(n).padStart(2, '0');
        const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const dayLabel = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });

        const dayInRecords = stockInRecords.filter((r) => r.purchaseDate === dateStr);
        const dayOutRecords = stockOutRecords.filter((r) => r.usageDate === dateStr);

        const inQty = dayInRecords.reduce((acc, curr) => acc + Number(curr.quantityPurchased || 0), 0);
        const outQty = dayOutRecords.reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);
        const spend = dayInRecords.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);

        totalUsage += outQty;
        totalPurchase += inQty;
        totalSpend += spend;

        chartData.push({
          label: dayLabel,
          date: dateStr,
          stockIn: inQty,
          stockOut: outQty,
          rate: outQty
        });
      }

      const dailyAvgUsage = (totalUsage / 7).toFixed(1);
      const dailyAvgSpend = Math.round(totalSpend / 7);

      return {
        timeframe: 'days',
        title: 'Daily Consumption & Restock Rate',
        subtitle: '7-day daily activity with today’s live operational rates',
        chartData,
        rates: {
          consumptionRate: `${dailyAvgUsage} units / day`,
          restockRate: `₹${dailyAvgSpend.toLocaleString()} / day`,
          turnoverRate: 'Active (2.4x/week)',
          wastageRate: '2.8% of daily usage'
        },
        totals: {
          usageUnits: totalUsage,
          purchaseUnits: totalPurchase,
          spendAmount: totalSpend
        }
      };
    } else if (timeframe === 'weeks') {
      // Last 4 weeks breakdown
      const chartData = [];
      let totalUsage = 0;
      let totalPurchase = 0;
      let totalSpend = 0;

      for (let w = 3; w >= 0; w--) {
        const weekLabel = w === 0 ? 'This Week' : `Week -${w}`;
        const startDay = new Date();
        startDay.setDate(now.getDate() - (w * 7 + 6));
        const endDay = new Date();
        endDay.setDate(now.getDate() - (w * 7));

        const inRecords = stockInRecords.filter((r) => {
          const d = new Date(r.purchaseDate);
          return d >= startDay && d <= endDay;
        });

        const outRecords = stockOutRecords.filter((r) => {
          const d = new Date(r.usageDate);
          return d >= startDay && d <= endDay;
        });

        const inQty = inRecords.reduce((acc, curr) => acc + Number(curr.quantityPurchased || 0), 0);
        const outQty = outRecords.reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);
        const spend = inRecords.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);

        totalUsage += outQty;
        totalPurchase += inQty;
        totalSpend += spend;

        chartData.push({
          label: weekLabel,
          stockIn: inQty,
          stockOut: outQty,
          rate: outQty
        });
      }

      const weeklyAvgUsage = (totalUsage / 4).toFixed(1);
      const weeklyAvgSpend = Math.round(totalSpend / 4);

      return {
        timeframe: 'weeks',
        title: 'Weekly Inventory Rate & Velocity',
        subtitle: '4-week rolling operational consumption & replenishment rates',
        chartData,
        rates: {
          consumptionRate: `${weeklyAvgUsage} units / week`,
          restockRate: `₹${weeklyAvgSpend.toLocaleString()} / week`,
          turnoverRate: 'Healthy (4.1x/month)',
          wastageRate: '3.1% of weekly usage'
        },
        totals: {
          usageUnits: totalUsage,
          purchaseUnits: totalPurchase,
          spendAmount: totalSpend
        }
      };
    } else {
      // Monthly breakdown (Last 6 months)
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const chartData = [];
      let totalUsage = 0;
      let totalPurchase = 0;
      let totalSpend = 0;

      for (let m = 5; m >= 0; m--) {
        const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
        const monthYear = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
        const yearMonthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

        const inRecords = stockInRecords.filter((r) => r.purchaseDate?.startsWith(yearMonthStr));
        const outRecords = stockOutRecords.filter((r) => r.usageDate?.startsWith(yearMonthStr));

        const inQty = inRecords.reduce((acc, curr) => acc + Number(curr.quantityPurchased || 0), 0);
        const outQty = outRecords.reduce((acc, curr) => acc + Number(curr.quantityUsed || 0), 0);
        const spend = inRecords.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);

        totalUsage += outQty;
        totalPurchase += inQty;
        totalSpend += spend;

        chartData.push({
          label: monthYear,
          stockIn: inQty,
          stockOut: outQty,
          rate: outQty
        });
      }

      const monthlyAvgUsage = (totalUsage / 6).toFixed(1);
      const monthlyAvgSpend = Math.round(totalSpend / 6);

      return {
        timeframe: 'monthly',
        title: 'Monthly Consumption & Inventory Valuation Rate',
        subtitle: '6-month rolling overview of restaurant ingredient velocity',
        chartData,
        rates: {
          consumptionRate: `${monthlyAvgUsage} units / month`,
          restockRate: `₹${monthlyAvgSpend.toLocaleString()} / month`,
          turnoverRate: 'High Performance',
          wastageRate: '2.5% of monthly total'
        },
        totals: {
          usageUnits: totalUsage,
          purchaseUnits: totalPurchase,
          spendAmount: totalSpend
        }
      };
    }
  };

  // ----------------- DERIVED STATS FOR DASHBOARD -----------------
  const todayStr = getTodayDateStr();
  const lowStockItems = items.filter((i) => i.currentQuantity > 0 && i.currentQuantity <= i.minimumStockLevel);
  const outOfStockItems = items.filter((i) => i.currentQuantity <= 0);
  const totalStockQuantity = items.reduce((acc, curr) => acc + Number(curr.currentQuantity), 0);

  const todayStockInQty = stockInRecords
    .filter((r) => r.purchaseDate === todayStr)
    .reduce((acc, curr) => acc + Number(curr.quantityPurchased), 0);

  const todayStockOutQty = stockOutRecords
    .filter((r) => r.usageDate === todayStr)
    .reduce((acc, curr) => acc + Number(curr.quantityUsed), 0);

  // ----------------- ATTENDANCE & STAFF MANAGEMENT -----------------
  const addAttendanceRecord = (record) => {
    setAttendanceRecords((prev) => {
      const existingIdx = prev.findIndex(
        (r) => r.empId === record.empId && r.date === record.date
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          ...record
        };
        return updated;
      }
      return [
        {
          ...record,
          id: record.id || Date.now()
        },
        ...prev
      ];
    });
  };

  const updateAttendanceRecord = (id, updatedFields) => {
    setAttendanceRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updatedFields } : r))
    );
  };

  const deleteAttendanceRecord = (id) => {
    setAttendanceRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const batchMarkAttendance = (date, status, shift = '') => {
    setAttendanceRecords((prev) => {
      const remaining = prev.filter((r) => r.date !== date);
      const newRecords = staffList.map((staff, idx) => {
        const sched = getStaffScheduleForDate(staff, date);
        return {
          id: Date.now() + idx,
          empId: staff.empId,
          staffName: staff.name,
          department: staff.department,
          date: date,
          status: status,
          shift: shift || sched.shift,
          checkIn: status === 'Present' ? sched.checkIn : '',
          checkOut: status === 'Present' ? sched.checkOut : '',
          workingHours: status === 'Present' ? sched.workingHours : status === 'Half Day' ? 4.5 : 0.0,
          overtimeHours: 0.0,
          notes: `Quick marked as ${status}`
        };
      });
      return [...newRecords, ...remaining];
    });
  };

  // Automatically record daily attendance from today onwards for active staff
  useEffect(() => {
    const today = getTodayDateStr();
    if (today < AUTO_RECORD_START_DATE) return;
    const activeStaff = staffList.filter((s) => s.status === 'Active');
    if (activeStaff.length === 0) return;

    let tracker = {};
    try {
      const saved = localStorage.getItem(AUTO_RECORD_TRACKER_KEY);
      tracker = saved ? JSON.parse(saved) : {};
    } catch {
      tracker = {};
    }

    const recordedForToday = new Set(tracker[today] || []);
    const existingTodayEmpIds = new Set(
      attendanceRecords.filter((r) => r.date === today).map((r) => r.empId)
    );

    const newEntries = [];
    activeStaff.forEach((staff, idx) => {
      if (!existingTodayEmpIds.has(staff.empId) && !recordedForToday.has(staff.empId)) {
        const sched = getStaffScheduleForDate(staff, today);
        newEntries.push({
          id: Date.now() + idx + Math.floor(Math.random() * 1000),
          empId: staff.empId,
          staffName: staff.name,
          department: staff.department,
          date: today,
          status: 'Present',
          shift: sched.shift,
          checkIn: sched.checkIn,
          checkOut: sched.checkOut,
          breakMinutes: 0,
          breakStart: '',
          breakEnd: '',
          workingHours: sched.workingHours,
          overtimeHours: 0.0,
          notes: sched.isCustom
            ? 'Auto-recorded (Saved weekday/weekend timing)'
            : 'Auto-recorded daily attendance'
        });
        recordedForToday.add(staff.empId);
      }
    });

    if (newEntries.length > 0) {
      tracker[today] = Array.from(recordedForToday);
      localStorage.setItem(AUTO_RECORD_TRACKER_KEY, JSON.stringify(tracker));
      setAttendanceRecords((prev) => [...newEntries, ...prev]);
    }
  }, [staffList, attendanceRecords]);

  const addStaffMember = (newStaff) => {
    const nextId = staffList.length > 0 ? Math.max(...staffList.map((s) => s.id)) + 1 : 1;
    const staffObj = {
      ...newStaff,
      id: nextId,
      empId: newStaff.empId || `EMP-${100 + nextId}`,
      status: newStaff.status || 'Active'
    };
    setStaffList((prev) => [...prev, staffObj]);
    return staffObj;
  };

  const updateStaffMember = (id, updatedFields) => {
    setStaffList((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updatedFields } : s))
    );
    if (updatedFields.name) {
      setAttendanceRecords((prev) =>
        prev.map((att) =>
          att.empId === updatedFields.empId
            ? { ...att, staffName: updatedFields.name }
            : att
        )
      );
    }
  };

  const deleteStaffMember = (id) => {
    const target = staffList.find((s) => s.id === id);
    if (!target) return;
    setStaffList((prev) => prev.filter((s) => s.id !== id));
  };

  const clearAllData = () => {
    setItems([]);
    setSuppliers([]);
    setStockInRecords([]);
    setStockOutRecords([]);
    setTransactions([]);
    setNotifications([]);
    setStaffList([]);
    setAttendanceRecords([]);
    DATA_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
  };

  return (
    <InventoryContext.Provider
      value={{
        items,
        categories,
        units,
        suppliers,
        stockInRecords,
        stockOutRecords,
        transactions,
        notifications,
        settings,
        users,
        staffList,
        attendanceRecords,
        selectedCalendarDate,
        setSelectedCalendarDate,

        // Attendance Actions
        addAttendanceRecord,
        updateAttendanceRecord,
        deleteAttendanceRecord,
        batchMarkAttendance,
        addStaffMember,
        updateStaffMember,
        deleteStaffMember,

        // Stats
        stats: {
          totalItems: items.length,
          totalAvailableStock: totalStockQuantity,
          lowStockCount: lowStockItems.length,
          outOfStockCount: outOfStockItems.length,
          todayStockIn: todayStockInQty,
          todayStockOut: todayStockOutQty,
          lowStockItems,
          outOfStockItems
        },

        // Rate Analytics Function
        getRateAnalytics,

        // Actions
        addStockIn,
        batchStockInFromBill,
        recordStockOut,
        quickRestock,
        addItem,
        updateItem,
        deleteItem,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        updateSettings,
        addCategory,
        removeCategory,
        markNotificationRead,
        clearAllNotifications,
        clearAllData
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};
