"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  ArrowLeft, Save, Send, Trash2, Maximize2, Minimize2, Edit, Menu, Plus, Settings, Download
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { GhostDateInput, GhostInput, GhostSearch, GhostSelect, GhostTextArea } from '../_components/ghost';
import { SearchDropdown } from '../_components/search-dropdown';
import { CashPartyMasterModal, FreightEntryModal, ItemMasterModal, ItemModal, LedgerModal, TransportMasterModal } from '../_components/modals';
import { usePopupManager } from '../_hooks/use-popup-manager';
import { useSmartNavigation } from '../_hooks/use-smart-navigation';
import { useOutsideClick } from '../_hooks/use-outside-click';
import { InvoiceItem, PartyOption, ItemOption } from '../_types/invoice';
import { SaralRow } from '../_components/saral-row';
import { calculateItemTotals, parseInvoiceDate, parseNumericInput } from '../_utils/invoice-calculations';

import { GST_STATE_OPTIONS, GST_STATE_MAP } from '../_utils/constants';

// --- 4. MAIN PAGE ---
const MERCHANT_EXPORT_SALES_TYPE = "Merchant Export";
const MERCHANT_EXPORT_GST_RATE = "0.1";
const SEZ_EXPORT_WITH_PAYMENT_SALES_TYPE = "SEZ Export With Payment";
const SEZ_EXPORT_WITHOUT_PAYMENT_SALES_TYPE = "SEZ Export Without Payment";
const SEZ_EXPORT_WITHOUT_PAYMENT_GST_RATE = "0";
const REF_IGST_DEFAULT = "Yes";

const normalizeGstRateValue = (value: unknown): string => {
  if (value === undefined || value === null) return "";
  return String(value).replace(/%/g, "").trim();
};

