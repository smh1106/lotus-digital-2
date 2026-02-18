"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  GhostDateInput,
  GhostInput,
  GhostSearch,
  GhostSelect,
} from "./ghost";
import { SearchDropdown } from "./search-dropdown";
import { useAltSaveSubmit } from "../_hooks/use-alt-save-submit";
import { GST_STATE_OPTIONS, GST_STATE_MAP } from '../_utils/constants';

const ModalRow = ({ label, children, className = "" }: any) => (
  <div className={`flex items-center gap-2 group ${className}`}>
    <div className="w-20 shrink-0 text-right font-bold text-blue-600 uppercase text-[9px] leading-none group-focus-within:text-blue-800 transition-colors">
      {label}
    </div>
    <div className="flex-1 relative">{children}</div>
  </div>
);

export const LedgerModal = ({
  isOpen,
  onClose,
  onSuccess,
  isCompact,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  isCompact: boolean;
}) => {
  const firstInputRef = useRef<HTMLInputElement>(null);
  const [gst, setGst] = useState("");
  const [gstError, setGstError] = useState<string | undefined>(undefined);
  const [pan, setPan] = useState("");
  const [gstState, setGstState] = useState("");
  const { handleFormKeyDown, markAllowSubmit, canSubmit } = useAltSaveSubmit();

  useEffect(() => {
    if (isOpen)
      setTimeout(() => {
        if (firstInputRef.current) firstInputRef.current.focus();
      }, 50);
  }, [isOpen]);

  const handleGstChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase();
    setGst(val);
    if (gstError) setGstError(undefined); // Clear error on type if needed, but focus handles it too

    // Auto PAN (Chars 3-12 -> index 2 to 12)
    if (val.length >= 12) {
      setPan(val.substring(2, 12));
    }
    
    // Auto State (First 2 digits)
    if (val.length >= 2) {
       const code = val.substring(0, 2);
       if (GST_STATE_MAP[code]) {
         setGstState(GST_STATE_MAP[code]);
       }
    }
  };

  const handleGstBlur = () => {
    if (gst.length > 0 && gst.length !== 15) {
        setGstError("GST Must Be 15 Chars");
    }
  };

  const handleFetchGst = () => {
    toast.info("Fetch GST Feature Coming Soon!");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canSubmit()) return;
    const formData = new FormData(e.target as HTMLFormElement);
    const data = Object.fromEntries(formData.entries());
    try {
      await fetch("http://localhost:8000/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "party", name: data.name || "New Party", data }),
      });
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error("Error Saving Party");
    }
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        id="modal-container"
        className="bg-white rounded-lg shadow-2xl w-full max-w-4xl border border-gray-200 flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-black text-gray-900 tracking-tight">
            CREATE PARTY LEDGER
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-500 transition-colors nav-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSave} onKeyDown={handleFormKeyDown} className="flex-1 flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto">
            <div className="mb-6">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 border-b border-gray-100 pb-1">
                Tax & Identity
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="col-span-1 relative">
                  <ModalRow label="GST No.">
                    <div className="flex items-center gap-1">
                      <GhostInput
                        name="gst_no"
                        ref={firstInputRef}
                        value={gst}
                        onChange={handleGstChange}
                        onBlur={handleGstBlur}
                        error={gstError}
                        placeholder="24AAAAA0000A1Z5"
                        mono
                        isCompact={isCompact}
                        className="flex-1"
                      />
                      <button 
                        type="button" 
                        onClick={handleFetchGst}
                        className="bg-blue-50 text-blue-600 border border-blue-100 rounded px-1.5 py-0.5 hover:bg-blue-100 flex items-center justify-center"
                        title="Fetch GST Details"
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                    </div>
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Name">
                    <GhostInput
                      name="name"
                      placeholder="Enter Party Name"
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Legal Name">
                    <GhostInput
                      name="legal_name"
                      placeholder="As per GST"
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Dealer Type">
                    <GhostSelect
                      name="dealer_type"
                      options={["Regular", "Composition", "Unregistered"]}
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Under Group">
                    <GhostSelect
                      name="under_group"
                      options={["Sundry Debtors", "Sundry Creditors"]}
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Party Group">
                    <GhostSelect
                      name="party_group"
                      options={["Wholesaler", "Retailer", "Govt"]}
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="PAN">
                    <GhostInput
                      name="pan"
                      value={pan}
                      onChange={(e: any) => setPan(e.target.value)}
                      placeholder="ABCDE1234F"
                      mono
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="TAN">
                    <GhostInput name="tan" placeholder="-" mono isCompact={isCompact} />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="MSME No.">
                    <GhostInput name="msme" placeholder="-" mono isCompact={isCompact} />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="GST State">
                    <GhostSelect
                      name="gst_state"
                      value={gstState}
                      onChange={(e: any) => setGstState(e.target.value)}
                      options={GST_STATE_OPTIONS}
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
              </div>
            </div>
            <div className="mb-6">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 border-b border-gray-100 pb-1">
                Address & Contact
              </h3>
              <div className="grid grid-cols-4 gap-x-6 gap-y-4">
                <div className="col-span-2">
                  <ModalRow label="Address 1">
                    <GhostInput
                      name="addr1"
                      placeholder="Building, Street..."
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-2">
                  <ModalRow label="Address 2">
                    <GhostInput
                      name="addr2"
                      placeholder="Area, Landmark..."
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="City">
                    <GhostInput name="city" placeholder="City Name" isCompact={isCompact} />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="PIN Code">
                    <GhostInput name="pin" placeholder="000000" mono isCompact={isCompact} />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Contact">
                    <GhostInput
                      name="contact_person"
                      placeholder="Person Name"
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Email">
                    <GhostInput
                      name="email"
                      placeholder="name@company.com"
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Mobile 1">
                    <GhostInput
                      name="mobile1"
                      placeholder="+91..."
                      mono
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Mobile 2">
                    <GhostInput
                      name="mobile2"
                      placeholder="+91..."
                      mono
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 border-b border-gray-100 pb-1">
                Banking & Terms
              </h3>
              <div className="grid grid-cols-4 gap-x-6 gap-y-4">
                <div className="col-span-1">
                  <ModalRow label="Bank A/C">
                    <GhostInput name="bank_ac" placeholder="-" mono isCompact={isCompact} />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="IFSC">
                    <GhostInput name="ifsc" placeholder="-" mono isCompact={isCompact} />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Bank Name">
                    <GhostInput name="bank_name" placeholder="-" isCompact={isCompact} />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Branch">
                    <GhostInput name="branch" placeholder="-" isCompact={isCompact} />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Credit Days">
                    <GhostInput name="credit_days" placeholder="30" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
                <div className="col-span-1">
                  <ModalRow label="Op. Bal">
                    <GhostInput name="op_bal" placeholder="0.00" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
              </div>
            </div>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-lg shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-white hover:text-gray-900 border border-transparent hover:border-gray-200 rounded transition-all nav-btn"
            >
              CANCEL (Esc)
            </button>
            <button
              type="submit"
              onClick={markAllowSubmit}
              className="px-6 py-2 bg-black text-white text-xs font-bold rounded shadow-lg hover:bg-gray-800 transition-all nav-btn"
            >
              SAVE LEDGER (Alt+S)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ItemModal = ({
  isOpen,
  onClose,
  onAdd,
  onOpenItemMaster,
  isCompact,
  itemOptions = [],
  gstType = "Local (CGST+SGST)", // Default to Local if not provided
  mode = "add",
  initialData,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAdd?: (data: any) => void;
  onOpenItemMaster?: () => void;
  isCompact: boolean;
  itemOptions: any[];
  gstType?: string;
  mode?: "add" | "edit";
  initialData?: {
    itemName?: string;
    salesLedger?: string;
    qty?: string;
    rate?: string;
    rateType?: string;
    baseAmt?: string;
    gstRate?: string;
    dis1Per?: string;
    dis1Amt?: string;
    dis1Mode?: "per" | "amt" | null;
    dis2Per?: string;
    dis2Amt?: string;
    dis2Mode?: "per" | "amt" | null;
    add1Per?: string;
    add1Amt?: string;
    add1Mode?: "per" | "amt" | null;
    add2Per?: string;
    add2Amt?: string;
    add2Mode?: "per" | "amt" | null;
    taxableAmt?: string;
    cgstRate?: string;
    sgstRate?: string;
    igstRate?: string;
    cgstAmt?: string;
    sgstAmt?: string;
    igstAmt?: string;
    description?: string;
  };
}) => {
  const firstInputRef = useRef<HTMLInputElement>(null);
  const [itemName, setItemName] = useState("");
  const [salesLedger, setSalesLedger] = useState("");
  const [gstRate, setGstRate] = useState("");
  const { handleFormKeyDown, markAllowSubmit, canSubmit } = useAltSaveSubmit();
  
  // Item Core States
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState("");
  const [rateType, setRateType] = useState("");
  const [baseAmt, setBaseAmt] = useState("");
  const [description, setDescription] = useState("");

  // Discount / Additions
  const [dis1Per, setDis1Per] = useState("");
  const [dis1Amt, setDis1Amt] = useState("");
  const [dis1Mode, setDis1Mode] = useState<"per" | "amt" | null>(null);
  const [dis2Per, setDis2Per] = useState("");
  const [dis2Amt, setDis2Amt] = useState("");
  const [dis2Mode, setDis2Mode] = useState<"per" | "amt" | null>(null);
  const [add1Per, setAdd1Per] = useState("");
  const [add1Amt, setAdd1Amt] = useState("");
  const [add1Mode, setAdd1Mode] = useState<"per" | "amt" | null>(null);
  const [add2Per, setAdd2Per] = useState("");
  const [add2Amt, setAdd2Amt] = useState("");
  const [add2Mode, setAdd2Mode] = useState<"per" | "amt" | null>(null);

  // Tax Calc States
  const [taxableAmt, setTaxableAmt] = useState("");
  const [cgstRate, setCgstRate] = useState("");
  const [sgstRate, setSgstRate] = useState("");
  const [igstRate, setIgstRate] = useState("");
  const [cgstAmt, setCgstAmt] = useState("");
  const [sgstAmt, setSgstAmt] = useState("");
  const [igstAmt, setIgstAmt] = useState("");

  const resetForm = () => {
    setItemName("");
    setSalesLedger("");
    setQty("");
    setRate("");
    setRateType("");
    setBaseAmt("");
    setDescription("");
    setDis1Per("");
    setDis1Amt("");
    setDis1Mode(null);
    setDis2Per("");
    setDis2Amt("");
    setDis2Mode(null);
    setAdd1Per("");
    setAdd1Amt("");
    setAdd1Mode(null);
    setAdd2Per("");
    setAdd2Amt("");
    setAdd2Mode(null);
    setTaxableAmt("");
    setGstRate("");
    setCgstRate(""); setSgstRate(""); setIgstRate("");
    setCgstAmt(""); setSgstAmt(""); setIgstAmt("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const parseNumber = (value: string) => {
    const cleaned = String(value ?? "").replace(/[% ,]/g, "");
    const num = parseFloat(cleaned);
    return Number.isFinite(num) ? num : 0;
  };

  const formatMoney = (value: number) => {
    if (!Number.isFinite(value)) return "";
    return value.toFixed(2);
  };

  const formatPercent = (value: number) => {
    if (!Number.isFinite(value)) return "";
    return value.toFixed(2);
  };

  // --- Handlers for Circular Logic ---
  const handleQtyChange = (val: string) => {
    setQty(val);
  };

  const handleRateChange = (val: string) => {
    setRate(val);
  };

  const handleBaseAmtChange = (val: string) => {
    setBaseAmt(val);
  };

  const isBlank = (val: string) => String(val ?? "").trim() === "";

  const reconcileAmounts = (source?: "qty" | "rate" | "base") => {
    if (source) {
      const sourceVal =
        source === "qty" ? qty : source === "rate" ? rate : baseAmt;
      if (isBlank(sourceVal)) return;
    }

    if (isBlank(qty) && isBlank(rate) && isBlank(baseAmt)) return;

    const q = parseNumber(qty);
    const r = parseNumber(rate);
    const b = parseNumber(baseAmt);

    if (b === 0 && q > 0 && r > 0) {
      const nextBase = (q * r).toFixed(2);
      if (nextBase !== baseAmt) setBaseAmt(nextBase);
      return;
    }

    if (q === 0 && r > 0 && b > 0) {
      const nextQty = (b / r).toFixed(2);
      if (nextQty !== qty) setQty(nextQty);
      return;
    }

    if (r === 0 && q > 0 && b > 0) {
      const nextRate = (b / q).toFixed(2);
      if (nextRate !== rate) setRate(nextRate);
    }
  };

  const computeAmount = (
    base: number,
    per: string,
    amt: string,
    mode: "per" | "amt" | null
  ) => {
    const perNum = parseNumber(per);
    const amtNum = parseNumber(amt);
    if (mode === "per") {
      if (!per) return 0;
      return (base * perNum) / 100;
    }
    if (mode === "amt") {
      return amtNum;
    }
    if (amt) return amtNum;
    if (per) return (base * perNum) / 100;
    return 0;
  };

  // Recalculate taxable amount from base, discounts, and additions
  useEffect(() => {
    const base = parseNumber(baseAmt);

    const dis1Computed = computeAmount(base, dis1Per, dis1Amt, dis1Mode);
    const dis2Computed = computeAmount(base, dis2Per, dis2Amt, dis2Mode);
    const add1Computed = computeAmount(base, add1Per, add1Amt, add1Mode);
    const add2Computed = computeAmount(base, add2Per, add2Amt, add2Mode);

    const shouldAutoAmount = (mode: "per" | "amt" | null, per: string, amt: string) =>
      mode === "per" || (mode === null && per && !amt);

    const shouldAutoPercent = (mode: "per" | "amt" | null, per: string, amt: string) =>
      mode === "amt" || (mode === null && amt && !per);

    if (shouldAutoAmount(dis1Mode, dis1Per, dis1Amt)) {
      const next = dis1Per ? formatMoney(dis1Computed) : "";
      if (next !== dis1Amt) setDis1Amt(next);
    }
    if (shouldAutoPercent(dis1Mode, dis1Per, dis1Amt)) {
      const next = dis1Amt && base > 0 ? formatPercent((parseNumber(dis1Amt) / base) * 100) : "";
      if (next !== dis1Per) setDis1Per(next);
    }
    if (shouldAutoAmount(dis2Mode, dis2Per, dis2Amt)) {
      const next = dis2Per ? formatMoney(dis2Computed) : "";
      if (next !== dis2Amt) setDis2Amt(next);
    }
    if (shouldAutoPercent(dis2Mode, dis2Per, dis2Amt)) {
      const next = dis2Amt && base > 0 ? formatPercent((parseNumber(dis2Amt) / base) * 100) : "";
      if (next !== dis2Per) setDis2Per(next);
    }
    if (shouldAutoAmount(add1Mode, add1Per, add1Amt)) {
      const next = add1Per ? formatMoney(add1Computed) : "";
      if (next !== add1Amt) setAdd1Amt(next);
    }
    if (shouldAutoPercent(add1Mode, add1Per, add1Amt)) {
      const next = add1Amt && base > 0 ? formatPercent((parseNumber(add1Amt) / base) * 100) : "";
      if (next !== add1Per) setAdd1Per(next);
    }
    if (shouldAutoAmount(add2Mode, add2Per, add2Amt)) {
      const next = add2Per ? formatMoney(add2Computed) : "";
      if (next !== add2Amt) setAdd2Amt(next);
    }
    if (shouldAutoPercent(add2Mode, add2Per, add2Amt)) {
      const next = add2Amt && base > 0 ? formatPercent((parseNumber(add2Amt) / base) * 100) : "";
      if (next !== add2Per) setAdd2Per(next);
    }

    const hasAnyInput = [
      baseAmt,
      dis1Per,
      dis1Amt,
      dis2Per,
      dis2Amt,
      add1Per,
      add1Amt,
      add2Per,
      add2Amt,
    ].some((val) => val && String(val).trim() !== "");

    const taxable = base - dis1Computed - dis2Computed + add1Computed + add2Computed;
    const nextTaxable = hasAnyInput ? formatMoney(taxable) : "";
    if (nextTaxable !== taxableAmt) setTaxableAmt(nextTaxable);
  }, [
    baseAmt,
    dis1Per,
    dis1Amt,
    dis1Mode,
    dis2Per,
    dis2Amt,
    dis2Mode,
    add1Per,
    add1Amt,
    add1Mode,
    add2Per,
    add2Amt,
    add2Mode,
    taxableAmt,
  ]);

  // Recalculate Taxes
  useEffect(() => {
    const rate = parseFloat(gstRate) || 0;
    const base = parseFloat(taxableAmt) || 0;
    
    let cRate = 0, sRate = 0, iRate = 0;
    let cAmt = 0, sAmt = 0, iAmt = 0;

    if (gstType.startsWith("Local") || gstType.includes("CGST")) {
        cRate = rate / 2;
        sRate = rate / 2;
        cAmt = base * (cRate / 100);
        sAmt = base * (sRate / 100);
    } else {
        iRate = rate;
        iAmt = base * (iRate / 100);
    }

    setCgstRate(cRate > 0 ? cRate.toString() : "");
    setSgstRate(sRate > 0 ? sRate.toString() : "");
    setIgstRate(iRate > 0 ? iRate.toString() : "");
    
    setCgstAmt(cAmt > 0 ? cAmt.toFixed(2) : "");
    setSgstAmt(sAmt > 0 ? sAmt.toFixed(2) : "");
    setIgstAmt(iAmt > 0 ? iAmt.toFixed(2) : "");

  }, [gstRate, taxableAmt, gstType]);

  useEffect(() => {
    if (isOpen)
      setTimeout(() => {
        if (firstInputRef.current) firstInputRef.current.focus();
      }, 50);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (!initialData) {
      resetForm();
      return;
    }
    resetForm();
    setItemName(initialData.itemName || "");
    setSalesLedger(initialData.salesLedger || "");
    setQty(initialData.qty || "");
    setRate(initialData.rate || "");
    setRateType(initialData.rateType || "");
    setBaseAmt(initialData.baseAmt || "");
    setGstRate(initialData.gstRate || "");
    setDis1Per(initialData.dis1Per || "");
    setDis1Amt(initialData.dis1Amt || "");
    setDis1Mode(initialData.dis1Mode ?? null);
    setDis2Per(initialData.dis2Per || "");
    setDis2Amt(initialData.dis2Amt || "");
    setDis2Mode(initialData.dis2Mode ?? null);
    setAdd1Per(initialData.add1Per || "");
    setAdd1Amt(initialData.add1Amt || "");
    setAdd1Mode(initialData.add1Mode ?? null);
    setAdd2Per(initialData.add2Per || "");
    setAdd2Amt(initialData.add2Amt || "");
    setAdd2Mode(initialData.add2Mode ?? null);
    setTaxableAmt(initialData.taxableAmt || "");
    setCgstRate(initialData.cgstRate || "");
    setSgstRate(initialData.sgstRate || "");
    setIgstRate(initialData.igstRate || "");
    setCgstAmt(initialData.cgstAmt || "");
    setSgstAmt(initialData.sgstAmt || "");
    setIgstAmt(initialData.igstAmt || "");
    setDescription(initialData.description || "");
  }, [isOpen, initialData]);
  if (!isOpen) return null;

  const handleAddToGrid = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canSubmit()) return;
    const formData = new FormData(e.target as HTMLFormElement);
    const data: any = Object.fromEntries(formData.entries());
    
    // Explicitly add itemName from state to ensure it's captured
    data.item_name = itemName;
    data.sales_ledger = salesLedger;
    data.rate_type = rateType;
    data.description = description;
    data.base_amt = baseAmt;
    data.gst_per = gstRate;
    data.taxable_amt = taxableAmt;
    data.cgst_rate = cgstRate;
    data.cgst_amt = cgstAmt;
    data.sgst_rate = sgstRate;
    data.sgst_amt = sgstAmt;
    data.igst_rate = igstRate;
    data.igst_amt = igstAmt;
    data.dis1_mode = dis1Mode;
    data.dis2_mode = dis2Mode;
    data.add1_mode = add1Mode;
    data.add2_mode = add2Mode;
    
    if (onAdd) onAdd(data);
    resetForm();
    onClose();
  };

  const handleSelectItem = (option: any) => {
    let newName = option.label;
    if (option.data?.hsn_code) {
        newName = `${option.label} (HSN: ${option.data.hsn_code})`;
    }
    setItemName(newName);
    // Backend maps 'saleacname' -> 'sales_ledger'
    if (option.data?.sales_ledger) {
        setSalesLedger(option.data.sales_ledger);
    }
    if (option.data?.gst_rate !== undefined) {
        setGstRate(String(option.data.gst_rate));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        id="modal-container"
        className="bg-white rounded-lg shadow-2xl w-full max-w-5xl border border-gray-200 flex flex-col max-h-[95vh] animate-in fade-in zoom-in duration-200"
      >
        <div className="flex items-center justify-between px-6 py-3 border-b border-gray-100 shrink-0 bg-blue-50/50">
          <h2 className="text-lg font-black text-gray-900 tracking-tight">
            {mode === "edit" ? "EDIT INVOICE ITEM" : "ADD INVOICE ITEM"}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-red-500 transition-colors nav-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleAddToGrid} onKeyDown={handleFormKeyDown} className="flex-1 flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto">
            <div className="mb-6">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 border-b border-gray-100 pb-1">
                Core Details
              </h3>
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-7">
                  <ModalRow label="Item Name">
                    <SearchDropdown
                      inputRef={firstInputRef}
                      value={itemName}
                      onChange={(e: any) => setItemName(e.target.value)}
                      onSelect={handleSelectItem}
                      options={itemOptions}
                      placeholder="Search Item..."
                      isCompact={isCompact}
                      onKeyDown={(e: any) => {
                        if (e.key === '+' && onOpenItemMaster) {
                           e.preventDefault();
                           onOpenItemMaster();
                        }
                      }}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-5">
                  <ModalRow label="Sales Ledg">
                    <GhostSearch 
                        name="sales_ledger" 
                        value={salesLedger} 
                        onChange={(e: any) => setSalesLedger(e.target.value)}
                        placeholder="Select Ledger..." 
                        isCompact={isCompact} 
                    />
                  </ModalRow>
                </div>
                <div className="col-span-4">
                  <ModalRow label="Qty">
                  <GhostInput 
                      name="qty" 
                      value={qty} 
                      onChange={(e: any) => handleQtyChange(e.target.value)} 
                      onBlur={() => reconcileAmounts("qty")}
                      placeholder="0" 
                      mono 
                      isCompact={isCompact} 
                      className="text-right"
                  />
                  </ModalRow>
                </div>
                <div className="col-span-4">
                  <ModalRow label="Rate">
                  <GhostInput 
                      name="rate" 
                      value={rate} 
                      onChange={(e: any) => handleRateChange(e.target.value)} 
                      onBlur={() => reconcileAmounts("rate")}
                      placeholder="0.00" 
                      mono 
                      isCompact={isCompact} 
                      className="text-right"
                  />
                  </ModalRow>
                </div>
                <div className="col-span-4">
                  <ModalRow label="Rate Type">
                    <GhostSelect
                      name="rate_type"
                      value={rateType}
                      onChange={(e: any) => setRateType(e.target.value)}
                      options={["With Tax", "Without Tax"]}
                      isCompact={isCompact}
                    />
                  </ModalRow>
                </div>
                <div className="col-span-8">
                  <ModalRow label="Base Amt">
                  <GhostInput
                    name="base_amt"
                    value={baseAmt}
                    onChange={(e: any) => handleBaseAmtChange(e.target.value)}
                    onBlur={() => reconcileAmounts("base")}
                    placeholder="0.00"
                    mono
                    className="bg-gray-50/50 text-right"
                    isCompact={isCompact}
                  />
                  </ModalRow>
                </div>
              </div>
            </div>
            <div className="mb-6">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 border-b border-gray-100 pb-1">
                Discounts & Additions
              </h3>
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-3">
                  <ModalRow label="Dis 1 %">
                    <GhostInput
                      name="dis1_per"
                      value={dis1Per}
                      onChange={(e: any) => {
                        setDis1Per(e.target.value);
                        setDis1Mode("per");
                      }}
                      placeholder="%"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
                <div className="col-span-3">
                  <ModalRow label="Dis 2 %">
                    <GhostInput
                      name="dis2_per"
                      value={dis2Per}
                      onChange={(e: any) => {
                        setDis2Per(e.target.value);
                        setDis2Mode("per");
                      }}
                      placeholder="%"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
                <div className="col-span-3">
                  <ModalRow label="Add 1 %">
                    <GhostInput
                      name="add1_per"
                      value={add1Per}
                      onChange={(e: any) => {
                        setAdd1Per(e.target.value);
                        setAdd1Mode("per");
                      }}
                      placeholder="%"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
                <div className="col-span-3">
                  <ModalRow label="Add 2 %">
                    <GhostInput
                      name="add2_per"
                      value={add2Per}
                      onChange={(e: any) => {
                        setAdd2Per(e.target.value);
                        setAdd2Mode("per");
                      }}
                      placeholder="%"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
                <div className="col-span-3">
                  <ModalRow label="Dis 1 Amt">
                    <GhostInput
                      name="dis1_amt"
                      value={dis1Amt}
                      onChange={(e: any) => {
                        setDis1Amt(e.target.value);
                        setDis1Mode("amt");
                      }}
                      placeholder="0.00"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
                <div className="col-span-3">
                  <ModalRow label="Dis 2 Amt">
                    <GhostInput
                      name="dis2_amt"
                      value={dis2Amt}
                      onChange={(e: any) => {
                        setDis2Amt(e.target.value);
                        setDis2Mode("amt");
                      }}
                      placeholder="0.00"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
                <div className="col-span-3">
                  <ModalRow label="Add 1 Amt">
                    <GhostInput
                      name="add1_amt"
                      value={add1Amt}
                      onChange={(e: any) => {
                        setAdd1Amt(e.target.value);
                        setAdd1Mode("amt");
                      }}
                      placeholder="0.00"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
                <div className="col-span-3">
                  <ModalRow label="Add 2 Amt">
                    <GhostInput
                      name="add2_amt"
                      value={add2Amt}
                      onChange={(e: any) => {
                        setAdd2Amt(e.target.value);
                        setAdd2Mode("amt");
                      }}
                      placeholder="0.00"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
              </div>
            </div>
            <div className="mb-6">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 border-b border-gray-100 pb-1">
                Taxation
              </h3>
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-6">
                  <ModalRow label="GST %">
                    <GhostInput name="gst_per" value={gstRate} readOnly onChange={(e: any) => setGstRate(e.target.value)} placeholder="18%" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
                <div className="col-span-6">
                  <ModalRow label="Taxable Amt">
                    <GhostInput
                      name="taxable_amt"
                      value={taxableAmt}
                      readOnly
                      placeholder="0.00"
                      mono
                      isCompact={isCompact}
                      className="text-right"
                    />
                  </ModalRow>
                </div>
                <div className="col-span-6">
                  <ModalRow label="CGST Rate">
                    <GhostInput name="cgst_rate" value={cgstRate} readOnly placeholder="9%" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
                <div className="col-span-6">
                  <ModalRow label="CGST Amt">
                    <GhostInput name="cgst_amt" value={cgstAmt} readOnly placeholder="0.00" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
                <div className="col-span-6">
                  <ModalRow label="SGST Rate">
                    <GhostInput name="sgst_rate" value={sgstRate} readOnly placeholder="9%" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
                <div className="col-span-6">
                  <ModalRow label="SGST Amt">
                    <GhostInput name="sgst_amt" value={sgstAmt} readOnly placeholder="0.00" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
                <div className="col-span-6">
                  <ModalRow label="IGST Rate">
                    <GhostInput name="igst_rate" value={igstRate} readOnly placeholder="0%" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
                <div className="col-span-6">
                  <ModalRow label="IGST Amt">
                    <GhostInput name="igst_amt" value={igstAmt} readOnly placeholder="0.00" mono isCompact={isCompact} className="text-right" />
                  </ModalRow>
                </div>
              </div>
            </div>
            <div className="mt-4">
              <ModalRow label="Description">
                <GhostInput
                  name="description"
                  value={description}
                  onChange={(e: any) => setDescription(e.target.value)}
                  placeholder="Item Additional Description..."
                  isCompact={isCompact}
                />
              </ModalRow>
            </div>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-lg shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-white hover:text-gray-900 border border-transparent hover:border-gray-200 rounded transition-all nav-btn"
            >
              CANCEL (Esc)
            </button>
            <button
              type="submit"
              onClick={markAllowSubmit}
              className="px-6 py-2 bg-blue-600 text-white text-xs font-bold rounded shadow-lg hover:bg-blue-700 transition-all nav-btn"
            >
              {mode === "edit" ? "UPDATE ITEM (Alt+S)" : "ADD TO GRID (Alt+S)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ItemMasterModal = ({
  isOpen,
  onClose,
  onSuccess,
  isCompact,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  isCompact: boolean;
}) => {
  const firstInputRef = useRef<HTMLInputElement>(null);
  const [txnType, setTxnType] = useState<"Purchase" | "Sales">("Sales");
  const [isSaving, setIsSaving] = useState(false);
  const { handleFormKeyDown, markAllowSubmit, canSubmit } = useAltSaveSubmit();

  useEffect(() => {
    if (isOpen)
      setTimeout(() => {
        if (firstInputRef.current) firstInputRef.current.focus();
      }, 50);
  }, [isOpen]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canSubmit()) return;
    setIsSaving(true);
    const formData = new FormData(e.target as HTMLFormElement);
    const data: any = Object.fromEntries(formData.entries());
    data["txnType"] = txnType;
    try {
      await fetch("http://localhost:8000/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "item", name: data.item_name || "Unknown Item", data }),
      });
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error("Backend Error");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        id="modal-container"
        className="bg-white rounded-lg shadow-2xl w-full max-w-5xl border border-gray-200 flex flex-col max-h-[95vh] animate-in fade-in zoom-in duration-200"
      >
        <div className="flex items-center justify-between px-6 py-3 border-b border-gray-100 shrink-0 bg-gray-50">
          <h2 className="text-lg font-black text-gray-900 tracking-tight">
            ITEM MASTER (New)
          </h2>
          <button
            onClick={onClose}
            type="button"
            className="text-gray-400 hover:text-red-500 transition-colors nav-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSave} onKeyDown={handleFormKeyDown} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1">
                <ModalRow label="Item Name">
                  <GhostInput
                    name="item_name"
                    ref={firstInputRef}
                    placeholder="Enter Item Name"
                    isCompact={isCompact}
                  />
                </ModalRow>
              </div>
              <div className="flex bg-gray-100 p-0.5 rounded border border-gray-200">
                <button
                  type="button"
                  onClick={() => setTxnType("Purchase")}
                  className={`px-3 py-0.5 text-[10px] font-bold rounded transition-all ${
                    txnType === "Purchase"
                      ? "bg-white shadow text-red-600"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  Purchase
                </button>
                <button
                  type="button"
                  onClick={() => setTxnType("Sales")}
                  className={`px-3 py-0.5 text-[10px] font-bold rounded transition-all ${
                    txnType === "Sales"
                      ? "bg-white shadow text-blue-600"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  Sales
                </button>
              </div>
            </div>
            <ModalRow label="Item Group">
              <GhostSearch name="item_group" placeholder="Select Group..." isCompact={isCompact} />
            </ModalRow>
            <div className="grid grid-cols-2 gap-6">
              <ModalRow label="Unit">
                <GhostSearch name="unit" placeholder="Unit" isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="H.S.N Code">
                <GhostInput name="hsn_code" placeholder="HSN" mono isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <ModalRow label="GST Rate">
                <GhostInput name="gst_rate" placeholder="%" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
              <ModalRow label="GST Unit">
                <GhostSearch name="gst_unit" placeholder="Select..." isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <ModalRow label="GST Type">
                <GhostSelect
                  name="gst_type"
                  options={["Regular", "Nil Rated", "Exempt", "Non-GST"]}
                  isCompact={isCompact}
                />
              </ModalRow>
              <ModalRow label="eWay Unit">
                <GhostInput name="eway_unit" placeholder="Unit" isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-3 gap-6">
              <ModalRow label="Part Code">
                <GhostInput name="part_code" placeholder="Code" mono isCompact={isCompact} />
              </ModalRow>
              <button
                type="button"
                className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-blue-600 rounded border border-blue-100 hover:bg-blue-100"
              >
                Generate New
              </button>
              <ModalRow label="GST Conv.">
                <GhostInput name="gst_conv" placeholder="Factor" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
            </div>
            <div className="grid grid-cols-3 gap-6">
              <ModalRow label="Alt Unit">
                <GhostSearch name="alt_unit" placeholder="Unit" isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="Conv. Fact">
                <GhostInput name="conv_fact" placeholder="1.0" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
              <ModalRow label="Rate Type">
                <GhostSelect name="rate_type" options={["Main Unit", "Alt Unit"]} isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-3 gap-6">
              <ModalRow label="Op. Qty">
                <GhostInput name="op_qty" placeholder="0" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
              <ModalRow label="Alt Op Qty">
                <GhostInput name="alt_op_qty" placeholder="0" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
              <ModalRow label="Op. Rate">
                <GhostInput name="op_rate" placeholder="0.00" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
            </div>
            <div className="grid grid-cols-3 gap-6">
              <ModalRow label="Cl. Rate">
                <GhostInput name="cl_rate" placeholder="0.00" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
              <ModalRow label="Sales Rate">
                <GhostInput name="sales_rate" placeholder="0.00" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
              <ModalRow label="Purch Rate">
                <GhostInput name="purch_rate" placeholder="0.00" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
            </div>
            <div className="grid grid-cols-4 gap-4">
              <ModalRow label="MRP">
                <GhostInput name="mrp" placeholder="0.00" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
              <ModalRow label="Stock Flag">
                <GhostSelect name="stock_flag" options={["Yes", "No"]} isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="TCS Type">
                <GhostSelect name="tcs_type" options={["N/A", "Scrap", "Non-Scrap"]} isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="TCS %">
                <GhostInput name="tcs_per" placeholder="%" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
            </div>
            <div className="grid grid-cols-3 gap-6">
              <ModalRow label="GST TDS">
                <GhostSelect name="gst_tds" options={["No", "Yes"]} isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="Type">
                <GhostSelect name="type" options={["Goods", "Service"]} isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="Sr No Stk">
                <GhostSelect name="sr_no_stk" options={["No", "Yes"]} isCompact={isCompact} />
              </ModalRow>
            </div>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-lg shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-white hover:text-gray-900 border border-transparent hover:border-gray-200 rounded transition-all nav-btn"
            >
              CANCEL (Esc)
            </button>
            <button
              type="submit"
              disabled={isSaving}
              onClick={markAllowSubmit}
              className="px-6 py-2 bg-black text-white text-xs font-bold rounded shadow-lg hover:bg-gray-800 transition-all nav-btn"
            >
              {isSaving ? "SAVING..." : "SAVE MASTER (Alt+S)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const CashPartyMasterModal = ({
  isOpen,
  onClose,
  onSuccess,
  isCompact,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  isCompact: boolean;
}) => {
  const firstInputRef = useRef<HTMLInputElement>(null);
  const { handleFormKeyDown, markAllowSubmit, canSubmit } = useAltSaveSubmit();
  useEffect(() => {
    if (isOpen)
      setTimeout(() => {
        if (firstInputRef.current) firstInputRef.current.focus();
      }, 50);
  }, [isOpen]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canSubmit()) return;
    const formData = new FormData(e.target as HTMLFormElement);
    const data = Object.fromEntries(formData.entries());
    try {
      await fetch("http://localhost:8000/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "cash_party", name: data.party_name || "Cash Party", data }),
      });
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error("Error Saving Cash Party");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        id="modal-container"
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl border border-gray-200 flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-black text-gray-900 tracking-tight">
            CASH PARTY MASTER
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-500 transition-colors nav-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSave} onKeyDown={handleFormKeyDown} className="flex-1 flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="col-span-2 relative">
                <ModalRow label="GSTIN">
                  <GhostInput
                    name="gstin"
                    ref={firstInputRef}
                    placeholder="Enter GSTIN"
                    mono
                    isCompact={isCompact}
                  />
                </ModalRow>
              </div>
            </div>
            <ModalRow label="Party Name">
              <GhostInput
                name="party_name"
                placeholder="Enter Cash Party Name"
                isCompact={isCompact}
              />
            </ModalRow>
            <ModalRow label="Address 1">
              <GhostInput
                name="addr1"
                placeholder="Building, Flat No..."
                isCompact={isCompact}
              />
            </ModalRow>
            <ModalRow label="Address 2">
              <GhostInput name="addr2" placeholder="Street, Area..." isCompact={isCompact} />
            </ModalRow>
            <div className="grid grid-cols-4 gap-4">
              <div className="col-span-3">
                <ModalRow label="Address 3">
                  <GhostInput
                    name="addr3"
                    placeholder="City, Landmark..."
                    isCompact={isCompact}
                  />
                </ModalRow>
              </div>
              <div className="col-span-1">
                <ModalRow label="PIN">
                  <GhostInput name="pin" placeholder="000000" mono isCompact={isCompact} />
                </ModalRow>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ModalRow label="Mobile No.">
                <GhostInput
                  name="mobile"
                  placeholder="98XXXXXXXX"
                  mono
                  isCompact={isCompact}
                />
              </ModalRow>
            </div>
            <ModalRow label="Email">
              <GhostInput name="email" placeholder="name@example.com" isCompact={isCompact} />
            </ModalRow>
            <div className="grid grid-cols-2 gap-4">
              <ModalRow label="GST State">
                <GhostSelect name="state" options={GST_STATE_OPTIONS} isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ModalRow label="PAN">
                <GhostInput name="pan" placeholder="ABCDE1234F" mono isCompact={isCompact} />
              </ModalRow>
            </div>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-lg shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-white hover:text-gray-900 border border-transparent hover:border-gray-200 rounded transition-all nav-btn"
            >
              CANCEL (Esc)
            </button>
            <button
              type="submit"
              onClick={markAllowSubmit}
              className="px-6 py-2 bg-black text-white text-xs font-bold rounded shadow-lg hover:bg-gray-800 transition-all nav-btn"
            >
              SAVE MASTER (Alt+S)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const TransportMasterModal = ({
  isOpen,
  onClose,
  onSuccess,
  isCompact,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  isCompact: boolean;
}) => {
  const firstInputRef = useRef<HTMLInputElement>(null);
  const { handleFormKeyDown, markAllowSubmit, canSubmit } = useAltSaveSubmit();
  useEffect(() => {
    if (isOpen)
      setTimeout(() => {
        if (firstInputRef.current) firstInputRef.current.focus();
      }, 50);
  }, [isOpen]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canSubmit()) return;
    const formData = new FormData(e.target as HTMLFormElement);
    const data = Object.fromEntries(formData.entries());
    try {
      await fetch("http://localhost:8000/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "transport", name: data.name || "Transport", data }),
      });
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error("Error Saving Transport");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        id="modal-container"
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl border border-gray-200 flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-black text-gray-900 tracking-tight">
            TRANSPORT MASTER
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-500 transition-colors nav-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSave} onKeyDown={handleFormKeyDown} className="flex-1 flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-4">
            <ModalRow label="Name">
              <GhostInput
                name="name"
                ref={firstInputRef}
                placeholder="Enter Transport Name"
                isCompact={isCompact}
              />
            </ModalRow>
            <ModalRow label="Add1">
              <GhostInput name="addr1" placeholder="Address Line 1" isCompact={isCompact} />
            </ModalRow>
            <ModalRow label="Add2">
              <GhostInput name="addr2" placeholder="Address Line 2" isCompact={isCompact} />
            </ModalRow>
            <ModalRow label="Add3">
              <GhostInput name="addr3" placeholder="Address Line 3" isCompact={isCompact} />
            </ModalRow>
            <ModalRow label="Add4">
              <GhostInput name="addr4" placeholder="Address Line 4" isCompact={isCompact} />
            </ModalRow>
            <div className="grid grid-cols-2 gap-4">
              <ModalRow label="City">
                <GhostInput name="city" placeholder="City" isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="District">
                <GhostInput name="district" placeholder="District" isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ModalRow label="GSTIN">
                <GhostInput name="gstin" placeholder="GSTIN" mono isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="GST State">
                <GhostSelect name="state" options={GST_STATE_OPTIONS} isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ModalRow label="TELE-1">
                <GhostInput name="tele1" placeholder="Telephone 1" mono isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="TELE-2">
                <GhostInput name="tele2" placeholder="Telephone 2" mono isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ModalRow label="Mobile-1">
                <GhostInput name="mob1" placeholder="Mobile 1" mono isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="Mobile-2">
                <GhostInput name="mob2" placeholder="Mobile 2" mono isCompact={isCompact} />
              </ModalRow>
            </div>
            <ModalRow label="Owner Name">
              <GhostInput name="owner" placeholder="Owner Name" isCompact={isCompact} />
            </ModalRow>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-lg shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-white hover:text-gray-900 border border-transparent hover:border-gray-200 rounded transition-all nav-btn"
            >
              CANCEL (Esc)
            </button>
            <button
              type="submit"
              onClick={markAllowSubmit}
              className="px-6 py-2 bg-black text-white text-xs font-bold rounded shadow-lg hover:bg-gray-800 transition-all nav-btn"
            >
              SAVE MASTER (Alt+S)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const FreightEntryModal = ({
  isOpen,
  onClose,
  isCompact,
}: {
  isOpen: boolean;
  onClose: () => void;
  isCompact: boolean;
}) => {
  const [voucherDate, setVoucherDate] = useState(new Date().toLocaleDateString("en-GB"));
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState("");
  const [amt, setAmt] = useState("");
  const [tdsRate, setTdsRate] = useState("");
  const [tdsVal, setTdsVal] = useState("");
  const [parties, setParties] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [transporter, setTransporter] = useState("");
  const [freightType, setFreightType] = useState("");
  const [loadingDr, setLoadingDr] = useState("");
  const [loadingCr, setLoadingCr] = useState("");
  const [freightItem, setFreightItem] = useState("");
  const [gstRate, setGstRate] = useState("");
  const firstInputRef = useRef<HTMLInputElement>(null);
  const { handleFormKeyDown, markAllowSubmit, canSubmit } = useAltSaveSubmit();
  const loadingCrOptions = React.useMemo(() => {
    return parties.filter((p: any) => {
      const groupRaw = (
        p?.data?.under_group ??
        p?.data?.party_group ??
        p?.data?.grp ??
        p?.data?.group ??
        p?.data?.grup ??
        p?.data?.ledger_group ??
        p?.data?.ledgerGroup ??
        p?.data?.parent_group ??
        p?.data?.parentGroup ??
        ""
      )
        .toString()
        .toLowerCase();
      return groupRaw.includes("bank") || groupRaw.includes("cash");
    });
  }, [parties]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        if (firstInputRef.current) firstInputRef.current.focus();
      }, 50);
      
      // Fetch parties
      fetch('http://localhost:8000/master?type=party')
        .then(res => res.json())
        .then(data => {
            const opts = (data.masters || []).map((m: any) => ({ id: m.id, label: m.name, data: m.data }));
            setParties(opts);
        })
        .catch(err => console.error("Failed to load parties for freight", err));

      // Fetch items
      fetch('http://localhost:8000/master?type=item')
        .then(res => res.json())
        .then(data => {
            const opts = (data.masters || []).map((m: any) => ({ id: m.id, label: m.name, data: m.data }));
            setItems(opts);
        })
        .catch(err => console.error("Failed to load items for freight", err));
    }
  }, [isOpen]);

  useEffect(() => {
    const qVal = parseFloat(qty) || 0;
    const rVal = parseFloat(rate) || 0;
    const total = qVal * rVal;
    setAmt(total ? total.toFixed(2) : "");
  }, [qty, rate]);

  useEffect(() => {
    const r = parseFloat(tdsRate) || 0;
    const base = parseFloat(amt) || 0;
    setTdsVal(r && base ? ((base * r) / 100).toFixed(2) : "");
  }, [tdsRate, amt]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canSubmit()) return;
    const formData = new FormData(e.target as HTMLFormElement);
    const data: any = Object.fromEntries(formData.entries());
    data["amt"] = amt;
    data["tdsVal"] = tdsVal;
    try {
      await fetch("http://localhost:8000/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "freight", name: "Freight Entry", data }),
      });
      onClose();
    } catch (err) {
      toast.error("Error Saving Freight");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        id="modal-container"
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl border border-gray-200 flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-black text-gray-900 tracking-tight">
            FREIGHT & LOADING
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-500 transition-colors nav-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSave} onKeyDown={handleFormKeyDown} className="flex-1 flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-4">
            <div className="grid grid-cols-2 gap-6">
              <ModalRow label="Voucher Date">
                <GhostDateInput
                  name="voucher_date"
                  ref={firstInputRef}
                  value={voucherDate}
                  onChange={(e: any) => setVoucherDate(e.target.value)}
                  isCompact={isCompact}
                />
              </ModalRow>
              <ModalRow label="Transporter">
                <SearchDropdown 
                    value={transporter}
                    options={parties}
                    onChange={(e: any) => setTransporter(e.target.value)}
                    onSelect={(opt: any) => setTransporter(opt.label)}
                    placeholder="Select Party..." 
                    isCompact={isCompact} 
                />
                <input type="hidden" name="transporter" value={transporter} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <ModalRow label="Place From">
                <GhostSelect name="from" options={["Mumbai", "Delhi", "Gujarat"]} isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="To">
                <GhostSelect name="to" options={["Site 1", "Warehouse"]} isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <ModalRow label="Freight Qty">
                <GhostInput
                  name="qty"
                  value={qty}
                  onChange={(e: any) => {
                    setQty(e.target.value);
                  }}
                  placeholder="0.00"
                  mono
                  isCompact={isCompact}
                  className="text-right"
                />
              </ModalRow>
              <ModalRow label="Freight Rate">
                <GhostInput
                  name="rate"
                  value={rate}
                  onChange={(e: any) => {
                    setRate(e.target.value);
                  }}
                  placeholder="0.00"
                  mono
                  isCompact={isCompact}
                  className="text-right"
                />
              </ModalRow>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <ModalRow label="Freight Amt">
                <GhostInput
                  name="amt"
                  value={amt}
                  readOnly
                  placeholder="0.00"
                  mono
                  className="font-bold text-blue-600 text-right"
                  isCompact={isCompact}
                />
              </ModalRow>
              <div className="pl-24">
                <SearchDropdown 
                    value={freightType}
                    options={parties}
                    onChange={(e: any) => setFreightType(e.target.value)}
                    onSelect={(opt: any) => setFreightType(opt.label)}
                    placeholder="Select Type..." 
                    isCompact={isCompact} 
                />
                 <input type="hidden" name="freight_type" value={freightType} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <ModalRow label="TDS Rate">
                <GhostInput
                  name="tds_rate"
                  value={tdsRate}
                  onChange={(e: any) => setTdsRate(e.target.value)}
                  placeholder="%"
                  mono
                  isCompact={isCompact}
                  className="text-right"
                />
              </ModalRow>
              <ModalRow label="TDS Value">
                <GhostInput value={tdsVal} readOnly placeholder="0.00" mono isCompact={isCompact} className="text-right" />
              </ModalRow>
              <div>
                <GhostSelect name="tds_section" options={["Section 194C", "Section 194I"]} isCompact={isCompact} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <ModalRow label="Cash Payment">
                <GhostSelect name="cash_pay" options={["No", "Yes"]} isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="RCM Flag">
                <GhostSelect name="rcm" options={["RCM", "Regular", "Exempt"]} isCompact={isCompact} />
              </ModalRow>
              <ModalRow label="POS">
                <GhostSelect name="pos" options={GST_STATE_OPTIONS} isCompact={isCompact} />
              </ModalRow>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <ModalRow label="Freight Item">
                   <SearchDropdown 
                        value={freightItem}
                        options={items}
                        onChange={(e: any) => setFreightItem(e.target.value)} 
                        onSelect={(opt: any) => {
                            setFreightItem(opt.label);
                            if (opt.data?.gst_rate) setGstRate(opt.data.gst_rate);
                        }} 
                        placeholder="Select Freight Item..." 
                        isCompact={isCompact} 
                    />
                    <input type="hidden" name="freight_item" value={freightItem} />
                </ModalRow>
              </div>
              <ModalRow label="GST %"><GhostInput name="gst_per" value={gstRate} onChange={(e: any) => setGstRate(e.target.value)} placeholder="18%" mono isCompact={isCompact} className="text-right" /></ModalRow>
            </div>
            <div className="grid grid-cols-3 gap-4">
                <ModalRow label="Loading Amt."><GhostInput name="load_amt" placeholder="0.00" mono isCompact={isCompact} className="text-right" /></ModalRow>
            </div>
            <ModalRow label="Loading Dr">
                <SearchDropdown 
                    value={loadingDr}
                    options={parties}
                    onChange={(e: any) => setLoadingDr(e.target.value)}
                    onSelect={(opt: any) => setLoadingDr(opt.label)}
                    placeholder="Select Loading Dr..." 
                    isCompact={isCompact} 
                />
                 <input type="hidden" name="load_dr" value={loadingDr} />
            </ModalRow>
            <ModalRow label="Loading Cr">
              <SearchDropdown 
                  value={loadingCr}
                  options={loadingCrOptions}
                  onChange={(e: any) => setLoadingCr(e.target.value)}
                  onSelect={(opt: any) => setLoadingCr(opt.label)}
                  placeholder="Select Credit Ledger..." 
                  isCompact={isCompact} 
              />
               <input type="hidden" name="load_cr" value={loadingCr} />
            </ModalRow>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-lg shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-white hover:text-gray-900 border border-transparent hover:border-gray-200 rounded transition-all nav-btn"
            >
              CANCEL (Esc)
            </button>
            <button
              type="submit"
              onClick={markAllowSubmit}
              className="px-6 py-2 bg-black text-white text-xs font-bold rounded shadow-lg hover:bg-gray-800 transition-all nav-btn"
            >
              SAVE FREIGHT (Alt+S)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
