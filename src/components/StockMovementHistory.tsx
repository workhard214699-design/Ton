import React, { useState, useMemo } from 'react';
import { 
  History, 
  ArrowDownLeft, 
  ArrowUpRight, 
  RefreshCw, 
  Truck, 
  Search, 
  Calendar, 
  Download, 
  User, 
  Package
} from 'lucide-react';
import { MovementType, StockMovement } from '../types';
import { useInventory } from '../context/InventoryContext';

export const StockMovementHistory: React.FC = () => {
  const { movements, exportDataAsCSV } = useInventory();
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      const matchesType = typeFilter === 'all' || m.type === typeFilter;
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        m.productName.toLowerCase().includes(query) ||
        m.sku.toLowerCase().includes(query) ||
        m.reason.toLowerCase().includes(query) ||
        (m.recordedBy && m.recordedBy.toLowerCase().includes(query));

      return matchesType && matchesSearch;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [movements, typeFilter, searchQuery]);

  const getTypeBadge = (type: MovementType) => {
    switch (type) {
      case 'in':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            <ArrowDownLeft className="w-3.5 h-3.5" /> รับเข้า (+)
          </span>
        );
      case 'out':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
            <ArrowUpRight className="w-3.5 h-3.5" /> เบิกออก (-)
          </span>
        );
      case 'shipment':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
            <Truck className="w-3.5 h-3.5" /> ตัดส่งของ (Shipment)
          </span>
        );
      case 'adjust':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
            <RefreshCw className="w-3.5 h-3.5" /> ปรับยอดตรวจนับ
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">ประวัติความเคลื่อนไหวสต็อก (Stock Log)</h1>
          <p className="text-sm text-slate-500">
            บันทึกการรับเข้า เบิกออก ปรับยอดตรวจนับ และการตัดสต็อกจากการจัดส่งสินค้า
          </p>
        </div>

        <button
          onClick={() => exportDataAsCSV('movements')}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-xs transition"
        >
          <Download className="w-4 h-4 text-slate-500" />
          <span>ส่งออกประวัติ CSV</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า, SKU, เหตุผล, ผู้บันทึก..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:border-blue-500 outline-none bg-slate-50/50"
          />
        </div>

        {/* Type Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { id: 'all', label: 'ทั้งหมด' },
            { id: 'in', label: 'รับเข้า' },
            { id: 'out', label: 'เบิกออก' },
            { id: 'shipment', label: 'ตัดส่งของ' },
            { id: 'adjust', label: 'ตรวจนับ' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTypeFilter(t.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                typeFilter === t.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Movement List */}
      {filteredMovements.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
          <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">ไม่มีประวัติความเคลื่อนไหว</h3>
          <p className="text-xs text-slate-500 mt-1">ประวัติจะเกิดขึ้นโดยอัตโนมัติเมื่อมีการเพิ่ม ปรับสต็อก หรือจัดส่งสินค้า</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3 pl-4">วันที่ - เวลา</th>
                  <th className="p-3">ประเภท</th>
                  <th className="p-3">สินค้า</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3 text-center">จำนวนที่เปลี่ยน</th>
                  <th className="p-3 text-center">คงเหลือหลังทำ</th>
                  <th className="p-3">เหตุผล / รายละเอียด</th>
                  <th className="p-3 pr-4">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMovements.map((m) => {
                  const isPositive = m.quantityChange > 0;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 pl-4 text-slate-500 whitespace-nowrap">
                        {new Date(m.date).toLocaleString('th-TH', {
                          day: '2-digit',
                          month: 'short',
                          year: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="p-3">{getTypeBadge(m.type)}</td>
                      <td className="p-3 font-semibold text-slate-900 max-w-[200px] truncate" title={m.productName}>
                        {m.productName}
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-600">{m.sku}</td>
                      <td className="p-3 text-center font-bold">
                        <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>
                          {isPositive ? `+${m.quantityChange}` : m.quantityChange}
                        </span>
                      </td>
                      <td className="p-3 text-center font-bold text-slate-800 bg-slate-50/60">
                        {m.stockAfter}
                      </td>
                      <td className="p-3 text-slate-600 max-w-[240px] truncate" title={m.reason}>
                        {m.reason}
                      </td>
                      <td className="p-3 pr-4 text-slate-500 flex items-center gap-1 pt-3.5">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{m.recordedBy}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
