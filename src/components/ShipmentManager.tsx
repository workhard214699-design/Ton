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
  Send
} from 'lucide-react';
import { Shipment, ShipmentStatus } from '../types';
import { useInventory } from '../context/InventoryContext';
import { ShipmentModal } from './modals/ShipmentModal';
import { ShippingSlipModal } from './modals/ShippingSlipModal';

export const ShipmentManager: React.FC = () => {
  const { products, shipments, updateShipmentStatus, deleteShipment, exportDataAsCSV } = useInventory();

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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">วันส่งสินค้า และจำนวนชิ้นที่จัดส่ง</h1>
          <p className="text-sm text-slate-500">
            บันทึกรายการจัดส่ง ตรวจสอบจำนวนชิ้นที่ต้องส่งในแต่ละวัน และตัดสต็อกสินค้าอัตโนมัติ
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
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-md shadow-blue-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>บันทึกการส่งสินค้า</span>
          </button>
        </div>
      </div>

      {/* Date Filter Selector Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Quick Date Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> วันที่ส่ง:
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
              placeholder="ค้นหาชื่อลูกค้า, เลขพัสดุ, สินค้า..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:border-blue-500 outline-none bg-slate-50/50"
            />
          </div>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pt-1 border-t border-slate-100">
          <span className="text-slate-400 font-medium mr-1">สถานะ:</span>
          {[
            { id: 'all', label: 'ทั้งหมด' },
            { id: 'preparing', label: '📦 กำลังเตรียมของ' },
            { id: 'shipped', label: '🚚 ส่งแล้ว' },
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
            <span className="text-xs font-semibold">จำนวนออเดอร์ / ผู้รับ</span>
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
          <p className="text-xs text-slate-500 mt-1">ทุน {totalShippedCost.toLocaleString()} ฿</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="text-xs font-semibold">สถานะการส่ง</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-slate-900">
            <span className="text-emerald-600">{completedCount} สำเร็จ</span>{' '}
            <span className="text-xs font-normal text-slate-400">/ {preparingCount} เตรียมส่ง</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">ตัดสต็อกเรียบร้อยแล้ว</p>
        </div>
      </div>

      {/* Shipment Items List */}
      {filteredShipments.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
          <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">ไม่มีรายการส่งสินค้าในวันที่เลือก</h3>
          <p className="text-xs text-slate-500 mt-1">
            กดปุ่ม &quot;บันทึกการส่งสินค้า&quot; เพื่อสร้างรายการจัดส่งและกำหนดวันส่ง
          </p>
          <button
            onClick={handleOpenAdd}
            className="mt-4 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700"
          >
            + บันทึกการส่งสินค้า
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredShipments.map((shipment) => (
            <div
              key={shipment.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-md transition space-y-3"
            >
              {/* Top Row: Shipment Number, Carrier, Date, Status */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm sm:text-base font-mono">
                    {shipment.shipmentNumber}
                  </span>
                  {shipment.orderNumber && (
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md font-mono">
                      {shipment.orderNumber}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                    {shipment.carrier}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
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

              {/* Middle Row: Customer Info & Items List */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {/* Customer Details */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">ผู้รับสินค้า</span>
                  <p className="font-bold text-slate-900 text-sm">{shipment.customerName}</p>
                  {shipment.customerPhone && (
                    <p className="text-slate-600 flex items-center gap-1 font-medium">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{shipment.customerPhone}</span>
                    </p>
                  )}
                  {shipment.shippingAddress && (
                    <p className="text-slate-500 flex items-start gap-1 line-clamp-2">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                      <span>{shipment.shippingAddress}</span>
                    </p>
                  )}
                </div>

                {/* Items Breakdown */}
                <div className="md:col-span-2 space-y-1">
                  {(() => {
                    let cardCost = 0;
                    shipment.items.forEach((it) => {
                      const p = products.find((prod) => prod.id === it.productId || prod.sku === it.sku);
                      cardCost += (p?.costPrice || 0) * it.quantity;
                    });
                    const cardProfit = shipment.totalAmount - cardCost;
                    const cardMargin = shipment.totalAmount > 0 ? (cardProfit / shipment.totalAmount) * 100 : 0;

                    return (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400 uppercase">
                          รายการสินค้าที่ต้องส่ง ({shipment.totalQuantity} ชิ้น)
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            กำไร +{cardProfit.toLocaleString()} ฿ ({cardMargin.toFixed(0)}%)
                          </span>
                          <span className="font-bold text-blue-700 text-sm">
                            ยอดรวม: {shipment.totalAmount.toLocaleString()} ฿
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80 space-y-1.5">
                    {shipment.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-slate-700 truncate">{item.productName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">({item.sku})</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {item.quantity} {item.unit}
                          </span>
                          <span className="text-slate-500 text-right min-w-[55px]">
                            {(item.quantity * item.unitPrice).toLocaleString()} ฿
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {shipment.trackingNumber && (
                    <div className="flex items-center gap-2 pt-1 text-[11px]">
                      <span className="text-slate-500">เลขพัสดุ:</span>
                      <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                        {shipment.trackingNumber}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Actions Bar */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                {/* Quick Status Buttons */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-400 hidden sm:inline">เปลี่ยนสถานะ:</span>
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

                {/* Print, Edit, Delete Actions */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenSlip(shipment)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1 transition"
                    title="พิมพ์ใบปะหน้าพัสดุ"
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
          ))}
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
