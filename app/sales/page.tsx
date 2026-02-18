"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowLeft, Search, Filter, Download, CheckSquare, Square, RefreshCw, UploadCloud } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

// --- MOCK DATA ---
const INITIAL_BILLS = [
  { id: 101, date: "01/04/2025", party: "Alpha Traders PVT LTD", amount: "12,500.00", status: "Draft" },
  { id: 102, date: "02/04/2025", party: "Bharat Electronics", amount: "45,200.00", status: "Review" },
  { id: 103, date: "03/04/2025", party: "Global Tax Solutions", amount: "8,900.00", status: "Synced" },
  { id: 104, date: "05/04/2025", party: "Delta Force", amount: "1,200.00", status: "Draft" },
  { id: 105, date: "07/04/2025", party: "Echo Logistics", amount: "33,000.00", status: "Review" },
  { id: 106, date: "08/04/2025", party: "Zeta Corp", amount: "5,100.00", status: "Draft" },
  { id: 107, date: "09/04/2025", party: "Omega Services", amount: "19,250.00", status: "Synced" },
  { id: 108, date: "10/04/2025", party: "Prime Vendors", amount: "2,400.00", status: "Review" },
  { id: 109, date: "12/04/2025", party: "Maximus Retail", amount: "88,000.00", status: "Draft" },
  { id: 110, date: "15/04/2025", party: "Fortuna Group", amount: "15,600.00", status: "Draft" },
];

