import React, { useState } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, RefreshCw, AlertTriangle, Check } from 'lucide-react';
import { Product } from '../../types';
import { useInventory } from '../../context/InventoryContext';

interface StockAdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
}

export const StockAdjustModal: React.FC<StockAdjustModalProps> = ({ isOpen, onClose, product }) => {
  const { adjustStock } = useInventory();
  const [type, setType] = useState<'in' | 'out' | 'adjust'>('in');
  const [amount, setAmount] = useState<number | ''>(1);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !product) return null;

  const currentQty = product.stockQuantity;
  const numAmount = typeof amount === 'number' ? amount : 0;

  let calculatedNewQty = currentQty;
  if (type === 'in') {
    calculatedNewQty = currentQty + numAmount;
  } else if (type === 'out') {
    calculatedNewQty = Math.max(0, currentQty - numAmount);
  } else if (type === 'adjust') {
    calculatedNewQty = Math.max(0, numAmount);
  }

  const quickReasons = {
    in: ['สั่งซื้อสินค้าเข้าสต็อกล็อตใหม่', 'รับสินค้าคืนจากลูกค้า', 'รับจากการโอนย้ายคลัง'],
    out: ['เบิกสินค้าเพื่อนำไปขายหน้าร้าน', 'สินค้าชำรุด/เสียหาย/หมดอายุ', 'เบิกตัวอย่างให้ลูกค้า'],
    adjust: ['ปรับยอดตามผลการตรวจนับประจำเดือน', 'แก้ไขข้อมูลสต็อกผิดพลาด', 'ปรับสต็อกสิ้นงวด'],
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof amount !== 'number' || amount < 0) {
      setError('กรุณาระบุจำนวนที่ถูกต้อง');
      return;
    }

    if (type === 'out' && amount > currentQty) {
      if (!window.confirm(`จำนวนที่ต้องการเบิก (${amount}) มากกว่าจำนวนที่มีอยู่จริง (${currentQty}) ยืนยันให้สต็อกเหลือ 0 หรือไม่?`)) {
        return;
      }
    }

    adjustStock(product.id, amount, type, reason.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">ปรับสต็อกสินค้าด่วน</h3>
            <p className="text-xs text-slate-500 truncate max-w-[280px]">
              {product.name} ({product.sku})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Action Type Selector */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              id="btn-type-in"
              onClick={() => {
                setType('in');
                setReason(quickReasons.in[0]);
              }}
              className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                type === 'in'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-bold shadow-xs'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className={`p-1.5 rounded-lg ${type === 'in' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <span className="text-xs">รับเข้า (+)</span>
            </button>

            <button
              type="button"
              id="btn-type-out"
              onClick={() => {
                setType('out');
                setReason(quickReasons.out[0]);
              }}
              className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                type === 'out'
                  ? 'bg-rose-50 border-rose-500 text-rose-700 font-bold shadow-xs'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className={`p-1.5 rounded-lg ${type === 'out' ? 'bg-rose-600 text-white' : 'bg-rose-100 text-rose-700'}`}>
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <span className="text-xs">เบิกออก (-)</span>
            </button>

            <button
              type="button"
              id="btn-type-adjust"
              onClick={() => {
                setType('adjust');
                setAmount(currentQty);
                setReason(quickReasons.adjust[0]);
              }}
              className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                type === 'adjust'
                  ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold shadow-xs'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className={`p-1.5 rounded-lg ${type === 'adjust' ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-700'}`}>
                <RefreshCw className="w-4 h-4" />
              </div>
              <span className="text-xs">ตรวจนับยอด</span>
            </button>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {type === 'in'
                ? `จำนวนที่ต้องการรับเข้า (${product.unit})`
                : type === 'out'
                ? `จำนวนที่ต้องการเบิกออก (${product.unit})`
                : `จำนวนคงเหลือจริงหลังตรวจนับ (${product.unit})`}
            </label>
            <input
              id="input-adjust-amount"
              type="number"
              min="0"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-lg font-bold text-slate-900 outline-none text-center bg-white"
            />
          </div>

          {/* Stock Calculation Preview Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500">คงเหลือปัจจุบัน:</span>
              <p className="font-bold text-slate-800 text-sm">{currentQty} {product.unit}</p>
            </div>
            <div className="text-center font-semibold text-slate-400">➔</div>
            <div className="text-right">
              <span className="text-slate-500">คงเหลือใหม่:</span>
              <p className={`font-bold text-base ${calculatedNewQty <= product.minStockThreshold ? 'text-rose-600' : 'text-emerald-600'}`}>
                {calculatedNewQty} {product.unit}
              </p>
            </div>
          </div>

          {/* Quick Reasons */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              เหตุผลการปรับสต็อก
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {quickReasons[type].map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => setReason(qr)}
                  className={`text-xs px-2.5 py-1 rounded-lg border text-left transition ${
                    reason === qr
                      ? 'bg-blue-50 border-blue-300 text-blue-700 font-medium'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {qr}
                </button>
              ))}
            </div>
            <input
              id="input-adjust-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="ระบุหมายเหตุ เช่น เลขที่ใบส่งของ / ชื่อผู้เบิก"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-blue-500 text-xs text-slate-900 outline-none"
            />
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
            >
              ยกเลิก
            </button>
            <button
              id="btn-confirm-adjust"
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
            >
              <Check className="w-4 h-4" />
              <span>ยืนยันการปรับสต็อก</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
