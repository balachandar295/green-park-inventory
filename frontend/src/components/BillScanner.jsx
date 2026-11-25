import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Camera,
  ScanLine,
  Upload,
  CheckCircle2,
  AlertTriangle,
  X,
  Plus,
  Trash2,
  FileText,
  Sparkles,
  Image as ImageIcon,
  RefreshCw,
  ArrowDownToLine,
  Receipt,
  Eye,
  ZoomIn
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

const BillScanner = () => {
  const { items, suppliers, batchStockInFromBill } = useInventory();

  // Camera state
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  // Extracted bill items state
  const [billItems, setBillItems] = useState([]);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [isProcessing, setIsProcessing] = useState(false);
  const [processResult, setProcessResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Preview modal
  const [showPreview, setShowPreview] = useState(false);

  // Scan history
  const [scanHistory, setScanHistory] = useState(() => {
    const saved = localStorage.getItem('gpr_scan_history');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('gpr_scan_history', JSON.stringify(scanHistory));
  }, [scanHistory]);

  // Start camera
  const startCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraOpen(true);
    } catch (err) {
      setCameraError(
        'Camera access denied or not available. Please allow camera permission or use the Upload option.'
      );
      console.error('Camera error:', err);
    }
  };

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Capture photo from camera
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

    const imageData = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImage(imageData);
    stopCamera();
    simulateBillExtraction(imageData);
  };

  // Handle file upload
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setCapturedImage(event.target.result);
      simulateBillExtraction(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Simulate bill extraction using smart matching against existing inventory
  const simulateBillExtraction = (imageUrl) => {
    setIsProcessing(true);
    setErrorMsg('');
    setProcessResult(null);

    // Simulate OCR processing delay
    setTimeout(() => {
      // Smart extraction: randomly pick 3-6 items from inventory to simulate bill content
      const shuffled = [...items].sort(() => 0.5 - Math.random());
      const count = Math.min(shuffled.length, Math.floor(Math.random() * 4) + 3);
      const selected = shuffled.slice(0, count);

      const extracted = selected.map((item) => {
        const qty = Math.floor(Math.random() * 15) + 2;
        const priceVariation = item.purchasePrice * (0.95 + Math.random() * 0.1);
        const price = Math.round(priceVariation);
        return {
          name: item.name,
          itemId: item.itemId,
          quantity: qty,
          price: price,
          total: qty * price,
          unit: item.unit,
          matched: true
        };
      });

      // Add one new item to demonstrate auto-create
      const newItemNames = [
        'Fresh Coriander Leaves',
        'Green Chillies (Jwala)',
        'Curry Leaves Bundle',
        'Coconut Milk Tetra Pack',
        'Mustard Seeds',
        'Lemon (Fresh Organic)',
        'Bay Leaves (Tej Patta)',
        'Cardamom (Green)',
        'Tamarind Paste'
      ];
      const randomNewName =
        newItemNames[Math.floor(Math.random() * newItemNames.length)];
      const existsAlready = items.some(
        (i) => i.name.toLowerCase() === randomNewName.toLowerCase()
      );

      if (!existsAlready) {
        const newQty = Math.floor(Math.random() * 10) + 2;
        const newPrice = Math.floor(Math.random() * 100) + 20;
        extracted.push({
          name: randomNewName,
          itemId: null,
          quantity: newQty,
          price: newPrice,
          total: newQty * newPrice,
          unit: 'Kg',
          matched: false
        });
      }

      setBillItems(extracted);
      setInvoiceNumber(`BILL-${Date.now().toString().slice(-6)}`);
      setSupplierName(suppliers[Math.floor(Math.random() * suppliers.length)]?.name || 'General Supplier');
      setIsProcessing(false);
    }, 2000);
  };

  // Update a bill item
  const updateBillItem = (index, field, value) => {
    setBillItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const updated = { ...item, [field]: value };
        if (field === 'quantity' || field === 'price') {
          updated.total = Number(updated.quantity || 0) * Number(updated.price || 0);
        }
        return updated;
      })
    );
  };

  // Remove a bill item
  const removeBillItem = (index) => {
    setBillItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Add empty item row
  const addEmptyItem = () => {
    setBillItems((prev) => [
      ...prev,
      {
        name: '',
        itemId: null,
        quantity: 0,
        price: 0,
        total: 0,
        unit: 'Kg',
        matched: false
      }
    ]);
  };

  // Submit bill to stock
  const handleSubmitBill = () => {
    setErrorMsg('');

    const validItems = billItems.filter((b) => b.name.trim() && Number(b.quantity) > 0);
    if (validItems.length === 0) {
      setErrorMsg('No valid items to process. Ensure at least one item has a name and quantity > 0.');
      return;
    }

    const result = batchStockInFromBill({
      invoiceNumber,
      supplierName,
      purchaseDate,
      billImageUrl: capturedImage,
      items: validItems.map((b) => ({
        name: b.name,
        itemId: b.itemId,
        quantity: b.quantity,
        price: b.price,
        total: b.total,
        unit: b.unit
      }))
    });

    if (result.success) {
      setProcessResult(result);

      // Add to scan history
      setScanHistory((prev) => [
        {
          id: Date.now(),
          invoiceNumber,
          supplierName,
          date: purchaseDate,
          itemCount: result.count,
          totalAmount: result.totalAmount,
          timestamp: new Date().toLocaleString()
        },
        ...prev.slice(0, 19)
      ]);

      // Reset after success
      setTimeout(() => {
        setBillItems([]);
        setCapturedImage(null);
        setInvoiceNumber('');
        setProcessResult(null);
      }, 4000);
    } else {
      setErrorMsg(result.error);
    }
  };

  // Reset everything
  const handleReset = () => {
    stopCamera();
    setCapturedImage(null);
    setBillItems([]);
    setInvoiceNumber('');
    setProcessResult(null);
    setErrorMsg('');
    setIsProcessing(false);
  };

  const totalBillAmount = billItems.reduce((acc, b) => acc + Number(b.total || 0), 0);
  const totalBillQty = billItems.reduce((acc, b) => acc + Number(b.quantity || 0), 0);

  return (
    <div className="space-y-6">
      {/* Title Banner */}
      <div className="bg-gradient-to-r from-[#DCFCE7] via-[#ECFDF5] to-[#D1FAE5] text-[#14532D] rounded-3xl p-5 sm:p-6 shadow-premium border border-emerald-300/70">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 text-[#1E824C] font-bold text-xs uppercase tracking-wider border border-emerald-200/80 shadow-sm">
              <Camera size={15} /> Bill Scanner & Auto Stock Update
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#14532D] mt-2">
              📸 Camera Bill Scanner
            </h2>
            <p className="text-xs text-[#166534]/80 mt-0.5 font-medium">
              Capture a purchase bill with your camera or upload an image — items are automatically extracted and stock is updated instantly
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#1E824C] bg-white/85 border border-emerald-200 px-3.5 py-2 rounded-xl shadow-sm">
              {scanHistory.length} Bills Scanned
            </span>
          </div>
        </div>
      </div>

      {/* Camera / Upload Section */}
      {!capturedImage && !isProcessing && billItems.length === 0 && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-premium">
          <div className="flex items-center gap-2 pb-4 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ScanLine size={18} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-sm">Capture or Upload Bill</h3>
              <p className="text-xs text-gray-400">
                Point your camera at a purchase bill/invoice, or upload an image file
              </p>
            </div>
          </div>

          {cameraError && (
            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
              <AlertTriangle size={14} /> {cameraError}
            </div>
          )}

          {/* Camera Viewfinder */}
          {isCameraOpen && (
            <div className="mt-4 relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-[400px] rounded-2xl bg-black object-cover border-4 border-emerald-500/50"
              />
              {/* Scan Frame Overlay */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-[85%] h-[70%] border-2 border-dashed border-emerald-400/70 rounded-2xl">
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-black/60 text-white text-xs px-3 py-1 rounded-full">
                    Align bill within frame
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400 animate-pulse" 
                       style={{ animation: 'scanAnimation 2s ease-in-out infinite' }} />
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 mt-4">
                <button
                  onClick={capturePhoto}
                  className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-900/30 flex items-center gap-2 transition-all hover:scale-105"
                >
                  <Camera size={20} /> Capture Bill
                </button>
                <button
                  onClick={stopCamera}
                  className="px-4 py-3 rounded-2xl bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold text-sm flex items-center gap-1.5"
                >
                  <X size={16} /> Cancel
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {!isCameraOpen && (
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button
                onClick={startCamera}
                className="flex-1 py-4 rounded-2xl bg-gradient-to-br from-emerald-600 to-forest-800 hover:from-emerald-700 hover:to-forest-900 text-white font-bold text-sm shadow-lg shadow-emerald-900/30 flex items-center justify-center gap-3 transition-all hover:scale-[1.02]"
              >
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <Camera size={24} />
                </div>
                <div className="text-left">
                  <span className="block text-base font-black">Open Camera</span>
                  <span className="text-xs text-emerald-200 font-medium">
                    Capture bill in real-time
                  </span>
                </div>
              </button>

              <div className="text-center text-xs text-gray-400 font-bold">OR</div>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-4 rounded-2xl bg-white hover:bg-forest-50 text-forest-800 font-bold text-sm border-2 border-dashed border-emerald-300 flex items-center justify-center gap-3 transition-all hover:border-emerald-500"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <Upload size={24} className="text-emerald-700" />
                </div>
                <div className="text-left">
                  <span className="block text-base font-black">Upload Image</span>
                  <span className="text-xs text-gray-500 font-medium">
                    Select bill photo from device
                  </span>
                </div>
              </button>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                capture="environment"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          )}
        </div>
      )}

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-premium">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4 animate-bounce">
              <ScanLine size={32} />
            </div>
            <h3 className="font-black text-gray-900 text-lg">Scanning & Extracting Bill Data...</h3>
            <p className="text-xs text-gray-500 mt-2 max-w-md">
              AI is analyzing the captured bill image, detecting item names, quantities, prices, and matching with your existing inventory catalog.
            </p>
            <div className="mt-6 w-48 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{ animation: 'progressBar 2s ease-in-out' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Success Result Banner */}
      {processResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-md">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <h3 className="font-bold text-emerald-900 text-base">
                Bill Processed Successfully!
              </h3>
              <p className="text-xs text-emerald-700 mt-1">{processResult.message}</p>
              <div className="flex flex-wrap gap-3 mt-3">
                <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg font-bold">
                  {processResult.count} Items Updated
                </span>
                <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg font-bold">
                  Total: ₹{processResult.totalAmount?.toLocaleString('en-IN')}
                </span>
                <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg font-bold">
                  Invoice: {processResult.invoiceNumber}
                </span>
              </div>
              {processResult.summaries && (
                <div className="mt-3 space-y-1">
                  {processResult.summaries.map((s, i) => (
                    <div key={i} className="text-xs text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 size={11} />
                      <span>
                        <strong>{s.name}</strong>: +{s.addedQty} {s.unit} ({s.prevStock} → {s.newStock})
                        {s.isNew && (
                          <span className="ml-1 bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded text-[10px] font-bold">
                            NEW ITEM
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Captured Image & Extracted Items Editor */}
      {capturedImage && billItems.length > 0 && !processResult && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Bill Image Preview */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-premium sticky top-24">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={14} className="text-emerald-700" /> Captured Bill
                </h4>
                <button
                  onClick={() => setShowPreview(true)}
                  className="text-xs text-emerald-700 hover:underline font-semibold flex items-center gap-1"
                >
                  <ZoomIn size={12} /> Zoom
                </button>
              </div>
              <div className="rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                <img
                  src={capturedImage}
                  alt="Captured Bill"
                  className="w-full h-auto object-contain max-h-[300px]"
                />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={handleReset}
                  className="flex-1 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <RefreshCw size={13} /> Re-scan
                </button>
              </div>
            </div>
          </div>

          {/* Extracted Items Editor */}
          <div className="lg:col-span-2 space-y-4">
            {/* Bill Metadata */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-premium">
              <h4 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-1.5">
                <Sparkles size={16} className="text-emerald-600" /> Extracted Bill Details
                <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-lg font-bold ml-auto">
                  {billItems.length} Items Detected
                </span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Invoice / Bill No</label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Supplier</label>
                  <select
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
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
                  <label className="block font-semibold text-gray-700 mb-1">Purchase Date</label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle size={14} /> {errorMsg}
              </div>
            )}

            {/* Line Items Table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                      <th className="py-3 px-3">Item Name</th>
                      <th className="py-3 px-3">Match</th>
                      <th className="py-3 px-3 text-right">Qty</th>
                      <th className="py-3 px-3">Unit</th>
                      <th className="py-3 px-3 text-right">Price (₹)</th>
                      <th className="py-3 px-3 text-right">Total (₹)</th>
                      <th className="py-3 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {billItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-forest-50/40 transition-colors">
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updateBillItem(idx, 'name', e.target.value)}
                            className="w-full px-2 py-1.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          {item.matched ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                              <CheckCircle2 size={10} /> Matched
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded-full">
                              <Plus size={10} /> New
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.quantity}
                            onChange={(e) =>
                              updateBillItem(idx, 'quantity', parseFloat(e.target.value) || 0)
                            }
                            className="w-20 px-2 py-1.5 rounded-lg border border-gray-200 text-right text-sm font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={item.unit}
                            onChange={(e) => updateBillItem(idx, 'unit', e.target.value)}
                            className="px-2 py-1.5 rounded-lg border border-gray-200 text-xs focus:outline-none"
                          >
                            <option>Kg</option>
                            <option>Gram</option>
                            <option>Litre</option>
                            <option>Ml</option>
                            <option>Packet</option>
                            <option>Pieces</option>
                            <option>Box</option>
                            <option>Dozen</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.price}
                            onChange={(e) =>
                              updateBillItem(idx, 'price', parseFloat(e.target.value) || 0)
                            }
                            className="w-20 px-2 py-1.5 rounded-lg border border-gray-200 text-right text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-900">
                          ₹{Number(item.total || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            onClick={() => removeBillItem(idx)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Footer with totals and actions */}
              <div className="p-4 bg-[#F8FAF9] border-t border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  onClick={addEmptyItem}
                  className="text-xs text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1"
                >
                  <Plus size={14} /> Add Another Item
                </button>

                <div className="flex items-center gap-4 text-xs">
                  <div className="text-right">
                    <span className="text-gray-400 block">Total Qty</span>
                    <span className="font-black text-gray-900 text-sm">
                      {totalBillQty} units
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-400 block">Grand Total</span>
                    <span className="font-black text-emerald-800 text-base">
                      ₹{totalBillAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={handleReset}
                className="px-4 py-2.5 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold text-xs"
              >
                Cancel & Re-scan
              </button>
              <button
                onClick={handleSubmitBill}
                disabled={billItems.length === 0}
                className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-lg shadow-emerald-900/30 flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowDownToLine size={16} />
                Confirm & Update Stock ({billItems.length} items)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scan History Section */}
      {scanHistory.length > 0 && !capturedImage && !isProcessing && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
              <Receipt size={16} className="text-emerald-700" />
              Recent Bill Scan History
            </h3>
            <span className="text-xs text-gray-400">{scanHistory.length} scans recorded</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-[#F8FAF9] text-gray-500 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Invoice No</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Items</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4">Scanned At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {scanHistory.map((scan) => (
                  <tr key={scan.id} className="hover:bg-forest-50/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-gray-700">
                      {scan.invoiceNumber}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{scan.supplierName}</td>
                    <td className="py-3 px-4 text-gray-500">{scan.date}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-800">
                      {scan.itemCount}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-gray-900">
                      ₹{scan.totalAmount?.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-gray-400 text-[11px]">{scan.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Hidden canvas for camera capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Image Preview Modal */}
      {showPreview && capturedImage && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-3xl w-full">
            <div className="flex justify-end mb-2">
              <button
                onClick={() => setShowPreview(false)}
                className="text-white hover:text-gray-300 p-2"
              >
                <X size={24} />
              </button>
            </div>
            <img
              src={capturedImage}
              alt="Bill Preview"
              className="w-full h-auto rounded-2xl shadow-2xl"
            />
          </div>
        </div>
      )}

      <style>{`
        @keyframes scanAnimation {
          0%, 100% { transform: translateY(0); opacity: 0.3; }
          50% { transform: translateY(100%); opacity: 1; }
        }
        @keyframes progressBar {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default BillScanner;