export default function SalesDashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  // --- FILTER LOGIC ---
  const filteredBills = useMemo(() => {
    if (!searchQuery) return INITIAL_BILLS;
    const lower = searchQuery.toLowerCase();
    return INITIAL_BILLS.filter(b => 
      b.party.toLowerCase().includes(lower) || 
      b.amount.includes(lower) || 
      String(b.id).includes(lower)
    );
  }, [searchQuery]);

  // --- SYNC LOGIC ---
  const handleSyncPull = async () => {
      setIsSyncing(true);
      try {
          // Pull from 2020 to get everything for now (or use last stored timestamp)
          const lastSync = localStorage.getItem("last_sync_time") || "2020-01-01T00:00:00";
          const response = await fetch(`http://localhost:8000/sync/pull?last_sync=${lastSync}`);
          if (!response.ok) throw new Error("Sync Pull Failed");
          
          const data = await response.json();
          toast.success(`Pulled ${data.saleinv?.length || 0} invoices`);
          
          // In a real app, you would merge 'data.saleinv' into your local React state or IndexDB here.
          localStorage.setItem("last_sync_time", new Date().toISOString());
      } catch (e) {
          toast.error("Sync Failed: Check connection");
      } finally {
          setIsSyncing(false);
      }
  };

  const handleSyncPush = async () => {
      if (selectedIds.size === 0) {
          toast.error("Select invoices to push");
          return;
      }
      setIsSyncing(true);
      try {
          // In a real app, fetch the full JSONs for selected IDs from your local DB.
          // Here we mock the payload structure to test the endpoint.
          const mockPayload = {
              saleinv: [] // You would populate this with the real Saral JSONs of selected invoices
          };
          
          const response = await fetch(`http://localhost:8000/sync/push`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(mockPayload)
          });
          
          if (!response.ok) throw new Error("Sync Push Failed");
          const res = await response.json();
          toast.success(res.message);
      } catch (e) {
          toast.error("Push Failed");
      } finally {
          setIsSyncing(false);
      }
  };

  // --- SELECTION LOGIC ---
  const toggleSelection = (id: number) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const toggleAll = () => {
    if (selectedIds.size === filteredBills.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filteredBills.map(b => b.id)));
  };

  // --- SHORTCUT ENGINE ---
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // 1. Navigation (Arrow Keys)
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < filteredBills.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : prev));
    }

    // 2. Selection (Spacebar)
    if (e.code === 'Space' && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      const currentBill = filteredBills[selectedIndex];
      if (currentBill) toggleSelection(currentBill.id);
    }

    // 3. Actions
    if (e.target instanceof HTMLInputElement) return;
    switch (e.key.toLowerCase()) {
      case 'a': console.log("Add"); break;
      case 'u': console.log("Upload"); break;
      case 'p': handleSyncPush(); break; // P for Push
      case 'delete': console.log("Delete"); break;
    }
  }, [filteredBills, selectedIndex, selectedIds]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="h-screen bg-white flex flex-col font-sans text-gray-900 overflow-hidden">
      
      {/* --- 1. TOP BAR: Search & Tools --- */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shrink-0">
        {/* Left: Search & Back */}
        <div className="flex items-center gap-4 flex-1">
          <Link href="/" className="p-1.5 hover:bg-gray-100 rounded text-gray-500 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          
          <div className="relative group w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-blue-600" />
            <input 
              type="text" 
              placeholder="Search Invoice, Party, Amount..." 
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setSelectedIndex(0); }}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 pl-10 pr-4 text-sm font-semibold outline-none focus:border-blue-500 focus:bg-white transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-all group">
            <Filter className="w-4 h-4 text-gray-500 group-hover:text-gray-900" />
            <span className="text-xs font-bold text-gray-600 group-hover:text-gray-900 uppercase tracking-wide">Filter</span>
          </button>
          <button className="flex items-center gap-2 px-3 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-all shadow-sm active:scale-95">
            <Download className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wide">Export</span>
          </button>
        </div>
      </header>

      {/* --- 2. DENSE DATA GRID --- */}
      <main className="flex-1 overflow-y-auto bg-white">
        {/* Sticky Header */}
        <div className="sticky top-0 bg-gray-50 border-b border-gray-200 grid grid-cols-12 px-4 py-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest z-10 shadow-sm">
          <div className="col-span-1 flex items-center justify-center">
             <button onClick={toggleAll} className="hover:text-blue-600 transition-colors">
               {selectedIds.size > 0 && selectedIds.size === filteredBills.length ? <CheckSquare className="w-4 h-4 text-blue-600" /> : <Square className="w-4 h-4" />}
             </button>
          </div>
          <div className="col-span-1">#ID</div>
          <div className="col-span-2">Date</div>
          <div className="col-span-4">Party Name</div>
          <div className="col-span-2 text-right">Amount</div>
          <div className="col-span-2 text-center">Status</div>
        </div>

        {/* List Items */}
        <div className="divide-y divide-gray-100">
          {filteredBills.map((bill, index) => {
            const isActive = index === selectedIndex;
            const isChecked = selectedIds.has(bill.id);
            
            return (
              <div 
                key={bill.id}
                onClick={() => setSelectedIndex(index)}
                className={`grid grid-cols-12 px-4 py-2.5 items-center cursor-pointer text-sm transition-colors group ${
                  isActive 
                  ? 'bg-blue-600 text-white' 
                  : isChecked ? 'bg-blue-50 text-gray-900' : 'hover:bg-gray-50 text-gray-700'
                }`}
              >
                {/* Checkbox Column */}
                <div className="col-span-1 flex items-center justify-center" onClick={(e) => { e.stopPropagation(); toggleSelection(bill.id); }}>
                  {isChecked ? (
                    <CheckSquare className={`w-4 h-4 ${isActive ? 'text-white' : 'text-blue-600'}`} />
                  ) : (
                    <Square className={`w-4 h-4 ${isActive ? 'text-blue-300' : 'text-gray-300 group-hover:text-gray-400'}`} />
                  )}
                </div>

                <div className={`col-span-1 font-mono text-xs ${isActive ? 'text-blue-100' : 'text-gray-400'}`}>
                  {bill.id}
                </div>
                <div className="col-span-2 font-medium">{bill.date}</div>
                <div className="col-span-4 font-bold truncate pr-4">{bill.party}</div>
                <div className="col-span-2 text-right font-mono font-medium tracking-tight">
                  {bill.amount}
                </div>
                <div className="col-span-2 flex justify-center">
                  <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                    isActive 
                    ? 'bg-white/20 border-white/20 text-white' 
                    : bill.status === 'Synced' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-gray-100 text-gray-500 border-gray-200'
                  }`}>
                    {bill.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* --- 3. RESTORED FOOTER --- */}
      <footer className="bg-gray-50 border-t border-gray-200 px-6 py-2 shrink-0">
        <div className="flex justify-between items-center text-xs font-bold text-gray-600 uppercase tracking-wide">
          
          <div className="flex gap-6">
            <span className="flex items-center gap-1.5 group cursor-pointer hover:text-blue-600">
              <span className="bg-white border border-gray-300 rounded px-1 min-w-[20px] text-center shadow-sm group-hover:border-blue-400">A</span> Add
            </span>
            <span className="flex items-center gap-1.5 group cursor-pointer hover:text-blue-600">
              <span className="bg-white border border-gray-300 rounded px-1 min-w-[20px] text-center shadow-sm group-hover:border-blue-400">U</span> Upload
            </span>
            
            {/* Divider */}
            <span className="w-px h-4 bg-gray-300 mx-1"></span>

            {/* SYNC ACTIONS */}
            <span onClick={handleSyncPush} className={`flex items-center gap-1.5 group cursor-pointer hover:text-green-600 ${isSyncing ? 'opacity-50 pointer-events-none' : ''}`}>
              <span className="bg-white border border-gray-300 rounded px-1 min-w-[20px] text-center shadow-sm group-hover:border-green-400">P</span> 
              <span className="flex items-center gap-1">Push <UploadCloud className="w-3 h-3" /></span>
            </span>

            <span onClick={handleSyncPull} className={`flex items-center gap-1.5 group cursor-pointer hover:text-blue-600 ${isSyncing ? 'opacity-50 pointer-events-none' : ''}`}>
              <span className="bg-white border border-gray-300 rounded px-1 min-w-[20px] text-center shadow-sm group-hover:border-blue-400">L</span> 
              <span className="flex items-center gap-1">Pull <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} /></span>
            </span>

            {/* RESTORED: Save */}
            <span className="flex items-center gap-1.5 group cursor-pointer hover:text-blue-600">
              <span className="bg-white border border-gray-300 rounded px-1 min-w-[20px] text-center shadow-sm group-hover:border-blue-400">S</span> Save
            </span>
            
            {/* Divider */}
            <span className="w-px h-4 bg-gray-300 mx-1"></span>

            <span className="flex items-center gap-1.5 group cursor-pointer hover:text-red-600">
              <span className="bg-white border border-gray-300 rounded px-1 min-w-[20px] text-center shadow-sm group-hover:border-red-400">Del</span> Delete
            </span>
          </div>

          <div className="text-[10px] text-gray-400 font-medium flex items-center gap-2">
            <span>Space: Select</span>
            <span className="w-px h-3 bg-gray-300"></span>
            <span>Nav:</span>
            <kbd className="font-sans border border-gray-300 rounded px-1 mx-0.5 bg-white">↑</kbd>
            <kbd className="font-sans border border-gray-300 rounded px-1 mx-0.5 bg-white">↓</kbd>
          </div>
        </div>
      </footer>
    </div>
  );
}