import { InvoiceItem } from "../_types/invoice";

export const parseInvoiceDate = (value: string): Date | null => {
  const parts = value.split('/');
  if (parts.length !== 3) return null;
  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const year = Number(parts[2]);
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) return null;
  const dateObj = new Date(year, month - 1, day);
  if (
    dateObj.getFullYear() !== year ||
    dateObj.getMonth() !== month - 1 ||
    dateObj.getDate() !== day
  ) {
    return null;
  }
  return dateObj;
};

export const parseNumericInput = (value: any): number | undefined => {
  if (value === undefined || value === null) return undefined;
  const cleaned = String(value).replace(/[% ,]/g, "");
  if (cleaned === "") return undefined;
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : undefined;
};

export const calculateItemTotals = (item: InvoiceItem, gstType: string): InvoiceItem => {
    // Clone to avoid mutation side-effects if strict
    const newItem = { ...item };
    
    const qty = parseFloat(newItem.qty) || 0;
    const rate = parseFloat(newItem.rate) || 0;
    const dis1 = parseFloat(newItem.dis1 || "0") || 0;
    const dis2 = parseFloat(newItem.dis2 || "0") || 0;
    const add1 = parseFloat(newItem.add1 || "0") || 0;
    const add2 = parseFloat(newItem.add2 || "0") || 0;

    const gstRate = parseFloat((newItem.gstRate || "0").toString().replace(/%/g, "")) || 0;
    const baseAmount = qty * rate;
    
    // Calculate taxable amount: Base - Discounts + Additions
    let taxableAmount = baseAmount - dis1 - dis2 + add1 + add2;
    
    // If taxableAmount was manually overridden (via modal), respect it unless cleared
    if (newItem.taxableAmount !== undefined) taxableAmount = newItem.taxableAmount;
    
    newItem.amount = taxableAmount;
    const taxRate = gstRate / 100;
    
    // Detect Local vs Interstate
    if (gstType.startsWith("Local") || gstType.startsWith("C")) {
        const taxAmt = newItem.amount * (taxRate / 2);
        newItem.cgst = taxAmt ? taxAmt.toFixed(2) : "0";
        newItem.sgst = taxAmt ? taxAmt.toFixed(2) : "0";
        newItem.igst = "0";
    } else {
        const taxAmt = newItem.amount * taxRate;
        newItem.cgst = "0";
        newItem.sgst = "0";
        newItem.igst = taxAmt ? taxAmt.toFixed(2) : "0";
    }
    newItem.total = newItem.amount + parseFloat(newItem.cgst || "0") + parseFloat(newItem.sgst || "0") + parseFloat(newItem.igst || "0");
    
    return newItem;
};
