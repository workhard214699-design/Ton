import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Package, 
  Download, 
  Printer, 
  Search, 
  Filter, 
  PieChart, 
  Layers, 
  ArrowUpRight,
  ShieldCheck,
  RefreshCw,
  RotateCcw
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export const StockReports: React.FC = () => {
  const { products, shipments, categories, exportDataAsCSV, resetToSampleData } = useInventory();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'normal' | 'low' | 'out'>('all');

  // Overall Financial & Stock Metrics
  const totalCostValue = useMemo(() => {
    return products.reduce((sum, p) => sum + p.stockQuantity * p.costPrice, 0);
  }, [products]);

  const totalRetailValue = useMemo(() => {
    return products.reduce((sum, p) => sum + p.stockQuantity * p.sellingPrice, 0);
  }, [products]);

  const totalPotentialProfit = totalRetailValue - totalCostValue;
  const overallProfitMargin = totalCostValue > 0 ? ((totalPotentialProfit / totalCostValue) * 100).toFixed(1) : '0.0';

  const totalItemsCount = products.reduce((sum, p) => sum + p.stockQuantity, 0);
  const totalProductTypes = products.length;

  const normalStockCount = products.filter((p) => p.stockQuantity > p.minStockThreshold).length;
  const lowStockCount = products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold).length;
  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;

  // Category Breakdown Stats
  const categoryStats = useMemo(() => {
    return categories.map((cat) => {
      const prodsInCat = products.filter((p) => p.category === cat);
      const totalUnits = prodsInCat.reduce((sum, p) => sum + p.stockQuantity, 0);
      const costVal = prodsInCat.reduce((sum, p) => sum + p.stockQuantity * p.costPrice, 0);
      const retailVal = prodsInCat.reduce((sum, p) => sum + p.stockQuantity * p.sellingPrice, 0);
      return {
        category: cat,
        count: prodsInCat.length,
        totalUnits,
        costVal,
        retailVal,
        percentage: totalCostValue > 0 ? ((costVal / totalCostValue) * 100).toFixed(1) : '0',
      };
    }).filter((c) => c.count > 0).sort((a, b) => b.costVal - a.costVal);
  }, [products, categories, totalCostValue]);

  // Top Shipped Products Ranking
  const topShippedProducts = useMemo(() => {
    const shippedMap: { [productId: string]: { name: string; sku: string; qty: number; amount: number; unit: string } } = {};

    shipments.forEach((s) => {
      s.items.forEach((it) => {
        if (!shippedMap[it.productId]) {
          shippedMap[it.productId] = {
            name: it.productName,
            sku: it.sku,
            qty: 0,
            amount: 0,
            unit: it.unit,
          };
        }
        shippedMap[it.productId].qty += it.quantity;
        shippedMap[it.productId].amount += it.quantity * it.unitPrice;
      });
    });

    return Object.values(shippedMap).sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [shipments]);

  // Filtered Table Data
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;

      let matchesStatus = true;
      if (statusFilter === 'normal') matchesStatus = p.stockQuantity > p.minStockThreshold;
      if (statusFilter === 'low') matchesStatus = p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold;
      if (statusFilter === 'out') matchesStatus = p.stockQuantity === 0;

      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [products, searchQuery, selectedCategory, statusFilter]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">รายงานสินค้าคงเหลือและมูลค่าสต็อก</h1>
          <p className="text-sm text-slate-500">
            สรุปภาพรวมมูลค่าสต็อกสินค้า กำไรคาดการณ์ สถานะสินค้าคงคลัง และสินค้าส่งออกสูงสุด
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetToSampleData}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center gap-1.5 transition"
            title="รีเซ็ตเป็นข้อมูลตัวอย่างเริ่มต้น"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ชุดข้อมูลตัวอย่าง</span>
          </button>

          <button
            onClick={() => exportDataAsCSV('products')}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-xs transition"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>ส่งออก CSV / Excel</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์รายงาน</span>
          </button>
        </div>
      </div>

      {/* KPI Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Cost Valuation */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">มูลค่าสต็อกรวม (ราคาทุน)</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              ฿
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 tracking-tight">
            {totalCostValue.toLocaleString()} <span className="text-sm font-normal text-slate-500">บาท</span>
          </p>
          <p className="text-xs text-slate-500 mt-2">
            จากสินค้า {totalProductTypes} รายการ ({totalItemsCount.toLocaleString()} ชิ้น)
          </p>
        </div>

        {/* Total Retail Valuation */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">มูลค่าประเมิน (ราคาขาย)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-emerald-700 tracking-tight">
            {totalRetailValue.toLocaleString()} <span className="text-sm font-normal text-slate-500">บาท</span>
          </p>
          <p className="text-xs text-slate-500 mt-2">มูลค่าขายรวมหากจำหน่ายหมด</p>
        </div>

        {/* Projected Gross Profit */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">กำไรขั้นต้นคาดการณ์</span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              +{overallProfitMargin}%
            </span>
          </div>
          <p className="text-3xl font-black text-blue-700 tracking-tight">
            {totalPotentialProfit.toLocaleString()} <span className="text-sm font-normal text-slate-500">บาท</span>
          </p>
          <p className="text-xs text-slate-500 mt-2">ส่วนต่างระหว่างราคาขายและราคาทุน</p>
        </div>

        {/* Stock Health */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">สถานะสุขภาพสต็อก</span>
            <Package className="w-4 h-4 text-slate-400" />
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> พร้อมขาย ({normalStockCount})
            </span>
            <span className="font-bold text-slate-800">
              {totalProductTypes > 0 ? Math.round((normalStockCount / totalProductTypes) * 100) : 0}%
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-amber-600 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5" /> ใกล้หมด ({lowStockCount})
            </span>
            <span className="font-bold text-slate-800">
              {totalProductTypes > 0 ? Math.round((lowStockCount / totalProductTypes) * 100) : 0}%
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-rose-600 font-semibold">
              <XCircle className="w-3.5 h-3.5" /> หมดสต็อก ({outOfStockCount})
            </span>
            <span className="font-bold text-slate-800">
              {totalProductTypes > 0 ? Math.round((outOfStockCount / totalProductTypes) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      {/* Analytics Section: Category Breakdown & Top Shipped Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Card */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>สัดส่วนมูลค่าสต็อกตามหมวดหมู่</span>
            </h3>
            <span className="text-xs text-slate-500 font-medium">จำแนกตามราคาทุน</span>
          </div>

          <div className="space-y-3">
            {categoryStats.map((cat, idx) => (
              <div key={idx} className="space-y-1 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-slate-800">{cat.category} ({cat.totalUnits} ชิ้น)</span>
                  <span className="text-blue-700 font-bold">
                    {cat.costVal.toLocaleString()} ฿ ({cat.percentage}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${cat.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Shipped Products */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>อันดับสินค้าที่จัดส่งออกสูงสุด (Top 5)</span>
            </h3>
            <span className="text-xs text-slate-500 font-medium">คำนวณจากยอดส่ง</span>
          </div>

          {topShippedProducts.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              ยังไม่มีข้อมูลการจัดส่งในระบบ
            </div>
          ) : (
            <div className="space-y-2.5">
              {topShippedProducts.map((prod, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                      {idx + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{prod.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{prod.sku}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-bold text-emerald-700 text-sm">
                      {prod.qty} {prod.unit}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      ยอดขาย {prod.amount.toLocaleString()} ฿
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detailed Stock Report Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-3">
        {/* Table Filter Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">ตารางรายงานสต็อกสินค้าคงเหลือแบบละเอียด</h3>
            <p className="text-xs text-slate-500">
              แสดงข้อมูล SKU, จำนวนคงเหลือ, ราคาทุน/ขาย และมูลค่าคงเหลือในคลัง
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาสินค้าในรายงาน..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:border-blue-500 outline-none bg-slate-50"
              />
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 outline-none"
            >
              <option value="all">หมวดหมู่ทั้งหมด</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 outline-none"
            >
              <option value="all">สถานะทั้งหมด</option>
              <option value="normal">พร้อมขาย</option>
              <option value="low">ใกล้หมด</option>
              <option value="out">หมดสต็อก</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3 pl-4">รหัส / SKU</th>
                <th className="p-3">ชื่อสินค้า</th>
                <th className="p-3">หมวดหมู่</th>
                <th className="p-3 text-center">คงเหลือ (หน่วย)</th>
                <th className="p-3 text-right">ราคาทุน</th>
                <th className="p-3 text-right">ราคาขาย</th>
                <th className="p-3 text-right text-emerald-700">กำไร/หน่วย</th>
                <th className="p-3 text-right">มูลค่าทุนรวม</th>
                <th className="p-3 text-right text-blue-700">กำไรคาดการณ์รวม</th>
                <th className="p-3 text-center">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.map((p) => {
                const isOutOfStock = p.stockQuantity === 0;
                const isLowStock = p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold;
                const lineCostTotal = p.stockQuantity * p.costPrice;
                const lineRetailTotal = p.stockQuantity * p.sellingPrice;
                const unitProfit = p.sellingPrice - p.costPrice;
                const totalLineProfit = unitProfit * p.stockQuantity;

                return (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3 pl-4 font-mono font-bold text-slate-700">{p.sku}</td>
                    <td className="p-3 font-semibold text-slate-900 max-w-[220px] truncate" title={p.name}>
                      {p.name}
                    </td>
                    <td className="p-3 text-slate-600">{p.category}</td>
                    <td className="p-3 text-center font-bold text-sm">
                      <span className={isOutOfStock ? 'text-rose-600' : isLowStock ? 'text-amber-600' : 'text-slate-900'}>
                        {p.stockQuantity}
                      </span>{' '}
                      <span className="text-[11px] text-slate-500 font-normal">{p.unit}</span>
                    </td>
                    <td className="p-3 text-right text-slate-600">{p.costPrice.toLocaleString()} ฿</td>
                    <td className="p-3 text-right font-bold text-slate-900">{p.sellingPrice.toLocaleString()} ฿</td>
                    <td className="p-3 text-right font-bold text-emerald-600">+{unitProfit.toLocaleString()} ฿</td>
                    <td className="p-3 text-right font-bold text-slate-700">
                      {lineCostTotal.toLocaleString()} ฿
                    </td>
                    <td className="p-3 text-right font-black text-blue-700">
                      +{totalLineProfit.toLocaleString()} ฿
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
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200">
              <tr>
                <td colSpan={3} className="p-3 pl-4 text-slate-700 text-right">
                  ยอดรวมในรายงาน:
                </td>
                <td className="p-3 text-center text-sm font-black text-slate-900">
                  {filteredProducts.reduce((sum, p) => sum + p.stockQuantity, 0).toLocaleString()} ชิ้น
                </td>
                <td colSpan={3}></td>
                <td className="p-3 text-right text-sm font-bold text-slate-700">
                  {filteredProducts.reduce((sum, p) => sum + p.stockQuantity * p.costPrice, 0).toLocaleString()} ฿
                </td>
                <td className="p-3 text-right text-sm font-black text-blue-700">
                  +{filteredProducts.reduce((sum, p) => sum + (p.sellingPrice - p.costPrice) * p.stockQuantity, 0).toLocaleString()} ฿
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
