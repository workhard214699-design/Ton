import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Truck, AlertCircle, Save, CheckCircle2, ChevronDown, ChevronUp, Zap, Sparkles, Tag, DollarSign, Package } from 'lucide-react';
import { Shipment, ShipmentItem, ShipmentStatus } from '../../types';
import { useInventory } from '../../context/InventoryContext';

interface ShipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  shipmentToEdit?: Shipment | null;
}

export const ShipmentModal: React.FC<ShipmentModalProps> = ({ isOpen, onClose, shipmentToEdit }) => {
  const { products, addShipment, updateShipment } = useInventory();

  const [shippingDate, setShippingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [carrier, setCarrier] = useState<string>('J&T Express');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [boxCount, setBoxCount] = useState<number>(1);
  const [orderNumber, setOrderNumber] = useState('');
  const [isStockDeducted, setIsStockDeducted] = useState(true);
  const [status, setStatus] = useState<ShipmentStatus>('shipped');
  const [error, setError] = useState<string | null>(null);

  // Optional details toggle
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');

  // Multi-item support if needed
  const [selectedItems, setSelectedItems] = useState<ShipmentItem[]>([]);

  useEffect(() => {
    if (shipmentToEdit) {
      setShippingDate(shipmentToEdit.shippingDate);
      setOrderNumber(shipmentToEdit.orderNumber || '');
      setCarrier(shipmentToEdit.carrier || 'J&T Express');
      setStatus(shipmentToEdit.status);
      setIsStockDeducted(shipmentToEdit.isStockDeducted);
      setCustomerName(shipmentToEdit.customerName || '');
      setCustomerPhone(shipmentToEdit.customerPhone || '');
      setShippingAddress(shipmentToEdit.shippingAddress || '');
      setTrackingNumber(shipmentToEdit.trackingNumber || '');
      setNotes(shipmentToEdit.notes || '');
      setBoxCount(shipmentToEdit.boxCount !== undefined ? shipmentToEdit.boxCount : 1);
      setSelectedItems(shipmentToEdit.items || []);
      if (shipmentToEdit.items && shipmentToEdit.items.length > 0) {
        setSelectedProductId(shipmentToEdit.items[0].productId);
        setQuantity(shipmentToEdit.items[0].quantity);
      }
      if (shipmentToEdit.customerName || shipmentToEdit.shippingAddress || shipmentToEdit.trackingNumber) {
        setShowOptionalDetails(true);
      }
    } else {
      setShippingDate(new Date().toISOString().split('T')[0]);
      setOrderNumber(`ORD-${Math.floor(1000 + Math.random() * 9000)}`);
      setCarrier('J&T Express');
      setStatus('shipped');
      setIsStockDeducted(true);
      setCustomerName('');
      setCustomerPhone('');
      setShippingAddress('');
      setTrackingNumber('');
      setNotes('');
      setQuantity(1);
      setBoxCount(1); // ค่าเริ่มต้น 1 กล่อง
      setShowOptionalDetails(false);
      if (products.length > 0) {
        setSelectedProductId(products[0].id);
        setSelectedItems([
          {
            productId: products[0].id,
            sku: products[0].sku,
            productName: products[0].name,
            quantity: 1,
            unit: products[0].unit || 'ชิ้น',
            unitPrice: products[0].sellingPrice || 0,
          },
        ]);
      } else {
        setSelectedProductId('');
        setSelectedItems([]);
      }
    }
    setError(null);
  }, [shipmentToEdit, isOpen, products]);

  if (!isOpen) return null;

  const currentProd = products.find((p) => p.id === selectedProductId) || products[0];

  const handleProductChange = (prodId: string) => {
    setSelectedProductId(prodId);
    const p = products.find((item) => item.id === prodId);
    if (p) {
      setSelectedItems([
        {
          productId: p.id,
          sku: p.sku,
          productName: p.name,
          quantity: quantity,
          unit: p.unit || 'ชิ้น',
          unitPrice: p.sellingPrice || 0,
        },
      ]);
    }
  };

  const handleQuantityChange = (qty: number) => {
    const validQty = Math.max(1, qty);
    setQuantity(validQty);
    if (currentProd) {
      setSelectedItems([
        {
          productId: currentProd.id,
          sku: currentProd.sku,
          productName: currentProd.name,
          quantity: validQty,
          unit: currentProd.unit || 'ชิ้น',
          unitPrice: currentProd.sellingPrice || 0,
        },
      ]);
    }
  };

  const productSubtotal = currentProd ? quantity * (currentProd.sellingPrice || 0) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (products.length === 0) {
      setError('ยังไม่มีสินค้าในระบบ กรุณาเพิ่มสินค้าที่หน้ารายการสินค้าก่อน');
      return;
    }

    if (!selectedProductId && !currentProd) {
      setError('กรุณาเลือกสินค้าที่ต้องการจัดส่ง');
      return;
    }

    if (quantity <= 0) {
      setError('กรุณาระบุจำนวนชิ้นที่ส่งอย่างน้อย 1 ชิ้น');
      return;
    }

    const finalBoxCount = Math.max(1, boxCount);

    // Build final items array
    const finalItems: ShipmentItem[] = [
      {
        productId: currentProd.id,
        sku: currentProd.sku,
        productName: currentProd.name,
        quantity: quantity,
        unit: currentProd.unit || 'ชิ้น',
        unitPrice: currentProd.sellingPrice || 0,
      },
    ];

    const finalTotalQty = quantity;
    const finalProductAmount = productSubtotal;

    // Auto-generate customer name if left blank
    const finalCustomerName =
      customerName.trim() || `ออเดอร์ ${carrier} (${finalTotalQty} ชิ้น / ${finalBoxCount} กล่อง)`;

    if (shipmentToEdit) {
      updateShipment(shipmentToEdit.id, {
        shippingDate,
        orderNumber: orderNumber.trim() || undefined,
        customerName: finalCustomerName,
        customerPhone: customerPhone.trim() || undefined,
        shippingAddress: shippingAddress.trim() || undefined,
        carrier,
        trackingNumber: trackingNumber.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
        items: finalItems,
        totalQuantity: finalTotalQty,
        boxCount: finalBoxCount,
        productAmount: finalProductAmount,
        shippingFee: 0,
        totalAmount: finalProductAmount,
      });
    } else {
      addShipment({
        shippingDate,
        orderNumber: orderNumber.trim() || undefined,
        customerName: finalCustomerName,
        customerPhone: customerPhone.trim() || undefined,
        shippingAddress: shippingAddress.trim() || undefined,
        carrier,
        trackingNumber: trackingNumber.trim() || undefined,
        status,
        isStockDeducted,
        notes: notes.trim() || undefined,
        items: finalItems,
        totalQuantity: finalTotalQty,
        boxCount: finalBoxCount,
        productAmount: finalProductAmount,
        shippingFee: 0,
        totalAmount: finalProductAmount,
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <span>{shipmentToEdit ? 'แก้ไขรายการส่งสินค้า' : 'บันทึกส่งสินค้า & บันทึกลง Google Sheets'}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20 text-white font-medium">
                  Direct Live Sync
                </span>
              </h3>
              <p className="text-xs text-blue-100">
                เลือกสินค้า ระบุจำนวนชิ้น ระบุจำนวนกล่อง และเลือกขนส่ง
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[85vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. เลือกสินค้า */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between">
              <span>1. เลือกสินค้าที่ส่ง <span className="text-rose-500">*</span></span>
              {currentProd && (
                <span className="text-[11px] font-normal text-slate-500">
                  คงเหลือในคลัง: <strong className="text-blue-600">{currentProd.stockQuantity}</strong> {currentProd.unit}
                </span>
              )}
            </label>
            {products.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                ⚠️ ยังไม่มีสินค้าในระบบ กรุณาไปที่เมนู <strong>"สต็อกสินค้า"</strong> เพื่อเพิ่มสินค้าก่อน
              </div>
            ) : (
              <select
                id="select-shipment-product"
                value={selectedProductId || (products[0]?.id || '')}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-blue-500 text-sm font-bold text-slate-900 bg-white shadow-2xs outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (คงเหลือ {p.stockQuantity} {p.unit}) — ราคา {p.sellingPrice.toLocaleString()} ฿
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* 2. ส่งกี่ชิ้น (จำนวนชิ้น) */}
          <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-blue-600" />
                <span>2. ส่งกี่ชิ้น / ออเดอร์นี้</span>
              </label>
              {currentProd && (
                <span className="text-xs font-black text-blue-700">
                  รวมมูลค่า: {productSubtotal.toLocaleString()} ฿
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center bg-white border-2 border-blue-300 rounded-xl overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity - 1)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 font-black text-base transition"
                >
                  -
                </button>
                <input
                  id="input-shipment-quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => handleQuantityChange(Number(e.target.value))}
                  className="w-16 py-1.5 text-center text-base font-black text-slate-900 outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity + 1)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 font-black text-base transition"
                >
                  +
                </button>
              </div>

              {/* Quick Number Buttons */}
              <div className="flex items-center gap-1 flex-wrap flex-1">
                {[1, 2, 3, 5, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleQuantityChange(num)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition shadow-2xs ${
                      quantity === num
                        ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                        : 'bg-white text-slate-700 hover:bg-blue-100/70 border border-slate-200'
                    }`}
                  >
                    {num} ชิ้น
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. จำนวนกล่องที่ส่งจริงในออเดอร์นี้ */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-amber-700" />
                <span>3. จำนวนกล่องที่ส่งจริงในออเดอร์นี้ (กล่อง)</span>
              </label>
              <span className="text-xs font-black text-amber-900 bg-amber-200/70 px-2 py-0.5 rounded-md">
                {boxCount} กล่อง
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Stepper (- / +) */}
              <div className="flex items-center bg-white border-2 border-amber-300 rounded-xl overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setBoxCount(Math.max(1, boxCount - 1))}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 font-black text-base transition"
                >
                  -
                </button>
                <input
                  id="input-shipment-box-count"
                  type="number"
                  min="1"
                  value={boxCount}
                  onChange={(e) => setBoxCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 py-1.5 text-center text-base font-black text-slate-900 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setBoxCount(boxCount + 1)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 font-black text-base transition"
                >
                  +
                </button>
              </div>

              {/* Quick Box Buttons: 1 กล่อง, 2 กล่อง, 3 กล่อง, 4 กล่อง, 5 กล่อง */}
              <div className="flex items-center gap-1.5 flex-wrap flex-1">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setBoxCount(num)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-2xs ${
                      boxCount === num
                        ? 'bg-amber-600 text-white ring-2 ring-amber-400 font-black'
                        : 'bg-white text-slate-700 hover:bg-amber-100/70 border border-amber-200'
                    }`}
                  >
                    {num} กล่อง
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4. เลือกขนส่ง (J&T, Shopee, Flash, etc.) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              4. เลือกขนส่ง
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { name: 'J&T Express', icon: '🔴', color: 'border-red-500 text-red-700 bg-red-50' },
                { name: 'Shopee Xpress', icon: '🟠', color: 'border-orange-500 text-orange-700 bg-orange-50' },
                { name: 'Flash Express', icon: '⚡', color: 'border-yellow-500 text-yellow-800 bg-yellow-50' },
                { name: 'TikTok Shop', icon: '🎵', color: 'border-slate-800 text-slate-900 bg-slate-100' },
                { name: 'Kerry Express', icon: '🟡', color: 'border-amber-500 text-amber-800 bg-amber-50' },
                { name: 'ไปรษณีย์ไทย (EMS)', icon: '📮', color: 'border-blue-500 text-blue-700 bg-blue-50' },
              ].map((c) => {
                const isSelected = carrier === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setCarrier(c.name)}
                    className={`p-2.5 rounded-xl border-2 text-xs font-bold flex items-center gap-2 transition text-left ${
                      isSelected
                        ? `${c.color} ring-2 ring-blue-400 shadow-xs`
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-base">{c.icon}</span>
                    <span className="truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. วันที่จัดส่ง */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                วันที่ส่งสินค้า
              </label>
              <input
                id="input-shipping-date"
                type="date"
                required
                value={shippingDate}
                onChange={(e) => setShippingDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                เลขที่ออเดอร์ (อัตโนมัติ)
              </label>
              <input
                id="input-order-number"
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="เช่น ORD-1001"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-slate-700 bg-slate-50 outline-none"
              />
            </div>
          </div>

          {/* Optional Details Collapsible Accordion (ชื่อ/ที่อยู่ ไม่บังคับ) */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowOptionalDetails(!showOptionalDetails)}
              className="w-full px-4 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-semibold text-slate-600 transition"
            >
              <span>+ ข้อมูลเพิ่มเติม (ชื่อ/ที่อยู่ลูกค้า, เลขพัสดุ) - ไม่จำเป็นต้องกรอก</span>
              {showOptionalDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showOptionalDetails && (
              <div className="p-4 space-y-3 bg-white border-t border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      ชื่อลูกค้า / ผู้รับ
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="เช่น คุณสมศรี"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      เบอร์โทรศัพท์
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="เช่น 081-xxx-xxxx"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ที่อยู่จัดส่ง
                  </label>
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="บ้านเลขที่ ตำบล อำเภอ จังหวัด"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      เลขพัสดุ (Tracking No.)
                    </label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="เช่น JT123456789"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      หมายเหตุ
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="หมายเหตุเพิ่มเติม"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Status selection */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              สถานะรายการ
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {[
                { id: 'shipped', label: '🚚 ส่งแล้ว', color: 'bg-blue-50 text-blue-800 border-blue-300' },
                { id: 'returned', label: '↩️ ตีกลับ', color: 'bg-rose-50 text-rose-800 border-rose-300' },
                { id: 'preparing', label: '📦 เตรียมของ', color: 'bg-amber-50 text-amber-800 border-amber-300' },
                { id: 'delivered', label: '✅ สำเร็จ', color: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
                { id: 'cancelled', label: '❌ ยกเลิก', color: 'bg-slate-100 text-slate-700 border-slate-300' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatus(st.id as ShipmentStatus)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border-2 transition text-center ${
                    status === st.id
                      ? `${st.color} ring-2 ring-blue-400 shadow-xs font-black`
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Auto Stock Deduct Checkbox */}
          <div className={`flex items-center gap-2 p-3 rounded-xl border ${
            status === 'returned'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${status === 'returned' ? 'text-rose-600' : 'text-emerald-600'}`} />
            <span className="text-xs font-semibold">
              {status === 'returned'
                ? `สถานะพัสดุตีกลับ: จะบันทึก ${quantity} ${currentProd?.unit || 'ชิ้น'} (${boxCount} กล่อง) เป็นยอดตีกลับและซิงค์ Google Sheets ทันที`
                : `ระบบจะตัดสต็อก ${quantity} ${currentProd?.unit || 'ชิ้น'} (ส่ง ${boxCount} กล่อง) และบันทึกลง Google Sheets ทันที`}
            </span>
          </div>

          {/* Footer Action Buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
            >
              ยกเลิก
            </button>
            <button
              id="btn-submit-quick-shipment"
              type="submit"
              disabled={products.length === 0}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-500/20 transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{shipmentToEdit ? 'บันทึกการแก้ไข' : '⚡ บันทึกส่งสินค้าทันที'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
