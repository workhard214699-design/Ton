import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  ArrowUpDown, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Edit, 
  Trash2, 
  SlidersHorizontal, 
  RefreshCw,
  TrendingUp,
  Package,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  Download
} from 'lucide-react';
import { Product } from '../types';
import { useInventory } from '../context/InventoryContext';
import { ProductModal } from './modals/ProductModal';
import { StockAdjustModal } from './modals/StockAdjustModal';

export const InventoryManager: React.FC = () => {
  const { products, categories, deleteProduct, exportDataAsCSV } = useInventory();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'normal' | 'low' | 'out'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'stock' | 'price' | 'updated'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [productToAdjust, setProductToAdjust] = useState<Product | null>(null);

  // Statistics
  const totalProducts = products.length;
  const totalStockUnits = products.reduce((acc, p) => acc + p.stockQuantity, 0);
  const lowStockCount = products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold).length;
  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;
  const totalCostValuation = products.reduce((acc, p) => acc + p.stockQuantity * p.costPrice, 0);

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Search
        const query = searchQuery.toLowerCase().trim();
        const matchesSearch = 
          p.name.toLowerCase().includes(query) || 
          p.sku.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query) ||
          (p.description && p.description.toLowerCase().includes(query));

        // Category filter
        const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;

        // Stock status filter
        let matchesStock = true;
        if (stockFilter === 'normal') matchesStock = p.stockQuantity > p.minStockThreshold;
        if (stockFilter === 'low') matchesStock = p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold;
        if (stockFilter === 'out') matchesStock = p.stockQuantity === 0;

        return matchesSearch && matchesCat && matchesStock;
      })
      .sort((a, b) => {
        let comp = 0;
        if (sortBy === 'name') comp = a.name.localeCompare(b.name, 'th');
        if (sortBy === 'stock') comp = a.stockQuantity - b.stockQuantity;
        if (sortBy === 'price') comp = a.sellingPrice - b.sellingPrice;
        if (sortBy === 'updated') comp = new Date(a.lastUpdated).getTime() - new Date(b.lastUpdated).getTime();
        return sortOrder === 'asc' ? comp : -comp;
      });
  }, [products, searchQuery, selectedCategory, stockFilter, sortBy, sortOrder]);

  const handleOpenAdd = () => {
    setProductToEdit(null);
    setIsProductModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setProductToEdit(p);
    setIsProductModalOpen(true);
  };

  const handleOpenAdjust = (p: Product) => {
    setProductToAdjust(p);
    setIsAdjustModalOpen(true);
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบสินค้า "${name}" ออกจากระบบ?`)) {
      deleteProduct(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">จัดการข้อมูลสต็อกสินค้า</h1>
          <p className="text-sm text-slate-500">
            ตรวจสอบจำนวนสินค้า เพิ่ม/แก้ไขสินค้า และปรับปรุงยอดสต็อกแบบเรียลไทม์
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => exportDataAsCSV('products')}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-xs transition"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">ส่งออก CSV</span>
          </button>

          <button
            id="btn-add-product"
            onClick={handleOpenAdd}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-md shadow-blue-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มสินค้าใหม่</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">สินค้าทั้งหมด</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalProducts}</p>
          <p className="text-xs text-slate-500 mt-1">รวม {totalStockUnits.toLocaleString()} ชิ้นในคลัง</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">มูลค่าสต็อก (ทุน)</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700">
            {totalCostValuation.toLocaleString()} <span className="text-xs font-normal text-slate-500">฿</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">คำนวณจากราคาทุนรวม</p>
        </div>

        <div 
          onClick={() => setStockFilter(stockFilter === 'low' ? 'all' : 'low')}
          className={`p-4 rounded-2xl border shadow-xs cursor-pointer transition ${
            stockFilter === 'low' ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-400/30' : 'bg-white border-slate-200/80 hover:border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between text-amber-600 mb-1">
            <span className="text-xs font-semibold">สินค้าใกล้หมด</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-amber-600">{lowStockCount}</p>
          <p className="text-xs text-slate-500 mt-1">น้อยกว่าหรือเท่ากับจุดเตือน</p>
        </div>

        <div 
          onClick={() => setStockFilter(stockFilter === 'out' ? 'all' : 'out')}
          className={`p-4 rounded-2xl border shadow-xs cursor-pointer transition ${
            stockFilter === 'out' ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-400/30' : 'bg-white border-slate-200/80 hover:border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between text-rose-600 mb-1">
            <span className="text-xs font-semibold">สินค้าหมดสต็อก</span>
            <XCircle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-rose-600">{outOfStockCount}</p>
          <p className="text-xs text-slate-500 mt-1">ต้องสั่งซื้อเพิ่มเร่งด่วน</p>
        </div>
      </div>

      {/* Search, Categories, and Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="input-search-inventory"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาตามชื่อสินค้า, SKU, หมวดหมู่..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition bg-slate-50/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                ล้าง
              </button>
            )}
          </div>

          {/* Controls: Stock Filter, Sort, View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Stock Level Filter */}
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as any)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:border-blue-500 outline-none"
            >
              <option value="all">📦 สต็อกทั้งหมด</option>
              <option value="normal">✅ สต็อกปกติ</option>
              <option value="low">⚠️ ใกล้หมดสต็อก ({lowStockCount})</option>
              <option value="out">❌ หมดสต็อก ({outOfStockCount})</option>
            </select>

            {/* Sort Dropdown */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-transparent outline-none cursor-pointer"
              >
                <option value="name">เรียงตามชื่อ</option>
                <option value="stock">เรียงตามจำนวนคงเหลือ</option>
                <option value="price">เรียงตามราคาขาย</option>
                <option value="updated">เรียงตามอัปเดตล่าสุด</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="px-2 py-2 text-slate-500 hover:text-slate-900 border-l border-slate-200"
                title={sortOrder === 'asc' ? 'น้อยไปมาก (คลิกเพื่อเปลี่ยน)' : 'มากไปน้อย (คลิกเพื่อเปลี่ยน)'}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5">
              <button
                onClick={() => setViewMode('card')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition ${
                  viewMode === 'card' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                การ์ด
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition ${
                  viewMode === 'table' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ตาราง
              </button>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white font-semibold shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ทั้งหมด ({products.length})
          </button>
          {categories.map((cat) => {
            const count = products.filter((p) => p.category === cat).length;
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition ${
                  isSelected
                    ? 'bg-blue-600 text-white font-semibold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Content (Cards vs Table) */}
      {filteredProducts.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข</h3>
          <p className="text-xs text-slate-500 mt-1">ลองเปลี่ยนคำค้นหา หรือกดปุ่ม &quot;เพิ่มสินค้าใหม่&quot; เพื่อเริ่มต้น</p>
          <button
            onClick={handleOpenAdd}
            className="mt-4 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700"
          >
            + เพิ่มสินค้าใหม่
          </button>
        </div>
      ) : viewMode === 'card' ? (
        /* CARD VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProducts.map((p) => {
            const isOutOfStock = p.stockQuantity === 0;
            const isLowStock = p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold;

            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl border p-4 shadow-xs transition-all duration-150 flex flex-col justify-between hover:shadow-md ${
                  isOutOfStock
                    ? 'border-rose-200 ring-1 ring-rose-300/40 bg-rose-50/20'
                    : isLowStock
                    ? 'border-amber-200 ring-1 ring-amber-300/40 bg-amber-50/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  {/* Top Bar: SKU & Status Badge */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                      {p.sku}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100/80 px-2 py-0.5 rounded-md truncate max-w-[130px]">
                      {p.category}
                    </span>
                  </div>

                  {/* Product Title */}
                  <h3 className="font-bold text-slate-900 text-base line-clamp-2 mb-1" title={p.name}>
                    {p.name}
                  </h3>

                  {p.description && (
                    <p className="text-xs text-slate-500 line-clamp-1 mb-3">{p.description}</p>
                  )}

                  {/* Stock Level Counter Box */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 mb-3 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-slate-500 block">จำนวนคงเหลือ</span>
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`text-2xl font-black ${
                            isOutOfStock
                              ? 'text-rose-600'
                              : isLowStock
                              ? 'text-amber-600'
                              : 'text-slate-900'
                          }`}
                        >
                          {p.stockQuantity}
                        </span>
                        <span className="text-xs text-slate-600 font-semibold">{p.unit}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      {isOutOfStock ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-100 px-2 py-1 rounded-lg">
                          <XCircle className="w-3.5 h-3.5" /> หมดสต็อก
                        </span>
                      ) : isLowStock ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-1 rounded-lg">
                          <AlertTriangle className="w-3.5 h-3.5" /> ใกล้หมด (&le;{p.minStockThreshold})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded-lg">
                          <CheckCircle2 className="w-3.5 h-3.5" /> พร้อมจำหน่าย
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Price & Value Details */}
                  <div className="grid grid-cols-2 gap-2 text-xs mb-3 pb-3 border-b border-slate-100">
                    <div>
                      <span className="text-slate-500 block text-[10px]">ราคาขาย</span>
                      <span className="font-bold text-slate-800 text-sm">{p.sellingPrice.toLocaleString()} ฿</span>
                      <span className="text-[10px] text-emerald-600 font-semibold block">กำไร/ชิ้น: +{(p.sellingPrice - p.costPrice).toLocaleString()} ฿</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 block text-[10px]">มูลค่ารวม (ทุน)</span>
                      <span className="font-bold text-blue-700 text-sm">
                        {(p.stockQuantity * p.costPrice).toLocaleString()} ฿
                      </span>
                      <span className="text-[10px] text-slate-400 block">ทุน: {p.costPrice.toLocaleString()} ฿/ชิ้น</span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex items-center justify-between gap-1.5 pt-1">
                  <button
                    onClick={() => handleOpenAdjust(p)}
                    className="flex-1 py-2 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-1 transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>ปรับสต็อก</span>
                  </button>

                  <button
                    onClick={() => handleOpenEdit(p)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
                    title="แก้ไขสินค้า"
                  >
                    <Edit className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDelete(p.id, p.name)}
                    className="p-2 rounded-xl border border-slate-200 text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition"
                    title="ลบสินค้า"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3 pl-4">SKU / รหัส</th>
                  <th className="p-3">ชื่อสินค้า</th>
                  <th className="p-3">หมวดหมู่</th>
                  <th className="p-3 text-right">ราคาทุน</th>
                  <th className="p-3 text-right">ราคาขาย</th>
                  <th className="p-3 text-right text-emerald-700">กำไร/ชิ้น</th>
                  <th className="p-3 text-center">คงเหลือ</th>
                  <th className="p-3 text-center">สถานะ</th>
                  <th className="p-3 text-right">มูลค่ารวม</th>
                  <th className="p-3 pr-4 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const isOutOfStock = p.stockQuantity === 0;
                  const isLowStock = p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold;
                  const unitProfit = p.sellingPrice - p.costPrice;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 pl-4 font-mono font-bold text-slate-700">{p.sku}</td>
                      <td className="p-3 font-semibold text-slate-900 max-w-[200px] truncate" title={p.name}>
                        {p.name}
                      </td>
                      <td className="p-3 text-slate-600">{p.category}</td>
                      <td className="p-3 text-right text-slate-600">{p.costPrice.toLocaleString()} ฿</td>
                      <td className="p-3 text-right font-bold text-slate-900">{p.sellingPrice.toLocaleString()} ฿</td>
                      <td className="p-3 text-right font-bold text-emerald-600">+{unitProfit.toLocaleString()} ฿</td>
                      <td className="p-3 text-center font-bold text-sm">
                        <span className={isOutOfStock ? 'text-rose-600' : isLowStock ? 'text-amber-600' : 'text-slate-900'}>
                          {p.stockQuantity}
                        </span>{' '}
                        <span className="text-[11px] text-slate-500 font-normal">{p.unit}</span>
                      </td>
                      <td className="p-3 text-center">
                        {isOutOfStock ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                            หมดสต็อก
                          </span>
                        ) : isLowStock ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                            ใกล้หมด
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                            ปกติ
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-bold text-blue-700">
                        {(p.stockQuantity * p.costPrice).toLocaleString()} ฿
                      </td>
                      <td className="p-3 pr-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenAdjust(p)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                            title="ปรับสต็อก"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                            title="แก้ไข"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id, p.name)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                            title="ลบ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Modal */}
      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        productToEdit={productToEdit}
      />

      {/* Stock Adjust Modal */}
      <StockAdjustModal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        product={productToAdjust}
      />
    </div>
  );
};
