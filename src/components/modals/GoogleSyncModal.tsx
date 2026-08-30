import React, { useState } from 'react';
import { 
  X, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  ExternalLink, 
  LogIn, 
  LogOut, 
  UploadCloud, 
  DownloadCloud, 
  ShieldCheck,
  FolderOpen
} from 'lucide-react';
import { useInventory } from '../../context/InventoryContext';

interface GoogleSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoogleSyncModal: React.FC<GoogleSyncModalProps> = ({ isOpen, onClose }) => {
  const { user, syncInfo, loginWithGoogle, logoutGoogle, syncWithGoogleSheets } = useInventory();
  const [syncingMode, setSyncingMode] = useState<'idle' | 'push' | 'pull'>('idle');

  if (!isOpen) return null;

  const handleSyncPush = async () => {
    setSyncingMode('push');
    await syncWithGoogleSheets('push');
    setSyncingMode('idle');
  };

  const handleSyncPull = async () => {
    if (window.confirm('การดึงข้อมูลจาก Google Sheets จะเขียนทับข้อมูลในเครื่องปัจจุบัน ดำเนินการต่อหรือไม่?')) {
      setSyncingMode('pull');
      await syncWithGoogleSheets('pull');
      setSyncingMode('idle');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-emerald-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Google Login & Google Sheets</h3>
              <p className="text-xs text-slate-500">จัดเก็บและซิงค์ข้อมูลสต็อกสินค้าบน Google Cloud</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* User Status Card */}
          {user ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {user.picture ? (
                  <img src={user.picture} alt={user.name} className="w-11 h-11 rounded-full object-cover border border-slate-200" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-base">
                    {user.name.charAt(0)}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold text-slate-900 text-sm">{user.name}</p>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
              </div>

              <button
                onClick={logoutGoogle}
                className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-xs font-semibold text-slate-700 transition flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-blue-50 border border-blue-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto shadow-md">
                <LogIn className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">เข้าสู่ระบบด้วย Google Account</h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto mt-1 leading-relaxed">
                  ระบบจะสร้างไฟล์ Google Sheets ใน Google Drive ของคุณโดยอัตโนมัติ เพื่อบันทึกข้อมูลสต็อกสินค้า รายการจัดส่ง และประวัติความเคลื่อนไหวทั้งหมด
                </p>
              </div>

              <button
                id="btn-modal-google-login"
                onClick={loginWithGoogle}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V14.4h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.439-3.389-7.439-7.574s3.344-7.574 7.439-7.574c2.33 0 3.891.989 4.785 1.849l3.254-3.138C18.189 1.186 15.479 0 12.24 0c-6.635 0-12 5.365-12 12s5.365 12 12 12c6.926 0 11.52-4.869 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z" />
                </svg>
                <span>เข้าสู่ระบบด้วย Google</span>
              </button>
            </div>
          )}

          {/* Sync Status & Spreadsheet Info */}
          {user && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                ข้อมูลไฟล์ Google Sheets ในไดรฟ์
              </h4>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        📦 ระบบจัดการสต็อกสินค้า (Inventory App)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        สถานะ: {syncInfo.status === 'syncing' ? 'กำลังซิงค์...' : 'เชื่อมต่อพร้อมใช้งาน'}
                        {syncInfo.lastSyncedAt && ` • อัปเดตล่าสุด: ${syncInfo.lastSyncedAt}`}
                      </p>
                    </div>
                  </div>
                </div>

                {syncInfo.spreadsheetUrl && (
                  <a
                    href={syncInfo.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-xs"
                  >
                    <FolderOpen className="w-4 h-4" />
                    <span>เปิดดูและแก้ไขใน Google Sheets</span>
                    <ExternalLink className="w-3.5 h-3.5 ml-1" />
                  </a>
                )}
              </div>

              {/* Sync Actions */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={handleSyncPush}
                  disabled={syncingMode !== 'idle'}
                  className="py-2 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition"
                >
                  <UploadCloud className={`w-4 h-4 text-blue-600 ${syncingMode === 'push' ? 'animate-bounce' : ''}`} />
                  <span>บันทึกขึ้นชีต (Push)</span>
                </button>

                <button
                  onClick={handleSyncPull}
                  disabled={syncingMode !== 'idle'}
                  className="py-2 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition"
                >
                  <DownloadCloud className={`w-4 h-4 text-emerald-600 ${syncingMode === 'pull' ? 'animate-bounce' : ''}`} />
                  <span>ดึงข้อมูลจากชีต (Pull)</span>
                </button>
              </div>
            </div>
          )}

          {/* Security note */}
          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200/80 flex items-start gap-2.5 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              ข้อมูลสต็อกสินค้าถูกเก็บรักษาอย่างปลอดภัยใน Google Drive ของท่าน และมีการแคชในบราวเซอร์เพื่อความรวดเร็วในการใช้งาน
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