export default function AddInvoicePage() {
  const router = useRouter();
  
  const [density, setDensity] = useState<'regular' | 'compact'>('regular');
  const isCompact = density === 'compact';

  // --- POPUP MANAGER ---
  const popup = usePopupManager();
  const [isSaving, setIsSaving] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // --- STATE ---
  const [billSeries, setBillSeries] = useState("MAIN");
  const [billNo, setBillNo] = useState(105);
  const [date, setDate] = useState(() => {
    const today = new Date();
    const d = String(today.getDate()).padStart(2, '0');
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const y = today.getFullYear();
    return `${d}/${m}/${y}`;
  });
  const [poDate, setPoDate] = useState("");
  const [challanDate, setChallanDate] = useState("");
  const [creditDays, setCreditDays] = useState("30");
  const [partyName, setPartyName] = useState("");
  const [gstin, setGstin] = useState("");
  const [partyLedgerDetails, setPartyLedgerDetails] = useState("");
  const [shipToName, setShipToName] = useState("");
  const [shipAddress, setShipAddress] = useState("");
  const [shipGstin, setShipGstin] = useState("");
  const [isShipSameAsBilling, setIsShipSameAsBilling] = useState(false);
  const [memoType, setMemoType] = useState("Debit");
  const prevMemoTypeRef = useRef(memoType);
  const [vehicleNo, setVehicleNo] = useState("");
  const [remarks, setRemarks] = useState("");
  const [gstType, setGstType] = useState("C"); 
  const [pos, setPos] = useState("");
  const [salesType, setSalesType] = useState("Regular");
  const [refIgst, setRefIgst] = useState(REF_IGST_DEFAULT);
  
  const [gridConfig, setGridConfig] = useState({
    showUnit: true,
    showCgst: true,
    showSgst: true,
    showIgst: true,
    showDis1: false,
    showDis2: false,
    showAdd1: false,
    showAdd2: false,
  });
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const configRef = useRef<HTMLDivElement>(null);
  useOutsideClick(configRef, () => setIsConfigOpen(false), isConfigOpen);
  
  // --- ADDITIONAL STATE (Other Details) ---
  const [poNo, setPoNo] = useState("");
  const [challanNo, setChallanNo] = useState("");
  const [eWayBillNo, setEWayBillNo] = useState("");
  const [transporter, setTransporter] = useState("");
  const [freightType, setFreightType] = useState("To Pay"); // Default
  const [lrNo, setLrNo] = useState("");
  const [tdsFlag, setTdsFlag] = useState("No");
  const [gstTdsFlag, setGstTdsFlag] = useState("No");
  
  const [partyOptions, setPartyOptions] = useState<PartyOption[]>([]);
  const [cashPartyOptions, setCashPartyOptions] = useState<PartyOption[]>([]);
  const [itemOptions, setItemOptions] = useState<ItemOption[]>([]);
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: 1, ledger: '', unit: 'PCS', qty: '', rate: '', gstRate: '', amount: 0, cgst: '', sgst: '', igst: '', total: 0, dis1: '', dis2: '', add1: '', add2: '' },
  ]);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [itemModalInitial, setItemModalInitial] = useState<any | null>(null);

  // --- POST TAX STATE ---
  const [postTax1, setPostTax1] = useState({ per: "", amt: "", ledger: "", mode: "amt" });
  const [postTax2, setPostTax2] = useState({ per: "", amt: "", ledger: "", mode: "amt" });
  
  // --- AUTOSAVE ---
  useEffect(() => {
    const savedData = sessionStorage.getItem("invoice_draft");
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        setBillSeries(parsed.billSeries || "MAIN");
        setBillNo(parsed.billNo || 105);
        
        // Fix: Ignore old hardcoded default date from draft
        if (parsed.date && parsed.date !== "17/01/2026") {
            setDate(parsed.date);
        }
        
        setPartyName(parsed.partyName || "");
        setGstin(parsed.gstin || "");
        setPartyLedgerDetails(parsed.partyLedgerDetails || "");
        setShipToName(parsed.shipToName || "");
        setShipAddress(parsed.shipAddress || "");
        setShipGstin(parsed.shipGstin || "");
        setIsShipSameAsBilling(!!parsed.isShipSameAsBilling);
        setMemoType(parsed.memoType || "Debit");
        setItems(parsed.items || []);
        setVehicleNo(parsed.vehicleNo || "");
        setRemarks(parsed.remarks || "");
        setGstType(parsed.gstType || "C");
        setPos(parsed.pos || "");
        setSalesType(parsed.salesType || "Regular");
        setRefIgst(parsed.refIgst || REF_IGST_DEFAULT);
        setPoNo(parsed.poNo || "");
        setPoDate(parsed.poDate || "");
        setChallanNo(parsed.challanNo || "");
        setChallanDate(parsed.challanDate || "");
        setEWayBillNo(parsed.eWayBillNo || "");
        setTransporter(parsed.transporter || "");
        setFreightType(parsed.freightType || "To Pay");
        setLrNo(parsed.lrNo || "");
        setTdsFlag(parsed.tdsFlag || "No");
        setGstTdsFlag(parsed.gstTdsFlag || "No");
        if (parsed.gridConfig) setGridConfig(parsed.gridConfig);
        if (parsed.postTax1) setPostTax1(parsed.postTax1);
        if (parsed.postTax2) setPostTax2(parsed.postTax2);
      } catch (e) {
        console.error("Failed to load draft", e);
      }
    }
  }, []);

  useEffect(() => {
    const draft = { billSeries, billNo, date, partyName, gstin, partyLedgerDetails, shipToName, shipAddress, shipGstin, isShipSameAsBilling, memoType, items, vehicleNo, remarks, gstType, pos, salesType, refIgst, gridConfig, postTax1, postTax2, poNo, poDate, challanNo, challanDate, eWayBillNo, transporter, freightType, lrNo, tdsFlag, gstTdsFlag };
    sessionStorage.setItem("invoice_draft", JSON.stringify(draft));
  }, [billSeries, billNo, date, partyName, gstin, partyLedgerDetails, shipToName, shipAddress, shipGstin, isShipSameAsBilling, memoType, items, vehicleNo, remarks, gstType, pos, salesType, refIgst, gridConfig, postTax1, postTax2, poNo, poDate, challanNo, challanDate, eWayBillNo, transporter, freightType, lrNo, tdsFlag, gstTdsFlag]);

  const fetchParties = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/master?type=party');
      if (!response.ok) return;
      const payload = await response.json();
      setPartyOptions(payload.masters || []);
    } catch (e) {
      console.error("Failed to load parties", e);
    }
  }, []);

  const fetchItems = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/master?type=item');
      if (!response.ok) return;
      const payload = await response.json();
      setItemOptions(payload.masters || []);
    } catch (e) {
      console.error("Failed to load items", e);
    }
  }, []);

  const fetchCashParties = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/master?type=cash_party');
      if (!response.ok) return;
      const payload = await response.json();
      setCashPartyOptions(payload.masters || []);
    } catch (e) {
      console.error("Failed to load cash parties", e);
    }
  }, []);

  useEffect(() => { fetchParties(); }, [fetchParties]);
  useEffect(() => { fetchItems(); }, [fetchItems]);
  useEffect(() => { fetchCashParties(); }, [fetchCashParties]);

  useOutsideClick(menuRef, () => setIsMenuOpen(false), isMenuOpen);

  // --- NAVIGATION ---
  // Enable Spatial Navigation globally (Euclidean engine handles visibility)
  useSmartNavigation(true); 
  const dateRef = useRef<HTMLInputElement>(null);

  const getDueDate = () => {
    const baseDate = parseInvoiceDate(date);
    if (!baseDate) return "";
    const d = new Date(baseDate.getTime());
    d.setDate(d.getDate() + (parseInt(creditDays) || 0));
    return d.toLocaleDateString('en-GB');
  };

  const isMerchantExport = salesType === MERCHANT_EXPORT_SALES_TYPE;
  const isSezWithPayment = salesType === SEZ_EXPORT_WITH_PAYMENT_SALES_TYPE;
  const isSezWithoutPayment = salesType === SEZ_EXPORT_WITHOUT_PAYMENT_SALES_TYPE;
  const isSezExport = isSezWithPayment || isSezWithoutPayment;
  const resolveItemGstRate = useCallback(
    (value: unknown) => {
      return normalizeGstRateValue(value);
    },
    []
  );

  const applyEffectiveGstForCalculation = useCallback(
    (item: InvoiceItem): InvoiceItem => {
      const baseRate = resolveItemGstRate(item.gstRate);
      let effectiveRate = baseRate;
      if (isMerchantExport) effectiveRate = MERCHANT_EXPORT_GST_RATE;
      if (isSezWithoutPayment) effectiveRate = SEZ_EXPORT_WITHOUT_PAYMENT_GST_RATE;
      const calculated = calculateItemTotals({ ...item, gstRate: effectiveRate }, gstType);
      return { ...calculated, gstRate: baseRate };
    },
    [resolveItemGstRate, isMerchantExport, isSezWithoutPayment, gstType]
  );

  const handleAddItemFromModal = (data: any) => {
    const buildItemFromModal = (fallback?: InvoiceItem): InvoiceItem => {
      const itemGstRate = resolveItemGstRate(data.gst_per);
      let nextItem: InvoiceItem = {
        id: fallback?.id ?? Date.now(),
        ledger: data.item_name || "",
        unit: fallback?.unit || "PCS",
        qty: data.qty || "",
        rate: data.rate || "",
        dis1: "", dis2: "", add1: "", add2: "", // Defaults for modal add
        gstRate: itemGstRate,
        taxableAmount: parseNumericInput(data.taxable_amt),
        amount: 0, cgst: "", sgst: "", igst: "", total: 0,
        details: { ...data, gst_per: itemGstRate },
      };
      nextItem = applyEffectiveGstForCalculation(nextItem);
      return nextItem;
    };

    if (editingItemIndex !== null) {
      setItems(prev => {
        if (editingItemIndex < 0 || editingItemIndex >= prev.length) return prev;
        const next = [...prev];
        next[editingItemIndex] = buildItemFromModal(prev[editingItemIndex]);
        return next;
      });
      setEditingItemIndex(null);
      return;
    }

    setItems(prev => {
      // 1. Identify Target Row (Last row if empty, else new row)
      let targetIndex = prev.length - 1;
      const lastItem = prev[targetIndex];
      const isLastEmpty = !lastItem?.ledger && !lastItem?.amount;
      
      if (!isLastEmpty) {
        targetIndex = prev.length;
      }

      const newItem = buildItemFromModal(isLastEmpty ? lastItem : undefined);

      if (isLastEmpty) {
        const next = [...prev];
        next[targetIndex] = newItem;
        return next;
      }

      return [...prev, newItem];
    });
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: string) => {
    const newItems = [...items];
    const currentItem = newItems[index];
    if (!currentItem) return;
    const nextValue = field === 'gstRate' ? resolveItemGstRate(value) : value;
    let item = { ...currentItem, [field]: nextValue };
    const details = { ...(currentItem.details || {}) };
    item.gstRate = resolveItemGstRate(item.gstRate);
    if (field === 'ledger') details.item_name = value;
    if (field === 'qty') details.qty = value;
    if (field === 'rate') details.rate = value;
    if (field === 'gstRate') details.gst_per = nextValue;
    if (field === 'unit') details.unit = value;
    if (field === 'cgst') details.cgst_amt = value;
    if (field === 'sgst') details.sgst_amt = value;
    if (field === 'igst') details.igst_amt = value;
    item.details = details;
    if (['qty', 'rate', 'dis1', 'dis2', 'add1', 'add2'].includes(field)) {
        item.taxableAmount = undefined;
        const qtyNum = parseFloat(item.qty || "0") || 0;
        const rateNum = parseFloat(item.rate || "0") || 0;
        const baseAmt = qtyNum * rateNum;
        if (Number.isFinite(baseAmt)) details.base_amt = baseAmt ? baseAmt.toFixed(2) : "";
    }
    if (['qty', 'rate', 'gstRate', 'dis1', 'dis2', 'add1', 'add2'].includes(field)) {
        item = applyEffectiveGstForCalculation(item);
    }
    newItems[index] = item;
    setItems(newItems);
  };

  const totals = items.reduce((acc, item) => ({
      amount: acc.amount + item.amount,
      cgst: acc.cgst + parseFloat(item.cgst || "0"),
      sgst: acc.sgst + parseFloat(item.sgst || "0"),
      igst: acc.igst + parseFloat(item.igst || "0"),
      total: acc.total + item.total
  }), { amount: 0, cgst: 0, sgst: 0, igst: 0, total: 0 });

  // --- POST TAX LOGIC ---
  const handlePostTax1Per = (val: string) => {
    const per = val;
    const base = totals.total;
    const amt = per ? ((base * parseFloat(per)) / 100).toFixed(2) : "";
    setPostTax1(prev => ({ ...prev, per, amt, mode: 'per' }));
  };
  const handlePostTax1Amt = (val: string) => {
    const amt = val;
    const base = totals.total;
    const per = (amt && base) ? ((parseFloat(amt) / base) * 100).toFixed(2) : "";
    setPostTax1(prev => ({ ...prev, per, amt, mode: 'amt' }));
  };
  const handlePostTax2Per = (val: string) => {
    const per = val;
    const base = totals.total + (parseFloat(postTax1.amt) || 0);
    const amt = per ? ((base * parseFloat(per)) / 100).toFixed(2) : "";
    setPostTax2(prev => ({ ...prev, per, amt, mode: 'per' }));
  };
  const handlePostTax2Amt = (val: string) => {
    const amt = val;
    const base = totals.total + (parseFloat(postTax1.amt) || 0);
    const per = (amt && base) ? ((parseFloat(amt) / base) * 100).toFixed(2) : "";
    setPostTax2(prev => ({ ...prev, per, amt, mode: 'amt' }));
  };

  useEffect(() => {
    const base = totals.total;
    if (postTax1.mode === 'per') {
        const amt = postTax1.per ? ((base * parseFloat(postTax1.per)) / 100).toFixed(2) : "";
        setPostTax1(prev => ({ ...prev, amt }));
    } else if (postTax1.mode === 'amt' && postTax1.amt) {
        const per = base ? ((parseFloat(postTax1.amt) / base) * 100).toFixed(2) : "";
        setPostTax1(prev => ({ ...prev, per }));
    }
  }, [totals.total]);

  useEffect(() => {
    const base = totals.total + (parseFloat(postTax1.amt) || 0);
    if (postTax2.mode === 'per') {
        const amt = postTax2.per ? ((base * parseFloat(postTax2.per)) / 100).toFixed(2) : "";
        setPostTax2(prev => ({ ...prev, amt }));
    } else if (postTax2.mode === 'amt' && postTax2.amt) {
        const per = base ? ((parseFloat(postTax2.amt) / base) * 100).toFixed(2) : "";
        setPostTax2(prev => ({ ...prev, per }));
    }
  }, [totals.total, postTax1.amt]);

  useEffect(() => {
    setItems(prev => prev.map((item) => applyEffectiveGstForCalculation(item)));
  }, [isMerchantExport, isSezWithoutPayment, gstType, applyEffectiveGstForCalculation]);

  const finalBillAmount = totals.total + (parseFloat(postTax1.amt) || 0) + (parseFloat(postTax2.amt) || 0);

  const openItemModal = () => {
    setEditingItemIndex(null);
    setItemModalInitial(null);
    popup.open('item');
  };

  const openItemModalForEdit = (index: number) => {
    const item = items[index];
    const details = (item?.details || {}) as Record<string, any>;
    const getVal = (key: string, fallback = "") => {
      const raw = details[key];
      if (raw === undefined || raw === null) return fallback;
      return String(raw);
    };
    const qtyFallback = item?.qty || "";
    const rateFallback = item?.rate || "";
    const qtyNum = parseFloat(qtyFallback || "0") || 0;
    const rateNum = parseFloat(rateFallback || "0") || 0;
    const base = qtyNum * rateNum;
    const taxable = item?.taxableAmount !== undefined ? item.taxableAmount : (item?.amount || base);
    const fallbackBaseAmt = Number.isFinite(base) && base ? base.toFixed(2) : "";
    const fallbackTaxableAmt = Number.isFinite(taxable) && taxable ? taxable.toFixed(2) : "";
    const gstRateFallback = (item?.gstRate || "").toString().replace(/%/g, "");
    const resolveMode = (modeKey: string, perKey: string, amtKey: string) => {
      const modeRaw = getVal(modeKey, "");
      if (modeRaw === "per" || modeRaw === "amt") return modeRaw;
      const perVal = getVal(perKey, "");
      const amtVal = getVal(amtKey, "");
      if (perVal && !amtVal) return "per";
      if (amtVal && !perVal) return "amt";
      return null;
    };
    setItemModalInitial({
      itemName: getVal("item_name", item?.ledger || ""),
      salesLedger: getVal("sales_ledger", ""),
      qty: getVal("qty", qtyFallback),
      rate: getVal("rate", rateFallback),
      rateType: getVal("rate_type", ""),
      baseAmt: getVal("base_amt", fallbackBaseAmt),
      dis1Per: getVal("dis1_per", ""),
      dis1Amt: getVal("dis1_amt", ""),
      dis1Mode: resolveMode("dis1_mode", "dis1_per", "dis1_amt"),
      dis2Per: getVal("dis2_per", ""),
      dis2Amt: getVal("dis2_amt", ""),
      dis2Mode: resolveMode("dis2_mode", "dis2_per", "dis2_amt"),
      add1Per: getVal("add1_per", ""),
      add1Amt: getVal("add1_amt", ""),
      add1Mode: resolveMode("add1_mode", "add1_per", "add1_amt"),
      add2Per: getVal("add2_per", ""),
      add2Amt: getVal("add2_amt", ""),
      add2Mode: resolveMode("add2_mode", "add2_per", "add2_amt"),
      gstRate: resolveItemGstRate(getVal("gst_per", gstRateFallback)),
      taxableAmt: getVal("taxable_amt", fallbackTaxableAmt),
      cgstRate: getVal("cgst_rate", ""),
      cgstAmt: getVal("cgst_amt", item?.cgst || ""),
      sgstRate: getVal("sgst_rate", ""),
      sgstAmt: getVal("sgst_amt", item?.sgst || ""),
      igstRate: getVal("igst_rate", ""),
      igstAmt: getVal("igst_amt", item?.igst || ""),
      description: getVal("description", ""),
    });
    setEditingItemIndex(index);
    popup.open('item');
  };

  const closeItemModal = () => {
    setEditingItemIndex(null);
    setItemModalInitial(null);
    popup.closeSpecific('item');
  };

  const formatPartyDetails = useCallback((data: Record<string, any>) => {
    const gstValue = data?.gst_no || data?.gstin || "";
    const gst = gstValue ? `GSTIN: ${gstValue}` : "";
    const addr1 = data?.addrs1 || data?.addr1 || "";
    const addr2 = data?.addrs2 || data?.addr2 || "";
    const addr3 = data?.addrs3 || data?.addr3 || data?.city || data?._extra?.city || data?._extra?.addr3 || "";
    const pin = data?.pin ? `PIN ${data.pin}` : "";
    const addrParts = [addr1, addr2, addr3, pin].filter(Boolean);
    const addr = addrParts.join(", ");
    return [gst, addr].filter(Boolean).join(" | ");
  }, []);

  const partyDropdownOptions = partyOptions.map((p) => ({ id: p.id, label: p.name, data: p.data }));
  const cashPartyDropdownOptions = cashPartyOptions
    .map((p) => ({ id: p.id, label: p.data?.cashpartyname || "", data: p.data }))
    .filter((opt) => opt.label);
  const shipToOptions = memoType === "Cash"
    ? cashPartyDropdownOptions
    : [{ id: "same-as-billing", label: "Same as Billing", data: null }, ...partyDropdownOptions];
  const itemDropdownOptions = itemOptions.map((p) => ({ id: p.id, label: p.name, data: p.data }));

  const getGstStateCode = (value: string) => {
    if (!value) return "";
    const trimmed = value.trim();
    if (trimmed.length < 2) return "";
    return trimmed.substring(0, 2);
  };

  // --- EFFECT: Auto-calc POS from Party GSTIN ---
  useEffect(() => {
    if (!gstin) {
      setPos("");
      return;
    }
    const code = getGstStateCode(gstin);
    if (!code) {
      setPos("");
      return;
    }
    const mapped = GST_STATE_MAP[code];
    setPos(mapped || "");
  }, [gstin]);

  // --- EFFECT: Auto-calc GST Type from Party vs Ship GSTIN ---
  useEffect(() => {
    if (isSezWithPayment) return;
    const partyCode = getGstStateCode(gstin);
    const shipCode = getGstStateCode(shipGstin || gstin);
    if (!partyCode || !shipCode) return;
    if (partyCode === shipCode) {
      setGstType("Local (CGST+SGST)");
    } else {
      setGstType("Interstate (IGST)");
    }
  }, [gstin, shipGstin, isSezWithPayment]);

  useEffect(() => {
    if (!isSezWithPayment) return;
    if (gstType !== "Interstate (IGST)") {
      setGstType("Interstate (IGST)");
    }
  }, [isSezWithPayment, gstType]);

  useEffect(() => {
    const prevMemoType = prevMemoTypeRef.current;

    if (memoType === "Cash") {
      setPartyName("Cash On Hand");
      setGstin("");
      setPartyLedgerDetails("");
      setShipToName("");
      setShipAddress("");
      setShipGstin("");
      setIsShipSameAsBilling(false);
      prevMemoTypeRef.current = memoType;
      return;
    }

    if (prevMemoType === "Cash") {
      setPartyName("");
      setGstin("");
      setPartyLedgerDetails("");
    }

    prevMemoTypeRef.current = memoType;
  }, [memoType]);

  const handleSelectParty = (option: any) => {
    if (memoType === "Cash") return;
    setPartyName(option.label);
    const details = formatPartyDetails(option.data || {});
    const gstNo = option.data?.gst_no || option.data?.gstin || "";
    setGstin(gstNo);
    setPartyLedgerDetails(details);
    if (isShipSameAsBilling) {
      setShipGstin(gstNo);
    }
  };

  const handleSelectShipTo = (option: any) => {
    setShipToName(option.label);
    if (option.id === "same-as-billing") {
      setShipAddress("");
      setShipGstin(gstin || "");
      setIsShipSameAsBilling(true);
      return;
    }
    setIsShipSameAsBilling(false);
    const details = formatPartyDetails(option.data || {});
    setShipAddress(details);
    setShipGstin(option.data?.gst_no || option.data?.gstin || "");
    if (memoType === "Cash") {
      setPartyLedgerDetails(details);
    }
  };

  useEffect(() => {
    if (!isShipSameAsBilling) return;
    setShipGstin(gstin || "");
  }, [gstin, isShipSameAsBilling]);

  const handleSelectItemRow = (index: number, option: any) => {
    setItems(prev => {
      const next = [...prev];
      let item = { ...next[index] };
      const details = { ...(item.details || {}) };
      item.ledger = option.label;
      if (option.data?.hsn_code) {
          item.ledger = `${option.label} (HSN: ${option.data.hsn_code})`;
      }
      if (option.data?.unit) {
        item.unit = option.data.unit;
        details.unit = option.data.unit;
      }
      if (option.data?.gst_rate !== undefined && option.data?.gst_rate !== null) {
        const itemMasterGstRate = resolveItemGstRate(option.data.gst_rate);
        item.gstRate = itemMasterGstRate;
        details.gst_per = itemMasterGstRate;
      }
      details.item_name = item.ledger;
      if (option.data?.sales_ledger) {
        details.sales_ledger = option.data.sales_ledger;
      }
      item.details = details;
      item = applyEffectiveGstForCalculation(item);
      next[index] = item;
      return next;
    });
  };

  // --- TEMP SHORTCUTS ---
  useEffect(() => {
    const handleTempShortcuts = (e: KeyboardEvent) => {
      if (!e.altKey) return; 
      if (['1','2','3','4','5','6'].includes(e.key)) e.preventDefault();

      switch (e.key) {
        case '1': popup.open('ledger'); break;
        case '2': popup.open('item'); break;
        case '3': popup.open('item-master'); break;
        case '4': popup.open('cash-party'); break;
        case '5': popup.open('transport'); break;
        case '6': popup.open('freight'); break; 
      }
    };
    window.addEventListener('keydown', handleTempShortcuts);
    return () => window.removeEventListener('keydown', handleTempShortcuts);
  }, [popup]);

  // --- SAVE ---
  const handleSave = async () => {
      if (!partyName.trim()) { toast.error("Party Name Required"); return; }
      setIsSaving(true);
      
      const payload = {
        invoice_no: billNo,
        date: date,
        party_name: partyName,
        total_amount: finalBillAmount,
        invoice_data: { 
            billSeries,
            billNo,
            creditDays,
            gstin,
            vehicleNo,
            remarks,
            gstType,
            pos,
            salesType,
            refIgst,
            memoType,
            items,
            postTax1,
            postTax2,
            shipToName,
            shipAddress,
            shipGstin,
            isShipSameAsBilling,
            partyLedgerDetails,
            poNo,
            poDate,
            challanNo,
            challanDate,
            eWayBillNo,
            transporter,
            freightType,
            lrNo,
            tdsFlag,
            gstTdsFlag,
        }
      };

      try {
        const response = await fetch('http://localhost:8000/invoice', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (response.ok) {
            toast.success("SUCCESS: Invoice saved!");
            sessionStorage.removeItem("invoice_draft");
        } else {
            const err = await response.json();
            toast.error(`ERROR: ${JSON.stringify(err)}`);
        }
      } catch (e) {
        toast.error("ERROR: Backend unreachable.");
      } finally {
        setIsSaving(false);
      }
  };

  const formatDateForFile = (value: Date) => {
    const d = String(value.getDate()).padStart(2, '0');
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const y = value.getFullYear();
    return `${d}-${m}-${y}`;
  };

  const getExportRange = (saleinv: any[]) => {
    let min: Date | null = null;
    let max: Date | null = null;
    for (const inv of saleinv) {
      if (!inv || typeof inv !== "object") continue;
      const dt = parseInvoiceDate(String(inv.invdt || ""));
      if (!dt) continue;
      if (!min || dt < min) min = dt;
      if (!max || dt > max) max = dt;
    }
    const fallback = parseInvoiceDate(date) || new Date();
    return { start: min || fallback, end: max || fallback };
  };

  const handleExport = async () => {
    try {
      const response = await fetch('http://localhost:8000/invoice/export');
      if (!response.ok) {
        const errText = await response.text();
        toast.error(errText ? `ERROR: ${errText}` : "ERROR: Export failed.");
        return;
      }
      const data = await response.json();
      const saleinv = Array.isArray(data?.saleinv) ? data.saleinv : [];
      const { start, end } = getExportRange(saleinv);
      const fileName = `Sales_Tax_Invoice_${formatDateForFile(start)}_To_${formatDateForFile(end)}.Json`;
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error("ERROR: Export failed.");
    }
  };

  useEffect(() => { 
    setTimeout(() => { if (dateRef.current) { dateRef.current.focus(); dateRef.current.select(); } }, 50); 
  }, []);

  const getContainerStyle = () => isCompact 
    ? 'border border-gray-300 p-2 bg-white gap-1 rounded-none' 
    : 'border border-blue-100/50 p-4 bg-[#f0f0f0] gap-2 rounded-lg';

  return (
    <div className="h-screen bg-white flex flex-col font-sans text-gray-900 overflow-hidden relative">
      
      {/* XP STACKING ORDER FIX */}
      <ItemModal 
        isOpen={popup.isOpen('item')} 
        onClose={closeItemModal} 
        onAdd={handleAddItemFromModal}
        onOpenItemMaster={() => popup.open('item-master')}
        isCompact={isCompact}
        itemOptions={itemDropdownOptions}
        gstType={gstType}
        mode={editingItemIndex !== null ? "edit" : "add"}
        initialData={itemModalInitial || undefined}
      />

      <ItemMasterModal isOpen={popup.isOpen('item-master')} onClose={() => popup.closeSpecific('item-master')} onSuccess={fetchItems} isCompact={isCompact} />
      <CashPartyMasterModal isOpen={popup.isOpen('cash-party')} onClose={() => popup.closeSpecific('cash-party')} onSuccess={fetchCashParties} isCompact={isCompact} />
      <TransportMasterModal isOpen={popup.isOpen('transport')} onClose={() => popup.closeSpecific('transport')} isCompact={isCompact} />
      <LedgerModal isOpen={popup.isOpen('ledger')} onClose={() => popup.closeSpecific('ledger')} onSuccess={fetchParties} isCompact={isCompact} />
      <FreightEntryModal isOpen={popup.isOpen('freight')} onClose={() => popup.closeSpecific('freight')} isCompact={isCompact} />

      <header className="px-4 py-2 border-b border-gray-100 flex flex-wrap justify-between items-center shrink-0 bg-white z-20 gap-2">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="hover:bg-gray-100 rounded-full p-1.5 text-gray-400 hover:text-gray-900 transition-colors nav-btn"><ArrowLeft className="w-4 h-4" /></button>
          <div className="flex items-baseline gap-2">
            <h1 className="text-lg font-black text-gray-900 tracking-tight leading-none">SALES ENTRY <span className="text-gray-400 font-medium text-base">#{billNo}</span></h1>
            <span className="text-[10px] font-bold text-yellow-600 bg-yellow-50 px-1.5 py-0.5 rounded border border-yellow-100">DRAFT</span>
          </div>
        </div>
        <div className="flex items-center gap-2 relative">
            <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200 mr-2">
                <button onClick={() => setDensity('regular')} className={`p-1 rounded ${!isCompact ? 'bg-white shadow text-black' : 'text-gray-400 hover:text-black'}`}><Maximize2 className="w-3.5 h-3.5" /></button>
                <button onClick={() => setDensity('compact')} className={`p-1 rounded ${isCompact ? 'bg-white shadow text-black' : 'text-gray-400 hover:text-black'}`}><Minimize2 className="w-3.5 h-3.5" /></button>
            </div>

            {/* BURGER MENU */}
            <div className="relative" ref={menuRef}>
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)} 
                className="nav-btn px-2 py-1.5 bg-white border border-gray-200 text-gray-700 rounded hover:bg-gray-50 flex items-center justify-center mr-2"
              >
                <Menu className="w-4 h-4" />
              </button>
              {isMenuOpen && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-gray-200 shadow-xl rounded-lg z-50 overflow-hidden flex flex-col py-1 animate-in fade-in zoom-in duration-200">
                  {[
                    { key: '1', label: '1. Ledger', action: 'ledger' },
                    { key: '2', label: '2. Add Item', action: 'item' },
                    { key: '3', label: '3. Item Master', action: 'item-master' },
                    { key: '4', label: '4. Cash Party', action: 'cash-party' },
                    { key: '5', label: '5. Transport', action: 'transport' },
                    { key: '6', label: '6. Freight', action: 'freight' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      onClick={() => {
                        popup.open(item.action as any);
                        setIsMenuOpen(false);
                      }}
                      className="text-left px-4 py-2 text-[10px] font-bold uppercase text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button onClick={handleSave} disabled={isSaving} className="nav-btn px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded text-[10px] font-bold uppercase hover:bg-gray-50 flex items-center gap-1.5 disabled:opacity-50">
                <Save className={`w-3.5 h-3.5 ${isSaving ? 'animate-spin' : ''}`} /> 
                {isSaving ? 'Saving...' : 'Save'}
            </button>
            <button onClick={handleExport} className="nav-btn px-3 py-1.5 bg-white border border-blue-200 text-blue-700 rounded text-[10px] font-bold uppercase hover:bg-blue-50 flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export
            </button>
            <button onClick={() => {
                if (confirm("Clear entire invoice?")) {
                    setBillSeries("MAIN");
                    setBillNo(105); 
                    
                    const today = new Date();
                    const d = String(today.getDate()).padStart(2, '0');
                    const m = String(today.getMonth() + 1).padStart(2, '0');
                    const y = today.getFullYear();
                    setDate(`${d}/${m}/${y}`);
                    
                    setPartyName("");
                    setGstin("");
                    setPartyLedgerDetails("");
                    setShipToName("");
                    setShipAddress("");
                    setShipGstin("");
                    setIsShipSameAsBilling(false);
                    setMemoType("Debit");
                    setVehicleNo("");
                    setCreditDays("30");
                    setRemarks("");
                    setPos("");
                    setGstType("Local (CGST+SGST)");
                    setSalesType("Regular");
                    setRefIgst(REF_IGST_DEFAULT);
                    
                    // Clear Other Details
                    setPoNo("");
                    setPoDate("");
                    setChallanNo("");
                    setChallanDate("");
                    setEWayBillNo("");
                    setTransporter("");
                    setFreightType("To Pay");
                    setLrNo("");
                    setTdsFlag("No");
                    setGstTdsFlag("No");
                    
                    setPostTax1({ per: "", amt: "", ledger: "", mode: "amt" });
                    setPostTax2({ per: "", amt: "", ledger: "", mode: "amt" });

                    setItems([{ id: Date.now(), ledger: '', unit: 'PCS', qty: '', rate: '', gstRate: '', amount: 0, cgst: '', sgst: '', igst: '', total: 0, dis1: '', dis2: '', add1: '', add2: '' }]);
                    sessionStorage.removeItem("invoice_draft");
                }
            }} className="nav-btn px-3 py-1.5 bg-white border border-red-200 text-red-600 rounded text-[10px] font-bold uppercase hover:bg-red-50 flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
            <button className="nav-btn px-4 py-1.5 bg-black text-white rounded text-[10px] font-bold uppercase hover:bg-gray-800 flex items-center gap-1.5"><Send className="w-3.5 h-3.5" /> Push</button>
        </div>
      </header>

      <main className={`flex-1 overflow-y-auto flex flex-col bg-white ${isCompact ? 'p-1 gap-1' : 'p-2 gap-1.5'}`}>
        
        <div className={`flex flex-col lg:flex-row ${isCompact ? 'gap-1' : 'gap-4'}`}>
            <div className={`w-full lg:w-[60%] flex flex-col ${getContainerStyle()}`}>
                <div className="flex items-center justify-between border-b border-gray-200 pb-1 mb-2">
                    <h3 className={`${isCompact ? 'text-[8px]' : 'text-[10px]'} font-black text-gray-700 uppercase tracking-widest`}>Billing Details</h3>
                </div>
                
	                <SaralRow label="Bill Book & No." isCompact={isCompact}>
	                    <div className="w-24 shrink-0">
	                        <select value={billSeries} onChange={(e) => setBillSeries(e.target.value)} className={`w-full bg-transparent border-b border-gray-300 font-bold text-gray-900 outline-none focus:border-blue-600 focus:bg-white/50 ${isCompact ? 'text-[8px] py-0' : 'text-xs py-0.5'}`}><option>MAIN</option><option>GST</option></select>
	                    </div>
	                    <GhostInput value={billNo} readOnly className="w-16 text-center shrink-0" mono isCompact={isCompact} />
	                    <GhostInput value={`${billSeries}-${billNo}`} readOnly className="w-28 text-center bg-gray-50 shrink-0" mono isCompact={isCompact} />
	                    <div className="ml-auto flex items-center gap-2 shrink-0">
	                        <div className={`font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Bill Date</div>
	                        <GhostDateInput ref={dateRef} value={date} onChange={(e:any) => setDate(e.target.value)} className="w-24" isCompact={isCompact} />
	                    </div>
	                    <div className="flex items-center gap-2 shrink-0">
	                        <div className={`font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Sales Type</div>
	                        <GhostSelect
	                            value={salesType}
	                            onChange={(e:any) => setSalesType(e.target.value)}
	                            options={[
	                              "Regular",
	                              "Deemed Export",
	                              SEZ_EXPORT_WITH_PAYMENT_SALES_TYPE,
	                              SEZ_EXPORT_WITHOUT_PAYMENT_SALES_TYPE,
	                              "Merchant Export",
	                            ]}
	                            isCompact={isCompact}
	                            className="w-32"
	                        />
	                    </div>
	                </SaralRow>

	                <SaralRow label="Party Name" isCompact={isCompact}>
	                    <SearchDropdown
	                      value={partyName}
                      onChange={(e: any) => { 
                        if (memoType === "Cash") return;
                        setPartyName(e.target.value); 
                        setGstin(""); 
                        setPartyLedgerDetails(""); 
                        if (isShipSameAsBilling) setShipGstin("");
                      }}
                      onSelect={handleSelectParty}
	                      options={partyDropdownOptions}
	                      placeholder="Start typing name..."
	                      isCompact={isCompact}
		                      className="w-full sm:flex-[0_0_70%] min-w-0"
			                      disabled={memoType === "Cash"}
	                      onKeyDown={(e: any) => {
	                        if (e.key === '+') {
	                           e.preventDefault();
	                           popup.open('ledger');
	                        }
	                      }}
	                    />
	                    <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end sm:ml-auto">
	                        {isSezExport && (
	                          <>
	                            <div className={`font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Ref. IGST</div>
	                            <GhostSelect
	                                value={refIgst}
	                                onChange={(e:any) => setRefIgst(e.target.value)}
	                                options={["Yes", "No"]}
	                                isCompact={isCompact}
	                                className="w-14"
	                            />
	                          </>
	                        )}
	                        <div className={`font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Memo</div>
	                        <GhostSelect
	                            value={memoType}
	                            onChange={(e:any) => setMemoType(e.target.value)}
	                            options={["Debit", "Cash"]}
	                            isCompact={isCompact}
	                            className="w-20"
	                        />
	                    </div>
	                </SaralRow>

                <div className={`flex items-center ${isCompact ? 'mb-1' : 'mb-2'}`}>
                    <div className={`w-28 shrink-0 text-right pr-3 font-bold uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'} ${memoType === "Cash" ? 'text-gray-400' : 'text-blue-800'}`}>Party Ledger</div>
                    <div className="relative w-full">
                         <GhostTextArea
                           value={partyLedgerDetails}
                           readOnly
                           placeholder="GSTIN + Full Address"
                           isCompact={isCompact}
                           className="w-full"
                            style={{ height: isCompact ? 26 : 40 }}
                            onKeyDown={(e: any) => {
                             if (memoType === "Cash") return;
                             if (e.key === '+') {
                                e.preventDefault();
                                popup.open('ledger');
                            }
                           }}
                         />
                         <button
                           onClick={() => popup.open('ledger')}
                           disabled={memoType === "Cash"}
                           className={`absolute right-0 top-0 text-blue-600 hover:scale-110 active:scale-95 transition-transform nav-btn ${memoType === "Cash" ? 'opacity-40 pointer-events-none' : ''}`}
                         >
                           <Plus className="w-3.5 h-3.5" />
                         </button>
                    </div>
                </div>

                <SaralRow label={memoType === "Cash" ? "Cash Party" : "Ship To"} isCompact={isCompact}>
                    <SearchDropdown
                      value={shipToName}
                      onChange={(e: any) => { 
                        setShipToName(e.target.value); 
                        setShipAddress(""); 
                        setShipGstin("");
                        setIsShipSameAsBilling(false);
                      }}
                      onSelect={handleSelectShipTo}
                      options={shipToOptions}
                      placeholder="Select party..."
                      isCompact={isCompact}
                      className="flex-1"
                    />
                </SaralRow>
                 <SaralRow label="Ship Address" isCompact={isCompact}>
                    <GhostTextArea
                      value={shipAddress}
                      readOnly
                      placeholder="GSTIN + Full Address"
                      isCompact={isCompact}
                      className="flex-1"
                      style={{ height: isCompact ? 26 : 40 }}
                    />
                </SaralRow>
            </div>

            <div className={`w-full lg:w-[40%] flex flex-col ${getContainerStyle()}`}>
                <div className="flex items-center justify-between border-b border-gray-200 pb-1 mb-2">
                    <h3 className={`${isCompact ? 'text-[8px]' : 'text-[10px]'} font-black text-gray-700 uppercase tracking-widest`}>Logistics & Refs</h3>
                </div>
                
                <SaralRow label="P.O.S." isCompact={isCompact}>
                     <GhostSelect value={pos} onChange={(e:any) => setPos(e.target.value)} options={GST_STATE_OPTIONS} isCompact={isCompact} className="flex-1" />
                </SaralRow>

                <SaralRow label="GST Type" isCompact={isCompact}>
                     <GhostSelect value={gstType} onChange={(e:any) => setGstType(e.target.value)} options={['Local (CGST+SGST)', 'Interstate (IGST)', 'Export (Null)']} isCompact={isCompact} className="flex-1" />
                </SaralRow>

                <SaralRow label="P.O. No." isCompact={isCompact}>
                    <GhostInput value={poNo} onChange={(e:any) => setPoNo(e.target.value)} placeholder="P.O. No." mono isCompact={isCompact} className="flex-1" />
                    <GhostDateInput value={poDate} onChange={(e:any) => setPoDate(e.target.value)} className="w-24 text-center" isCompact={isCompact} />
                </SaralRow>

                <SaralRow label="Challan No." isCompact={isCompact}>
                    <GhostInput value={challanNo} onChange={(e:any) => setChallanNo(e.target.value)} placeholder="Challan No." mono isCompact={isCompact} className="flex-1" />
                    <GhostDateInput value={challanDate} onChange={(e:any) => setChallanDate(e.target.value)} className="w-24 text-center" isCompact={isCompact} />
                </SaralRow>

                <SaralRow label="Vehicle No." isCompact={isCompact}>
                    <GhostInput value={vehicleNo} onChange={(e:any) => setVehicleNo(e.target.value)} placeholder="GJ-01-XX" mono isCompact={isCompact} className="flex-1" />
                    <div className={`w-14 shrink-0 text-right pr-2 font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Credit</div>
                    <GhostInput value={creditDays} onChange={(e:any) => setCreditDays(e.target.value)} placeholder="30" mono isCompact={isCompact} className="w-12 text-right" />
                    <div className="text-[9px] font-mono font-bold text-gray-400 bg-gray-50 px-1 py-0.5 rounded">{getDueDate()}</div>
                </SaralRow>

                <SaralRow label="E-Way Bill No." isCompact={isCompact}>
                    <GhostInput value={eWayBillNo} onChange={(e:any) => setEWayBillNo(e.target.value)} placeholder="-" mono isCompact={isCompact} className="flex-1" />
                </SaralRow>
            </div>
        </div>

        {/* ITEM GRID */}
        <div className={`flex-1 flex flex-col overflow-hidden min-h-[200px] ${getContainerStyle()}`}>
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-gray-200 bg-gray-50/50">
                <h3 className={`${isCompact ? 'text-[8px]' : 'text-[10px]'} font-black text-gray-700 uppercase tracking-widest`}>Item Details</h3>
                <div className="flex gap-2">
                    <button onClick={openItemModal} className="nav-btn flex items-center gap-1 px-2 py-1 bg-blue-600 text-white rounded text-[9px] font-bold uppercase hover:bg-blue-700 transition-colors shadow-sm active:scale-95"><Plus className="w-3 h-3" /> Add Item</button>
                    <div className="relative" ref={configRef}>
                        <button onClick={() => setIsConfigOpen(!isConfigOpen)} className="nav-btn flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 text-gray-600 rounded text-[9px] font-bold uppercase hover:bg-gray-50 transition-colors"><Settings className="w-3 h-3" /> Config</button>
                        {isConfigOpen && (
                            <div className="absolute top-full right-0 mt-1 w-48 bg-white border border-gray-200 shadow-xl rounded-lg z-50 p-2 flex flex-col gap-1 animate-in fade-in zoom-in duration-100">
                                <div className="text-[10px] font-bold text-gray-500 uppercase mb-1 border-b border-gray-100 pb-1">Visible Columns</div>
                                <label className="flex items-center gap-2 text-[10px] cursor-pointer hover:bg-gray-50 p-0.5 rounded"><input type="checkbox" checked={gridConfig.showUnit} onChange={e => setGridConfig({...gridConfig, showUnit: e.target.checked})} /> Unit</label>
                                <label className="flex items-center gap-2 text-[10px] cursor-pointer hover:bg-gray-50 p-0.5 rounded"><input type="checkbox" checked={gridConfig.showDis1} onChange={e => setGridConfig({...gridConfig, showDis1: e.target.checked})} /> Discount 1</label>
                                <label className="flex items-center gap-2 text-[10px] cursor-pointer hover:bg-gray-50 p-0.5 rounded"><input type="checkbox" checked={gridConfig.showDis2} onChange={e => setGridConfig({...gridConfig, showDis2: e.target.checked})} /> Discount 2</label>
                                <label className="flex items-center gap-2 text-[10px] cursor-pointer hover:bg-gray-50 p-0.5 rounded"><input type="checkbox" checked={gridConfig.showAdd1} onChange={e => setGridConfig({...gridConfig, showAdd1: e.target.checked})} /> Add 1</label>
                                <label className="flex items-center gap-2 text-[10px] cursor-pointer hover:bg-gray-50 p-0.5 rounded"><input type="checkbox" checked={gridConfig.showAdd2} onChange={e => setGridConfig({...gridConfig, showAdd2: e.target.checked})} /> Add 2</label>
                                <div className="h-px bg-gray-100 my-1"></div>
                                <label className="flex items-center gap-2 text-[10px] cursor-pointer hover:bg-gray-50 p-0.5 rounded"><input type="checkbox" checked={gridConfig.showCgst} onChange={e => setGridConfig({...gridConfig, showCgst: e.target.checked})} /> CGST</label>
                                <label className="flex items-center gap-2 text-[10px] cursor-pointer hover:bg-gray-50 p-0.5 rounded"><input type="checkbox" checked={gridConfig.showSgst} onChange={e => setGridConfig({...gridConfig, showSgst: e.target.checked})} /> SGST</label>
                                <label className="flex items-center gap-2 text-[10px] cursor-pointer hover:bg-gray-50 p-0.5 rounded"><input type="checkbox" checked={gridConfig.showIgst} onChange={e => setGridConfig({...gridConfig, showIgst: e.target.checked})} /> IGST</label>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex-1 overflow-x-auto">
                <div className="min-w-[800px]">
                    <div 
                        className={`grid gap-0 border-b border-gray-200 sticky top-0 z-10 font-bold text-gray-600 uppercase tracking-wider text-center ${isCompact ? 'text-[8px] bg-gray-100' : 'text-[9px] bg-blue-100/50'}`}
                        style={{ gridTemplateColumns: `30px 1fr ${gridConfig.showUnit ? '50px' : ''} 50px 70px ${gridConfig.showDis1 ? '60px' : ''} ${gridConfig.showDis2 ? '60px' : ''} ${gridConfig.showAdd1 ? '60px' : ''} ${gridConfig.showAdd2 ? '60px' : ''} 50px 80px ${gridConfig.showCgst ? '60px' : ''} ${gridConfig.showSgst ? '60px' : ''} ${gridConfig.showIgst ? '60px' : ''} 80px 30px` }}
                    >
                        <div className="py-1">Sr.</div>
                        <div className="py-1 text-left pl-2 border-l border-gray-300">Item Ledger</div>
                        {gridConfig.showUnit && <div className="py-1 border-l border-gray-300">Unit</div>}
                        <div className="py-1 border-l border-gray-300">Qty</div>
                        <div className="py-1 border-l border-gray-300">Rate</div>
                        {gridConfig.showDis1 && <div className="py-1 border-l border-gray-300">Dis1</div>}
                        {gridConfig.showDis2 && <div className="py-1 border-l border-gray-300">Dis2</div>}
                        {gridConfig.showAdd1 && <div className="py-1 border-l border-gray-300">Add1</div>}
                        {gridConfig.showAdd2 && <div className="py-1 border-l border-gray-300">Add2</div>}
                        <div className="py-1 border-l border-gray-300">GST%</div>
                        <div className="py-1 border-l border-gray-300">Amount</div>
                        {gridConfig.showCgst && <div className="py-1 border-l border-gray-300">CGST</div>}
                        {gridConfig.showSgst && <div className="py-1 border-l border-gray-300">SGST</div>}
                        {gridConfig.showIgst && <div className="py-1 border-l border-gray-300">IGST</div>}
                        <div className="py-1 border-l border-gray-300">Total</div>
                        <div className="py-1 border-l border-gray-300"></div>
                    </div>
                    <div className="divide-y divide-gray-100">
                        {items.map((item, index) => (
                            <div 
                                key={item.id} 
                                className={`grid gap-0 items-center transition-colors group ${isCompact ? 'text-[8px]' : 'text-[10px]'} ${index % 2 === 0 ? 'bg-white hover:bg-white/80' : 'bg-blue-100/60 hover:bg-blue-200/50'}`}
                                style={{ gridTemplateColumns: `30px 1fr ${gridConfig.showUnit ? '50px' : ''} 50px 70px ${gridConfig.showDis1 ? '60px' : ''} ${gridConfig.showDis2 ? '60px' : ''} ${gridConfig.showAdd1 ? '60px' : ''} ${gridConfig.showAdd2 ? '60px' : ''} 50px 80px ${gridConfig.showCgst ? '60px' : ''} ${gridConfig.showSgst ? '60px' : ''} ${gridConfig.showIgst ? '60px' : ''} 80px 30px` }}
                            >
                                <div className="text-center font-mono text-gray-400 py-1">{index + 1}</div>
                                <div className="border-l border-transparent focus-within:border-blue-100 px-1">
                                    <SearchDropdown
                                      value={item.ledger}
                                      onChange={(e: any) => updateItem(index, 'ledger', e.target.value)}
                                      onSelect={(option: any) => handleSelectItemRow(index, option)}
                                      options={itemDropdownOptions}
                                      placeholder="Select item..."
                                      isCompact={isCompact}
                                      className="w-full"
                                    />
                                </div>
                                {gridConfig.showUnit && <input type="text" value={item.unit} onChange={(e) => updateItem(index, 'unit', e.target.value)} className="w-full text-center bg-transparent font-bold text-gray-500 outline-none py-1 border-l border-gray-200" />}
                                <input type="text" value={item.qty} onChange={(e) => updateItem(index, 'qty', e.target.value)} className="w-full text-right bg-transparent font-mono font-bold text-blue-600 outline-none py-1 border-l border-gray-200" placeholder="0" />
                                <input type="text" value={item.rate} onChange={(e) => updateItem(index, 'rate', e.target.value)} className="w-full text-right bg-transparent font-mono font-medium text-gray-700 outline-none py-1 border-l border-gray-200" placeholder="0.00" />
                                {gridConfig.showDis1 && <input type="text" value={item.dis1} onChange={(e) => updateItem(index, 'dis1', e.target.value)} className="w-full text-right bg-transparent font-mono text-red-500 outline-none py-1 border-l border-gray-200" placeholder="0" />}
                                {gridConfig.showDis2 && <input type="text" value={item.dis2} onChange={(e) => updateItem(index, 'dis2', e.target.value)} className="w-full text-right bg-transparent font-mono text-red-500 outline-none py-1 border-l border-gray-200" placeholder="0" />}
                                {gridConfig.showAdd1 && <input type="text" value={item.add1} onChange={(e) => updateItem(index, 'add1', e.target.value)} className="w-full text-right bg-transparent font-mono text-green-600 outline-none py-1 border-l border-gray-200" placeholder="0" />}
                                {gridConfig.showAdd2 && <input type="text" value={item.add2} onChange={(e) => updateItem(index, 'add2', e.target.value)} className="w-full text-right bg-transparent font-mono text-green-600 outline-none py-1 border-l border-gray-200" placeholder="0" />}
                                <input
                                  type="text"
                                  value={isMerchantExport ? MERCHANT_EXPORT_GST_RATE : (isSezWithoutPayment ? SEZ_EXPORT_WITHOUT_PAYMENT_GST_RATE : item.gstRate)}
                                  onChange={(e) => updateItem(index, 'gstRate', e.target.value)}
                                  readOnly={isMerchantExport || isSezWithoutPayment}
                                  className="w-full text-right bg-transparent font-mono font-bold text-gray-700 outline-none py-1 border-l border-gray-200"
                                  placeholder="18"
                                />
                                <div className="text-center font-mono font-bold text-gray-900 py-1 border-l border-gray-200 bg-white/20">{item.amount.toFixed(2)}</div>
                                {gridConfig.showCgst && <input type="text" value={item.cgst} onChange={(e) => updateItem(index, 'cgst', e.target.value)} className="w-full text-right bg-transparent font-mono text-gray-500 outline-none py-1 border-l border-gray-200" placeholder="0" />}
                                {gridConfig.showSgst && <input type="text" value={item.sgst} onChange={(e) => updateItem(index, 'sgst', e.target.value)} className="w-full text-right bg-transparent font-mono text-gray-500 outline-none py-1 border-l border-gray-200" placeholder="0" />}
                                {gridConfig.showIgst && <input type="text" value={item.igst} onChange={(e) => updateItem(index, 'igst', e.target.value)} className="w-full text-right bg-transparent font-mono text-gray-500 outline-none py-1 border-l border-gray-200" placeholder="0" />}
                                <div className="text-center font-mono font-black text-gray-900 py-1 border-l border-gray-200 bg-white/40">{item.total.toFixed(2)}</div>
                                <button onClick={() => openItemModalForEdit(index)} className="nav-btn flex items-center justify-center text-gray-300 hover:text-blue-500 py-1 border-l border-gray-200"><Edit className="w-3 h-3" /></button>
                            </div>
                        ))}
                        <button id="add-row-btn" onClick={() => setItems([...items, { id: Date.now(), ledger: '', unit: 'PCS', qty: '', rate: '', gstRate: '', amount: 0, cgst: '', sgst: '', igst: '', total: 0, dis1: '', dis2: '', add1: '', add2: '' }])} className="w-full flex items-center justify-center py-2 bg-gray-50 hover:bg-blue-50 border-t border-gray-200 group transition-all text-gray-400 hover:text-blue-600 focus:bg-blue-100 focus:text-blue-700 focus:outline-none nav-btn">
                            <Plus className="w-4 h-4 mr-2" /> <span className="text-[10px] font-bold uppercase tracking-widest">Add New Item (Enter)</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        {/* BOTTOM SECTION */}
        <div className={`flex flex-col lg:flex-row shrink-0 ${isCompact ? 'gap-1' : 'gap-4'}`}>
            <div className={`w-full lg:w-[65%] flex flex-col ${getContainerStyle()}`}>
                <div className="flex items-center justify-between border-b border-gray-200 pb-1 mb-2">
                    <h3 className={`${isCompact ? 'text-[8px]' : 'text-[10px]'} font-black text-gray-700 uppercase tracking-widest`}>Tax & Final Amount</h3>
                </div>
                
                <div className="flex flex-col md:flex-row gap-4 md:gap-8">
                    <div className="flex-1 flex flex-col">
                        <SaralRow label="Amount" isCompact={isCompact}>
                            <GhostInput value={totals.amount.toFixed(2)} placeholder="0.00" mono readOnly isCompact={isCompact} className="flex-1 text-right" />
                        </SaralRow>
                        <SaralRow label="CGST Amt" isCompact={isCompact}>
                            <GhostInput value={totals.cgst.toFixed(2)} placeholder="0.00" mono readOnly isCompact={isCompact} className="flex-1 text-right" />
                        </SaralRow>
                        <SaralRow label="SGST Amt" isCompact={isCompact}>
                            <GhostInput value={totals.sgst.toFixed(2)} placeholder="0.00" mono readOnly isCompact={isCompact} className="flex-1 text-right" />
                        </SaralRow>
                    </div>

                    <div className="flex-1 flex flex-col">
                        <SaralRow label="IGST Amt" isCompact={isCompact}>
                            <GhostInput value={totals.igst.toFixed(2)} placeholder="0.00" mono readOnly isCompact={isCompact} className="flex-1 text-right" />
                        </SaralRow>
                        <SaralRow label="Round Off" isCompact={isCompact}>
                            <GhostInput placeholder="0.00" mono isCompact={isCompact} className="flex-1 text-right" />
                        </SaralRow>
                        <SaralRow label="BILL AMT" isCompact={isCompact}>
                            <GhostInput 
                                value={Math.round(finalBillAmount).toFixed(2)}
                                placeholder="0.00" 
                                mono 
                                readOnly
                                isCompact={isCompact} 
                                className="flex-1 text-right font-black text-blue-700 text-lg" 
                            />
                        </SaralRow>
                    </div>
                </div>

                <div className={`mt-2 border-t border-dashed border-gray-200 ${isCompact ? 'pt-1' : 'pt-2'}`}>
                    <div className={`flex items-center gap-2 ${isCompact ? 'mb-1' : 'mb-2'}`}>
                        <div className={`w-28 shrink-0 text-right pr-3 font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Post Tax 1</div>
                        <GhostInput value={postTax1.per} onChange={(e:any) => handlePostTax1Per(e.target.value)} placeholder="%" mono isCompact={isCompact} className="w-16 text-right" />
                        <GhostInput value={postTax1.amt} onChange={(e:any) => handlePostTax1Amt(e.target.value)} placeholder="Amt" mono isCompact={isCompact} className="w-16 text-right" />
                        <SearchDropdown
                            value={postTax1.ledger}
                            onChange={(e: any) => setPostTax1(prev => ({ ...prev, ledger: e.target.value }))}
                            onSelect={(opt: any) => setPostTax1(prev => ({ ...prev, ledger: opt.label }))}
                            options={partyDropdownOptions}
                            placeholder="Select Ledger Name..."
                            isCompact={isCompact}
                            className="flex-1"
                            openUp
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <div className={`w-28 shrink-0 text-right pr-3 font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Post Tax 2</div>
                        <GhostInput value={postTax2.per} onChange={(e:any) => handlePostTax2Per(e.target.value)} placeholder="%" mono isCompact={isCompact} className="w-16 text-right" />
                        <GhostInput value={postTax2.amt} onChange={(e:any) => handlePostTax2Amt(e.target.value)} placeholder="Amt" mono isCompact={isCompact} className="w-16 text-right" />
                        <SearchDropdown
                            value={postTax2.ledger}
                            onChange={(e: any) => setPostTax2(prev => ({ ...prev, ledger: e.target.value }))}
                            onSelect={(opt: any) => setPostTax2(prev => ({ ...prev, ledger: opt.label }))}
                            options={partyDropdownOptions}
                            placeholder="Select Ledger Name..."
                            isCompact={isCompact}
                            className="flex-1"
                            openUp
                        />
                    </div>
                </div>
            </div>

            <div className={`w-full lg:w-[35%] flex flex-col ${getContainerStyle()}`}>
                <div className="flex items-center justify-between border-b border-gray-200 pb-1 mb-1">
                    <h3 className={`${isCompact ? 'text-[8px]' : 'text-[10px]'} font-black text-gray-700 uppercase tracking-widest`}>Other Details</h3>
                </div>

                <div className={`flex items-center ${isCompact ? 'mb-1' : 'mb-2'}`}>
                    <div className={`w-24 shrink-0 text-left font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Transport</div>
                    <GhostSearch 
                        value={transporter}
                        onChange={(e:any) => setTransporter(e.target.value)}
                        placeholder="Select Transporter..." 
                        isCompact={isCompact} 
                        className="flex-1" 
                        onKeyDown={(e: any) => {
                            if (e.key === '+') {
                               e.preventDefault();
                               popup.open('transport');
                            }
                        }}
                    />
                </div>

                <div className={`flex items-center ${isCompact ? 'mb-1' : 'mb-2'}`}>
                    <div className={`w-24 shrink-0 text-left font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Freight Info</div>
                    <GhostSelect value={freightType} onChange={(e:any) => setFreightType(e.target.value)} options={['To Pay', 'Paid', 'None']} isCompact={isCompact} className="w-20" />
                    <button 
                        onClick={() => popup.open('freight')}
                        className={`mx-1 bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 font-bold rounded shadow-sm transition-all active:scale-95 ${isCompact ? 'text-[8px] px-2 py-0.5' : 'text-[10px] px-3 py-1'}`}
                    >
                        Freight
                    </button>
                    <GhostInput 
                        value={lrNo}
                        onChange={(e:any) => setLrNo(e.target.value)}
                        placeholder="L.R. No." 
                        mono 
                        isCompact={isCompact} 
                        className="flex-1" 
                        onKeyDown={(e: any) => {
                            if (e.key === '+') {
                               e.preventDefault();
                               popup.open('freight');
                            }
                        }}
                    />
                </div>

                <div className={`flex items-center ${isCompact ? 'mb-1' : 'mb-2'}`}>
                    <div className={`w-24 shrink-0 text-left font-bold text-blue-800 uppercase leading-none ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>TDS / GST</div>
                    <GhostSelect value={tdsFlag} onChange={(e:any) => setTdsFlag(e.target.value)} options={['No', 'Yes']} isCompact={isCompact} className="w-16" />
                    <GhostInput placeholder="0.00" mono isCompact={isCompact} className="w-20 text-right" />
                    <div className={`shrink-0 font-bold text-blue-800 uppercase leading-none mx-1 ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>GST TDS</div>
                    <GhostSelect value={gstTdsFlag} onChange={(e:any) => setGstTdsFlag(e.target.value)} options={['No', 'Yes']} isCompact={isCompact} className="w-16" />
                </div>

                <div className="flex-1 flex flex-col mt-1">
                    <label className={`${isCompact ? 'text-[7px] mb-0' : 'text-[9px] mb-0.5'} font-bold uppercase tracking-widest block text-blue-600`}>Narration / Remarks</label>
                    <textarea 
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        className={`w-full flex-1 bg-white/50 border border-gray-300 rounded p-2 font-medium outline-none focus:border-blue-600 focus:bg-white focus:shadow-sm resize-none ${isCompact ? 'text-[8px]' : 'text-xs'}`} 
                        placeholder="Enter remarks..."
                    ></textarea>
                </div>
            </div>
        </div>

      </main>
    </div>
  );
}

