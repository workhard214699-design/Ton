import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Receipt, 
  Package, 
  Truck, 
  ShoppingBag, 
  Calendar, 
  Download, 
  Printer, 
  Plus, 
  Trash2, 
  Edit, 
  Percent, 
  PieChart, 
  ArrowUpRight, 
  ArrowDownRight,
  HelpCircle,
  Tag,
  Clock,
  Sparkles,
  Megaphone,
  Target,
  BarChart2,
  Layers,
  Zap
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { Expense, ExpenseCategory, AdPlatform, Product, Shipment } from '../types';
import { ExpenseModal } from './modals/ExpenseModal';

export const ProfitLossReport: React.FC = () => {
  const { products, shipments, expenses, deleteExpense, exportDataAsCSV } = useInventory();

  // Date Filter Modes
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [dateFilterMode, setDateFilterMode] = useState<'all' | 'today' | 'yesterday' | '7days' | '30days' | 'this_month' | 'custom'>('all');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);

  // Sub-tab
  const [activeSubTab, setActiveSubTab] = useState<'statement' | 'ads' | 'by_product' | 'expenses' | 'by_order'>('statement');

  // Expense Modal state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
  const [defaultModalCategory, setDefaultModalCategory] = useState<ExpenseCategory>('marketing');

  // Date strings calculation
  const yesterdayStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  }, []);

  const sevenDaysAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  }, []);

  const thirtyDaysAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  }, []);

  const thisMonthPrefix = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }, []);

  // Filtered Shipments & Expenses based on date
  const filteredShipments = useMemo(() => {
    return shipments.filter((s) => {
      if (s.status === 'cancelled') return false;

      if (dateFilterMode === 'today') return s.shippingDate === todayStr;
      if (dateFilterMode === 'yesterday') return s.shippingDate === yesterdayStr;
      if (dateFilterMode === '7days') return s.shippingDate >= sevenDaysAgoStr;
      if (dateFilterMode === '30days') return s.shippingDate >= thirtyDaysAgoStr;
      if (dateFilterMode === 'this_month') return s.shippingDate.startsWith(thisMonthPrefix);
      if (dateFilterMode === 'custom') {
        return s.shippingDate >= startDate && s.shippingDate <= endDate;
      }
      return true; // 'all'
    });
  }, [shipments, dateFilterMode, todayStr, yesterdayStr, sevenDaysAgoStr, thirtyDaysAgoStr, thisMonthPrefix, startDate, endDate]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (dateFilterMode === 'today') return e.date === todayStr;
      if (dateFilterMode === 'yesterday') return e.date === yesterdayStr;
      if (dateFilterMode === '7days') return e.date >= sevenDaysAgoStr;
      if (dateFilterMode === '30days') return e.date >= thirtyDaysAgoStr;
      if (dateFilterMode === 'this_month') return e.date.startsWith(thisMonthPrefix);
      if (dateFilterMode === 'custom') {
        return e.date >= startDate && e.date <= endDate;
      }
      return true; // 'all'
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, dateFilterMode, todayStr, yesterdayStr, sevenDaysAgoStr, thirtyDaysAgoStr, thisMonthPrefix, startDate, endDate]);

  // Financial Calculations
  const financialSummary = useMemo(() => {
    // 1. Total Revenue from filtered shipments
    const totalRevenue = filteredShipments.reduce((sum, s) => sum + s.totalAmount, 0);

    // 2. Cost of Goods Sold (COGS)
    let totalCogs = 0;
    let totalItemsSold = 0;

    // Per-product sales tracking
    const productStatsMap: Record<
      string,
      {
        productId: string;
        sku: string;
        name: string;
        unitsSold: number;
        revenue: number;
        cost: number;
        unitCost: number;
        avgSellingPrice: number;
      }
    > = {};

    filteredShipments.forEach((s) => {
      s.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId || p.sku === item.sku);
        const unitCost = prod ? prod.costPrice : 0;
        const itemCost = unitCost * item.quantity;
        const itemRevenue = item.unitPrice * item.quantity;

        totalCogs += itemCost;
        totalItemsSold += item.quantity;

        const key = item.productId || item.sku;
        if (!productStatsMap[key]) {
          productStatsMap[key] = {
            productId: item.productId,
            sku: item.sku,
            name: item.productName,
            unitsSold: 0,
            revenue: 0,
            cost: 0,
            unitCost: unitCost,
            avgSellingPrice: item.unitPrice,
          };
        }

        productStatsMap[key].unitsSold += item.quantity;
        productStatsMap[key].revenue += itemRevenue;
        productStatsMap[key].cost += itemCost;
      });
    });

    const productStats = Object.values(productStatsMap).map((ps) => {
      const grossProfit = ps.revenue - ps.cost;
      const margin = ps.revenue > 0 ? (grossProfit / ps.revenue) * 100 : 0;
      const profitPerUnit = ps.unitsSold > 0 ? grossProfit / ps.unitsSold : 0;
      return {
        ...ps,
        grossProfit,
        margin,
        profitPerUnit,
      };
    });

    // 3. Gross Profit
    const grossProfit = totalRevenue - totalCogs;
    const grossProfitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

    // 4. Operating Expenses & Marketing/Ad Spend Breakdown
    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

    const expenseCategoryMap: Record<ExpenseCategory, number> = {
      marketing: 0,
      shipping: 0,
      packaging: 0,
      operational: 0,
      other: 0,
    };

    const platformBreakdown: Record<AdPlatform, { amount: number; count: number; name: string; icon: string }> = {
      tiktok: { amount: 0, count: 0, name: 'TikTok Ads', icon: '🎵' },
      facebook: { amount: 0, count: 0, name: 'Facebook / Meta Ads', icon: '📘' },
      line: { amount: 0, count: 0, name: 'LINE Ads / OA', icon: '🟢' },
      google: { amount: 0, count: 0, name: 'Google / YouTube Ads', icon: '🔍' },
      shopee: { amount: 0, count: 0, name: 'Shopee Ads', icon: '🟠' },
      lazada: { amount: 0, count: 0, name: 'Lazada Ads', icon: '🔵' },
      other: { amount: 0, count: 0, name: 'ช่องทางอื่นๆ', icon: '🌐' },
    };

    filteredExpenses.forEach((e) => {
      if (expenseCategoryMap[e.category] !== undefined) {
        expenseCategoryMap[e.category] += e.amount;
      } else {
        expenseCategoryMap.other += e.amount;
      }

      if (e.category === 'marketing') {
        const platform = e.adPlatform || 'other';
        if (platformBreakdown[platform]) {
          platformBreakdown[platform].amount += e.amount;
          platformBreakdown[platform].count += 1;
        } else {
          platformBreakdown.other.amount += e.amount;
          platformBreakdown.other.count += 1;
        }
      }
    });

    const totalAdSpend = expenseCategoryMap.marketing;
    const roas = totalAdSpend > 0 ? totalRevenue / totalAdSpend : 0;
    const cpa = filteredShipments.length > 0 ? totalAdSpend / filteredShipments.length : 0;
    const adSpendRatio = totalRevenue > 0 ? (totalAdSpend / totalRevenue) * 100 : 0;
    const adExpenses = filteredExpenses.filter((e) => e.category === 'marketing');

    // 5. Net Profit
    const netProfit = grossProfit - totalExpenses;
    const netProfitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    return {
      totalRevenue,
      totalCogs,
      totalItemsSold,
      grossProfit,
      grossProfitMargin,
      totalExpenses,
      expenseCategoryMap,
      totalAdSpend,
      roas,
      cpa,
      adSpendRatio,
      platformBreakdown,
      adExpenses,
      netProfit,
      netProfitMargin,
      productStats,
      totalOrders: filteredShipments.length,
    };
  }, [filteredShipments, filteredExpenses, products]);

  // Handlers
  const handleOpenAddAdSpend = () => {
    setDefaultModalCategory('marketing');
    setExpenseToEdit(null);
    setIsExpenseModalOpen(true);
  };

  const handleOpenAddExpense = (cat: ExpenseCategory = 'shipping') => {
    setDefaultModalCategory(cat);
    setExpenseToEdit(null);
    setIsExpenseModalOpen(true);
  };

  const handleOpenEditExpense = (expense: Expense) => {
    setDefaultModalCategory(expense.category);
    setExpenseToEdit(expense);
    setIsExpenseModalOpen(true);
  };

  const handleDeleteExpense = (id: string, title: string) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบรายการค่าใช้จ่าย "${title}"?`)) {
      deleteExpense(id);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getCategoryLabel = (cat: ExpenseCategory) => {
    switch (cat) {
      case 'shipping':
        return '🚚 ค่าขนส่งสินค้า';
      case 'packaging':
        return '📦 กล่อง & บรรจุภัณฑ์';
      case 'marketing':
        return '📢 ค่าการตลาด / ยิงแอด';
      case 'operational':
        return '🏢 ค่าบริหารจัดการ';
      case 'other':
        return '🏷️ ค่าใช้จ่ายอื่นๆ';
      default:
        return cat;
    }
  };

  return (
    <div className="space-y-6 print:p-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">รายงานกำไร - ขาดทุน (P&L)</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-600" />
              <span>คำนวณอัตโนมัติ</span>
            </span>
          </div>
          <p className="text-sm text-slate-500">
            วิเคราะห์ยอดขาย ต้นทุนสินค้า ค่าใช้จ่ายในการดำเนินงาน และผลกำไรสุทธิแบบเรียลไทม์
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-xs transition"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">พิมพ์งบการเงิน</span>
          </button>

          <button
            onClick={() => exportDataAsCSV('profit_loss')}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-xs transition"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>ส่งออก CSV</span>
          </button>

          <button
            id="btn-add-ad-spend"
            onClick={handleOpenAddAdSpend}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md shadow-purple-500/20 transition"
          >
            <Megaphone className="w-4 h-4" />
            <span>+ บันทึกค่ายิงแอด</span>
          </button>

          <button
            id="btn-add-expense"
            onClick={() => handleOpenAddExpense('shipping')}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md shadow-rose-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>+ บันทึกค่าใช้จ่าย</span>
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Quick Date Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> ช่วงเวลา:
            </span>
            <button
              onClick={() => setDateFilterMode('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                dateFilterMode === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              ทั้งหมด
            </button>
            <button
              onClick={() => setDateFilterMode('today')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                dateFilterMode === 'today'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              วันนี้
            </button>
            <button
              onClick={() => setDateFilterMode('yesterday')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                dateFilterMode === 'yesterday'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              เมื่อวาน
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
              onClick={() => setDateFilterMode('this_month')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                dateFilterMode === 'this_month'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              เดือนนี้
            </button>
          </div>

          {/* Custom Date Range */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium">กำหนดเอง:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setDateFilterMode('custom');
              }}
              className="px-2.5 py-1 rounded-xl border border-slate-200 text-slate-700 font-semibold outline-none bg-slate-50/60"
            />
            <span className="text-slate-400 font-medium">ถึง</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setDateFilterMode('custom');
              }}
              className="px-2.5 py-1 rounded-xl border border-slate-200 text-slate-700 font-semibold outline-none bg-slate-50/60"
            />
          </div>
        </div>
      </div>

      {/* Core Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {/* 1. Total Revenue */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-semibold">1. ยอดขายรวม (Revenue)</span>
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">
              {financialSummary.totalRevenue.toLocaleString()} <span className="text-base font-bold text-slate-500">฿</span>
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>ส่งแล้ว {financialSummary.totalOrders} ออเดอร์</span>
            <span className="font-semibold text-blue-600">({financialSummary.totalItemsSold} ชิ้น)</span>
          </div>
        </div>

        {/* 2. COGS (Cost of Goods Sold) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-semibold">2. ต้นทุนสินค้า (COGS)</span>
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-amber-600">
              {financialSummary.totalCogs.toLocaleString()} <span className="text-base font-bold text-amber-600/70">฿</span>
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>สัดส่วนต้นทุน</span>
            <span className="font-bold text-amber-700">
              {financialSummary.totalRevenue > 0
                ? ((financialSummary.totalCogs / financialSummary.totalRevenue) * 100).toFixed(1)
                : 0} %
            </span>
          </div>
        </div>

        {/* 3. Gross Profit */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-semibold">3. กำไรขั้นต้น (Gross Profit)</span>
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Percent className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-indigo-600">
              {financialSummary.grossProfit.toLocaleString()} <span className="text-base font-bold text-indigo-600/70">฿</span>
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>อัตรากำไรขั้นต้น</span>
            <span className="font-bold text-indigo-700">
              {financialSummary.grossProfitMargin.toFixed(1)} %
            </span>
          </div>
        </div>

        {/* 4. Operating Expenses */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-semibold">4. ค่าใช้จ่ายดำเนินงาน</span>
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-rose-600">
              {financialSummary.totalExpenses.toLocaleString()} <span className="text-base font-bold text-rose-600/70">฿</span>
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>รวม {filteredExpenses.length} รายการ</span>
            <button
              onClick={() => setActiveSubTab('expenses')}
              className="text-rose-600 font-semibold hover:underline"
            >
              ดูรายการ
            </button>
          </div>
        </div>

        {/* 5. Net Profit / Net Loss (The Big Hero Card) */}
        <div
          className={`p-4 sm:p-5 rounded-2xl text-white shadow-md flex flex-col justify-between ${
            financialSummary.netProfit >= 0
              ? 'bg-gradient-to-br from-emerald-600 to-teal-700 shadow-emerald-500/20'
              : 'bg-gradient-to-br from-rose-600 to-red-700 shadow-rose-500/20'
          }`}
        >
          <div>
            <div className="flex items-center justify-between opacity-90 mb-1">
              <span className="text-xs font-bold">5. กำไรสุทธิ (Net Profit)</span>
              {financialSummary.netProfit >= 0 ? (
                <ArrowUpRight className="w-5 h-5 bg-white/20 rounded-full p-0.5" />
              ) : (
                <ArrowDownRight className="w-5 h-5 bg-white/20 rounded-full p-0.5" />
              )}
            </div>
            <p className="text-2xl sm:text-3xl font-black tracking-tight">
              {financialSummary.netProfit >= 0 ? '+' : ''}
              {financialSummary.netProfit.toLocaleString()}{' '}
              <span className="text-base font-semibold opacity-90">฿</span>
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/20 flex items-center justify-between text-xs">
            <span className="opacity-90">
              {financialSummary.netProfit >= 0 ? '🎉 มีกำไรสุทธิ' : '⚠️ ขาดทุนสุทธิ'}
            </span>
            <span className="font-black bg-white/20 px-2 py-0.5 rounded-lg">
              {financialSummary.netProfitMargin.toFixed(1)} % Margin
            </span>
          </div>
        </div>
      </div>

      {/* Ad Performance KPI Highlight Bar */}
      <div className="p-4 sm:p-4.5 rounded-2xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">ประสิทธิภาพค่ายิงแอด (Ad Performance)</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/30 text-purple-200 border border-purple-400/20">
                {financialSummary.adExpenses.length} รายการแอด
              </span>
            </div>
            <p className="text-base font-black text-white mt-0.5">
              ค่ายิงแอดรวม: <span className="text-purple-300">{financialSummary.totalAdSpend.toLocaleString()} ฿</span>
              <span className="text-xs font-normal text-slate-300 ml-2">
                ({financialSummary.adSpendRatio.toFixed(1)}% ของยอดขาย)
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6 border-t md:border-t-0 md:border-l border-purple-700/50 pt-3 md:pt-0 md:pl-6">
          <div>
            <span className="text-[10px] text-purple-300/80 block font-medium">ROAS (ยอดขายต่อค่าแอด)</span>
            <span className={`text-lg font-black ${
              financialSummary.roas >= 4
                ? 'text-emerald-400'
                : financialSummary.roas >= 2
                ? 'text-amber-400'
                : 'text-purple-300'
            }`}>
              {financialSummary.roas > 0 ? `${financialSummary.roas.toFixed(2)}x` : '-'}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-purple-300/80 block font-medium">CPA (ค่าแอด/ออเดอร์)</span>
            <span className="text-lg font-black text-white">
              {financialSummary.totalOrders > 0 ? `${financialSummary.cpa.toFixed(0)} ฿` : '-'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSubTab('ads')}
              className="px-3.5 py-1.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-xs font-bold transition shadow-xs flex items-center gap-1"
            >
              <Target className="w-3.5 h-3.5" />
              <span>ดูเจาะลึกแอด</span>
            </button>
            <button
              onClick={handleOpenAddAdSpend}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ บันทึกแอด</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto print:hidden">
        {[
          { id: 'statement' as const, label: '📊 งบกำไร-ขาดทุน (P&L Flow)', icon: Receipt },
          { id: 'ads' as const, label: '📢 วิเคราะห์ค่ายิงแอด & ROAS', icon: Megaphone, badge: financialSummary.adExpenses.length },
          { id: 'by_product' as const, label: '💊 กำไรแยกตามสินค้า', icon: Package },
          { id: 'expenses' as const, label: '💸 ค่าใช้จ่ายทั้งหมด', icon: DollarSign, badge: filteredExpenses.length },
          { id: 'by_order' as const, label: '🚚 กำไรแยกตามออเดอร์', icon: Truck, badge: filteredShipments.length },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition shrink-0 ${
                isActive
                  ? tab.id === 'ads' ? 'bg-purple-700 text-white shadow-xs' : 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SUB-VIEW 1: Standard Income Statement / P&L Flow Breakdown */}
      {activeSubTab === 'statement' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Statement Breakdown Table */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">ผังโครงสร้างงบกำไร-ขาดทุน (Income Statement)</h3>
                <p className="text-xs text-slate-500">
                  แสดงรายการหักต้นทุนและค่าใช้จ่ายตามลำดับบัญชีมาตรฐาน
                </p>
              </div>
              <span className="text-xs font-bold text-slate-400">หน่วย: บาท (THB)</span>
            </div>

            <div className="divide-y divide-slate-100 text-xs sm:text-sm">
              {/* (+) Revenue */}
              <div className="p-4 sm:px-6 flex items-center justify-between bg-blue-50/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    +
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">รายได้จากการขายสินค้า (Total Revenue)</p>
                    <p className="text-[11px] text-slate-500">ยอดรวมจากคำสั่งซื้อที่จัดส่งแล้ว</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-black text-slate-900 text-base">
                    +{financialSummary.totalRevenue.toLocaleString()} ฿
                  </span>
                  <p className="text-[10px] text-slate-400">100%</p>
                </div>
              </div>

              {/* (-) COGS */}
              <div className="p-4 sm:px-6 flex items-center justify-between bg-amber-50/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    -
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">ต้นทุนสินค้าที่ขายไป (Cost of Goods Sold - COGS)</p>
                    <p className="text-[11px] text-slate-500">ราคาทุนรวมของสินค้าที่ส่งให้ลูกค้า</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-amber-700 text-base">
                    -{financialSummary.totalCogs.toLocaleString()} ฿
                  </span>
                  <p className="text-[10px] text-amber-600 font-semibold">
                    {financialSummary.totalRevenue > 0
                      ? ((financialSummary.totalCogs / financialSummary.totalRevenue) * 100).toFixed(1)
                      : 0}%
                  </p>
                </div>
              </div>

              {/* (=) Gross Profit */}
              <div className="p-4 sm:px-6 flex items-center justify-between bg-slate-50 font-semibold border-y-2 border-slate-200">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                    =
                  </div>
                  <div>
                    <p className="font-bold text-indigo-950">กำไรขั้นต้น (Gross Profit)</p>
                    <p className="text-[11px] text-indigo-700">รายได้ลบต้นทุนสินค้า</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-black text-indigo-700 text-base">
                    {financialSummary.grossProfit.toLocaleString()} ฿
                  </span>
                  <p className="text-[10px] text-indigo-600 font-bold">
                    Gross Margin: {financialSummary.grossProfitMargin.toFixed(1)}%
                  </p>
                </div>
              </div>

              {/* (-) Operating Expenses Breakdown */}
              <div className="p-4 sm:px-6 space-y-2 bg-rose-50/20">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                      -
                    </div>
                    <p className="font-bold text-slate-900">ค่าใช้จ่ายในการดำเนินงาน (Operating Expenses)</p>
                  </div>
                  <span className="font-bold text-rose-600 text-base">
                    -{financialSummary.totalExpenses.toLocaleString()} ฿
                  </span>
                </div>

                <div className="pl-9 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">🚚 ค่าขนส่งสินค้า (Shipping)</span>
                    <span className="font-semibold text-slate-800">
                      {financialSummary.expenseCategoryMap.shipping.toLocaleString()} ฿
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">📦 ค่ากล่อง & บรรจุภัณฑ์ (Packaging)</span>
                    <span className="font-semibold text-slate-800">
                      {financialSummary.expenseCategoryMap.packaging.toLocaleString()} ฿
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">📢 ค่าการตลาด / ยิงแอด (Marketing)</span>
                    <span className="font-semibold text-slate-800">
                      {financialSummary.expenseCategoryMap.marketing.toLocaleString()} ฿
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">🏢 ค่าบริหารจัดการ & อื่นๆ (Others)</span>
                    <span className="font-semibold text-slate-800">
                      {(
                        financialSummary.expenseCategoryMap.operational +
                        financialSummary.expenseCategoryMap.other
                      ).toLocaleString()} ฿
                    </span>
                  </div>
                </div>
              </div>

              {/* (=) Net Profit Final Result */}
              <div
                className={`p-5 sm:px-6 flex items-center justify-between border-t-2 ${
                  financialSummary.netProfit >= 0
                    ? 'bg-emerald-50 text-emerald-950 border-emerald-300'
                    : 'bg-rose-50 text-rose-950 border-rose-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-lg text-white ${
                      financialSummary.netProfit >= 0 ? 'bg-emerald-600' : 'bg-rose-600'
                    }`}
                  >
                    =
                  </div>
                  <div>
                    <h4 className="text-base font-black">กำไรสุทธิหลังหักทุกอย่าง (Net Profit / Loss)</h4>
                    <p className="text-xs opacity-80">
                      ผลกำไรสุทธิที่แท้จริงหลังจากหักต้นทุนสินค้าและค่าใช้จ่ายทั้งหมด
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`text-2xl font-black ${
                      financialSummary.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {financialSummary.netProfit >= 0 ? '+' : ''}
                    {financialSummary.netProfit.toLocaleString()} ฿
                  </span>
                  <p
                    className={`text-xs font-bold ${
                      financialSummary.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    Net Margin: {financialSummary.netProfitMargin.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: Proportions & Financial Health Analysis */}
          <div className="space-y-4">
            {/* Visual Ratio Progress Bars */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <PieChart className="w-4 h-4 text-blue-600" />
                <span>สัดส่วนการเงินจากยอดขาย (100%)</span>
              </h3>

              {financialSummary.totalRevenue > 0 ? (
                <div className="space-y-3">
                  {/* COGS Bar */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-amber-700">ต้นทุนสินค้า (COGS)</span>
                      <span className="text-slate-800">
                        {((financialSummary.totalCogs / financialSummary.totalRevenue) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            (financialSummary.totalCogs / financialSummary.totalRevenue) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Expenses Bar */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-rose-700">ค่าใช้จ่ายดำเนินงาน</span>
                      <span className="text-slate-800">
                        {((financialSummary.totalExpenses / financialSummary.totalRevenue) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-500 rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            (financialSummary.totalExpenses / financialSummary.totalRevenue) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Net Profit Bar */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span
                        className={
                          financialSummary.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }
                      >
                        {financialSummary.netProfit >= 0 ? 'กำไรสุทธิ (Net Profit)' : 'ขาดทุนสุทธิ (Net Loss)'}
                      </span>
                      <span className="text-slate-800 font-bold">
                        {financialSummary.netProfitMargin.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          financialSummary.netProfit >= 0 ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(0, financialSummary.netProfitMargin))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-4 text-center">
                  ยังไม่มียอดขายในรอบวันที่เลือก
                </p>
              )}
            </div>

            {/* Quick Summary Tip Box */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>คำแนะนำสุขภาพทางการเงิน</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {financialSummary.netProfitMargin >= 20
                  ? 'อัตรากำไรสุทธิอยู่ในเกณฑ์ดีเยี่ยม (>20%) ธุรกิจมีสภาพคล่องและทำกำไรได้แข็งแกร่ง'
                  : financialSummary.netProfitMargin > 0
                  ? 'ธุรกิจมีกำไรสุทธิ แนะนำควบคุมค่าใช้จ่ายในการยิงแอดและค่าส่งเพื่อเพิ่มกำไรสูงสุด'
                  : 'ยอดขายยังไม่ครอบคลุมค่าใช้จ่ายดำเนินงาน แนะนำเร่งยอดส่งออเดอร์หรือปรับลดงบค่าโฆษณา'}
              </p>
              <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-xs">
                <span className="text-slate-400">กำไรเฉลี่ยต่อออเดอร์:</span>
                <span className="font-bold text-white">
                  {financialSummary.totalOrders > 0
                    ? (financialSummary.netProfit / financialSummary.totalOrders).toFixed(0)
                    : 0}{' '}
                  ฿ / ออเดอร์
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW: Ads & Marketing Performance Analysis */}
      {activeSubTab === 'ads' && (
        <div className="space-y-6">
          {/* Ad Platform Breakdown Cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-purple-600" />
                  <span>งบยิงแอดแยกตามช่องทาง (Ad Platform Breakdown)</span>
                </h3>
                <p className="text-xs text-slate-500">
                  สัดส่วนและยอดเงินที่ใช้ยิงแอดในแต่ละแพลตฟอร์ม
                </p>
              </div>
              <button
                onClick={handleOpenAddAdSpend}
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ บันทึกค่ายิงแอด</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {(
                [
                  { id: 'tiktok' as const, name: 'TikTok Ads', icon: '🎵', bg: 'bg-black' },
                  { id: 'facebook' as const, name: 'Facebook / Meta', icon: '📘', bg: 'bg-blue-600' },
                  { id: 'line' as const, name: 'LINE Ads / OA', icon: '🟢', bg: 'bg-emerald-600' },
                  { id: 'google' as const, name: 'Google Ads', icon: '🔍', bg: 'bg-amber-600' },
                  { id: 'shopee' as const, name: 'Shopee Ads', icon: '🟠', bg: 'bg-orange-600' },
                  { id: 'lazada' as const, name: 'Lazada Ads', icon: '🔵', bg: 'bg-indigo-600' },
                  { id: 'other' as const, name: 'การตลาดอื่นๆ', icon: '🌐', bg: 'bg-slate-700' },
                ] as const
              ).map((p) => {
                const stat = financialSummary.platformBreakdown[p.id];
                const sharePercent =
                  financialSummary.totalAdSpend > 0
                    ? ((stat?.amount || 0) / financialSummary.totalAdSpend) * 100
                    : 0;

                return (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between hover:border-purple-300 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <span className="text-base">{p.icon}</span>
                          <span>{p.name}</span>
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          {stat?.count || 0} รายการ
                        </span>
                      </div>
                      <p className="text-lg font-black text-slate-900">
                        {(stat?.amount || 0).toLocaleString()}{' '}
                        <span className="text-xs font-normal text-slate-500">฿</span>
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100">
                      <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                        <span>สัดส่วนงบแอด</span>
                        <span className="text-purple-600 font-bold">{sharePercent.toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-600 rounded-full"
                          style={{ width: `${Math.min(100, sharePercent)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ad Performance Insights & ROAS Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200">
              <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5 mb-1">
                <Zap className="w-4 h-4 text-purple-600" />
                <span>ROAS (Return On Ad Spend)</span>
              </span>
              <p className="text-2xl font-black text-purple-950">
                {financialSummary.roas > 0 ? `${financialSummary.roas.toFixed(2)}x` : '-'}
              </p>
              <p className="text-[11px] text-purple-700 mt-1">
                {financialSummary.roas >= 4
                  ? '🔥 ประสิทธิภาพยอดเยี่ยม (ทุก 1 บาทที่ยิงแอด ได้ยอดขายคืน ' + financialSummary.roas.toFixed(1) + ' บาท)'
                  : financialSummary.roas >= 2
                  ? '👍 ผลตอบรับดี อยู่ในระดับที่ทำกำไรได้'
                  : financialSummary.totalAdSpend > 0
                  ? '⚠️ ROAS ต่ำกว่า 2x แนะนำปรับคอนเทนต์หรือทาร์เก็ตติ้ง'
                  : 'ยังไม่มีบันทึกค่ายิงแอดในช่วงเวลานี้'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200">
              <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5 mb-1">
                <Target className="w-4 h-4 text-blue-600" />
                <span>CPA (ต้นทุนยิงแอดเฉลี่ยต่อออเดอร์)</span>
              </span>
              <p className="text-2xl font-black text-blue-950">
                {financialSummary.totalOrders > 0
                  ? `${financialSummary.cpa.toFixed(0)} ฿`
                  : '-'}
              </p>
              <p className="text-[11px] text-blue-700 mt-1">
                จากทั้งหมด {financialSummary.totalOrders} ออเดอร์ที่จัดส่งแล้ว
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5 mb-1">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>กำไรสุทธิหลังหักแอด & ค่าส่ง</span>
              </span>
              <p className="text-2xl font-black text-emerald-950">
                {financialSummary.netProfit >= 0 ? '+' : ''}
                {financialSummary.netProfit.toLocaleString()} ฿
              </p>
              <p className="text-[11px] text-emerald-700 mt-1">
                คิดเป็น {financialSummary.netProfitMargin.toFixed(1)}% ของยอดขายรวม
              </p>
            </div>
          </div>

          {/* Ad Spend Campaigns Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">บันทึกรายการค่ายิงแอด / โฆษณา</h3>
                <p className="text-xs text-slate-500">
                  ประวัติการลงโฆษณาใน TikTok, Facebook, LINE, Google และช่องทางอื่นๆ
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenAddAdSpend}
                  className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl flex items-center gap-1 shadow-xs transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ บันทึกค่ายิงแอด</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">วันที่</th>
                    <th className="py-3 px-3">ช่องทาง (Platform)</th>
                    <th className="py-3 px-4">ชื่อแคมเปญ / รายการ</th>
                    <th className="py-3 px-3 text-right font-bold text-slate-900">จำนวนเงิน (บาท)</th>
                    <th className="py-3 px-3">ผู้บันทึก</th>
                    <th className="py-3 px-3 text-slate-400">หมายเหตุ</th>
                    <th className="py-3 px-4 text-center">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {financialSummary.adExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        ยังไม่มีรายการค่ายิงแอดในช่วงเวลาที่เลือก
                        <div className="mt-2">
                          <button
                            onClick={handleOpenAddAdSpend}
                            className="px-3 py-1.5 rounded-xl bg-purple-100 text-purple-700 font-bold hover:bg-purple-200 transition text-xs"
                          >
                            + บันทึกค่ายิงแอดรายการแรก
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    financialSummary.adExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-purple-50/30 transition">
                        <td className="py-3 px-4 font-mono font-medium text-slate-700">
                          {new Date(exp.date).toLocaleDateString('th-TH', {
                            day: 'numeric',
                            month: 'short',
                            year: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-100 text-purple-800">
                            {exp.adPlatform === 'tiktok'
                              ? '🎵 TikTok Ads'
                              : exp.adPlatform === 'facebook'
                              ? '📘 Facebook Ads'
                              : exp.adPlatform === 'line'
                              ? '🟢 LINE Ads'
                              : exp.adPlatform === 'google'
                              ? '🔍 Google Ads'
                              : exp.adPlatform === 'shopee'
                              ? '🟠 Shopee Ads'
                              : exp.adPlatform === 'lazada'
                              ? '🔵 Lazada Ads'
                              : '📢 การตลาด'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{exp.title}</p>
                          {exp.adCampaign && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              Campaign: {exp.adCampaign}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-black text-purple-700 text-sm">
                          {exp.amount.toLocaleString()} ฿
                        </td>
                        <td className="py-3 px-3 text-slate-600">{exp.recordedBy}</td>
                        <td className="py-3 px-3 text-slate-400 truncate max-w-xs">{exp.notes || '-'}</td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenEditExpense(exp)}
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition"
                              title="แก้ไข"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteExpense(exp.id, exp.title)}
                              className="p-1 rounded-lg hover:bg-rose-50 text-rose-500 transition"
                              title="ลบ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {financialSummary.adExpenses.length > 0 && (
                  <tfoot className="bg-purple-50/60 font-bold border-t-2 border-purple-200">
                    <tr>
                      <td colSpan={3} className="py-3.5 px-4 text-purple-950">
                        รวมค่ายิงแอดทั้งหมด ({financialSummary.adExpenses.length} รายการ)
                      </td>
                      <td className="py-3.5 px-3 text-right text-purple-800 text-sm font-black">
                        {financialSummary.totalAdSpend.toLocaleString()} ฿
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 2: Profit by Product Breakdown */}
      {activeSubTab === 'by_product' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">วิเคราะห์กำไรแยกตามสินค้า (Profit by Product)</h3>
              <p className="text-xs text-slate-500">
                ตรวจสอบรายได้ ต้นทุน และกำไรที่ได้รับจากสินค้าแต่ละรายการ
              </p>
            </div>
            <span className="text-xs text-slate-500">
              พบ {financialSummary.productStats.length} รายการ
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">สินค้า / SKU</th>
                  <th className="py-3 px-3 text-center">ขายได้ (ชิ้น)</th>
                  <th className="py-3 px-3 text-right">ราคาทุน/หน่วย</th>
                  <th className="py-3 px-3 text-right">ราคาขาย/หน่วย</th>
                  <th className="py-3 px-3 text-right font-bold text-slate-900">ยอดขายรวม</th>
                  <th className="py-3 px-3 text-right text-amber-700 font-bold">ต้นทุนรวม</th>
                  <th className="py-3 px-4 text-right text-emerald-700 font-black">กำไรขั้นต้น</th>
                  <th className="py-3 px-3 text-center font-bold">อัตรากำไร %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {financialSummary.productStats.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      ไม่มีประวัติการส่งสินค้าในรอบวันที่เลือก
                    </td>
                  </tr>
                ) : (
                  financialSummary.productStats.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60 transition">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <p>{p.name}</p>
                        <span className="text-[10px] text-slate-400 font-mono">({p.sku})</span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-800">
                        <span className="bg-slate-100 px-2 py-0.5 rounded-md">{p.unitsSold}</span>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        {p.unitCost.toLocaleString()} ฿
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        {p.avgSellingPrice.toLocaleString()} ฿
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900">
                        {p.revenue.toLocaleString()} ฿
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-amber-600">
                        {p.cost.toLocaleString()} ฿
                      </td>
                      <td className="py-3 px-4 text-right font-black text-emerald-600 text-sm">
                        +{p.grossProfit.toLocaleString()} ฿
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800">
                          {p.margin.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {financialSummary.productStats.length > 0 && (
                <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200">
                  <tr>
                    <td className="py-3.5 px-4 text-slate-900">รวมทั้งหมด</td>
                    <td className="py-3.5 px-3 text-center text-slate-900">
                      {financialSummary.totalItemsSold} ชิ้น
                    </td>
                    <td className="py-3.5 px-3 text-right text-slate-400">-</td>
                    <td className="py-3.5 px-3 text-right text-slate-400">-</td>
                    <td className="py-3.5 px-3 text-right text-slate-900">
                      {financialSummary.totalRevenue.toLocaleString()} ฿
                    </td>
                    <td className="py-3.5 px-3 text-right text-amber-600">
                      {financialSummary.totalCogs.toLocaleString()} ฿
                    </td>
                    <td className="py-3.5 px-4 text-right text-emerald-600 text-sm font-black">
                      +{financialSummary.grossProfit.toLocaleString()} ฿
                    </td>
                    <td className="py-3.5 px-3 text-center font-black text-emerald-700">
                      {financialSummary.grossProfitMargin.toFixed(1)}%
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* SUB-VIEW 3: Operating Expenses Management & List */}
      {activeSubTab === 'expenses' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">รายการค่าใช้จ่ายในการดำเนินงาน</h3>
                <p className="text-xs text-slate-500">
                  บันทึกค่าขนส่ง ค่ากล่องพัสดุ ค่าโฆษณา และค่าใช้จ่ายอื่นๆ เพื่อหักคำนวณกำไรสุทธิ
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => exportDataAsCSV('expenses')}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ส่งออกค่าใช้จ่าย</span>
                </button>
                <button
                  onClick={handleOpenAddExpense}
                  className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center gap-1 shadow-xs transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ บันทึกค่าใช้จ่าย</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">วันที่</th>
                    <th className="py-3 px-3">หมวดหมู่</th>
                    <th className="py-3 px-4">รายการค่าใช้จ่าย</th>
                    <th className="py-3 px-3 text-right font-bold text-slate-900">จำนวนเงิน (บาท)</th>
                    <th className="py-3 px-3">ผู้บันทึก</th>
                    <th className="py-3 px-3 text-slate-400">หมายเหตุ</th>
                    <th className="py-3 px-4 text-center">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        ยังไม่มีรายการค่าใช้จ่ายในรอบวันที่เลือก
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4 font-mono font-medium text-slate-700">
                          {new Date(exp.date).toLocaleDateString('th-TH', {
                            day: 'numeric',
                            month: 'short',
                            year: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700">
                            {getCategoryLabel(exp.category)}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">{exp.title}</td>
                        <td className="py-3 px-3 text-right font-bold text-rose-600 text-sm">
                          {exp.amount.toLocaleString()} ฿
                        </td>
                        <td className="py-3 px-3 text-slate-600">{exp.recordedBy}</td>
                        <td className="py-3 px-3 text-slate-400 truncate max-w-xs">{exp.notes || '-'}</td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenEditExpense(exp)}
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition"
                              title="แก้ไข"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteExpense(exp.id, exp.title)}
                              className="p-1 rounded-lg hover:bg-rose-50 text-rose-500 transition"
                              title="ลบ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredExpenses.length > 0 && (
                  <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200">
                    <tr>
                      <td colSpan={3} className="py-3.5 px-4 text-slate-900">
                        รวมค่าใช้จ่ายดำเนินงานทั้งหมด ({filteredExpenses.length} รายการ)
                      </td>
                      <td className="py-3.5 px-3 text-right text-rose-600 text-sm font-black">
                        {financialSummary.totalExpenses.toLocaleString()} ฿
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 4: Profit Breakdown by Order / Shipment */}
      {activeSubTab === 'by_order' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">กำไรขั้นต้นแยกตามออเดอร์ (Profit by Order)</h3>
              <p className="text-xs text-slate-500">
                ตรวจสอบรายรับ ต้นทุน และกำไรในแต่ละใบส่งสินค้า
              </p>
            </div>
            <span className="text-xs text-slate-500">
              พบ {filteredShipments.length} ออเดอร์
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">เลขที่จัดส่ง</th>
                  <th className="py-3 px-3">วันที่</th>
                  <th className="py-3 px-4">ผู้รับ / ช่องทาง</th>
                  <th className="py-3 px-3 text-center">จำนวนชิ้น</th>
                  <th className="py-3 px-3 text-right font-bold text-slate-900">ค่าสินค้า + รวมส่ง</th>
                  <th className="py-3 px-3 text-right text-amber-700 font-bold">ต้นทุนสินค้า</th>
                  <th className="py-3 px-4 text-right text-emerald-700 font-black">กำไรของออเดอร์</th>
                  <th className="py-3 px-3 text-center font-bold">Margin %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredShipments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      ไม่มีรายการจัดส่งในรอบวันที่เลือก
                    </td>
                  </tr>
                ) : (
                  filteredShipments.map((s) => {
                    let orderCost = 0;
                    s.items.forEach((it) => {
                      const prod = products.find((p) => p.id === it.productId || p.sku === it.sku);
                      orderCost += (prod?.costPrice || 0) * it.quantity;
                    });
                    const orderGrossProfit = s.totalAmount - orderCost;
                    const orderMargin = s.totalAmount > 0 ? (orderGrossProfit / s.totalAmount) * 100 : 0;
                    const shipFee = s.shippingFee || 0;
                    const prodAmount = s.productAmount !== undefined ? s.productAmount : s.items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          {s.shipmentNumber}
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-mono">
                          {new Date(s.shippingDate).toLocaleDateString('th-TH', {
                            day: 'numeric',
                            month: 'short',
                            year: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          <div>{s.customerName}</div>
                          {s.carrier && <span className="text-[10px] text-slate-400 font-normal">{s.carrier}</span>}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-slate-800">
                          <span className="bg-slate-100 px-2 py-0.5 rounded-md">{s.totalQuantity}</span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="font-bold text-slate-900">{s.totalAmount.toLocaleString()} ฿</div>
                          <div className="text-[10px] text-slate-400">
                            {prodAmount.toLocaleString()}฿ {shipFee > 0 ? `+ ค่าส่ง ${shipFee}฿` : '(รวมส่ง)'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-amber-600">
                          {orderCost.toLocaleString()} ฿
                        </td>
                        <td className="py-3 px-4 text-right font-black text-emerald-600 text-sm">
                          +{orderGrossProfit.toLocaleString()} ฿
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800">
                            {orderMargin.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Expense Modal */}
      <ExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        expenseToEdit={expenseToEdit}
        defaultCategory={defaultModalCategory}
      />
    </div>
  );
};
