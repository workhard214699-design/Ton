import React, { useState } from 'react';
import { 
  Package, 
  Truck, 
  BarChart3, 
  TrendingUp,
  History, 
  RefreshCw, 
  FileSpreadsheet, 
  ExternalLink, 
  User, 
  LogOut, 
  LogIn, 
  CheckCircle2, 
  AlertCircle,
  Menu,
  X,
  Sparkles,
  Download,
  DollarSign,
  Trash2,
  RotateCcw
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

interface NavbarProps {
  activeTab: 'inventory' | 'shipments' | 'reports' | 'profit_loss' | 'history';
  setActiveTab: (tab: 'inventory' | 'shipments' | 'reports' | 'profit_loss' | 'history') => void;
  onOpenSyncModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, onOpenSyncModal }) => {
  const { user, syncInfo, loginWithGoogle, logoutGoogle, syncWithGoogleSheets, exportDataAsCSV, clearAllData, resetToSampleData } = useInventory();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const navItems = [
    { id: 'inventory' as const, label: 'สต็อกสินค้า', icon: Package, badge: null },
    { id: 'shipments' as const, label: 'วันส่งสินค้า / รายการส่ง', icon: Truck, badge: null },
    { id: 'reports' as const, label: 'รายงานสินค้าคงเหลือ', icon: BarChart3, badge: null },
    { id: 'profit_loss' as const, label: 'กำไร-ขาดทุน (P&L)', icon: TrendingUp, badge: null },
    { id: 'history' as const, label: 'ประวัติเคลื่อนไหว', icon: History, badge: null },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg sm:text-xl text-slate-900 tracking-tight">StockMaster TH</span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
                  คลังสินค้า
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">จัดการสต็อก • วันจัดส่ง • รายงานเรียลไทม์</p>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center space-x-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-white text-blue-700 shadow-xs border border-slate-200/60 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action: Google Sync & User Profile */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Google Sheets Sync Badge */}
            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  id="btn-quick-sync"
                  onClick={() => syncWithGoogleSheets('push')}
                  disabled={syncInfo.status === 'syncing'}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-medium transition"
                  title="คลิกเพื่อซิงค์ข้อมูลกับ Google Sheets ล่าสุด"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${syncInfo.status === 'syncing' ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">
                    {syncInfo.status === 'syncing' ? 'กำลังซิงค์...' : 'Google Sheets'}
                  </span>
                </button>

                {syncInfo.spreadsheetUrl && (
                  <a
                    id="link-open-spreadsheet"
                    href={syncInfo.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition"
                    title="เปิดสเปรดชีตใน Google Drive"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  </a>
                )}
              </div>
            ) : (
              <button
                id="btn-connect-google"
                onClick={onOpenSyncModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs sm:text-sm font-medium transition"
              >
                <LogIn className="w-4 h-4 text-blue-600" />
                <span>เข้าสู่ระบบ Google</span>
              </button>
            )}

            {/* User Profile Menu */}
            {user && (
              <div className="relative">
                <button
                  id="btn-user-menu"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1 pl-1.5 rounded-full border border-slate-200 hover:bg-slate-50 transition"
                >
                  {user.picture ? (
                    <img src={user.picture} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                      {user.name.charAt(0)}
                    </div>
                  )}
                  <span className="text-xs font-medium text-slate-700 hidden lg:inline max-w-[100px] truncate">
                    {user.name}
                  </span>
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-xs text-slate-500">บัญชี Google ที่เชื่อมต่อ</p>
                      <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>

                    <div className="px-2 py-1">
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onOpenSyncModal();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 rounded-lg text-left"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                        <span>สถานะ Google Sheets</span>
                      </button>

                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          exportDataAsCSV('products');
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 rounded-lg text-left"
                      >
                        <Download className="w-4 h-4 text-blue-600" />
                        <span>ดาวน์โหลดไฟล์ CSV สต็อก</span>
                      </button>

                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          clearAllData();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg text-left font-medium"
                      >
                        <Trash2 className="w-4 h-4 text-rose-600" />
                        <span>ลบข้อมูลทั้งหมดในระบบ</span>
                      </button>
                    </div>

                    <div className="border-t border-slate-100 px-2 pt-1">
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          logoutGoogle();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>ออกจากระบบ</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              id="btn-mobile-menu"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="เปิดเมนู"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-1 shadow-lg">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200/60'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-2 border-t border-slate-100 flex gap-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSyncModal();
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>จัดการ Google Sheets</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
