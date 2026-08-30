import React, { useState, useEffect } from 'react';
import { X, DollarSign, Tag, Calendar, FileText, User, Megaphone, Sparkles } from 'lucide-react';
import { Expense, ExpenseCategory, AdPlatform } from '../../types';
import { useInventory } from '../../context/InventoryContext';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenseToEdit?: Expense | null;
  defaultCategory?: ExpenseCategory;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  expenseToEdit,
  defaultCategory = 'marketing',
}) => {
  const { addExpense, updateExpense, user } = useInventory();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(defaultCategory);
  const [adPlatform, setAdPlatform] = useState<AdPlatform>('tiktok');
  const [adCampaign, setAdCampaign] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [recordedBy, setRecordedBy] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (expenseToEdit) {
      setTitle(expenseToEdit.title);
      setCategory(expenseToEdit.category);
      setAdPlatform(expenseToEdit.adPlatform || 'tiktok');
      setAdCampaign(expenseToEdit.adCampaign || '');
      setAmount(expenseToEdit.amount.toString());
      setDate(expenseToEdit.date);
      setNotes(expenseToEdit.notes || '');
      setRecordedBy(expenseToEdit.recordedBy);
    } else {
      setTitle('');
      setCategory(defaultCategory);
      setAdPlatform('tiktok');
      setAdCampaign('');
      setAmount('');
      setDate(new Date().toISOString().split('T')[0]);
      setNotes('');
      setRecordedBy(user?.name || 'ผู้ดูแลระบบ');
    }
    setError(null);
  }, [expenseToEdit, isOpen, user, defaultCategory]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setError('กรุณาระบุชื่อรายการค่าใช้จ่าย / แคมเปญยิงแอด');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('กรุณาระบุจำนวนเงินที่ถูกต้อง (มากกว่า 0)');
      return;
    }

    if (!date) {
      setError('กรุณาระบุวันที่');
      return;
    }

    const expensePayload = {
      title: title.trim(),
      category,
      adPlatform: category === 'marketing' ? adPlatform : undefined,
      adCampaign: category === 'marketing' ? adCampaign.trim() || undefined : undefined,
      amount: numAmount,
      date,
      notes: notes.trim(),
      recordedBy: recordedBy.trim() || user?.name || 'ผู้ดูแลระบบ',
    };

    if (expenseToEdit) {
      updateExpense(expenseToEdit.id, expensePayload);
    } else {
      addExpense(expensePayload);
    }

    onClose();
  };

  const categories: { id: ExpenseCategory; label: string; icon: string }[] = [
    { id: 'marketing', label: '📢 ค่ายิงแอด / การตลาด (Ads & Marketing)', icon: '📢' },
    { id: 'shipping', label: '🚚 ค่าขนส่งสินค้า (Shipping)', icon: '🚚' },
    { id: 'packaging', label: '📦 ค่ากล่อง & บรรจุภัณฑ์ (Packaging)', icon: '📦' },
    { id: 'operational', label: '🏢 ค่าบริหารจัดการ / สถานที่ (Operational)', icon: '🏢' },
    { id: 'other', label: '🏷️ ค่าใช้จ่ายอื่นๆ (Other)', icon: '🏷️' },
  ];

  const adPlatforms: { id: AdPlatform; label: string; bg: string }[] = [
    { id: 'tiktok', label: '🎵 TikTok Ads', bg: 'bg-black text-white' },
    { id: 'facebook', label: '📘 Facebook / Meta Ads', bg: 'bg-blue-600 text-white' },
    { id: 'line', label: '🟢 LINE Ads / OA', bg: 'bg-emerald-600 text-white' },
    { id: 'google', label: '🔍 Google Ads / YouTube', bg: 'bg-amber-600 text-white' },
    { id: 'shopee', label: '🟠 Shopee Ads', bg: 'bg-orange-600 text-white' },
    { id: 'lazada', label: '🔵 Lazada Ads', bg: 'bg-indigo-600 text-white' },
    { id: 'other', label: '🌐 ช่องทางอื่นๆ', bg: 'bg-slate-700 text-white' },
  ];

  const handleQuickAdFill = (platform: AdPlatform, labelText: string) => {
    setCategory('marketing');
    setAdPlatform(platform);
    setTitle(labelText);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
              category === 'marketing' ? 'bg-purple-100 text-purple-600' : 'bg-rose-100 text-rose-600'
            }`}>
              {category === 'marketing' ? <Megaphone className="w-5 h-5" /> : <DollarSign className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {expenseToEdit ? 'แก้ไขรายการค่าใช้จ่าย' : category === 'marketing' ? 'บันทึกค่ายิงแอด / การตลาด' : 'บันทึกค่าใช้จ่ายใหม่'}
              </h2>
              <p className="text-xs text-slate-500">
                {category === 'marketing' ? 'คำนวณ ROAS และต้นทุนต่อออเดอร์ (CPA) ใน P&L' : 'ระบบคำนวณกำไร-ขาดทุนสุทธิ (P&L)'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl border border-rose-200">
              {error}
            </div>
          )}

          {/* Quick Ad Preset Buttons */}
          <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-100 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-purple-900">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-purple-600" />
                <span>เทมเพลตด่วนค่ายิงแอด (1-Click Fill)</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickAdFill('tiktok', 'ค่ายิงแอด TikTok Ads')}
                className="px-2.5 py-1 rounded-lg bg-white border border-purple-200 text-slate-700 hover:bg-purple-100 text-[11px] font-medium transition"
              >
                🎵 TikTok Ads
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdFill('facebook', 'ค่ายิงแอด Facebook / Reels Ads')}
                className="px-2.5 py-1 rounded-lg bg-white border border-purple-200 text-slate-700 hover:bg-purple-100 text-[11px] font-medium transition"
              >
                📘 Facebook Ads
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdFill('line', 'ค่าบรอดแคสต์ LINE OA / Ads')}
                className="px-2.5 py-1 rounded-lg bg-white border border-purple-200 text-slate-700 hover:bg-purple-100 text-[11px] font-medium transition"
              >
                🟢 LINE Ads
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdFill('google', 'ค่ายิงแอด Google / YouTube Ads')}
                className="px-2.5 py-1 rounded-lg bg-white border border-purple-200 text-slate-700 hover:bg-purple-100 text-[11px] font-medium transition"
              >
                🔍 Google Ads
              </button>
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span>หมวดหมู่ค่าใช้จ่าย</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-purple-500 text-xs outline-none bg-slate-50/50 font-semibold text-slate-800"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Special Marketing / Ad Platform Selector when category is marketing */}
          {category === 'marketing' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  เลือกช่องทางยิงแอด (Ad Platform) <span className="text-purple-600">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {adPlatforms.map((p) => {
                    const isSelected = adPlatform === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setAdPlatform(p.id)}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border transition ${
                          isSelected
                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  ชื่อแคมเปญ / ชุดโฆษณา (Campaign / Ad Set Name)
                </label>
                <input
                  type="text"
                  value={adCampaign}
                  onChange={(e) => setAdCampaign(e.target.value)}
                  placeholder="เช่น TikTok_Conversion_Aug, FB_Detox_Reels"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs outline-none bg-white font-mono"
                />
              </div>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ชื่อรายการค่าใช้จ่าย / บันทึก <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น ค่ายิงแอด TikTok ประจำวัน, ค่ากล่องพัสดุ 100 ใบ, ค่าส่ง Flash Express"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-xs outline-none bg-slate-50/50 font-medium"
            />
          </div>

          {/* Amount & Date in 2 columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                <span>จำนวนเงิน (บาท) <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-xs font-black text-rose-600 outline-none bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>วันที่จ่าย <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-rose-500 text-xs outline-none bg-slate-50/50 font-medium"
              />
            </div>
          </div>

          {/* Recorded By */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>ผู้บันทึก</span>
            </label>
            <input
              type="text"
              value={recordedBy}
              onChange={(e) => setRecordedBy(e.target.value)}
              placeholder="ผู้ดูแลระบบ / ฝ่ายการตลาด"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-rose-500 text-xs outline-none bg-slate-50/50"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>หมายเหตุเพิ่มเติม (ถ้ามี)</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ระบุรายละเอียดเพิ่มเติม เช่น กลุ่มเป้าหมาย, ยอดคลิก, ผลตอบรับ หรือเลขที่ใบเสร็จ"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-rose-500 text-xs outline-none bg-slate-50/50 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-500/20 transition flex items-center gap-1.5"
            >
              <DollarSign className="w-4 h-4" />
              <span>{expenseToEdit ? 'บันทึกการแก้ไข' : 'บันทึกค่าใช้จ่าย'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
