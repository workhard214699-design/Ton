import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Truck, AlertCircle, Save, CheckCircle2, Search } from 'lucide-react';
import { Shipment, ShipmentItem, ShipmentStatus } from '../../types';
import { useInventory } from '../../context/InventoryContext';
import { DEFAULT_CARRIERS } from '../../data/mockData';

interface ShipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  shipmentToEdit?: Shipment | null;
}

export const ShipmentModal: React.FC<ShipmentModalProps> = ({ isOpen, onClose, shipmentToEdit }) => {
  const { products, addShipment, updateShipment } = useInventory();

  const [shippingDate, setShippingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [orderNumber, setOrderNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [carrier, setCarrier] = useState(DEFAULT_CARRIERS[0]);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [status, setStatus] = useState<ShipmentStatus>('preparing');
  const [isStockDeducted, setIsStockDeducted] = useState(true);
  const [notes, setNotes] = useState('');
  const [selectedItems, setSelectedItems] = useState<ShipmentItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // New item selector states
  const [selectedProductId, setSelectedProductId] = useState('');
  const [addItemQty, setAddItemQty] = useState<number>(1);

  useEffect(() => {
    if (shipmentToEdit) {
      setShippingDate(shipmentToEdit.shippingDate);
      setOrderNumber(shipmentToEdit.orderNumber || '');
      setCustomerName(shipmentToEdit.customerName);
      setCustomerPhone(shipmentToEdit.customerPhone || '');
      setShippingAddress(shipmentToEdit.shippingAddress || '');
      setCarrier(shipmentToEdit.carrier || DEFAULT_CARRIERS[0]);
      setTrackingNumber(shipmentToEdit.trackingNumber || '');
      setStatus(shipmentToEdit.status);
      setIsStockDeducted(shipmentToEdit.isStockDeducted);
      setNotes(shipmentToEdit.notes || '');
      setSelectedItems(shipmentToEdit.items || []);
    } else {
      setShippingDate(new Date().toISOString().split('T')[0]);
      setOrderNumber(`ORD-${Math.floor(1000 + Math.random() * 9000)}`);
      setCustomerName('');
      setCustomerPhone('');
      setShippingAddress('');
      setCarrier(DEFAULT_CARRIERS[0]);
      setTrackingNumber('');
      setStatus('preparing');
      setIsStockDeducted(true);
      setNotes('');
      setSelectedItems([]);
      if (products.length > 0) {
        setSelectedProductId(products[0].id);
      }
    }
    setError(null);
  }, [shipmentToEdit, isOpen, products]);

  if (!isOpen) return null;

  const handleAddItemToShipment = () => {
    if (!selectedProductId) return;
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) return;

    if (addItemQty <= 0) {
      setError('กรุณาระบุจำนวนสินค้าที่มากกว่า 0');
      return;
    }

    // Check if item already in list
    const existingIndex = selectedItems.findIndex((item) => item.productId === selectedProductId);
    if (existingIndex >= 0) {
      const updated = [...selectedItems];
      updated[existingIndex].quantity += addItemQty;
      setSelectedItems(updated);
    } else {
      setSelectedItems([
        ...selectedItems,
        {
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          quantity: addItemQty,
          unit: prod.unit || 'ชิ้น',
          unitPrice: prod.sellingPrice || 0,
        },
      ]);
    }

    setAddItemQty(1);
    setError(null);
  };

  const handleRemoveItem = (index: number) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const handleUpdateItemQty = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    const updated = [...selectedItems];
    updated[index].quantity = newQty;
    setSelectedItems(updated);
  };

  const totalQuantity = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = selectedItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('กรุณาระบุชื่อลูกค้าหรือปลายทาง');
      return;
    }

    if (selectedItems.length === 0) {
      setError('กรุณาเลือกรายการสินค้าที่ต้องการจัดส่งอย่างน้อย 1 รายการ');
      return;
    }

    if (shipmentToEdit) {
      updateShipment(shipmentToEdit.id, {
        shippingDate,
        orderNumber: orderNumber.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        carrier,
        trackingNumber: trackingNumber.trim(),
        status,
        notes: notes.trim(),
        items: selectedItems,
        totalQuantity,
        totalAmount,
      });
    } else {
      addShipment({
        shippingDate,
        orderNumber: orderNumber.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        carrier,
        trackingNumber: trackingNumber.trim(),
        status,
        isStockDeducted,
        notes: notes.trim(),
        items: selectedItems,
        totalQuantity,
        totalAmount,
      });
    }

    onClose();
  };

  const currentSelectedProd = products.find((p) => p.id === selectedProductId);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-blue-600" />
              <span>{shipmentToEdit ? 'แก้ไขรายการจัดส่งสินค้า' : 'บันทึกการจัดส่งสินค้าใหม่'}</span>
            </h3>
            <p className="text-xs text-slate-500">
              กำหนดวันส่งสินค้า ระบุจำนวนชิ้น และพิมพ์ใบส่งของ
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Section 1: Date & Order Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                วันที่จัดส่งสินค้า <span className="text-rose-500">*</span>
              </label>
              <input
                id="input-shipping-date"
                type="date"
                required
                value={shippingDate}
                onChange={(e) => setShippingDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-blue-500 text-sm text-slate-900 font-semibold bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                เลขที่ออเดอร์ / ใบสั่งซื้อ
              </label>
              <input
                id="input-order-number"
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="เช่น ORD-9845"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-blue-500 text-sm text-slate-900 outline-none"
              />
            </div>
          </div>

          {/* Section 2: Customer Info */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              ข้อมูลลูกค้า / ผู้รับสินค้า
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ชื่อลูกค้า <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-customer-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="เช่น คุณสมศรี มีสุข"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-sm text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  เบอร์โทรศัพท์
                </label>
                <input
                  id="input-customer-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="เช่น 081-234-5678"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-sm text-slate-900 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                ที่อยู่จัดส่ง
              </label>
              <textarea
                id="input-customer-address"
                rows={2}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="ระบุบ้านเลขที่ ซอย ถนน ตำบล อำเภอ จังหวัด รหัสไปรษณีย์"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-sm text-slate-900 bg-white resize-none"
              />
            </div>
          </div>

          {/* Section 3: Items to Ship (Multi-item) */}
          <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                สินค้าที่ต้องการจัดส่ง (กี่ชิ้น)
              </h4>
              <span className="text-xs font-semibold text-blue-700">
                รวม: {totalQuantity} ชิ้น | ยอดรวม {totalAmount.toLocaleString()} ฿
              </span>
            </div>

            {/* Product Selector Box */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <select
                  id="select-item-to-add"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:border-blue-500 outline-none"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — เหลือ {p.stockQuantity} {p.unit} ({p.sellingPrice}฿)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  value={addItemQty}
                  onChange={(e) => setAddItemQty(Math.max(1, Number(e.target.value)))}
                  className="w-20 px-2.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg text-center bg-white"
                  placeholder="จำนวน"
                />
                <button
                  type="button"
                  id="btn-add-item-row"
                  onClick={handleAddItemToShipment}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เพิ่มรายการ</span>
                </button>
              </div>
            </div>

            {/* Added Items List */}
            {selectedItems.length > 0 ? (
              <div className="space-y-2 pt-2">
                {selectedItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{item.productName}</p>
                      <p className="text-[11px] text-slate-500">
                        รหัส: {item.sku} • ราคา: {item.unitPrice} ฿/{item.unit}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center border border-slate-200 rounded-md overflow-hidden bg-slate-50">
                        <button
                          type="button"
                          onClick={() => handleUpdateItemQty(idx, item.quantity - 1)}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-200 font-bold"
                        >
                          -
                        </button>
                        <span className="px-2 py-1 font-bold text-slate-800 min-w-[28px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateItemQty(idx, item.quantity + 1)}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-200 font-bold"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-slate-500">{item.unit}</span>
                      <span className="font-bold text-slate-800 min-w-[60px] text-right">
                        {(item.quantity * item.unitPrice).toLocaleString()} ฿
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic py-2 text-center bg-white/70 rounded-lg border border-dashed border-slate-300">
                ยังไม่มีสินค้าในรายการส่ง กรุณากดเลือกสินค้าและเพิ่มรายการด้านบน
              </p>
            )}
          </div>

          {/* Section 4: Carrier & Tracking & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                บริษัทขนส่ง
              </label>
              <select
                id="select-carrier"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-xs text-slate-900 bg-white"
              >
                {DEFAULT_CARRIERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                เลขพัสดุ (Tracking No.)
              </label>
              <input
                id="input-tracking-number"
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="เช่น TH0123456789"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                สถานะการจัดส่ง
              </label>
              <select
                id="select-shipment-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-xs text-slate-900 font-semibold bg-white"
              >
                <option value="pending">⏳ รอจัดส่ง (Pending)</option>
                <option value="preparing">📦 กำลังเตรียมของ (Preparing)</option>
                <option value="shipped">🚚 จัดส่งแล้ว (Shipped)</option>
                <option value="delivered">✅ ถึงปลายทางแล้ว (Delivered)</option>
                <option value="cancelled">❌ ยกเลิก (Cancelled)</option>
              </select>
            </div>
          </div>

          {/* Section 5: Auto stock deduction toggle & Notes */}
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <input
              id="checkbox-stock-deduct"
              type="checkbox"
              checked={isStockDeducted}
              onChange={(e) => setIsStockDeducted(e.target.checked)}
              disabled={!!shipmentToEdit && shipmentToEdit.isStockDeducted}
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <label htmlFor="checkbox-stock-deduct" className="text-xs text-emerald-900 font-medium cursor-pointer">
              ตัดจำนวนสต็อกสินค้าในคลังอัตโนมัติทันที
              {shipmentToEdit?.isStockDeducted && ' (รายการนี้ตัดสต็อกแล้ว)'}
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
            <input
              id="input-shipment-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="เช่น ลูกค้าขอส่งรอบเช้า / ระวังสินค้าแตกหัก"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-xs text-slate-900"
            />
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
            >
              ยกเลิก
            </button>
            <button
              id="btn-submit-shipment"
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              <span>{shipmentToEdit ? 'บันทึกการแก้ไข' : 'บันทึกรายการจัดส่ง'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
