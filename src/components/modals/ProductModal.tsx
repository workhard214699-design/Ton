import React, { useState, useEffect } from 'react';
import { X, Plus, Sparkles, AlertCircle, Save } from 'lucide-react';
import { Product } from '../../types';
import { useInventory } from '../../context/InventoryContext';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: Product | null;
}

export const ProductModal: React.FC<ProductModalProps> = ({ isOpen, onClose, productToEdit }) => {
  const { addProduct, updateProduct, categories, addCategory } = useInventory();

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [isAddingNewCat, setIsAddingNewCat] = useState(false);
  const [stockQuantity, setStockQuantity] = useState<number | ''>(0);
  const [minStockThreshold, setMinStockThreshold] = useState<number | ''>(5);
  const [unit, setUnit] = useState('ชิ้น');
  const [costPrice, setCostPrice] = useState<number | ''>(0);
  const [sellingPrice, setSellingPrice] = useState<number | ''>(0);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const unitsList = ['กล่อง', 'กระปุก', 'ซอง', 'ชุด', 'ชิ้น', 'แพ็ค', 'ขวด', 'หลอด'];

  useEffect(() => {
    if (productToEdit) {
      setSku(productToEdit.sku);
      setName(productToEdit.name);
      setCategory(productToEdit.category);
      setStockQuantity(productToEdit.stockQuantity);
      setMinStockThreshold(productToEdit.minStockThreshold);
      setUnit(productToEdit.unit || 'ชิ้น');
      setCostPrice(productToEdit.costPrice);
      setSellingPrice(productToEdit.sellingPrice);
      setDescription(productToEdit.description || '');
    } else {
      // Reset defaults
      setSku('');
      setName('');
      setCategory(categories[0] || 'ทั่วไป');
      setStockQuantity(0);
      setMinStockThreshold(5);
      setUnit('ชิ้น');
      setCostPrice(0);
      setSellingPrice(0);
      setDescription('');
    }
    setError(null);
  }, [productToEdit, isOpen, categories]);

  if (!isOpen) return null;

  const generateSKU = () => {
    const catPrefix = category ? category.substring(0, 3).toUpperCase() : 'PRD';
    const cleanCat = catPrefix.replace(/[^A-Z0-9]/g, 'X') || 'PRD';
    const randNum = Math.floor(1000 + Math.random() * 9000);
    setSku(`${cleanCat}-${randNum}`);
  };

  const handleAddNewCategory = () => {
    if (newCategoryInput.trim()) {
      addCategory(newCategoryInput.trim());
      setCategory(newCategoryInput.trim());
      setNewCategoryInput('');
      setIsAddingNewCat(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('กรุณาระบุชื่อสินค้า');
      return;
    }

    const cost = typeof costPrice === 'number' ? costPrice : 0;
    const sell = typeof sellingPrice === 'number' ? sellingPrice : 0;
    const qty = typeof stockQuantity === 'number' ? stockQuantity : 0;
    const minThreshold = typeof minStockThreshold === 'number' ? minStockThreshold : 5;
    const finalSku = sku.trim() || `SKU-${Date.now().toString().slice(-6)}`;

    if (productToEdit) {
      updateProduct(productToEdit.id, {
        sku: finalSku,
        name: name.trim(),
        category: category || 'ทั่วไป',
        stockQuantity: qty,
        minStockThreshold: minThreshold,
        unit: unit.trim() || 'ชิ้น',
        costPrice: cost,
        sellingPrice: sell,
        description: description.trim(),
      });
    } else {
      addProduct({
        sku: finalSku,
        name: name.trim(),
        category: category || 'ทั่วไป',
        stockQuantity: qty,
        minStockThreshold: minThreshold,
        unit: unit.trim() || 'ชิ้น',
        costPrice: cost,
        sellingPrice: sell,
        description: description.trim(),
      });
    }

    onClose();
  };

  const profitMargin =
    typeof sellingPrice === 'number' && typeof costPrice === 'number' && costPrice > 0
      ? (((sellingPrice - costPrice) / costPrice) * 100).toFixed(1)
      : null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {productToEdit ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่'}
            </h3>
            <p className="text-xs text-slate-500">
              {productToEdit ? 'ปรับปรุงรายละเอียดและข้อมูลสต็อก' : 'บันทึกข้อมูลสินค้าเข้าสู่คลัง'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Product Name */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              ชื่อสินค้า <span className="text-rose-500">*</span>
            </label>
            <input
              id="input-product-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น ยาลด (สูตรสมุนไพรลดน้ำหนัก คุมหิว)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm text-slate-900 outline-none transition"
            />
          </div>

          {/* SKU & Category Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-semibold text-slate-700">รหัส SKU / บาร์โค้ด</label>
                <button
                  type="button"
                  onClick={generateSKU}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>สร้างอัตโนมัติ</span>
                </button>
              </div>
              <input
                id="input-product-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="เช่น YALOD-01"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm text-slate-900 outline-none transition uppercase"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-semibold text-slate-700">หมวดหมู่</label>
                {!isAddingNewCat && (
                  <button
                    type="button"
                    onClick={() => setIsAddingNewCat(true)}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>เพิ่มหมวด</span>
                  </button>
                )}
              </div>

              {isAddingNewCat ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newCategoryInput}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    placeholder="พิมพ์ชื่อหมวดใหม่..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddNewCategory}
                    className="px-2.5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700"
                  >
                    เพิ่ม
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingNewCat(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <select
                  id="select-product-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm text-slate-900 outline-none bg-white transition"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Stock Quantities & Unit */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              การจัดการจำนวนและหน่วยนับ
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  จำนวนคงเหลือปัจจุบัน
                </label>
                <input
                  id="input-product-stock"
                  type="number"
                  min="0"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-sm text-slate-900 font-semibold bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  จุดเตือนสต็อกใกล้หมด
                </label>
                <input
                  id="input-product-threshold"
                  type="number"
                  min="0"
                  value={minStockThreshold}
                  onChange={(e) => setMinStockThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-sm text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">หน่วยนับ</label>
                <input
                  id="input-product-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  list="unit-suggestions"
                  placeholder="เช่น ชิ้น, ตัว, กล่อง"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-sm text-slate-900 bg-white"
                />
                <datalist id="unit-suggestions">
                  {unitsList.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          {/* Pricing & Profit */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">ราคาและกำไร</h4>
              {profitMargin && (
                <span className="text-xs font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                  กำไรขั้นต้น: +{profitMargin}%
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ราคาทุน (บาท/{unit || 'หน่วย'})
                </label>
                <input
                  id="input-product-cost"
                  type="number"
                  min="0"
                  step="any"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-sm text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ราคาขาย (บาท/{unit || 'หน่วย'})
                </label>
                <input
                  id="input-product-price"
                  type="number"
                  min="0"
                  step="any"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 text-sm text-slate-900 font-semibold bg-white"
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">รายละเอียดเพิ่มเติม / หมายเหตุ</label>
            <textarea
              id="input-product-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="เช่น สี, ขนาด, รหัสผู้ผลิต หรือตำแหน่งจัดเก็บในคลัง"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm text-slate-900 outline-none resize-none"
            />
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition"
            >
              ยกเลิก
            </button>
            <button
              id="btn-submit-product"
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              <span>{productToEdit ? 'บันทึกการแก้ไข' : 'บันทึกสินค้า'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
