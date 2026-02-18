
export interface InvoiceItem {
    id: number;
    ledger: string;
    unit: string;
    qty: string;
    rate: string;
    gstRate: string;
    dis1?: string;
    dis2?: string;
    add1?: string;
    add2?: string;
    amount: number;
    taxableAmount?: number;
    cgst: string;
    sgst: string;
    igst: string;
    total: number;
    details?: Record<string, any>;
}

export interface PartyOption {
    id: number;
    name: string;
    data: Record<string, any>;
}

export interface ItemOption {
    id: number;
    name: string;
    data: Record<string, any>;
}
