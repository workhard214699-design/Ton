import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Truck, 
  Calendar, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  Package, 
  Printer, 
  Edit, 
  Trash2, 
  Phone, 
  MapPin, 
  Copy, 
  Download,
  AlertCircle,
  ChevronRight,
  Send,
  Zap,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Shipment, ShipmentStatus } from '../types';
import { useInventory } from '../context/InventoryContext';
import { ShipmentModal } from './modals/ShipmentModal';
import { ShippingSlipModal } from './modals/ShippingSlipModal';

export const ShipmentManager: React.FC = () => {
  const { products, shipments, addShipment, updateShipmentStatus, deleteShipment, exportDataAsCSV } = useInventory();

  // Date filters
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [dateFilterMode, setDateFilterMode] = useState<'today' | 'tomorrow' | '7days' | 'all' | 'custom'>('today');
  const [customDate, setCustomDate] = useState(todayStr);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isShipmentModalOpen, setIsShipmentModalOpen] = useState(false);
  const [shipmentToEdit, setShipmentToEdit] = useState<Shipment | null>(null);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);
  const [selectedSlipShipment, setSelectedSlipShipment] = useState<Shipment | null>(null);

  // Quick Fast Entry Bar states
  const [quickProductId, setQuickProductId] = useState('');
  const [quickQty, setQuickQty] = useState<number>(1);
  const [quickCarrier, setQuickCarrier] = useState<string>('J&T Express');
  const [quickDate, setQuickDate] = useState(todayStr);
  const [quickSuccessMsg, setQuickSuccessMsg] = useState<string | null>(null);

  // Compute date ranges
  const tomorrowStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  }, []);

  const sevenDaysAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  }, []);

  // Filtered shipments
  const filteredShipments = useMemo(() => {
    return shipments.filter((s) => {
      // Date filter
      let matchesDate = true;
      if (dateFilterMode === 'today') {
        matchesDate = s.shippingDate === todayStr;
      } else if (dateFilterMode === 'tomorrow') {
        matchesDate = s.shippingDate === tomorrowStr;
      } else if (dateFilterMode === '7days') {
        matchesDate = s.shippingDate >= sevenDaysAgoStr;
      } else if (dateFilterMode === 'custom') {
        matchesDate = s.shippingDate === customDate;
      }

      // Status filter
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;

      // Search
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        s.customerName.toLowerCase().includes(query) ||
        s.shipmentNumber.toLowerCase().includes(query) ||
        (s.orderNumber && s.orderNumber.toLowerCase().includes(query)) ||
        (s.trackingNumber && s.trackingNumber.toLowerCase().includes(query)) ||
        (s.carrier && s.carrier.toLowerCase().includes(query)) ||
        s.items.some((it) => it.productName.toLowerCase().includes(query) || it.sku.toLowerCase().includes(query));

      return matchesDate && matchesStatus && matchesSearch;
    }).sort((a, b) => new Date(b.shippingDate).getTime() - new Date(a.shippingDate).getTime());
  }, [shipments, dateFilterMode, customDate, todayStr, tomorrowStr, sevenDaysAgoStr, statusFilter, searchQuery]);

  // Statistics for current filtered view
  const totalItemsShipped = filteredShipments.reduce((sum, s) => sum + s.totalQuantity, 0);
  const totalOrdersCount = filteredShipments.length;
  const totalShippedAmount = filteredShipments.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalShippedCost = filteredShipments.reduce((sum, s) => {
    return sum + s.items.reduce((itemSum, it) => {
      const prod = products.find((p) => p.id === it.productId || p.sku === it.sku);
      return itemSum + (prod?.costPrice || 0) * it.quantity;
    }, 0);
  }, 0);
  const totalShippedProfit = totalShippedAmount - totalShippedCost;
  const preparingCount = filteredShipments.filter((s) => s.status === 'preparing' || s.status === 'pending').length;
  const completedCount = filteredShipments.filter((s) => s.status === 'shipped' || s.status === 'delivered').length;

  const handleOpenAdd = () => {
    setShipmentToEdit(null);
    setIsShipmentModalOpen(true);
  };

  const handleOpenEdit = (s: Shipment) => {
    setShipmentToEdit(s);
    setIsShipmentModalOpen(true);
  };

  const handleOpenSlip = (s: Shipment) => {
    setSelectedSlipShipment(s);
    setIsSlipModalOpen(true);
  };

  const handleDelete = (id: string, num: string) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบรายการจัดส่ง "${num}"?`)) {
      deleteShipment(id);
    }
  };

  // Quick Direct Dispatch Handler
  const handleQuickDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (products.length === 0) {
      alert('ยังไม่มีสินค้าในระบบ กรุณาเพิ่มสินค้าก่อน');
      return;
    }

    const prod = products.find((p) => p.id === quickProductId) || products[0];
    if (!prod) return;

    const finalQty = Math.max(1, quickQty);
    const totalAmount = finalQty * (prod.sellingPrice || 0);

    addShipment({
      shippingDate: quickDate,
      customerName: `ออเดอร์ ${quickCarrier} (${finalQty} ชิ้น)`,
      carrier: quickCarrier,
      status: 'shipped',
      isStockDeducted: true,
      items: [
        {
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          quantity: finalQty,
          unit: prod.unit || 'ชิ้น',
          unitPrice: prod.sellingPrice || 0,
        },
      ],
      totalQuantity: finalQty,
      totalAmount: totalAmount,
    });

    setQuickSuccessMsg(`บันทึกส่ง ${prod.name} ${finalQty} ${prod.unit} ทาง ${quickCarrier} เรียบร้อย! ตัดสต็อกอัตโนมัติแล้ว`);
    setTimeout(() => setQuickSuccessMsg(null), 4000);
    setQuickQty(1);
  };

  const getCarrierBadge = (carrierName: string) => {
    if (carrierName.includes('J&T')) {
      return <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-red-100 text-red-700 border border-red-200">🔴 J&T Express</span>;
    }
    if (carrierName.includes('Shopee')) {
      return <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-orange-100 text-orange-800 border border-orange-200">🟠 Shopee Xpress</span>;
    }
    if (carrierName.includes('Flash')) {
      return <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-amber-100 text-amber-800 border border-amber-200">⚡ Flash Express</span>;
    }
    if (carrierName.includes('TikTok')) {
      return <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-slate-900 text-white border border-slate-700">🎵 TikTok Shop</span>;
    }
    if (carrierName.includes('Kerry')) {
      return <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-yellow-100 text-yellow-800 border border-yellow-200">🟡 Kerry</span>;
    }
    return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">📦 {carrierName}</span>;
  };

  const getStatusBadge = (status: ShipmentStatus) => {
    switch (status) {
      case 'pending':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">⏳ รอจัดส่ง</span>;
      case 'preparing':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">📦 กำลังเตรียมของ</span>;
      case 'shipped':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">🚚 ส่งแล้ว</span>;
      case 'delivered':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">✅ ถึงปลายทาง</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">❌ ยกเลิก</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Truck className="w-6 h-6 text-blue-600" />
            <span>วันส่งสินค้า และจำนวนชิ้นที่จัดส่ง</span>
          </h1>
          <p className="text-sm text-slate-500">
            บันทึกการส่งสินค้าง่ายๆ แค่ระบุจำนวนชิ้นและเลือกขนส่ง (J&T / Shopee) ระบบตัดสต็อกให้อัตโนมัติ
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => exportDataAsCSV('shipments')}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-xs transition"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">ส่งออก CSV</span>
          </button>

          <button
            id="btn-add-shipment"
            onClick={handleOpenAdd}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md shadow-blue-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>+ บันทึกส่งสินค้า</span>
          </button>
        </div>
      </div>

      {/* QUICK FAST-ENTRY BAR (บันทึกส่งด่วน 1-Click ทันใจ) */}
      <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-4 sm:p-6 text-white shadow-xl border border-blue-800/60 relative overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>บันทึกส่งสินค้าด่วน (1-Click Dispatch)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-400/30">
                  ไม่ต้องกรอกชื่อที่อยู่
                </span>
              </h2>
              <p className="text-xs text-blue-200/80">
                เลือกสินค้า ➜ ใส่จำนวนชิ้น ➜ เลือกขนส่ง J&T / Shopee ➜ กดส่งทันที
              </p>
            </div>
          </div>
        </div>

        {quickSuccessMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{quickSuccessMsg}</span>
          </div>
        )}

        {products.length === 0 ? (
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 text-white text-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>⚠️ ยังไม่มีสินค้าในระบบสต็อก กรุณาเพิ่มสินค้าก่อนเริ่มบันทึกส่ง</span>
          </div>
        ) : (
          <form onSubmit={handleQuickDispatch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              {/* 1. เลือกสินค้า */}
              <div className="md:col-span-4">
                <label className="block text-[11px] font-bold text-blue-200 mb-1">
                  1. สินค้าที่ส่ง
                </label>
                <select
                  value={quickProductId || products[0]?.id || ''}
                  onChange={(e) => setQuickProductId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-xs sm:text-sm font-bold border border-blue-300 focus:ring-2 focus:ring-blue-400 outline-none shadow-xs"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (เหลือ {p.stockQuantity} {p.unit}) — {p.sellingPrice}฿
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. ส่งกี่ชิ้น */}
              <div className="md:col-span-3">
                <label className="block text-[11px] font-bold text-blue-200 mb-1">
                  2. ส่งกี่ชิ้น (จำนวน)
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-white rounded-xl overflow-hidden border border-blue-300 shadow-xs">
                    <button
                      type="button"
                      onClick={() => setQuickQty(Math.max(1, quickQty - 1))}
                      className="px-3 py-2 text-slate-700 hover:bg-slate-100 font-black text-sm"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={quickQty}
                      onChange={(e) => setQuickQty(Math.max(1, Number(e.target.value)))}
                      className="w-14 py-2 text-center text-sm font-black text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQuickQty(quickQty + 1)}
                      className="px-3 py-2 text-slate-700 hover:bg-slate-100 font-black text-sm"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-1 flex-1">
                    {[1, 2, 3, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setQuickQty(num)}
                        className={`px-2 py-1.5 rounded-lg text-xs font-bold transition ${
                          quickQty === num
                            ? 'bg-blue-500 text-white shadow-xs'
                            : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. วันที่ส่ง */}
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-blue-200 mb-1">
                  3. วันที่ส่ง
                </label>
                <input
                  type="date"
                  value={quickDate}
                  onChange={(e) => setQuickDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold border border-blue-300 outline-none"
                />
              </div>

              {/* 4. ปุ่มบันทึกทันที */}
              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/30 transition active:scale-98"
                >
                  <Zap className="w-4 h-4" />
                  <span>⚡ บันทึกส่งทันที</span>
                </button>
              </div>
            </div>

            {/* Quick Carrier Selection Buttons */}
            <div>
              <label className="block text-[11px] font-bold text-blue-200 mb-1.5">
                เลือกช่องทางขนส่ง:
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'J&T Express', label: '🔴 J&T Express', color: 'bg-red-600 hover:bg-red-700' },
                  { id: 'Shopee Xpress', label: '🟠 Shopee Xpress', color: 'bg-orange-600 hover:bg-orange-700' },
                  { id: 'Flash Express', label: '⚡ Flash Express', color: 'bg-amber-600 hover:bg-amber-700' },
                  { id: 'TikTok Shop', label: '🎵 TikTok Shop', color: 'bg-slate-800 hover:bg-slate-900' },
                  { id: 'Kerry Express', label: '🟡 Kerry Express', color: 'bg-yellow-600 hover:bg-yellow-700' },
                  { id: 'ไปรษณีย์ไทย (EMS)', label: '📮 ไปรษณีย์ไทย', color: 'bg-blue-600 hover:bg-blue-700' },
                ].map((c) => {
                  const isSelected = quickCarrier === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setQuickCarrier(c.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs ${
                        isSelected
                          ? `${c.color} text-white ring-2 ring-white`
                          : 'bg-white/10 hover:bg-white/20 text-white/90 border border-white/20'
                      }`}
                    >
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Date Filter Selector Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Quick Date Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> รายการของวันที่:
            </span>
            <button
              onClick={() => setDateFilterMode('today')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                dateFilterMode === 'today'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              📅 วันนี้ ({todayStr})
            </button>

            <button
              onClick={() => setDateFilterMode('tomorrow')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                dateFilterMode === 'tomorrow'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              พรุ่งนี้ ({tomorrowStr})
            </button>

            <button
              onClick={() => setDateFilterMode('7days')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                dateFilterMode === '7days'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              7 วันล่าสุด
            </button>

            <button
              onClick={() => setDateFilterMode('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                dateFilterMode === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              ทั้งหมด
            </button>

            <div className="flex items-center gap-1">
              <input
                type="date"
                value={customDate}
                onChange={(e) => {
                  setCustomDate(e.target.value);
                  setDateFilterMode('custom');
                }}
                className={`px-2.5 py-1 text-xs rounded-xl border font-semibold outline-none ${
                  dateFilterMode === 'custom'
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-700'
                }`}
              />
            </div>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาขนส่ง, สินค้า, วันที่..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:border-blue-500 outline-none bg-slate-50/50"
            />
          </div>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pt-1 border-t border-slate-100">
          <span className="text-slate-400 font-medium mr-1">สถานะ:</span>
          {[
            { id: 'all', label: 'ทั้งหมด' },
            { id: 'shipped', label: '🚚 ส่งแล้ว' },
            { id: 'preparing', label: '📦 กำลังเตรียมของ' },
            { id: 'delivered', label: '✅ ถึงปลายทาง' },
            { id: 'pending', label: '⏳ รอส่ง' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-2.5 py-1 rounded-lg transition font-medium ${
                statusFilter === st.id
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
          <div className="flex items-center justify-between opacity-80 mb-1">
            <span className="text-xs font-semibold">จำนวนชิ้นที่ส่งรวม</span>
            <Package className="w-4 h-4" />
          </div>
          <p className="text-3xl font-black">{totalItemsShipped.toLocaleString()}</p>
          <p className="text-xs opacity-80 mt-1">ชิ้นสินค้าในรอบนี้</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">จำนวนออเดอร์ที่จัดส่ง</span>
            <Truck className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalOrdersCount}</p>
          <p className="text-xs text-slate-500 mt-1">ยอดขายรวม {totalShippedAmount.toLocaleString()} ฿</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 mb-1">
            <span className="text-xs font-semibold">กำไรขั้นต้นรวม</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
              {totalShippedAmount > 0 ? ((totalShippedProfit / totalShippedAmount) * 100).toFixed(1) : 0}%
            </span>
          </div>
          <p className="text-2xl font-black text-emerald-600">+{totalShippedProfit.toLocaleString()} ฿</p>
          <p className="text-xs text-slate-500 mt-1">ต้นทุน {totalShippedCost.toLocaleString()} ฿</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="text-xs font-semibold">สถานะการจัดส่ง</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-slate-900">
            <span className="text-emerald-600">{completedCount} ส่งแล้ว</span>{' '}
            <span className="text-xs font-normal text-slate-400">/ {preparingCount} เตรียมส่ง</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">ตัดสต็อกในคลังเรียบร้อย</p>
        </div>
      </div>

      {/* Shipment Items List */}
      {filteredShipments.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
          <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">ไม่มีรายการส่งสินค้าในวันที่เลือก</h3>
          <p className="text-xs text-slate-500 mt-1">
            ใช้แถบบันทึกส่งด่วนด้านบนเพื่อสร้างรายการจัดส่งได้ทันทีใน 1 วินาที
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredShipments.map((shipment) => {
            let cardCost = 0;
            shipment.items.forEach((it) => {
              const p = products.find((prod) => prod.id === it.productId || prod.sku === it.sku);
              cardCost += (p?.costPrice || 0) * it.quantity;
            });
            const cardProfit = shipment.totalAmount - cardCost;
            const cardMargin = shipment.totalAmount > 0 ? (cardProfit / shipment.totalAmount) * 100 : 0;

            return (
              <div
                key={shipment.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs hover:shadow-md transition space-y-3"
              >
                {/* Top Row: Carrier, Total Quantity, Date, Status */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getCarrierBadge(shipment.carrier)}
                    
                    <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-blue-600 text-white">
                      ส่ง {shipment.totalQuantity} ชิ้น
                    </span>

                    <span className="font-mono text-xs text-slate-400">
                      {shipment.shipmentNumber}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {new Date(shipment.shippingDate).toLocaleDateString('th-TH', {
                          day: 'numeric',
                          month: 'short',
                          year: '2-digit',
                        })}
                      </span>
                    </span>
                    {getStatusBadge(shipment.status)}
                  </div>
                </div>

                {/* Middle Row: Items & Revenue */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  {/* Items List */}
                  <div className="space-y-1.5 flex-1">
                    {shipment.items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                        <span className="font-bold text-slate-900 text-sm">{item.productName}</span>
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-black">
                          {item.quantity} {item.unit}
                        </span>
                        <span className="text-slate-400">(@ {item.unitPrice} ฿)</span>
                      </div>
                    ))}
                    {shipment.notes && (
                      <p className="text-[11px] text-slate-400 italic">หมายเหตุ: {shipment.notes}</p>
                    )}
                  </div>

                  {/* Financial Metrics */}
                  <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200 shrink-0">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">ยอดขาย</span>
                      <span className="font-black text-slate-900 text-sm">
                        {shipment.totalAmount.toLocaleString()} ฿
                      </span>
                    </div>

                    <div className="h-7 w-px bg-slate-200" />

                    <div>
                      <span className="text-[10px] text-emerald-600 block font-semibold">กำไร</span>
                      <span className="font-black text-emerald-600 text-sm">
                        +{cardProfit.toLocaleString()} ฿
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions Bar */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {/* Quick Status Buttons */}
                  <div className="flex items-center gap-1.5">
                    {shipment.status !== 'shipped' && shipment.status !== 'delivered' && (
                      <button
                        onClick={() => updateShipmentStatus(shipment.id, 'shipped')}
                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <Send className="w-3 h-3" />
                        <span>บันทึกส่งแล้ว</span>
                      </button>
                    )}

                    {shipment.status === 'shipped' && (
                      <button
                        onClick={() => updateShipmentStatus(shipment.id, 'delivered')}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>ถึงปลายทาง</span>
                      </button>
                    )}
                  </div>

                  {/* Edit, Delete Actions */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenSlip(shipment)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1 transition"
                      title="ดูใบส่งของ"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-500" />
                      <span>ใบส่งของ</span>
                    </button>

                    <button
                      onClick={() => handleOpenEdit(shipment)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
                      title="แก้ไขรายการ"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDelete(shipment.id, shipment.shipmentNumber)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-500 transition"
                      title="ลบรายการ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <ShipmentModal
        isOpen={isShipmentModalOpen}
        onClose={() => setIsShipmentModalOpen(false)}
        shipmentToEdit={shipmentToEdit}
      />

      <ShippingSlipModal
        isOpen={isSlipModalOpen}
        onClose={() => setIsSlipModalOpen(false)}
        shipment={selectedSlipShipment}
      />
    </div>
  );
};
