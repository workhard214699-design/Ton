import React, { useState } from 'react';
import { 
  Package, 
  Truck, 
  BarChart3, 
  TrendingUp,
  History, 
  FileSpreadsheet, 
  RefreshCw, 
  ExternalLink,
  Plus
} from 'lucide-react';
import { InventoryProvider, useInventory } from './context/InventoryContext';
import { Navbar } from './components/Navbar';
import { InventoryManager } from './components/InventoryManager';
import { ShipmentManager } from './components/ShipmentManager';
import { StockReports } from './components/StockReports';
import { ProfitLossReport } from './components/ProfitLossReport';
import { StockMovementHistory } from './components/StockMovementHistory';
import { GoogleSyncModal } from './components/modals/GoogleSyncModal';

const MainAppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'shipments' | 'reports' | 'profit_loss' | 'history'>('inventory');
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const { user, syncInfo } = useInventory();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-100 selection:text-blue-900 pb-20 md:pb-8">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
      />

      {/* Google Sheets Sync Notification Banner if connected */}
      {user && syncInfo.spreadsheetUrl && (
        <div className="bg-emerald-50 border-b border-emerald-200/80 px-4 py-2 print:hidden">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="font-semibold">เชื่อมต่อระบบคลาวด์ Google Sheets:</span>
              <span className="text-emerald-700 truncate max-w-xs sm:max-w-md">
                📦 ข้อมูลระบบสต็อกสินค้า (Inventory App)
              </span>
            </div>
            <div className="flex items-center gap-3">
              {syncInfo.lastSyncedAt && (
                <span className="text-emerald-600 hidden sm:inline">
                  อัปเดตล่าสุด: {syncInfo.lastSyncedAt}
                </span>
              )}
              <a
                href={syncInfo.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 underline"
              >
                <span>เปิดดูใน Google Drive</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Main View Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'inventory' && <InventoryManager />}
        {activeTab === 'shipments' && <ShipmentManager />}
        {activeTab === 'reports' && <StockReports />}
        {activeTab === 'profit_loss' && <ProfitLossReport />}
        {activeTab === 'history' && <StockMovementHistory />}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 py-1.5 flex items-center justify-around shadow-lg print:hidden">
        {[
          { id: 'inventory' as const, label: 'สต็อกสินค้า', icon: Package },
          { id: 'shipments' as const, label: 'วันส่งของ', icon: Truck },
          { id: 'reports' as const, label: 'รายงานคงเหลือ', icon: BarChart3 },
          { id: 'profit_loss' as const, label: 'กำไร-ขาดทุน', icon: TrendingUp },
          { id: 'history' as const, label: 'ประวัติ', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition ${
                isActive ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
              <span className="text-[9px] sm:text-[10px] mt-0.5 whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Google Sheets Sync & Auth Modal */}
      <GoogleSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <InventoryProvider>
      <MainAppContent />
    </InventoryProvider>
  );
}
