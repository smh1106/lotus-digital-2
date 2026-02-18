"use client";

import React, { useState, useEffect } from 'react';
import { Calendar, ChevronRight } from 'lucide-react';

// --- COMPONENT: Hybrid Indian Date Input (Writer + Picker) ---
const DateInput = ({ label, value, onChange }: { label: string, value: string, onChange: (val: string) => void }) => {
  
  // Logic: DD/MM/YYYY <-> YYYY-MM-DD
  const toNative = (val: string) => {
    if (val.length !== 10) return "";
    const [d, m, y] = val.split('/');
    return `${y}-${m}-${d}`;
  };

  const fromNative = (val: string) => {
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  };

  const handleType = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 8);
    let fmt = raw;
    if (raw.length > 4) fmt = `${raw.slice(0, 2)}/${raw.slice(2, 4)}/${raw.slice(4)}`;
    else if (raw.length > 2) fmt = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    onChange(fmt);
  };

  return (
    <div className="group w-full">
      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block group-focus-within:text-blue-600 transition-colors">
        {label}
      </label>
      <div className="relative flex items-center border-b-2 border-gray-200 group-focus-within:border-blue-600 transition-colors pb-1">
        {/* Writer */}
        <input 
          type="text" 
          value={value}
          onChange={handleType}
          placeholder="DD/MM/YYYY"
          maxLength={10}
          className="w-full text-lg font-semibold text-gray-900 outline-none bg-transparent placeholder-gray-300"
        />
        
        {/* Picker Trigger */}
        <div className="relative w-6 h-6 flex items-center justify-center text-gray-400 group-focus-within:text-blue-600">
          <Calendar className="w-5 h-5 absolute pointer-events-none" /> 
          <input 
            type="date" 
            value={toNative(value)}
            onChange={(e) => onChange(fromNative(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
            tabIndex={-1} 
          />
        </div>
      </div>
    </div>
  );
};

// --- DATA ---
const COMPANIES = [
  { id: 1, name: "Alpha Traders PVT LTD", gstin: "24AAAAA0000A1Z5" },
  { id: 2, name: "Bharat Electronics", gstin: "24BBBBB1111B1Z2" },
  { id: 3, name: "Global Tax Solutions", gstin: "24CCCCC2222C1Z3" },
];

// --- MAIN PAGE ---
export default function Home() {
  const [search, setSearch] = useState('');
  const [company, setCompany] = useState<{id: number, name: string} | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [module, setModule] = useState('');

  // Set Today
  useEffect(() => {
    const today = new Date();
    const d = String(today.getDate()).padStart(2, '0');
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const y = today.getFullYear();
    const dateStr = `${d}/${m}/${y}`;
    setStartDate(dateStr);
    setEndDate(dateStr);
  }, []);

  const handleStartChange = (val: string) => {
    setStartDate(val);
    setEndDate(val); // Sync
  };

  const filtered = COMPANIES.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.gstin.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-white font-sans text-gray-900 selection:bg-blue-100">
      
      {/* LEFT: Branding */}
      <div className="hidden lg:flex w-1/3 bg-slate-50 border-r border-slate-200 flex-col justify-center px-12">
        <div className="max-w-md">
          <h1 className="text-4xl font-black text-blue-600 tracking-tighter mb-2">LOTUS</h1>
          <p className="text-xs font-bold text-gray-400 tracking-[0.3em] uppercase mb-8">Digital Extension v1.0</p>
          <div className="border-l-4 border-blue-500 pl-4 py-1">
            <p className="text-lg text-gray-600 italic leading-relaxed">
              "Precision is the soul of accountancy. Speed is its heartbeat."
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT: Launcher */}
      <main className="w-full lg:w-2/3 flex flex-col justify-center items-center p-8">
        <div className="w-full max-w-lg space-y-10">
          
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">Session Launcher</h2>
            <div className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full uppercase tracking-wider">
              System Online
            </div>
          </div>

          {/* 1. Company */}
          <div className="relative group">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block group-focus-within:text-blue-600 transition-colors">
              Select Company / GSTIN
            </label>
            <input 
              type="text" 
              autoFocus
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCompany(null); }}
              placeholder="Search..."
              className="w-full text-2xl font-semibold border-b-2 border-gray-200 focus:border-blue-600 outline-none pb-2 transition-colors placeholder:text-gray-200"
            />
            {search && !company && filtered.length > 0 && (
              <div className="absolute z-10 w-full bg-white border border-gray-200 shadow-xl rounded-lg mt-2 overflow-hidden">
                {filtered.map(c => (
                  <button 
                    key={c.id}
                    onClick={() => { setCompany(c); setSearch(c.name); }}
                    className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b last:border-0 border-gray-50 flex justify-between items-center group/item"
                  >
                    <div>
                      <div className="font-bold text-gray-800 group-hover/item:text-blue-700">{c.name}</div>
                      <div className="text-xs text-gray-400 font-mono">{c.gstin}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover/item:text-blue-500" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. Dates */}
          <div className="grid grid-cols-2 gap-8">
            <DateInput label="From Date" value={startDate} onChange={handleStartChange} />
            <DateInput label="To Date" value={endDate} onChange={setEndDate} />
          </div>

          {/* 3. Module */}
          <div>
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4 block text-center">
              Select Work Mode
            </label>
            <div className="flex gap-4">
              {['sales', 'expense', 'bank'].map((m) => (
                <button 
                  key={m}
                  onClick={() => setModule(m)}
                  className={`flex-1 py-4 font-bold uppercase text-sm tracking-widest border-2 rounded-xl transition-all duration-200 ${
                    module === m 
                    ? 'border-blue-600 bg-blue-600 text-white shadow-lg transform -translate-y-1' 
                    : 'border-gray-100 text-gray-400 hover:border-blue-300 hover:text-blue-500 bg-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Launch Button */}
          <button 
            disabled={!company || !module || startDate.length < 10}
            className={`w-full py-5 text-lg font-black rounded-xl uppercase tracking-widest transition-all duration-200 ${
              company && module && startDate.length === 10
              ? 'bg-gray-900 text-white shadow-xl hover:bg-black hover:scale-[1.02] cursor-pointer'
              : 'bg-gray-100 text-gray-300 cursor-not-allowed'
            }`}
          >
            Enter {module || 'Session'}
          </button>

        </div>
      </main>
    </div>
  );
}
