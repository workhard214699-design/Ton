import React from 'react';
import { X, Printer, Copy, Check, Truck, User, MapPin, Phone, PackageCheck } from 'lucide-react';
import { Shipment } from '../../types';

interface ShippingSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: Shipment | null;
}

export const ShippingSlipModal: React.FC<ShippingSlipModalProps> = ({ isOpen, onClose, shipment }) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen || !shipment) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = () => {
    const text = `📦 ใบส่งสินค้า: ${shipment.shipmentNumber}\n` +
      `📅 วันที่ส่ง: ${shipment.shippingDate}\n` +
      `📦 จำนวนกล่อง: ${shipment.boxCount || 1} กล่อง\n` +
      `👤 ผู้รับ: ${shipment.customerName} (${shipment.customerPhone || '-'})\n` +
      `📍 ที่อยู่: ${shipment.shippingAddress || '-'}\n` +
      `🚚 ขนส่ง: ${shipment.carrier} ${shipment.trackingNumber ? `(Tracking: ${shipment.trackingNumber})` : ''}\n` +
      `🛒 รายการสินค้า (${shipment.totalQuantity} ชิ้น):\n` +
      shipment.items.map((it) => `  - ${it.productName} x ${it.quantity} ${it.unit}`).join('\n') +
      `\n💰 ยอดรวม: ${shipment.totalAmount.toLocaleString()} บาท`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Actions bar */}
        <div className="px-6 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50 print:hidden">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 text-sm">ใบปะหน้าพัสดุ / ใบส่งของ</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyText}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอกข้อความ'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>พิมพ์เอกสาร</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Area */}
        <div className="p-6 bg-white space-y-4 print:p-0 print:m-0" id="printable-shipping-slip">
          {/* Header */}
          <div className="border-b-2 border-slate-800 pb-3 flex items-start justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">ใบส่งสินค้า (DELIVERY SLIP)</h2>
              <p className="text-xs text-slate-500 font-mono">เลขที่: {shipment.shipmentNumber}</p>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1.5 justify-end">
                <span className="inline-block px-2.5 py-1 bg-amber-100 rounded-lg text-xs font-black text-amber-900 border border-amber-300">
                  📦 {shipment.boxCount || 1} กล่อง
                </span>
                <span className="inline-block px-2.5 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-800">
                  {shipment.carrier}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 font-semibold">
                วันที่ส่ง: {new Date(shipment.shippingDate).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>

          {/* Tracking Number if available */}
          {shipment.trackingNumber && (
            <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center">
              <span className="text-[11px] text-slate-500 block">เลขพัสดุ / TRACKING NO.</span>
              <span className="text-lg font-mono font-bold text-slate-900 tracking-wider">
                {shipment.trackingNumber}
              </span>
            </div>
          )}

          {/* Sender & Receiver Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-500 uppercase block mb-1">ผู้ส่ง (Sender):</span>
              <p className="font-semibold text-slate-800">คลังสินค้า StockMaster TH</p>
              <p className="text-slate-600">โทร: 02-000-0000</p>
            </div>

            <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-200">
              <span className="font-bold text-blue-700 uppercase block mb-1">ผู้รับ (Recipient):</span>
              <p className="font-bold text-slate-900 text-sm">{shipment.customerName}</p>
              {shipment.customerPhone && (
                <p className="text-slate-700 font-medium">โทร: {shipment.customerPhone}</p>
              )}
              {shipment.shippingAddress && (
                <p className="text-slate-700 mt-1 leading-relaxed">{shipment.shippingAddress}</p>
              )}
            </div>
          </div>

          {/* Item Table */}
          <div>
            <span className="text-xs font-bold text-slate-700 block mb-1.5">
              รายการสินค้า ({shipment.totalQuantity} ชิ้น)
            </span>
            <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-2">สินค้า</th>
                  <th className="p-2 text-center">จำนวน</th>
                  <th className="p-2 text-right">ราคา</th>
                  <th className="p-2 text-right">รวม (฿)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {shipment.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-2">
                      <p className="font-medium text-slate-900">{item.productName}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{item.sku}</p>
                    </td>
                    <td className="p-2 text-center font-bold text-slate-800">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="p-2 text-right text-slate-600">
                      {item.unitPrice.toLocaleString()}
                    </td>
                    <td className="p-2 text-right font-bold text-slate-900">
                      {(item.quantity * item.unitPrice).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                <tr>
                  <td colSpan={3} className="p-2 text-right text-slate-700">
                    ยอดเงินรวมทั้งสิ้น:
                  </td>
                  <td className="p-2 text-right text-sm text-blue-700">
                    {shipment.totalAmount.toLocaleString()} ฿
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {shipment.notes && (
            <div className="text-xs text-slate-600 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
              <span className="font-semibold text-amber-800">หมายเหตุ: </span>
              {shipment.notes}
            </div>
          )}

          {/* Signature Box */}
          <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-4 text-center text-xs text-slate-500">
            <div>
              <div className="h-10 border-b border-dashed border-slate-300 mb-1"></div>
              <p>ผู้ส่งสินค้า / ผู้จัดเตรียม</p>
            </div>
            <div>
              <div className="h-10 border-b border-dashed border-slate-300 mb-1"></div>
              <p>ผู้รับสินค้า / ขนส่ง</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
