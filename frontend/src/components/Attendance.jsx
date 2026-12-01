import React, { useState, useMemo } from 'react';
import {
  Calendar,
  CalendarDays,
  Clock,
  UserCheck,
  UserX,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Edit3,
  Trash2,
  Plus,
  Search,
  Filter,
  Download,
  RefreshCw,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Save,
  X,
  ShieldAlert,
  Sparkles,
  Timer,
  Check,
  Briefcase,
  Phone,
  Mail,
  SlidersHorizontal
} from 'lucide-react';
import { useInventory, getStaffScheduleForDate, isWeekendDate } from '../context/InventoryContext';
import * as XLSX from 'xlsx';

const SHIFTS = [
  'Morning (07:00 - 16:00)',
  'General (09:00 - 18:00)',
  'Evening (14:00 - 23:00)',
  'Night (22:00 - 06:00)',
  'Weekday (12:00 PM - 10:00 PM)',
  'Weekend (01:00 PM - 11:00 PM)'
];

const DEPARTMENTS = ['All', 'Kitchen', 'Store', 'Service', 'Cleaning', 'Management'];

const HOURS_12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

const parseTime24 = (time24) => {
  if (!time24 || !time24.includes(':')) {
    return { hour12: '09', minute: '00', period: 'AM' };
  }
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const minute = String(Number(mStr) || 0).padStart(2, '0');
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return {
    hour12: String(h12).padStart(2, '0'),
    minute,
    period
  };
};

const toTime24 = (hour12, minute, period) => {
  let h = Number(hour12);
  if (period === 'AM') {
    if (h === 12) h = 0;
  } else {
    if (h !== 12) h += 12;
  }
  return `${String(h).padStart(2, '0')}:${String(Number(minute) || 0).padStart(2, '0')}`;
};

const formatTime12h = (time24) => {
  if (!time24 || !time24.includes(':')) return '';
  const { hour12, minute, period } = parseTime24(time24);
  return `${hour12}:${minute} ${period}`;
};

const TimePicker12h = ({ value, onChange, compact = false }) => {
  const { hour12, minute, period } = parseTime24(value);

  const handleUpdate = (newH, newM, newP) => {
    onChange(toTime24(newH, newM, newP));
  };

  return (
    <div
      className={`flex items-center gap-1 ${
        compact
          ? 'bg-white border border-gray-200 rounded-lg px-1.5 py-1'
          : 'bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5 justify-between'
      }`}
    >
      <div className="flex items-center gap-0.5">
        <select
          value={hour12}
          onChange={(e) => handleUpdate(e.target.value, minute, period)}
          className="bg-transparent font-mono font-bold text-gray-800 text-xs focus:outline-none cursor-pointer"
          aria-label="Hour"
        >
          {HOURS_12.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className="font-bold text-gray-400 text-xs">:</span>
        <select
          value={minute}
          onChange={(e) => handleUpdate(hour12, e.target.value, period)}
          className="bg-transparent font-mono font-bold text-gray-800 text-xs focus:outline-none cursor-pointer"
          aria-label="Minute"
        >
          {MINUTES_60.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center bg-gray-200/70 rounded-lg p-0.5 gap-0.5">
        {['AM', 'PM'].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => handleUpdate(hour12, minute, p)}
            className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all ${
              period === p
                ? 'bg-[#1E824C] text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
};

const STATUS_CONFIG = {
  Present: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    badge: 'bg-emerald-600 text-white',
    dot: 'bg-emerald-500',
    icon: CheckCircle2
  },
  Absent: {
    bg: 'bg-red-50 text-red-700 border-red-200',
    badge: 'bg-red-600 text-white',
    dot: 'bg-red-500',
    icon: XCircle
  },
  Late: {
    bg: 'bg-amber-50 text-amber-700 border-amber-200',
    badge: 'bg-amber-600 text-white',
    dot: 'bg-amber-500',
    icon: Clock
  },
  'Half Day': {
    bg: 'bg-orange-50 text-orange-700 border-orange-200',
    badge: 'bg-orange-600 text-white',
    dot: 'bg-orange-500',
    icon: Timer
  },
  'On Leave': {
    bg: 'bg-purple-50 text-purple-700 border-purple-200',
    badge: 'bg-purple-600 text-white',
    dot: 'bg-purple-500',
    icon: UserX
  }
};

const Attendance = () => {
  const {
    staffList,
    attendanceRecords,
    addAttendanceRecord,
    updateAttendanceRecord,
    deleteAttendanceRecord,
    batchMarkAttendance,
    addStaffMember,
    updateStaffMember,
    deleteStaffMember,
    selectedCalendarDate,
    setSelectedCalendarDate
  } = useInventory();

  // Active view tab: 'daily' | 'history' | 'staff'
  const [activeTab, setActiveTab] = useState('daily');

  // Selected date synced with global calendar date (local YYYY-MM-DD)
  const getTodayStr = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  };
  const selectedDate = selectedCalendarDate || getTodayStr();
  const setSelectedDate = (date) => setSelectedCalendarDate(date);

  // Edit Mode Toggle (Master switch for table inline edits)
  const [isEditMode, setIsEditMode] = useState(false);

  // Filters
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null); // record to delete
  const [staffDeleteConfirm, setStaffDeleteConfirm] = useState(null); // staff to delete

  // In-flight edit state for modal
  const [recordForm, setRecordForm] = useState({
    id: null,
    empId: '',
    staffName: '',
    department: 'Kitchen',
    date: getTodayStr(),
    status: 'Present',
    shift: 'General (09:00 - 18:00)',
    checkIn: '09:00',
    checkOut: '18:00',
    workingHours: 9.0,
    overtimeHours: 0.0,
    notes: ''
  });

  // Staff profile modal form
  const [staffForm, setStaffForm] = useState({
    id: null,
    empId: '',
    name: '',
    role: '',
    department: 'Kitchen',
    phone: '',
    email: '',
    defaultShift: 'Morning (07:00 - 16:00)',
    status: 'Active'
  });

  // Inline editing state for daily table: { [empId]: { status, shift, checkIn, checkOut, workingHours, notes } }
  const [inlineEdits, setInlineEdits] = useState({});

  // Feedback notifications
  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ---------------- DATE NAVIGATION ----------------
  const changeDateByDays = (delta) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + delta);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  // ---------------- DAILY ATTENDANCE COMPUTATIONS ----------------
  const dailyRecordsMap = useMemo(() => {
    const map = {};
    attendanceRecords
      .filter((r) => r.date === selectedDate)
      .forEach((r) => {
        map[r.empId] = r;
      });
    return map;
  }, [attendanceRecords, selectedDate]);

  // Combined staff + attendance list for selected date
  const dailyStaffList = useMemo(() => {
    return staffList
      .filter((s) => s.status === 'Active')
      .map((staff) => {
        const record = dailyRecordsMap[staff.empId];
        return {
          staff,
          record: record || null,
          hasRecord: !!record
        };
      })
      .filter(({ staff, record }) => {
        const matchesDept = deptFilter === 'All' || staff.department === deptFilter;
        const currentStatus = record ? record.status : 'Not Marked';
        const matchesStatus = statusFilter === 'All' || currentStatus === statusFilter;
        const matchesSearch =
          !searchQuery.trim() ||
          staff.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          staff.empId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (staff.role || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (staff.department || '').toLowerCase().includes(searchQuery.toLowerCase());
        return matchesDept && matchesStatus && matchesSearch;
      });
  }, [staffList, dailyRecordsMap, deptFilter, statusFilter, searchQuery]);

  // Filtered Staff Roster for Tab 3 (respects Search, Dept, and Status filters)
  const filteredStaffRoster = useMemo(() => {
    return staffList.filter((staff) => {
      const matchesDept = deptFilter === 'All' || staff.department === deptFilter;
      const record = dailyRecordsMap[staff.empId];
      const currentStatus = record ? record.status : 'Not Marked';
      const matchesStatus = statusFilter === 'All' || currentStatus === statusFilter;
      const matchesSearch =
        !searchQuery.trim() ||
        staff.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.empId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (staff.role || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (staff.department || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesDept && matchesStatus && matchesSearch;
    });
  }, [staffList, dailyRecordsMap, deptFilter, statusFilter, searchQuery]);

  // KPI Statistics for the selected date
  const stats = useMemo(() => {
    const totalActiveStaff = staffList.filter((s) => s.status === 'Active').length;
    const records = attendanceRecords.filter((r) => r.date === selectedDate);
    const present = records.filter((r) => r.status === 'Present').length;
    const absent = records.filter((r) => r.status === 'Absent').length;
    const late = records.filter((r) => r.status === 'Late').length;
    const halfDay = records.filter((r) => r.status === 'Half Day').length;
    const onLeave = records.filter((r) => r.status === 'On Leave').length;
    const marked = records.length;
    const unmarked = Math.max(0, totalActiveStaff - marked);
    const effectivePresent = present + late + halfDay * 0.5;
    const rate = totalActiveStaff > 0 ? Math.round((effectivePresent / totalActiveStaff) * 100) : 0;

    return {
      totalActiveStaff,
      present,
      absent,
      late,
      halfDay,
      onLeave,
      marked,
      unmarked,
      rate
    };
  }, [staffList, attendanceRecords, selectedDate]);

  // ---------------- TIME / WORKING HOURS HELPER ----------------
  const calculateDiffMinutes = (startTime, endTime) => {
    if (!startTime || !endTime) return 0;
    const [inH, inM] = startTime.split(':').map(Number);
    const [outH, outM] = endTime.split(':').map(Number);
    let diffMinutes = outH * 60 + outM - (inH * 60 + inM);
    if (diffMinutes < 0) diffMinutes += 24 * 60; // Crosses midnight
    return diffMinutes;
  };

  const calculateHours = (inTime, outTime, breakMins = 0) => {
    if (!inTime || !outTime) return 0;
    const diffMinutes = calculateDiffMinutes(inTime, outTime);
    const netMinutes = Math.max(0, diffMinutes - (Number(breakMins) || 0));
    return Number((netMinutes / 60).toFixed(1));
  };

  // ---------------- ACTION HANDLERS ----------------
  const handleQuickMark = (staff, status) => {
    const existing = dailyRecordsMap[staff.empId];
    const sched = getStaffScheduleForDate(staff, selectedDate);
    const isWorkingStatus = status === 'Present' || status === 'Late';
    const checkIn = isWorkingStatus
      ? existing?.checkIn || sched.checkIn
      : status === 'Half Day'
      ? existing?.checkIn || sched.checkIn
      : '';
    const checkOut = isWorkingStatus
      ? existing?.checkOut || sched.checkOut
      : status === 'Half Day'
      ? existing?.checkOut || '13:30'
      : '';
    const hours = isWorkingStatus
      ? existing?.workingHours && existing.workingHours > 0
        ? existing.workingHours
        : sched.workingHours
      : status === 'Half Day'
      ? 4.5
      : 0.0;

    const payload = {
      id: existing ? existing.id : Date.now() + Math.random(),
      empId: staff.empId,
      staffName: staff.name,
      department: staff.department,
      date: selectedDate,
      status: status,
      shift: existing ? existing.shift : sched.shift,
      checkIn,
      checkOut,
      workingHours: hours,
      overtimeHours: isWorkingStatus ? existing?.overtimeHours || 0 : 0,
      notes: existing?.notes && !existing.notes.startsWith('Marked as ')
        ? existing.notes
        : `Marked as ${status}`
    };

    addAttendanceRecord(payload);
    showToast(`Marked ${staff.name} as ${status}`);
  };

  const handleBatchMarkAll = (status) => {
    batchMarkAttendance(selectedDate, status);
    showToast(`All active staff marked as ${status} for ${selectedDate}`);
  };

  // Inline editing handler
  const handleInlineChange = (empId, field, value) => {
    setInlineEdits((prev) => {
      const staffCurrent = prev[empId] || dailyRecordsMap[empId] || {
        status: 'Present',
        shift: 'General (09:00 - 18:00)',
        checkIn: '09:00',
        checkOut: '18:00',
        workingHours: 9.0,
        overtimeHours: 0.0,
        notes: ''
      };

      const updated = { ...staffCurrent, [field]: value };
      if (field === 'checkIn' || field === 'checkOut') {
        const hrs = calculateHours(
          field === 'checkIn' ? value : updated.checkIn,
          field === 'checkOut' ? value : updated.checkOut
        );
        updated.workingHours = hrs;
      }
      return { ...prev, [empId]: updated };
    });
  };

  const handleSaveInline = (staff) => {
    const draft = inlineEdits[staff.empId];
    if (!draft) return;
    const existing = dailyRecordsMap[staff.empId];

    const payload = {
      id: existing ? existing.id : Date.now(),
      empId: staff.empId,
      staffName: staff.name,
      department: staff.department,
      date: selectedDate,
      ...draft
    };

    addAttendanceRecord(payload);
    setInlineEdits((prev) => {
      const next = { ...prev };
      delete next[staff.empId];
      return next;
    });
    showToast(`Updated attendance for ${staff.name}`);
  };

  const handleSaveAllInline = () => {
    Object.keys(inlineEdits).forEach((empId) => {
      const staff = staffList.find((s) => s.empId === empId);
      if (staff) {
        handleSaveInline(staff);
      }
    });
    setIsEditMode(false);
    showToast('Saved all attendance changes successfully!');
  };

  // Open Edit Modal for a specific record (optional targetDate for Weekly/Monthly cells)
  const handleOpenEditModal = (staff, record, targetDate = selectedDate) => {
    if (record) {
      setRecordForm({
        breakMinutes: 0,
        breakStart: '',
        breakEnd: '',
        ...record
      });
    } else {
      const sched = getStaffScheduleForDate(staff, targetDate);
      setRecordForm({
        id: null,
        empId: staff.empId,
        staffName: staff.name,
        department: staff.department,
        date: targetDate,
        status: 'Present',
        shift: sched.shift,
        checkIn: sched.checkIn,
        checkOut: sched.checkOut,
        breakMinutes: 0,
        breakStart: '',
        breakEnd: '',
        workingHours: sched.workingHours,
        overtimeHours: 0.0,
        notes: ''
      });
    }
    setShowEditModal(true);
  };

  const handleSaveModalRecord = (e) => {
    e.preventDefault();
    if (!recordForm.empId || !recordForm.date) return;

    if (recordForm.id) {
      updateAttendanceRecord(recordForm.id, recordForm);
      showToast(`Updated record for ${recordForm.staffName}`);
    } else {
      addAttendanceRecord({
        ...recordForm,
        id: Date.now()
      });
      showToast(`Added attendance record for ${recordForm.staffName}`);
    }
    setShowEditModal(false);
  };

  const handleDeleteRecord = () => {
    if (deleteConfirm) {
      deleteAttendanceRecord(deleteConfirm.id);
      showToast(`Deleted attendance record for ${deleteConfirm.staffName}`);
      setDeleteConfirm(null);
    }
  };

  // Staff profile modal actions
  const handleOpenStaffModal = (staff = null) => {
    if (staff) {
      setStaffForm({ ...staff });
    } else {
      setStaffForm({
        id: null,
        empId: `EMP-${100 + staffList.length + 1}`,
        name: '',
        role: '',
        department: 'Kitchen',
        phone: '',
        email: '',
        defaultShift: 'Morning (07:00 - 16:00)',
        status: 'Active'
      });
    }
    setShowStaffModal(true);
  };

  const handleSaveStaff = (e) => {
    e.preventDefault();
    if (!staffForm.name || !staffForm.role) return;

    if (staffForm.id) {
      updateStaffMember(staffForm.id, staffForm);
      showToast(`Updated staff profile for ${staffForm.name}`);
    } else {
      addStaffMember(staffForm);
      showToast(`Added new employee ${staffForm.name}`);
    }
    setShowStaffModal(false);
  };

  const handleDeleteStaff = () => {
    if (staffDeleteConfirm) {
      deleteStaffMember(staffDeleteConfirm.id);
      showToast(`Removed staff member ${staffDeleteConfirm.name}`);
      setStaffDeleteConfirm(null);
    }
  };

  // ---------------- EXPORT ATTENDANCE ----------------
  const handleExportAttendance = () => {
    const dailyRows = dailyStaffList.map(({ staff, record }) => ({
      Date: selectedDate,
      'Employee ID': staff.empId,
      'Staff Name': staff.name,
      Department: staff.department,
      Role: staff.role,
      Status: record?.status || 'Unmarked',
      Shift: record?.shift || getStaffScheduleForDate(staff, selectedDate).shift,
      'Check In': record?.checkIn ? formatTime12h(record.checkIn) : '-',
      'Check Out': record?.checkOut ? formatTime12h(record.checkOut) : '-',
      'Break (Mins)': record?.breakMinutes || 0,
      'Working Hours': record?.workingHours || 0,
      'Overtime (OT)': record?.overtimeHours || 0,
      Notes: record?.notes || ''
    }));

    const workbook = XLSX.utils.book_new();
    const dailySheet = XLSX.utils.json_to_sheet(dailyRows);
    XLSX.utils.book_append_sheet(workbook, dailySheet, `Daily (${selectedDate})`);

    if (attendanceRecords.length > 0) {
      const allRows = attendanceRecords.map((r) => ({
        Date: r.date,
        'Employee ID': r.empId,
        'Staff Name': r.staffName,
        Department: r.department,
        Status: r.status,
        Shift: r.shift,
        'Check In': formatTime12h(r.checkIn) || '-',
        'Check Out': formatTime12h(r.checkOut) || '-',
        'Break (Mins)': r.breakMinutes || 0,
        'Working Hours': r.workingHours,
        'Overtime (OT)': r.overtimeHours,
        Notes: r.notes || ''
      }));
      const allSheet = XLSX.utils.json_to_sheet(allRows);
      XLSX.utils.book_append_sheet(workbook, allSheet, 'All Attendance Logs');
    }

    XLSX.writeFile(workbook, `GreenPark_Daily_Attendance_${selectedDate}.xlsx`);
    showToast(`Downloaded Excel sheet for ${selectedDate}!`);
  };

  // Fast lookup map: `${empId}_${date}` -> record
  const recordsByEmpAndDate = useMemo(() => {
    const map = {};
    attendanceRecords.forEach((r) => {
      map[`${r.empId}_${r.date}`] = r;
    });
    return map;
  }, [attendanceRecords]);

  // Helper to format YYYY-MM-DD from Date
  const toDateStr = (d) => {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  // ---------------- WEEKLY SHEET DATA (Mon - Sun) ----------------
  const weeklyDays = useMemo(() => {
    const base = new Date(`${selectedDate}T00:00:00`);
    const dayOfWeek = base.getDay(); // 0 = Sun
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMon);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        dateStr: toDateStr(d),
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
        isWeekend: d.getDay() === 0 || d.getDay() === 6,
        isToday: toDateStr(d) === getTodayStr()
      };
    });
  }, [selectedDate]);

  // ---------------- MONTHLY SHEET DATA ----------------
  const monthlyMeta = useMemo(() => {
    const base = new Date(`${selectedDate}T00:00:00`);
    const year = base.getFullYear();
    const month = base.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = base.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const d = new Date(year, month, i + 1);
      const dateStr = toDateStr(d);
      return {
        dayNum: i + 1,
        dayShort: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        dateStr,
        isWeekend: d.getDay() === 0 || d.getDay() === 6,
        isToday: dateStr === getTodayStr()
      };
    });
    return { year, month, monthLabel, days };
  }, [selectedDate]);

  const changeMonthBy = (delta) => {
    const base = new Date(`${selectedDate}T00:00:00`);
    const next = new Date(base.getFullYear(), base.getMonth() + delta, 1);
    setSelectedDate(toDateStr(next));
  };

  const monthlyStats = useMemo(() => {
    const monthDateSet = new Set(monthlyMeta.days.map((d) => d.dateStr));
    const monthRecords = attendanceRecords.filter((r) => monthDateSet.has(r.date));
    const presentCount = monthRecords.filter((r) => r.status === 'Present' || r.status === 'Late').length;
    const absentCount = monthRecords.filter((r) => r.status === 'Absent' || r.status === 'On Leave').length;
    const totalHours = monthRecords.reduce((sum, r) => sum + Number(r.workingHours || 0), 0);
    return {
      totalRecords: monthRecords.length,
      presentCount,
      absentCount,
      totalHours: Number(totalHours.toFixed(1))
    };
  }, [attendanceRecords, monthlyMeta]);

  const handleExportWeekly = () => {
    const rows = filteredStaffRoster.map((staff) => {
      const row = {
        'Employee ID': staff.empId,
        'Staff Name': staff.name,
        Department: staff.department,
        Role: staff.role
      };
      let present = 0;
      let totalHrs = 0;
      weeklyDays.forEach((d) => {
        const rec = recordsByEmpAndDate[`${staff.empId}_${d.dateStr}`];
        row[`${d.dayName} ${d.dayNum}`] = rec
          ? `${rec.status}${rec.checkIn ? ` (${formatTime12h(rec.checkIn)}-${formatTime12h(rec.checkOut)})` : ''}`
          : '-';
        if (rec?.status === 'Present' || rec?.status === 'Late') present++;
        totalHrs += Number(rec?.workingHours || 0);
      });
      row['Present Days'] = present;
      row['Total Hours'] = Number(totalHrs.toFixed(1));
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Weekly Sheet');
    XLSX.writeFile(wb, `GreenPark_Weekly_Attendance_${weeklyDays[0]?.dateStr}.xlsx`);
    showToast('Exported Weekly Attendance Sheet!');
  };

  const handleExportMonthly = () => {
    const rows = filteredStaffRoster.map((staff) => {
      const row = {
        'Employee ID': staff.empId,
        'Staff Name': staff.name,
        Department: staff.department
      };
      let present = 0;
      let absent = 0;
      let totalHrs = 0;
      monthlyMeta.days.forEach((d) => {
        const rec = recordsByEmpAndDate[`${staff.empId}_${d.dateStr}`];
        const short =
          rec?.status === 'Present'
            ? 'P'
            : rec?.status === 'Absent'
            ? 'A'
            : rec?.status === 'Late'
            ? 'L'
            : rec?.status === 'Half Day'
            ? 'HD'
            : rec?.status === 'On Leave'
            ? 'LV'
            : '-';
        row[`${d.dayNum}`] = short;
        if (rec?.status === 'Present' || rec?.status === 'Late') present++;
        if (rec?.status === 'Absent' || rec?.status === 'On Leave') absent++;
        totalHrs += Number(rec?.workingHours || 0);
      });
      row['Present'] = present;
      row['Absent/Leave'] = absent;
      row['Total Hours'] = Number(totalHrs.toFixed(1));
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Monthly Sheet');
    XLSX.writeFile(wb, `GreenPark_Monthly_Attendance_${monthlyMeta.monthLabel.replace(/\s+/g, '_')}.xlsx`);
    showToast('Exported Monthly Attendance Sheet!');
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-24 right-8 z-50 bg-gray-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold animate-bounce border border-emerald-500">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner & Control Bar */}
      <div className="bg-gradient-to-r from-[#DCFCE7] via-[#ECFDF5] to-[#D1FAE5] text-[#14532D] rounded-3xl p-5 sm:p-8 shadow-premium border border-emerald-300/70 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 text-[#1E824C] pointer-events-none flex items-center pr-10">
          <CalendarDays size={240} />
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 text-[#1E824C] text-xs font-bold border border-emerald-200/80 shadow-sm">
                <Sparkles size={13} />
                <span>Smart Shift & Attendance System</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100/90 text-emerald-800 text-[11px] font-bold border border-emerald-300/70">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Live Real-Time Sync</span>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#14532D]">
              Staff Attendance & Time Clock
            </h1>
            <p className="text-[#166534]/80 font-medium text-xs sm:text-sm mt-1 max-w-2xl">
              Track daily kitchen and store attendance, log working hours, manage shifts, and edit or delete records in real-time.
            </p>
          </div>

          {/* Quick Tab Switcher */}
          <div className="flex flex-wrap items-center gap-2 bg-white/85 p-1.5 rounded-2xl border border-emerald-200 shadow-sm self-start lg:self-center">
            <button
              onClick={() => setActiveTab('daily')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'daily'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md'
                  : 'text-[#14532D]/80 hover:bg-emerald-50 hover:text-[#1E824C]'
              }`}
            >
              <Calendar size={14} />
              <span>Daily Sheet</span>
            </button>
            <button
              onClick={() => setActiveTab('weekly')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'weekly'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md'
                  : 'text-[#14532D]/80 hover:bg-emerald-50 hover:text-[#1E824C]'
              }`}
            >
              <Clock size={14} />
              <span>Weekly Sheet</span>
            </button>
            <button
              onClick={() => setActiveTab('monthly')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'monthly'
                  ? 'bg-gradient-to-r from-[#1E824C] to-[#16A34A] text-white shadow-md'
                  : 'text-[#14532D]/80 hover:bg-emerald-50 hover:text-[#1E824C]'
              }`}
            >
              <CalendarDays size={14} />
              <span>Monthly Sheet</span>
            </button>
          </div>
        </div>

        {/* Date Selector & Mode Switch Bar (When in Daily tab) */}
        {activeTab === 'daily' && (
          <div className="mt-6 pt-6 border-t border-emerald-300/60 flex flex-wrap items-center justify-between gap-4 relative z-10">
            {/* Date Navigator */}
            <div className="flex items-center gap-2 bg-white/90 p-1.5 rounded-2xl border border-emerald-200 shadow-sm">
              <button
                onClick={() => changeDateByDays(-1)}
                className="p-2 rounded-xl hover:bg-emerald-50 text-[#1E824C] transition-colors"
                title="Previous Day"
              >
                <ChevronLeft size={16} />
              </button>

              <div className="flex items-center gap-2 px-3 py-1">
                <Calendar size={15} className="text-[#1E824C]" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent text-[#14532D] text-xs font-bold focus:outline-none cursor-pointer"
                />
              </div>

              <button
                onClick={() => changeDateByDays(1)}
                className="p-2 rounded-xl hover:bg-emerald-50 text-[#1E824C] transition-colors"
                title="Next Day"
              >
                <ChevronRight size={16} />
              </button>

              <button
                onClick={() => setSelectedDate(getTodayStr())}
                className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-[11px] font-bold text-[#14532D] transition-all ml-1"
              >
                Today
              </button>
            </div>

            {/* Edit Mode Master Toggle & Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* EDIT MODE TOGGLE */}
              <button
                onClick={() => {
                  if (isEditMode && Object.keys(inlineEdits).length > 0) {
                    handleSaveAllInline();
                  } else {
                    setIsEditMode(!isEditMode);
                  }
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 shadow-sm ${
                  isEditMode
                    ? 'bg-amber-400 text-gray-950 ring-4 ring-amber-300/40 animate-pulse'
                    : 'bg-white/90 hover:bg-white text-[#14532D] border border-emerald-300'
                }`}
                title="Toggle inline edit mode to directly modify attendance, shift, and hours"
              >
                <Edit3 size={15} />
                <span>{isEditMode ? '✓ SAVE EDIT MODE' : '✎ ENABLE EDIT MODE'}</span>
              </button>

              {/* Quick Mark All Present / Absent */}
              <button
                onClick={() => handleBatchMarkAll('Present')}
                className="px-3.5 py-2.5 rounded-xl bg-[#1E824C] hover:bg-[#166534] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
              >
                <CheckCircle2 size={15} />
                <span>Mark All Present</span>
              </button>

              <button
                onClick={() => handleBatchMarkAll('Absent')}
                className="px-3.5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
              >
                <XCircle size={15} />
                <span>Mark All Absent</span>
              </button>

              {/* Add New Employee */}
              <button
                onClick={() => handleOpenStaffModal(null)}
                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#1E824C] to-[#166534] hover:from-[#166534] hover:to-[#14532D] text-white text-xs font-black transition-all flex items-center gap-1.5 shadow-md ring-2 ring-emerald-400/30"
              >
                <Users size={15} />
                <span>+ Add Employee</span>
              </button>

              {/* Add New Record */}
              <button
                onClick={() => {
                  setRecordForm({
                    id: null,
                    empId: staffList[0]?.empId || '',
                    staffName: staffList[0]?.name || '',
                    department: staffList[0]?.department || 'Kitchen',
                    date: selectedDate,
                    status: 'Present',
                    shift: 'General (09:00 - 18:00)',
                    checkIn: '09:00',
                    checkOut: '18:00',
                    breakMinutes: 0,
                    breakStart: '',
                    breakEnd: '',
                    workingHours: 9.0,
                    overtimeHours: 0.0,
                    notes: ''
                  });
                  setShowEditModal(true);
                }}
                className="px-3.5 py-2.5 rounded-xl bg-white text-[#14532D] border border-emerald-200 hover:bg-emerald-50 text-xs font-black transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Plus size={15} />
                <span>Add Record</span>
              </button>

              {/* Download Excel */}
              <button
                onClick={handleExportAttendance}
                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-[#1E824C] border border-emerald-300 text-xs font-black transition-all flex items-center gap-1.5 shadow-sm"
                title="Download Daily Attendance Excel Sheet"
              >
                <FileSpreadsheet size={15} />
                <span>Download Excel</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* KPI METRIC CARDS (For Daily Sheet) */}
      {activeTab === 'daily' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {/* Total Staff */}
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Active Staff</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-gray-900">{stats.totalActiveStaff}</span>
              <Users size={18} className="text-gray-400" />
            </div>
            <div className="text-[10px] text-gray-500 mt-1">{stats.unmarked} unmarked today</div>
          </div>

          {/* Present */}
          <div className="bg-white rounded-2xl p-4 border border-emerald-100 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Present</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-emerald-600">{stats.present}</span>
              <CheckCircle2 size={18} className="text-emerald-500" />
            </div>
            <div className="text-[10px] text-emerald-600 mt-1 font-semibold">On regular duty</div>
          </div>

          {/* Late */}
          <div className="bg-white rounded-2xl p-4 border border-amber-100 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Late In</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-amber-600">{stats.late}</span>
              <Clock size={18} className="text-amber-500" />
            </div>
            <div className="text-[10px] text-amber-600 mt-1">Delayed arrival</div>
          </div>

          {/* Half Day */}
          <div className="bg-white rounded-2xl p-4 border border-orange-100 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold text-orange-700 uppercase tracking-wider">Half Day</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-orange-600">{stats.halfDay}</span>
              <Timer size={18} className="text-orange-500" />
            </div>
            <div className="text-[10px] text-orange-600 mt-1">Partial shift (4-5 hrs)</div>
          </div>

          {/* Absent / Leave */}
          <div className="bg-white rounded-2xl p-4 border border-red-100 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold text-red-700 uppercase tracking-wider">Absent / Leave</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-red-600">{stats.absent + stats.onLeave}</span>
              <UserX size={18} className="text-red-500" />
            </div>
            <div className="text-[10px] text-red-500 mt-1">{stats.onLeave} approved leave</div>
          </div>

          {/* Attendance Rate */}
          <div className="bg-gradient-to-br from-emerald-50 to-forest-50/40 rounded-2xl p-4 border border-emerald-200/60 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Turnout Rate</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-emerald-700">{stats.rate}%</span>
              <span className="text-xs font-bold text-emerald-600">
                {stats.rate >= 85 ? 'Optimal' : 'Needs Staff'}
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-emerald-200/60 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${stats.rate}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search staff name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-50 pl-9 pr-3 py-2 rounded-xl text-xs border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            />
          </div>

          {/* Department Filter */}
          <div className="flex items-center gap-1.5">
            <Briefcase size={14} className="text-gray-400 hidden md:inline" />
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="bg-gray-50 text-xs font-semibold text-gray-700 px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  Dept: {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <Filter size={14} className="text-gray-400 hidden md:inline" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-gray-50 text-xs font-semibold text-gray-700 px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="All">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
              <option value="Half Day">Half Day</option>
              <option value="On Leave">On Leave</option>
              {activeTab === 'daily' && <option value="Not Marked">Not Marked</option>}
            </select>
          </div>
        </div>

        {/* Edit Mode Notice Banner */}
        {isEditMode && activeTab === 'daily' && (
          <div className="w-full sm:w-auto bg-amber-50 border border-amber-200 text-amber-900 px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between gap-3 animate-fade-in">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
              Edit Mode Active: Modify fields directly below
            </span>
            <button
              onClick={handleSaveAllInline}
              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition-all shadow-sm"
            >
              Save All
            </button>
          </div>
        )}
      </div>

      {/* ================= TAB 1: DAILY ATTENDANCE SHEET ================= */}
      {activeTab === 'daily' && (
        <div className="space-y-4">
          {/* Quick Instruction Strip */}
          <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <UserCheck size={15} className="text-emerald-700 flex-shrink-0" />
              <span>
                Click <strong>+ Add Employee</strong> to add staff, then click <strong>Present</strong> or <strong>Absent</strong> to mark instantly, or toggle <strong>Edit Mode</strong> to change shifts, clock times, and notes.
              </span>
            </div>
            <span className="text-[11px] font-bold text-emerald-700">
              {stats.present} Present • {stats.absent} Absent • {stats.unmarked} Unmarked
            </span>
          </div>

          {/* MOBILE CARD VIEW (< md screens) */}
          <div className="md:hidden space-y-3">
            {dailyStaffList.length > 0 ? (
              dailyStaffList.map(({ staff, record, hasRecord }) => {
                const isDraft = inlineEdits[staff.empId];
                const currentStatus = isDraft?.status || record?.status || 'Not Marked';
                const currentShift = isDraft?.shift || record?.shift || staff.defaultShift;
                const currentIn = isDraft?.checkIn !== undefined ? isDraft.checkIn : record?.checkIn || '';
                const currentOut = isDraft?.checkOut !== undefined ? isDraft.checkOut : record?.checkOut || '';
                const currentHours = isDraft?.workingHours !== undefined ? isDraft.workingHours : record?.workingHours || 0;
                const currentNotes = isDraft?.notes !== undefined ? isDraft.notes : record?.notes || '';

                return (
                  <div
                    key={staff.id}
                    className={`bg-white rounded-2xl p-4 border shadow-sm space-y-3 ${
                      isDraft ? 'border-amber-300 bg-amber-50/20' : 'border-gray-100'
                    }`}
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 font-black text-xs flex items-center justify-center flex-shrink-0">
                          {staff.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-gray-900 truncate">{staff.name}</div>
                          <div className="text-[11px] text-gray-500 truncate">
                            {staff.role} • <span className="text-emerald-700 font-semibold">{staff.department}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {isDraft && (
                          <button
                            onClick={() => handleSaveInline(staff)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white"
                            title="Save changes"
                          >
                            <Save size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => handleOpenEditModal(staff, record)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold flex items-center gap-1"
                          title="Edit time & attendance"
                        >
                          <Edit3 size={13} />
                          <span>Edit</span>
                        </button>
                        {hasRecord && (
                          <button
                            onClick={() => setDeleteConfirm(record)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                            title="Delete record"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 1-Click Present / Absent + Other Status Selector */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() =>
                          isEditMode
                            ? handleInlineChange(staff.empId, 'status', 'Present')
                            : handleQuickMark(staff, 'Present')
                        }
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                          currentStatus === 'Present'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'bg-emerald-50/60 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        <CheckCircle2 size={14} />
                        <span>Present</span>
                      </button>

                      <button
                        onClick={() =>
                          isEditMode
                            ? handleInlineChange(staff.empId, 'status', 'Absent')
                            : handleQuickMark(staff, 'Absent')
                        }
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                          currentStatus === 'Absent'
                            ? 'bg-red-600 text-white border-red-600 shadow-sm'
                            : 'bg-red-50/60 text-red-700 border-red-200 hover:bg-red-100'
                        }`}
                      >
                        <XCircle size={14} />
                        <span>Absent</span>
                      </button>

                      <select
                        value={['Late', 'Half Day', 'On Leave'].includes(currentStatus) ? currentStatus : ''}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          isEditMode
                            ? handleInlineChange(staff.empId, 'status', e.target.value)
                            : handleQuickMark(staff, e.target.value);
                        }}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold border focus:outline-none ${
                          ['Late', 'Half Day', 'On Leave'].includes(currentStatus)
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-gray-50 text-gray-600 border-gray-200'
                        }`}
                      >
                        <option value="">Other...</option>
                        <option value="Late">Late</option>
                        <option value="Half Day">Half Day</option>
                        <option value="On Leave">On Leave</option>
                      </select>
                    </div>

                    {/* Details / Inline Edit Fields */}
                    {isEditMode ? (
                      <div className="space-y-2 pt-2 border-t border-gray-100 text-xs">
                        <select
                          value={currentShift}
                          onChange={(e) => handleInlineChange(staff.empId, 'shift', e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
                        >
                          {SHIFTS.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <span className="text-[10px] font-bold text-gray-500 block mb-0.5">Check In</span>
                            <TimePicker12h
                              compact
                              value={currentIn}
                              onChange={(val) => handleInlineChange(staff.empId, 'checkIn', val)}
                            />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-gray-500 block mb-0.5">Check Out</span>
                            <TimePicker12h
                              compact
                              value={currentOut}
                              onChange={(val) => handleInlineChange(staff.empId, 'checkOut', val)}
                            />
                          </div>
                        </div>
                        <input
                          type="text"
                          value={currentNotes}
                          placeholder="Remarks / permission notes..."
                          onChange={(e) => handleInlineChange(staff.empId, 'notes', e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 text-[11px] text-gray-500">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(staff, record)}
                          className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-50 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 border border-gray-200 hover:border-emerald-200 transition-colors"
                          title="Click to change In / Out time"
                        >
                          <Clock size={12} className="text-emerald-600" />
                          <span>
                            {currentIn || currentOut
                              ? `${formatTime12h(currentIn) || '--:--'} → ${formatTime12h(currentOut) || '--:--'}`
                              : currentShift}
                          </span>
                          <Edit3 size={11} className="text-emerald-600 ml-0.5" />
                        </button>
                        <span className="font-mono font-bold text-gray-700">
                          {currentHours > 0 ? `${currentHours} hrs` : '0 hrs'}
                          {record?.breakMinutes > 0 && (
                            <span className="ml-1.5 text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                              Break: {record.breakMinutes}m
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-400 border border-gray-100">
                <Users size={32} className="mx-auto mb-2 text-gray-300" />
                <p className="font-semibold text-sm text-gray-600">
                  {staffList.length === 0 ? 'No staff added yet' : 'No staff matching filters'}
                </p>
                {staffList.length === 0 && (
                  <button
                    onClick={() => handleOpenStaffModal(null)}
                    className="mt-3 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus size={14} /> Add First Employee
                  </button>
                )}
              </div>
            )}
          </div>

          {/* DESKTOP / TABLET TABLE VIEW (md+ screens) */}
          <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAF9] text-gray-500 border-b border-gray-100 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4">Staff Member</th>
                    <th className="py-3.5 px-3">Dept & Role</th>
                    <th className="py-3.5 px-3">Shift</th>
                    <th className="py-3.5 px-3">Attendance (Present / Absent)</th>
                    <th className="py-3.5 px-3">In / Out Time</th>
                    <th className="py-3.5 px-3">Working Hrs</th>
                    <th className="py-3.5 px-4">Remarks / Notes</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {dailyStaffList.length > 0 ? (
                    dailyStaffList.map(({ staff, record, hasRecord }) => {
                      const isDraft = inlineEdits[staff.empId];
                      const currentStatus = isDraft?.status || record?.status || 'Not Marked';
                      const currentShift = isDraft?.shift || record?.shift || staff.defaultShift;
                      const currentIn = isDraft?.checkIn !== undefined ? isDraft.checkIn : record?.checkIn || '';
                      const currentOut = isDraft?.checkOut !== undefined ? isDraft.checkOut : record?.checkOut || '';
                      const currentHours = isDraft?.workingHours !== undefined ? isDraft.workingHours : record?.workingHours || 0;
                      const currentNotes = isDraft?.notes !== undefined ? isDraft.notes : record?.notes || '';

                      return (
                        <tr
                          key={staff.id}
                          className={`transition-colors ${
                            isDraft ? 'bg-amber-50/40' : 'hover:bg-gray-50/60'
                          }`}
                        >
                          {/* Staff Profile */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 font-black text-xs flex items-center justify-center flex-shrink-0 shadow-sm">
                                {staff.name
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')
                                  .slice(0, 2)}
                              </div>
                              <div>
                                <div className="font-bold text-gray-900">{staff.name}</div>
                                <div className="text-[10px] text-gray-400 font-mono">{staff.empId}</div>
                              </div>
                            </div>
                          </td>

                          {/* Dept & Role */}
                          <td className="py-3.5 px-3">
                            <span className="font-semibold text-gray-800 block">{staff.role}</span>
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-medium inline-block mt-0.5">
                              {staff.department}
                            </span>
                          </td>

                          {/* Shift */}
                          <td className="py-3.5 px-3">
                            {isEditMode ? (
                              <select
                                value={currentShift}
                                onChange={(e) => handleInlineChange(staff.empId, 'shift', e.target.value)}
                                className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs font-medium focus:ring-1 focus:ring-emerald-500"
                              >
                                {SHIFTS.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-gray-700 text-xs font-medium flex items-center gap-1">
                                <Clock size={12} className="text-gray-400" />
                                {currentShift}
                              </span>
                            )}
                          </td>

                          {/* Attendance Status: Clear Present / Absent Buttons + Other Options */}
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                onClick={() =>
                                  isEditMode
                                    ? handleInlineChange(staff.empId, 'status', 'Present')
                                    : handleQuickMark(staff, 'Present')
                                }
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-all ${
                                  currentStatus === 'Present'
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                    : 'bg-emerald-50/60 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                }`}
                                title="Mark Present"
                              >
                                <CheckCircle2 size={12} />
                                <span>Present</span>
                              </button>

                              <button
                                onClick={() =>
                                  isEditMode
                                    ? handleInlineChange(staff.empId, 'status', 'Absent')
                                    : handleQuickMark(staff, 'Absent')
                                }
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-all ${
                                  currentStatus === 'Absent'
                                    ? 'bg-red-600 text-white border-red-600 shadow-sm'
                                    : 'bg-red-50/60 text-red-700 border-red-200 hover:bg-red-100'
                                }`}
                                title="Mark Absent"
                              >
                                <XCircle size={12} />
                                <span>Absent</span>
                              </button>

                              <select
                                value={['Late', 'Half Day', 'On Leave'].includes(currentStatus) ? currentStatus : ''}
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  isEditMode
                                    ? handleInlineChange(staff.empId, 'status', e.target.value)
                                    : handleQuickMark(staff, e.target.value);
                                }}
                                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border focus:outline-none cursor-pointer ${
                                  currentStatus === 'Late'
                                    ? 'bg-amber-500 text-white border-amber-500'
                                    : currentStatus === 'Half Day'
                                    ? 'bg-orange-500 text-white border-orange-500'
                                    : currentStatus === 'On Leave'
                                    ? 'bg-purple-600 text-white border-purple-600'
                                    : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                                }`}
                                title="Mark Late, Half Day, or Leave"
                              >
                                <option value="">More ▾</option>
                                <option value="Late">Late</option>
                                <option value="Half Day">Half Day</option>
                                <option value="On Leave">On Leave</option>
                              </select>
                            </div>
                          </td>

                          {/* In / Out Time */}
                          <td className="py-3.5 px-3">
                            {isEditMode ? (
                              <div className="flex flex-col gap-1">
                                <TimePicker12h
                                  compact
                                  value={currentIn}
                                  onChange={(val) => handleInlineChange(staff.empId, 'checkIn', val)}
                                />
                                <TimePicker12h
                                  compact
                                  value={currentOut}
                                  onChange={(val) => handleInlineChange(staff.empId, 'checkOut', val)}
                                />
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(staff, record)}
                                  className="group flex items-center gap-1.5 text-gray-700 hover:text-emerald-700 font-mono text-[11px] whitespace-nowrap px-2 py-1 rounded-lg hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-all"
                                  title="Click to change Check-In / Check-Out / Break time"
                                >
                                  {currentIn || currentOut ? (
                                    <span>
                                      {formatTime12h(currentIn) || '--:--'} → {formatTime12h(currentOut) || '--:--'}
                                    </span>
                                  ) : (
                                    <span className="text-gray-400 italic group-hover:text-emerald-700">Set time</span>
                                  )}
                                  <Edit3 size={11} className="text-emerald-600 opacity-70 group-hover:opacity-100" />
                                </button>
                                {record?.breakMinutes > 0 && (
                                  <div className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded inline-block">
                                    Break:{' '}
                                    {record.breakStart && record.breakEnd
                                      ? `${formatTime12h(record.breakStart)} - ${formatTime12h(record.breakEnd)}`
                                      : `${record.breakMinutes} mins`}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Working Hours */}
                          <td className="py-3.5 px-3">
                            <span
                              className={`font-bold font-mono px-2 py-0.5 rounded whitespace-nowrap ${
                                currentHours >= 8
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : currentHours > 0
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'text-gray-400'
                              }`}
                            >
                              {currentHours > 0 ? `${currentHours} hrs` : '0 hrs'}
                            </span>
                          </td>

                          {/* Remarks / Notes */}
                          <td className="py-3.5 px-4 max-w-xs">
                            {isEditMode ? (
                              <input
                                type="text"
                                value={currentNotes}
                                placeholder="Notes / permission..."
                                onChange={(e) => handleInlineChange(staff.empId, 'notes', e.target.value)}
                                className="w-full bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs"
                              />
                            ) : (
                              <span className="text-gray-500 text-xs truncate block" title={currentNotes}>
                                {currentNotes || <span className="text-gray-300 italic">—</span>}
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isDraft && (
                                <button
                                  onClick={() => handleSaveInline(staff)}
                                  className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-sm"
                                  title="Save this row"
                                >
                                  <Save size={14} />
                                </button>
                              )}

                              {/* Full Edit Modal */}
                              <button
                                onClick={() => handleOpenEditModal(staff, record)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                                title="Edit time, shift & attendance"
                              >
                                <Edit3 size={13} />
                                <span>Edit</span>
                              </button>

                              {/* Delete Record (If exists) */}
                              {hasRecord && (
                                <button
                                  onClick={() => setDeleteConfirm(record)}
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                  title="Delete attendance record"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">
                        <Users size={32} className="mx-auto mb-2 text-gray-300" />
                        <p className="font-semibold text-sm text-gray-600">
                          {staffList.length === 0 ? 'No staff added yet' : 'No staff matching filters'}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {staffList.length === 0
                            ? 'Add your employees first so you can mark Present / Absent attendance.'
                            : 'Try resetting search or department filters.'}
                        </p>
                        {staffList.length === 0 && (
                          <button
                            onClick={() => handleOpenStaffModal(null)}
                            className="mt-3 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                          >
                            <Plus size={14} /> Add First Employee
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: WEEKLY ATTENDANCE SHEET ================= */}
      {activeTab === 'weekly' && (
        <div className="space-y-4">
          {/* Weekly Navigation & Export Bar */}
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => changeDateByDays(-7)}
                className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#1E824C] transition-colors"
                title="Previous Week"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="px-3 py-1.5 bg-[#F8FAF9] rounded-xl border border-gray-200 text-xs font-bold text-[#14532D]">
                Week: {weeklyDays[0]?.dayNum} {weeklyDays[0]?.monthShort} – {weeklyDays[6]?.dayNum}{' '}
                {weeklyDays[6]?.monthShort}
              </div>
              <button
                onClick={() => changeDateByDays(7)}
                className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#1E824C] transition-colors"
                title="Next Week"
              >
                <ChevronRight size={16} />
              </button>
              <button
                onClick={() => setSelectedDate(getTodayStr())}
                className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-[11px] font-bold text-[#14532D] transition-all"
              >
                This Week
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleOpenStaffModal(null)}
                className="px-3.5 py-2 rounded-xl bg-[#1E824C] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Plus size={14} /> Add Employee
              </button>
              <button
                onClick={handleExportWeekly}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 text-[#1E824C] hover:bg-emerald-100 border border-emerald-300 text-xs font-black flex items-center gap-1.5 shadow-sm"
              >
                <FileSpreadsheet size={14} />
                <span>Download Excel</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAF9] text-gray-500 border-b border-gray-100 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4 sticky left-0 bg-[#F8FAF9] z-10 min-w-[180px]">Staff Member</th>
                    <th className="py-3.5 px-3">Saved Timing</th>
                    {weeklyDays.map((d) => (
                      <th
                        key={d.dateStr}
                        className={`py-3 px-2.5 text-center min-w-[95px] ${
                          d.isToday
                            ? 'bg-emerald-100/70 text-[#14532D]'
                            : d.isWeekend
                            ? 'bg-amber-50/60 text-amber-800'
                            : ''
                        }`}
                      >
                        <div>{d.dayName}</div>
                        <div className="text-[11px] font-black">{d.dayNum} {d.monthShort}</div>
                      </th>
                    ))}
                    <th className="py-3.5 px-3 text-center">Present</th>
                    <th className="py-3.5 px-3 text-center">Total Hrs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStaffRoster.length > 0 ? (
                    filteredStaffRoster.map((staff) => {
                      let weekPresent = 0;
                      let weekHours = 0;
                      const isCustom = getStaffScheduleForDate(staff, selectedDate).isCustom;

                      return (
                        <tr key={staff.id} className="hover:bg-gray-50/60 transition-colors">
                          <td className="py-3 px-4 sticky left-0 bg-white z-10 border-r border-gray-100">
                            <div className="font-bold text-gray-900">{staff.name}</div>
                            <div className="text-[10px] text-gray-500">
                              {staff.role} • <span className="text-emerald-700 font-semibold">{staff.department}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {isCustom ? (
                              <div className="text-[10px] font-bold text-[#1E824C] bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
                                <div>WD: 12 PM–10 PM</div>
                                <div className="text-amber-700">WE: 1 PM–11 PM</div>
                              </div>
                            ) : (
                              <span className="text-[10px] text-gray-500">{staff.defaultShift}</span>
                            )}
                          </td>
                          {weeklyDays.map((d) => {
                            const rec = recordsByEmpAndDate[`${staff.empId}_${d.dateStr}`];
                            if (rec?.status === 'Present' || rec?.status === 'Late') weekPresent++;
                            weekHours += Number(rec?.workingHours || 0);
                            const style = rec ? STATUS_CONFIG[rec.status] || STATUS_CONFIG.Present : null;

                            return (
                              <td
                                key={d.dateStr}
                                className={`py-2.5 px-2 text-center ${
                                  d.isToday ? 'bg-emerald-50/40' : d.isWeekend ? 'bg-amber-50/30' : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(staff, rec || null, d.dateStr)}
                                  className={`w-full py-1.5 px-1.5 rounded-xl border text-[10px] font-bold transition-all hover:scale-[1.02] ${
                                    rec
                                      ? style.bg
                                      : 'bg-gray-50 text-gray-400 border-dashed border-gray-200 hover:border-emerald-300 hover:text-emerald-700'
                                  }`}
                                  title="Click to add or edit time & attendance"
                                >
                                  <div>{rec ? rec.status : '+ Mark'}</div>
                                  {rec?.checkIn && (
                                    <div className="text-[9px] font-mono opacity-80 mt-0.5">
                                      {formatTime12h(rec.checkIn)}
                                    </div>
                                  )}
                                </button>
                              </td>
                            );
                          })}
                          <td className="py-3 px-3 text-center font-black text-emerald-700">{weekPresent}/7</td>
                          <td className="py-3 px-3 text-center font-mono font-bold text-gray-800">
                            {Number(weekHours.toFixed(1))}h
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={11} className="py-10 text-center text-gray-400">
                        No staff members match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: MONTHLY ATTENDANCE SHEET (AUTO-RECORDED) ================= */}
      {activeTab === 'monthly' && (
        <div className="space-y-4">
          {/* Monthly Navigation, Auto-Save Info & Export */}
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => changeMonthBy(-1)}
                className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#1E824C] transition-colors"
                title="Previous Month"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="px-4 py-1.5 bg-[#F8FAF9] rounded-xl border border-gray-200 text-xs font-black text-[#14532D] flex items-center gap-2">
                <CalendarDays size={14} className="text-[#1E824C]" />
                <span>{monthlyMeta.monthLabel}</span>
              </div>
              <button
                onClick={() => changeMonthBy(1)}
                className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#1E824C] transition-colors"
                title="Next Month"
              >
                <ChevronRight size={16} />
              </button>
              <button
                onClick={() => setSelectedDate(getTodayStr())}
                className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-[11px] font-bold text-[#14532D] transition-all"
              >
                Current Month
              </button>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-[#1E824C] border border-emerald-200 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Auto-Refreshes Daily at 12:00 AM
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleOpenStaffModal(null)}
                className="px-3.5 py-2 rounded-xl bg-[#1E824C] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Plus size={14} /> Add Employee
              </button>
              <button
                onClick={handleExportMonthly}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 text-[#1E824C] hover:bg-emerald-100 border border-emerald-300 text-xs font-black flex items-center gap-1.5 shadow-sm"
              >
                <FileSpreadsheet size={14} />
                <span>Download Excel</span>
              </button>
            </div>
          </div>

          {/* Monthly KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
              <span className="text-[11px] font-bold text-gray-400 uppercase">Total Staff</span>
              <div className="text-2xl font-black text-gray-900 mt-1">{filteredStaffRoster.length}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-emerald-100 shadow-sm">
              <span className="text-[11px] font-bold text-emerald-700 uppercase">Month Present Entries</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">{monthlyStats.presentCount}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-red-100 shadow-sm">
              <span className="text-[11px] font-bold text-red-700 uppercase">Absent / Leave Entries</span>
              <div className="text-2xl font-black text-red-600 mt-1">{monthlyStats.absentCount}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-sm">
              <span className="text-[11px] font-bold text-[#14532D] uppercase">Month Total Hours</span>
              <div className="text-2xl font-black text-[#1E824C] mt-1">{monthlyStats.totalHours} hrs</div>
            </div>
          </div>

          {/* Monthly Attendance Matrix Table */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
            <div className="px-4 py-2.5 bg-emerald-50/60 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-900">
              <span className="font-semibold">
                Click any date cell to view or edit timing. Saved timings active for{' '}
                <strong>Mojium, Phaila, Lala &amp; Sofia</strong> (Weekdays 12 PM–10 PM • Weekends 1 PM–11 PM).
              </span>
              <div className="flex items-center gap-2 font-bold">
                <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white">P = Present</span>
                <span className="px-1.5 py-0.5 rounded bg-red-600 text-white">A = Absent</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white">L = Late</span>
                <span className="px-1.5 py-0.5 rounded bg-orange-500 text-white">H = Half</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAF9] text-gray-500 border-b border-gray-100 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-3 sticky left-0 bg-[#F8FAF9] z-10 min-w-[165px]">Staff Member</th>
                    {monthlyMeta.days.map((d) => (
                      <th
                        key={d.dateStr}
                        className={`py-2 px-1 text-center min-w-[30px] ${
                          d.isToday
                            ? 'bg-emerald-600 text-white'
                            : d.isWeekend
                            ? 'bg-amber-50 text-amber-800'
                            : ''
                        }`}
                        title={d.dateStr}
                      >
                        <div className="text-[9px] opacity-80">{d.dayShort}</div>
                        <div>{d.dayNum}</div>
                      </th>
                    ))}
                    <th className="py-2.5 px-2 text-center bg-emerald-50/70 text-emerald-800">P</th>
                    <th className="py-2.5 px-2 text-center bg-red-50/70 text-red-700">A</th>
                    <th className="py-2.5 px-2 text-center">Hrs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStaffRoster.length > 0 ? (
                    filteredStaffRoster.map((staff) => {
                      let mPresent = 0;
                      let mAbsent = 0;
                      let mHours = 0;
                      const isCustom = getStaffScheduleForDate(staff, selectedDate).isCustom;

                      return (
                        <tr key={staff.id} className="hover:bg-gray-50/60 transition-colors">
                          <td className="py-2.5 px-3 sticky left-0 bg-white z-10 border-r border-gray-100">
                            <div className="font-bold text-gray-900 truncate max-w-[155px]">{staff.name}</div>
                            <div className="text-[10px] text-gray-500 truncate max-w-[155px]">
                              {staff.department}
                              {isCustom && (
                                <span className="ml-1 text-[#1E824C] font-bold">• 12-10 / 1-11</span>
                              )}
                            </div>
                          </td>
                          {monthlyMeta.days.map((d) => {
                            const rec = recordsByEmpAndDate[`${staff.empId}_${d.dateStr}`];
                            if (rec?.status === 'Present' || rec?.status === 'Late') mPresent++;
                            if (rec?.status === 'Absent' || rec?.status === 'On Leave') mAbsent++;
                            mHours += Number(rec?.workingHours || 0);

                            const code =
                              rec?.status === 'Present'
                                ? 'P'
                                : rec?.status === 'Absent'
                                ? 'A'
                                : rec?.status === 'Late'
                                ? 'L'
                                : rec?.status === 'Half Day'
                                ? 'H'
                                : rec?.status === 'On Leave'
                                ? 'V'
                                : '·';

                            const cellCls =
                              rec?.status === 'Present'
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : rec?.status === 'Absent'
                                ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                : rec?.status === 'Late'
                                ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                : rec?.status === 'Half Day'
                                ? 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                                : rec?.status === 'On Leave'
                                ? 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                                : d.isWeekend
                                ? 'bg-amber-50/40 text-gray-300 hover:bg-emerald-50 hover:text-emerald-700'
                                : 'text-gray-300 hover:bg-emerald-50 hover:text-emerald-700';

                            return (
                              <td
                                key={d.dateStr}
                                className={`p-0.5 text-center ${d.isToday ? 'bg-emerald-50/60' : ''}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(staff, rec || null, d.dateStr)}
                                  className={`w-6 h-6 rounded-md text-[10px] font-black transition-all ${cellCls}`}
                                  title={
                                    rec
                                      ? `${staff.name} (${d.dateStr}): ${rec.status}${
                                          rec.checkIn
                                            ? ` • ${formatTime12h(rec.checkIn)} - ${formatTime12h(rec.checkOut)}`
                                            : ''
                                        }`
                                      : `Mark ${staff.name} for ${d.dateStr}`
                                  }
                                >
                                  {code}
                                </button>
                              </td>
                            );
                          })}
                          <td className="py-2 px-2 text-center font-black text-emerald-700 bg-emerald-50/40">
                            {mPresent}
                          </td>
                          <td className="py-2 px-2 text-center font-black text-red-600 bg-red-50/40">
                            {mAbsent}
                          </td>
                          <td className="py-2 px-2 text-center font-mono font-bold text-gray-800 whitespace-nowrap">
                            {Number(mHours.toFixed(1))}h
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={monthlyMeta.days.length + 4} className="py-10 text-center text-gray-400">
                        No staff members match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / MODIFY ATTENDANCE RECORD ================= */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <CalendarDays size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">
                    {recordForm.id ? 'Modify Attendance Record' : 'Add Attendance Record'}
                  </h3>
                  <p className="text-xs text-gray-400">Green Park Restaurant Store & Kitchen System</p>
                </div>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveModalRecord} className="mt-4 space-y-4 text-xs">
              {/* Staff Member & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Staff Member</label>
                  <select
                    value={recordForm.empId}
                    onChange={(e) => {
                      const selected = staffList.find((s) => s.empId === e.target.value);
                      if (selected) {
                        setRecordForm((prev) => ({
                          ...prev,
                          empId: selected.empId,
                          staffName: selected.name,
                          department: selected.department,
                          shift: selected.defaultShift || prev.shift
                        }));
                      }
                    }}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    {staffList.map((s) => (
                      <option key={s.empId} value={s.empId}>
                        {s.name} ({s.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Attendance Date</label>
                  <input
                    type="date"
                    value={recordForm.date}
                    onChange={(e) => setRecordForm((prev) => ({ ...prev, date: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Status & Shift */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Status</label>
                  <select
                    value={recordForm.status}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRecordForm((prev) => ({
                        ...prev,
                        status: val,
                        workingHours: val === 'Present' || val === 'Late' ? 9.0 : val === 'Half Day' ? 4.5 : 0
                      }));
                    }}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="Present">Present</option>
                    <option value="Late">Late</option>
                    <option value="Half Day">Half Day</option>
                    <option value="Absent">Absent</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Assigned Shift</label>
                  <select
                    value={recordForm.shift}
                    onChange={(e) => setRecordForm((prev) => ({ ...prev, shift: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    {SHIFTS.map((sh) => (
                      <option key={sh} value={sh}>
                        {sh}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* In / Out times */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Check In Time (AM / PM)</label>
                  <TimePicker12h
                    value={recordForm.checkIn}
                    onChange={(inVal) => {
                      const hrs = calculateHours(inVal, recordForm.checkOut, recordForm.breakMinutes || 0);
                      setRecordForm((prev) => ({
                        ...prev,
                        checkIn: inVal,
                        workingHours: hrs
                      }));
                    }}
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Check Out Time (AM / PM)</label>
                  <TimePicker12h
                    value={recordForm.checkOut}
                    onChange={(outVal) => {
                      const hrs = calculateHours(recordForm.checkIn, outVal, recordForm.breakMinutes || 0);
                      setRecordForm((prev) => ({
                        ...prev,
                        checkOut: outVal,
                        workingHours: hrs
                      }));
                    }}
                  />
                </div>
              </div>

              {/* Break Time Option */}
              <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <Timer size={14} className="text-[#1E824C]" />
                    <span>Break Time</span>
                  </label>
                  {Number(recordForm.breakMinutes) > 0 && (
                    <span className="text-[11px] font-bold text-[#1E824C] bg-white px-2 py-0.5 rounded-full border border-emerald-200">
                      -{recordForm.breakMinutes} mins deducted
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'No Break', mins: 0 },
                    { label: '15 min', mins: 15 },
                    { label: '30 min', mins: 30 },
                    { label: '45 min', mins: 45 },
                    { label: '1 hr', mins: 60 },
                    { label: '2 hr', mins: 120 }
                  ].map((preset) => {
                    const isActive = !recordForm.breakStart && Number(recordForm.breakMinutes || 0) === preset.mins;
                    return (
                      <button
                        key={preset.mins}
                        type="button"
                        onClick={() => {
                          const hrs = calculateHours(recordForm.checkIn, recordForm.checkOut, preset.mins);
                          setRecordForm((prev) => ({
                            ...prev,
                            breakMinutes: preset.mins,
                            breakStart: '',
                            breakEnd: '',
                            workingHours: hrs
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                          isActive
                            ? 'bg-[#1E824C] text-white border-[#1E824C] shadow-sm'
                            : 'bg-white text-gray-700 border-emerald-200 hover:bg-emerald-100/60'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      const bStart = recordForm.breakStart || '14:00';
                      const bEnd = recordForm.breakEnd || '15:00';
                      const bMins = calculateDiffMinutes(bStart, bEnd);
                      const hrs = calculateHours(recordForm.checkIn, recordForm.checkOut, bMins);
                      setRecordForm((prev) => ({
                        ...prev,
                        breakStart: bStart,
                        breakEnd: bEnd,
                        breakMinutes: bMins,
                        workingHours: hrs
                      }));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                      recordForm.breakStart || recordForm.breakEnd
                        ? 'bg-[#1E824C] text-white border-[#1E824C] shadow-sm'
                        : 'bg-white text-gray-700 border-emerald-200 hover:bg-emerald-100/60'
                    }`}
                  >
                    Custom Time
                  </button>
                </div>

                {(recordForm.breakStart || recordForm.breakEnd) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <span className="text-[10px] font-bold text-gray-600 block mb-1">Break Start (AM / PM)</span>
                      <TimePicker12h
                        value={recordForm.breakStart}
                        onChange={(bStart) => {
                          const bEnd = recordForm.breakEnd || '15:00';
                          const bMins = calculateDiffMinutes(bStart, bEnd);
                          const hrs = calculateHours(recordForm.checkIn, recordForm.checkOut, bMins);
                          setRecordForm((prev) => ({
                            ...prev,
                            breakStart: bStart,
                            breakEnd: bEnd,
                            breakMinutes: bMins,
                            workingHours: hrs
                          }));
                        }}
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-gray-600 block mb-1">Break End (AM / PM)</span>
                      <TimePicker12h
                        value={recordForm.breakEnd}
                        onChange={(bEnd) => {
                          const bStart = recordForm.breakStart || '14:00';
                          const bMins = calculateDiffMinutes(bStart, bEnd);
                          const hrs = calculateHours(recordForm.checkIn, recordForm.checkOut, bMins);
                          setRecordForm((prev) => ({
                            ...prev,
                            breakStart: bStart,
                            breakEnd: bEnd,
                            breakMinutes: bMins,
                            workingHours: hrs
                          }));
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Working Hours & Overtime */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Total Hours Worked</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="24"
                    value={recordForm.workingHours}
                    onChange={(e) =>
                      setRecordForm((prev) => ({ ...prev, workingHours: Number(e.target.value) }))
                    }
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Overtime (OT) Hours</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={recordForm.overtimeHours}
                    onChange={(e) =>
                      setRecordForm((prev) => ({ ...prev, overtimeHours: Number(e.target.value) }))
                    }
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="font-bold text-gray-700 block mb-1">Remarks / Shift Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Traffic delay, Kitchen banquet overtime..."
                  value={recordForm.notes}
                  onChange={(e) => setRecordForm((prev) => ({ ...prev, notes: e.target.value }))}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
                >
                  <Save size={14} />
                  <span>{recordForm.id ? 'Save Changes' : 'Record Attendance'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT EMPLOYEE ================= */}
      {showStaffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Users size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">
                    {staffForm.id ? 'Edit Staff Profile' : 'Add New Employee'}
                  </h3>
                  <p className="text-xs text-gray-400">Green Park Restaurant Team Roster</p>
                </div>
              </div>
              <button
                onClick={() => setShowStaffModal(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Kannan"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Employee ID</label>
                  <input
                    type="text"
                    required
                    value={staffForm.empId}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, empId: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Job Role</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Line Cook, Barista"
                    value={staffForm.role}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, role: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Department</label>
                  <select
                    value={staffForm.department}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, department: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="Kitchen">Kitchen</option>
                    <option value="Store">Store</option>
                    <option value="Service">Service</option>
                    <option value="Cleaning">Cleaning</option>
                    <option value="Management">Management</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98765 00000"
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, phone: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Default Shift</label>
                  <select
                    value={staffForm.defaultShift}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, defaultShift: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    {SHIFTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Status</label>
                <select
                  value={staffForm.status}
                  onChange={(e) => setStaffForm((prev) => ({ ...prev, status: e.target.value }))}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowStaffModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
                >
                  <Save size={14} />
                  <span>{staffForm.id ? 'Save Profile' : 'Add Employee'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= CONFIRM DELETE ATTENDANCE MODAL ================= */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-red-100 text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={24} />
            </div>
            <h3 className="font-black text-gray-900 text-base">Delete Attendance Record?</h3>
            <p className="text-xs text-gray-500 mt-1">
              Are you sure you want to delete the attendance entry for{' '}
              <strong className="text-gray-900">{deleteConfirm.staffName}</strong> on{' '}
              <strong className="text-gray-900">{deleteConfirm.date}</strong>?
            </p>

            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteRecord}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md transition-all"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CONFIRM DELETE STAFF MODAL ================= */}
      {staffDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-red-100 text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={24} />
            </div>
            <h3 className="font-black text-gray-900 text-base">Remove Employee?</h3>
            <p className="text-xs text-gray-500 mt-1">
              Are you sure you want to remove{' '}
              <strong className="text-gray-900">{staffDeleteConfirm.name}</strong> ({staffDeleteConfirm.role})
              from the active roster?
            </p>

            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={() => setStaffDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteStaff}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md transition-all"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;

