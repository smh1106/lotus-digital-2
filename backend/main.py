import sqlite3
import json
import re
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel
from typing import Dict, Any, List, Optional, Tuple
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime

app = FastAPI()

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- DATABASE SETUP ---
DB_NAME = "lotus_invoices.db"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    
    # 1. Invoices Table (Phase 1 Storage)
    c.execute('''CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_no TEXT,
        invoice_date TEXT,
        party_name TEXT,
        total_amount REAL,
        full_json TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')
    
    # 2. Masters Table (Shared for P1, P3, P4, P5, P6)
    # master_type: 'party', 'item', 'cash_party', 'transport', 'freight'
    c.execute('''CREATE TABLE IF NOT EXISTS masters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        master_type TEXT NOT NULL,
        name TEXT,
        full_json TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')

    # Indexes for fast lookups
    c.execute("CREATE INDEX IF NOT EXISTS idx_invoice_no ON invoices (invoice_no)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_party_name ON invoices (party_name)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_master_type ON masters (master_type)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_master_name ON masters (name)")
    
    conn.commit()
    conn.close()

init_db()

# --- PYDANTIC MODELS ---

# Invoice Payload
class InvoiceRequest(BaseModel):
    invoice_no: str | int
    date: str
    party_name: str
    total_amount: float
    invoice_data: Dict[str, Any] # Opaque Internal JSON

# Master Payload (Generic)
class MasterRequest(BaseModel):
    type: str # 'party' | 'item' | 'cash_party' | 'transport' | 'freight'
    name: Optional[str] = ""
    data: Dict[str, Any] # Opaque Popup JSON

# --- SARAL MAPPERS (P1/P3 ONLY) ---

_PARTY_UI_TO_SARAL = {
    "gst_no": "gstin",
    "name": "acname",
    "legal_name": "legalname",
    "dealer_type": "dealertype",
    "under_group": "grpdesc",
    "party_group": "partygrpname",
    "pan": "pan",
    "tan": "tan",
    "msme": "msmeno",
    "gst_state": "gststate",
    "addr1": "addrs1",
    "addr2": "addrs2",
    "pin": "pin",
    "contact_person": "contactname",
    "email": "email",
    "mobile1": "mobile1",
    "mobile2": "mobile2",
    "bank_ac": "bankacno",
    "ifsc": "ifsc",
    "bank_name": "bankname",
    "branch": "bankbrname",
    "op_bal": "yropbal",
}

_ITEM_UI_TO_SARAL = {
    "item_name": "itemname",
    "item_group": "itemgrpname",
    "unit": "unitcode",
    "hsn_code": "hsncode",
    "gst_rate": "gstrate",
    "gst_unit": "unit",
    "gst_type": "gstratetype",
    "eway_unit": "ewayunitcode",
    "cess_per": "cessrate",
    "qty_cess": "qtycessrate",
    "part_code": "partno",
    "gst_conv": "unitconvfact",
    "conv_fact": "convfactor",
    "rate_type": "unitratetype",
    "sales_rate": "salerate",
    "purch_rate": "purchrate",
    "mrp": "mrp",
    "stock_flag": "stockflag",
    "tcs_per": "tcsrate",
    "type": "goodserflag",
    "sr_no_stk": "srnostockflag",
    "sales_ledger": "saleacname",
}

def _map_ui_to_saral(data: Dict[str, Any], mapping: Dict[str, str]) -> Dict[str, Any]:
    saral: Dict[str, Any] = {}
    extra: Dict[str, Any] = {}
    for key, value in data.items():
        if key in mapping:
            saral[mapping[key]] = value
        else:
            extra[key] = value
    if extra:
        saral["_extra"] = extra
    return saral

def _map_saral_to_ui(data: Dict[str, Any], mapping: Dict[str, str]) -> Dict[str, Any]:
    reverse = {v: k for k, v in mapping.items()}
    ui: Dict[str, Any] = {}
    for key, value in data.items():
        if key == "_extra" and isinstance(value, dict):
            ui.update(value)
            continue
        if key in reverse:
            ui[reverse[key]] = value
    return ui

# --- NEW: Full Invoice Mapper (Saral -> UI) ---
def _map_saral_invoice_to_ui(saral_inv: Dict[str, Any]) -> Dict[str, Any]:
    """
    Reconstructs the internal UI 'invoice_data' blob from a flat Saral-style export object.
    """
    ui_data = {}
    
    # 1. Basic Header Fields
    ui_data["date"] = saral_inv.get("invdt", "")
    ui_data["partyName"] = saral_inv.get("partyname", "")
    ui_data["gstin"] = saral_inv.get("togstin", "")
    
    addr_parts = [saral_inv.get("addrs1"), saral_inv.get("addrs2"), saral_inv.get("addrs3"), saral_inv.get("pin")]
    ui_data["partyLedgerDetails"] = ", ".join([str(p) for p in addr_parts if p])
    if ui_data["gstin"]:
        ui_data["partyLedgerDetails"] = f"GSTIN: {ui_data['gstin']} | " + ui_data["partyLedgerDetails"]

    ui_data["billSeries"] = saral_inv.get("invseries", "").replace("/", "") or "MAIN"
    ui_data["billNo"] = saral_inv.get("invno", 0)
    
    drcr = saral_inv.get("drcrflag", "D")
    ui_data["memoType"] = "Cash" if drcr == "C" else "Debit"
    
    gst_type_map = {"C": "Local (CGST+SGST)", "I": "Interstate (IGST)"}
    ui_data["gstType"] = gst_type_map.get(saral_inv.get("gsttype"), "Local (CGST+SGST)")
    
    inv_type_map = {
        "R": "Regular", "D": "Deemed Export", 
        "sewp": "SEZ Export With Payment", "sewop": "SEZ Export Without Payment", 
        "M": "Merchant Export"
    }
    ui_data["salesType"] = inv_type_map.get(saral_inv.get("invtype"), "Regular")

    ui_data["transporter"] = saral_inv.get("transname", "")
    ui_data["lrNo"] = saral_inv.get("lrno", "")
    ui_data["eWayBillNo"] = saral_inv.get("ewbno", "")
    ui_data["vehicleNo"] = saral_inv.get("vehicleno", "")
    ui_data["poNo"] = saral_inv.get("pono", "")
    ui_data["poDate"] = saral_inv.get("podt", "")
    ui_data["remarks"] = saral_inv.get("remarks", "")
    
    # 2. Items
    items = []
    saral_items = saral_inv.get("itemdetails", [])
    if isinstance(saral_items, list):
        for idx, s_item in enumerate(saral_items):
            qty = _parse_number(s_item.get("qty"))
            rate = _parse_number(s_item.get("rate"))
            taxable = _parse_number(s_item.get("amount"))
            
            row = {
                "id": idx + 1000,
                "ledger": s_item.get("itemname", ""),
                "unit": s_item.get("gstunit", "PCS"),
                "qty": str(qty) if qty else "",
                "rate": str(rate) if rate else "",
                "gstRate": str(s_item.get("gstper", "")),
                "amount": taxable,
                "cgst": str(s_item.get("cgstamt", "")),
                "sgst": str(s_item.get("sgstamt", "")),
                "igst": str(s_item.get("igstamt", "")),
                "total": _parse_number(s_item.get("totamt")),
                "details": {
                    "item_name": s_item.get("itemname", ""),
                    "description": s_item.get("itemdesc", ""),
                    "hsn_code": s_item.get("hsncode", ""),
                    "gst_per": str(s_item.get("gstper", "")),
                    "base_amt": qty * rate
                }
            }
            items.append(row)
    
    ui_data["items"] = items
    
    # 3. Post Tax
    ui_data["postTax1"] = {
        "per": str(saral_inv.get("posttaxper", "")),
        "amt": str(saral_inv.get("posttaxamt", "")),
        "ledger": saral_inv.get("posttaxacname", ""),
        "mode": "amt"
    }
    ui_data["postTax2"] = {
        "amt": str(saral_inv.get("posttaxamt2", "")),
        "ledger": saral_inv.get("posttaxacname2", ""),
        "mode": "amt"
    }
    
    return ui_data

class ImportRequest(BaseModel):
    saleinv: List[Dict[str, Any]]

def _parse_ddmmyyyy(value: Optional[str]) -> Optional[datetime]:
    if not value or not isinstance(value, str):
        return None
    try:
        return datetime.strptime(value.strip(), "%d/%m/%Y")
    except Exception:
        return None

def _parse_number(value: Any) -> float:
    if value is None:
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    raw = str(value).replace(",", "").replace("%", "").strip()
    if raw == "":
        return 0.0
    try:
        return float(raw)
    except Exception:
        return 0.0

def _gst_state_code(value: Optional[str]) -> str:
    if not value:
        return ""
    trimmed = value.strip()
    if len(trimmed) >= 2 and trimmed[:2].isdigit():
        return trimmed[:2]
    return ""

def _map_gst_type(value: Optional[str]) -> str:
    if not value:
        return ""
    v = value.strip()
    if v.startswith("Local") or v == "C":
        return "C"
    if v.startswith("Interstate") or v == "I":
        return "I"
    return ""

def _map_inv_type(value: Optional[str]) -> str:
    if not value:
        return ""
    mapping = {
        "Regular": "R",
        "Deemed Export": "D",
        "SEZ Export With Payment": "sewp",
        "SEZ Export Without Payment": "sewop",
        "Merchant Export": "M",
    }
    return mapping.get(value, "")

def _map_freight_type(value: Optional[str]) -> str:
    if not value:
        return ""
    mapping = {
        "None": "N",
        "Paid": "P",
        "To Pay": "T",
    }
    return mapping.get(value, "")

def _normalize_item_name(value: Optional[str]) -> str:
    if not value:
        return ""
    normalized = re.sub(r"\s*\(HSN:\s*[^)]+\)\s*$", "", value.strip(), flags=re.IGNORECASE)
    return normalized.strip()

def _safe_text(value: Any, default: str = "") -> str:
    if value is None:
        return default
    if isinstance(value, str):
        return value
    return str(value)

def _resolve_adjustment(details: Dict[str, Any], key: str, base_amount: float) -> Tuple[float, float]:
    per = _parse_number(details.get(f"{key}_per"))
    amt = _parse_number(details.get(f"{key}_amt"))
    mode = details.get(f"{key}_mode")

    if mode == "per":
        amt = round((base_amount * per) / 100, 2)
    elif mode == "amt":
        if base_amount:
            per = round((amt / base_amount) * 100, 2)
    else:
        if per:
            amt = round((base_amount * per) / 100, 2)
        elif amt and base_amount:
            per = round((amt / base_amount) * 100, 2)

    return per, amt

# --- ROUTES: INVOICE ---

@app.post("/invoice")
def save_invoice(payload: InvoiceRequest):
    """
    Saves or Updates an invoice.
    Stores full internal JSON blob.
    """
    try:
        conn = sqlite3.connect(DB_NAME)
        c = conn.cursor()
        
        # Check if exists (Upsert logic based on invoice_no)
        c.execute("SELECT id FROM invoices WHERE invoice_no = ?", (str(payload.invoice_no),))
        existing = c.fetchone()
        
        json_str = json.dumps(payload.invoice_data)
        current_time = datetime.now().isoformat()

        if existing:
            c.execute('''
                UPDATE invoices 
                SET invoice_date = ?, party_name = ?, total_amount = ?, full_json = ?, updated_at = ?
                WHERE invoice_no = ?
            ''', (payload.date, payload.party_name, payload.total_amount, json_str, current_time, str(payload.invoice_no)))
            action = "Updated"
            invoice_id = existing[0]
        else:
            c.execute('''
                INSERT INTO invoices (invoice_no, invoice_date, party_name, total_amount, full_json, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (str(payload.invoice_no), payload.date, payload.party_name, payload.total_amount, json_str, current_time))
            action = "Created"
            invoice_id = c.lastrowid

        conn.commit()
        conn.close()
        
        return {"message": f"Invoice {action} Successfully", "id": invoice_id}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/invoice/{invoice_id:int}")
def get_invoice(invoice_id: int):
    try:
        conn = sqlite3.connect(DB_NAME)
        conn.row_factory = sqlite3.Row
        c = conn.cursor()
        
        c.execute("SELECT * FROM invoices WHERE id = ?", (invoice_id,))
        row = c.fetchone()
        conn.close()
        
        if row:
            return {
                "id": row["id"],
                "meta": {
                    "invoice_no": row["invoice_no"],
                    "party_name": row["party_name"],
                    "date": row["invoice_date"],
                    "total": row["total_amount"]
                },
                "data": json.loads(row["full_json"])
            }
        else:
            raise HTTPException(status_code=404, detail="Invoice not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/invoice/export")
def export_invoices(
    start: Optional[str] = Query(None, description="Start date DD/MM/YYYY"),
    end: Optional[str] = Query(None, description="End date DD/MM/YYYY"),
):
    try:
        start_dt = _parse_ddmmyyyy(start) if start else None
        end_dt = _parse_ddmmyyyy(end) if end else None

        conn = sqlite3.connect(DB_NAME)
        conn.row_factory = sqlite3.Row
        c = conn.cursor()

        c.execute("SELECT master_type, name, full_json FROM masters")
        master_rows = c.fetchall()

        # Build in-memory lookup maps for export enrichment.
        party_lookup: Dict[str, Dict[str, Any]] = {}
        item_lookup: Dict[str, Dict[str, Any]] = {}
        transport_lookup: Dict[str, Dict[str, Any]] = {}

        for row in master_rows:
            mtype = row["master_type"]
            name = (row["name"] or "").strip()
            if not name:
                continue
            try:
                payload = json.loads(row["full_json"])
            except Exception:
                continue
            key = name.lower()
            if mtype == "party":
                party_lookup[key] = payload
            elif mtype == "item":
                item_lookup[key] = payload
            elif mtype == "transport":
                transport_lookup[key] = payload

        c.execute("SELECT invoice_no, invoice_date, party_name, total_amount, full_json FROM invoices")
        invoices = c.fetchall()
        conn.close()

        saleinv: List[Dict[str, Any]] = []

        for row in invoices:
            inv_date = row["invoice_date"] or ""
            inv_date_dt = _parse_ddmmyyyy(inv_date)
            if (start_dt or end_dt) and not inv_date_dt:
                continue
            if start_dt and inv_date_dt and inv_date_dt < start_dt:
                continue
            if end_dt and inv_date_dt and inv_date_dt > end_dt:
                continue

            try:
                data = json.loads(row["full_json"] or "{}")
            except Exception:
                data = {}

            party_name = row["party_name"] or ""
            party = party_lookup.get(party_name.strip().lower(), {})

            gstin_value = data.get("gstin") or party.get("gstin") or ""
            pos_value = data.get("pos") or ""
            pos_code = _gst_state_code(pos_value) or _gst_state_code(gstin_value)

            memo_type = data.get("memoType") or "Debit"
            drcr_flag = "C" if memo_type == "Cash" else "D"

            inv_series_raw = data.get("billSeries") or ""
            inv_series = f"{inv_series_raw}/" if inv_series_raw else ""
            inv_no_raw = row["invoice_no"]
            try:
                inv_no = int(inv_no_raw)
            except Exception:
                inv_no = inv_no_raw
            long_bill_no = f"{inv_series_raw}/{inv_no}" if inv_series_raw else ""

            gst_type = _map_gst_type(data.get("gstType"))
            inv_type = _map_inv_type(data.get("salesType"))
            freight_type = _map_freight_type(data.get("freightType"))

            items = data.get("items") or []
            item_details: List[Dict[str, Any]] = []
            total_amount = 0.0
            cgst_total = 0.0
            sgst_total = 0.0
            igst_total = 0.0

            # Item-level export mapping + totals aggregation.
            for item in items:
                if not isinstance(item, dict):
                    continue
                details = item.get("details") or {}
                item_name_raw = details.get("item_name") or item.get("ledger") or ""
                normalized_name = _normalize_item_name(item_name_raw)
                item_master = item_lookup.get(normalized_name.lower(), {})

                qty = _parse_number(item.get("qty"))
                rate = _parse_number(item.get("rate"))
                base_amt = _parse_number(details.get("base_amt")) or (qty * rate)
                gst_per = _parse_number(details.get("gst_per") or item.get("gstRate"))
                taxable_amt = _parse_number(item.get("amount"))

                dis1_per, dis1_amt = _resolve_adjustment(details, "dis1", base_amt)
                dis2_per, dis2_amt = _resolve_adjustment(details, "dis2", base_amt)
                add1_per, add1_amt = _resolve_adjustment(details, "add1", base_amt)
                add2_per, add2_amt = _resolve_adjustment(details, "add2", base_amt)

                if gst_type == "C":
                    cgst_per = round(gst_per / 2, 2)
                    sgst_per = round(gst_per / 2, 2)
                    igst_per = 0.0
                elif gst_type == "I":
                    cgst_per = 0.0
                    sgst_per = 0.0
                    igst_per = gst_per
                else:
                    cgst_per = sgst_per = igst_per = 0.0

                cgst_amt = _parse_number(item.get("cgst"))
                sgst_amt = _parse_number(item.get("sgst"))
                igst_amt = _parse_number(item.get("igst"))
                tot_amt = _parse_number(item.get("total"))

                total_amount += taxable_amt
                cgst_total += cgst_amt
                sgst_total += sgst_amt
                igst_total += igst_amt

                item_details.append({
                    "itemname": _safe_text(item_name_raw),
                    "itemdesc": _safe_text(details.get("description")),
                    "saleac": _safe_text(details.get("sales_ledger") or item_master.get("saleacname")),
                    "hsncode": _safe_text(details.get("hsn_code") or item_master.get("hsncode")),
                    "gstunit": _safe_text(details.get("gst_unit") or item_master.get("unitcode") or item.get("unit")),
                    "qty": qty,
                    "altunitqty": _parse_number(details.get("altunitqty")),
                    "rate": rate,
                    "amount": taxable_amt,
                    "dedper1": dis1_per,
                    "dedamt1": dis1_amt,
                    "dedper2": dis2_per,
                    "dedamt2": dis2_amt,
                    "dedper3": 0,
                    "dedamt3": 0,
                    "addper1": add1_per,
                    "addamt1": add1_amt,
                    "addper2": add2_per,
                    "addamt2": add2_amt,
                    "netamount": taxable_amt,
                    "gstper": gst_per,
                    "gstcessper": 0,
                    "cgstper": cgst_per,
                    "cgstamt": cgst_amt,
                    "sgstper": sgst_per,
                    "sgstamt": sgst_amt,
                    "igstper": igst_per,
                    "igstamt": igst_amt,
                    "cessper": 0,
                    "cessamt": 0,
                    "qtycessrate": 0,
                    "qtycessamt": 0,
                    "totamt": tot_amt,
                    "goodserflag": _safe_text(item_master.get("goodserflag")),
                    "stockflag": _safe_text(item_master.get("stockflag")),
                })

            posttax1 = data.get("postTax1") or {}
            posttax2 = data.get("postTax2") or {}
            posttax1_amt = _parse_number(posttax1.get("amt"))
            posttax2_amt = _parse_number(posttax2.get("amt"))
            inv_amount = total_amount + cgst_total + sgst_total + igst_total + posttax1_amt + posttax2_amt

            transporter_name = data.get("transporter") or ""
            transport = transport_lookup.get(transporter_name.strip().lower(), {})

            saleinv.append({
                "invdt": _safe_text(inv_date),
                "drcrflag": drcr_flag,
                "partyname": _safe_text(party_name),
                "addrs1": _safe_text(party.get("addrs1")),
                "addrs2": _safe_text(party.get("addrs2")),
                "addrs3": _safe_text(party.get("addrs3")),
                "pin": _safe_text(party.get("pin")),
                "togstin": _safe_text(gstin_value),
                "pos": _safe_text(pos_code),
                "cashpartyname": _safe_text(None),
                "pan": _safe_text(party.get("pan")),
                "gsttype": _safe_text(gst_type),
                "invtype": _safe_text(inv_type),
                "brokername": _safe_text("DIRECT"),
                "pono": _safe_text(data.get("poNo")),
                "podt": _safe_text(data.get("poDate")),
                "vehicleno": _safe_text(data.get("vehicleNo")),
                "rchrg": _safe_text("N"),
                "remarks": _safe_text(data.get("remarks")),
                "amount": total_amount,
                "cgstamt": cgst_total,
                "sgstamt": sgst_total,
                "igstamt": igst_total,
                "cessamt": 0,
                "qtycessamt": 0,
                "posttaxper": _parse_number(posttax1.get("per")),
                "posttaxamt": posttax1_amt,
                "posttaxacname": _safe_text(posttax1.get("ledger")),
                "posttaxamt2": posttax2_amt,
                "posttaxacname2": _safe_text(posttax2.get("ledger")),
                "roundamt": "",
                "invamt": inv_amount,
                "credit": 0,
                "lrno": _safe_text(data.get("lrNo")),
                "transname": _safe_text(transporter_name),
                "transgstin": _safe_text(transport.get("gstin") if transport else None),
                "ewbno": _safe_text(data.get("eWayBillNo")),
                "irn": "",
                "ackno": "",
                "ackdt": "",
                "freightype": _safe_text(freight_type),
                "orgbillseries": "",
                "orgbillno": 0,
                "orgbilldt": "",
                "debitacname": _safe_text(None),
                "invseries": _safe_text(inv_series),
                "invno": inv_no,
                "longbillno": _safe_text(long_bill_no),
                "billsuffix": "",
                "itemdetails": item_details,
            })

        return {"saleinv": saleinv}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/sync/push")
def sync_push_invoices(payload: ImportRequest):
    """
    Import/Update invoices from External Source (Saral JSON Format).
    """
    try:
        conn = sqlite3.connect(DB_NAME)
        c = conn.cursor()
        
        updated_ids = []
        created_ids = []
        
        for inv in payload.saleinv:
            # 1. Map Saral JSON -> UI JSON
            ui_data = _map_saral_invoice_to_ui(inv)
            
            # 2. Extract Keys
            invoice_no = str(ui_data.get("billNo", "0"))
            party_name = ui_data.get("partyName", "Unknown")
            invoice_date = ui_data.get("date", "")
            
            # Calculate Total from Items if missing
            total_amount = inv.get("invamt") or 0.0
            
            full_json = json.dumps(ui_data)
            current_time = datetime.now().isoformat()
            
            # 3. Upsert
            c.execute("SELECT id FROM invoices WHERE invoice_no = ?", (invoice_no,))
            existing = c.fetchone()
            
            if existing:
                c.execute('''
                    UPDATE invoices 
                    SET invoice_date = ?, party_name = ?, total_amount = ?, full_json = ?, updated_at = ?
                    WHERE invoice_no = ?
                ''', (invoice_date, party_name, total_amount, full_json, current_time, invoice_no))
                updated_ids.append(invoice_no)
            else:
                c.execute('''
                    INSERT INTO invoices (invoice_no, invoice_date, party_name, total_amount, full_json, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                ''', (invoice_no, invoice_date, party_name, total_amount, full_json, current_time))
                created_ids.append(invoice_no)
        
        conn.commit()
        conn.close()
        
        return {
            "status": "success",
            "message": f"Processed {len(payload.saleinv)} invoices",
            "details": {
                "created": created_ids,
                "updated": updated_ids
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Sync Push Failed: {str(e)}")

@app.get("/sync/pull")
def sync_pull_invoices(
    last_sync: str = Query(..., description="ISO Timestamp (e.g. 2025-01-01T00:00:00)"),
):
    """
    Get invoices modified since 'last_sync' in Saral JSON Format.
    Reuse logic from export_invoices but filter by updated_at.
    """
    try:
        # Validate Timestamp
        try:
            sync_dt = datetime.fromisoformat(last_sync.replace('Z', '+00:00'))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid timestamp format. Use ISO 8601.")

        conn = sqlite3.connect(DB_NAME)
        conn.row_factory = sqlite3.Row
        c = conn.cursor()

        # FETCH MASTERS (Reuse export logic for enrichment)
        c.execute("SELECT master_type, name, full_json FROM masters")
        master_rows = c.fetchall()
        
        party_lookup = {}
        item_lookup = {}
        transport_lookup = {}
        
        for row in master_rows:
            mtype = row["master_type"]
            name = (row["name"] or "").strip()
            if not name: continue
            try:
                payload = json.loads(row["full_json"])
            except: continue
            key = name.lower()
            if mtype == "party": party_lookup[key] = payload
            elif mtype == "item": item_lookup[key] = payload
            elif mtype == "transport": transport_lookup[key] = payload

        # FETCH INVOICES (Filtered by updated_at)
        c.execute("SELECT invoice_no, invoice_date, party_name, total_amount, full_json FROM invoices WHERE updated_at > ?", (last_sync,))
        invoices = c.fetchall()
        conn.close()

        # REUSE EXPORT LOGIC (Copy-Pasted logic adjusted for loop)
        saleinv = []
        for row in invoices:
            # ... (Logic identical to export_invoices loop) ...
            try:
                data = json.loads(row["full_json"] or "{}")
            except: data = {}
            
            party_name = row["party_name"] or ""
            party = party_lookup.get(party_name.strip().lower(), {})
            gstin_value = data.get("gstin") or party.get("gstin") or ""
            
            # Helper for Export Mapping
            # (We duplicate this block to ensure stability without refactoring the whole export function right now)
            # In a real refactor, we would extract 'map_invoice_to_saral' as a shared function.
            
            inv_date = row["invoice_date"] or ""
            pos_value = data.get("pos") or ""
            pos_code = _gst_state_code(pos_value) or _gst_state_code(gstin_value)
            
            inv_series_raw = data.get("billSeries") or ""
            inv_series = f"{inv_series_raw}/" if inv_series_raw else ""
            try: inv_no = int(row["invoice_no"])
            except: inv_no = row["invoice_no"]
            
            items = data.get("items") or []
            item_details = []
            
            # Aggregates
            total_amount = 0.0
            cgst_total = 0.0
            sgst_total = 0.0
            igst_total = 0.0
            
            gst_type = _map_gst_type(data.get("gstType"))

            for item in items:
                if not isinstance(item, dict): continue
                details = item.get("details") or {}
                item_name_raw = details.get("item_name") or item.get("ledger") or ""
                normalized_name = _normalize_item_name(item_name_raw)
                item_master = item_lookup.get(normalized_name.lower(), {})
                
                qty = _parse_number(item.get("qty"))
                rate = _parse_number(item.get("rate"))
                base_amt = _parse_number(details.get("base_amt")) or (qty * rate)
                gst_per = _parse_number(details.get("gst_per") or item.get("gstRate"))
                taxable_amt = _parse_number(item.get("amount"))
                
                # Recalc Taxes for Export Consistency
                if gst_type == "C":
                    cgst_per = round(gst_per / 2, 2)
                    sgst_per = round(gst_per / 2, 2)
                    igst_per = 0.0
                elif gst_type == "I":
                    cgst_per = 0.0
                    sgst_per = 0.0
                    igst_per = gst_per
                else:
                    cgst_per = sgst_per = igst_per = 0.0

                cgst_amt = _parse_number(item.get("cgst"))
                sgst_amt = _parse_number(item.get("sgst"))
                igst_amt = _parse_number(item.get("igst"))
                tot_amt = _parse_number(item.get("total"))
                
                total_amount += taxable_amt
                cgst_total += cgst_amt
                sgst_total += sgst_amt
                igst_total += igst_amt
                
                dis1_per, dis1_amt = _resolve_adjustment(details, "dis1", base_amt)
                dis2_per, dis2_amt = _resolve_adjustment(details, "dis2", base_amt)
                add1_per, add1_amt = _resolve_adjustment(details, "add1", base_amt)
                add2_per, add2_amt = _resolve_adjustment(details, "add2", base_amt)

                item_details.append({
                    "itemname": _safe_text(item_name_raw),
                    "itemdesc": _safe_text(details.get("description")),
                    "saleac": _safe_text(details.get("sales_ledger") or item_master.get("saleacname")),
                    "hsncode": _safe_text(details.get("hsn_code") or item_master.get("hsncode")),
                    "gstunit": _safe_text(details.get("gst_unit") or item_master.get("unitcode") or item.get("unit")),
                    "qty": qty,
                    "altunitqty": _parse_number(details.get("altunitqty")),
                    "rate": rate,
                    "amount": taxable_amt,
                    "dedper1": dis1_per, "dedamt1": dis1_amt,
                    "dedper2": dis2_per, "dedamt2": dis2_amt,
                    "dedper3": 0, "dedamt3": 0,
                    "addper1": add1_per, "addamt1": add1_amt,
                    "addper2": add2_per, "addamt2": add2_amt,
                    "netamount": taxable_amt,
                    "gstper": gst_per,
                    "cgstper": cgst_per, "cgstamt": cgst_amt,
                    "sgstper": sgst_per, "sgstamt": sgst_amt,
                    "igstper": igst_per, "igstamt": igst_amt,
                    "totamt": tot_amt,
                    "goodserflag": _safe_text(item_master.get("goodserflag")),
                    "stockflag": _safe_text(item_master.get("stockflag")),
                })

            posttax1 = data.get("postTax1") or {}
            posttax2 = data.get("postTax2") or {}
            transporter_name = data.get("transporter") or ""
            transport = transport_lookup.get(transporter_name.strip().lower(), {})
            
            saleinv.append({
                "invdt": _safe_text(inv_date),
                "drcrflag": "C" if data.get("memoType") == "Cash" else "D",
                "partyname": _safe_text(party_name),
                "addrs1": _safe_text(party.get("addrs1")),
                "addrs2": _safe_text(party.get("addrs2")),
                "addrs3": _safe_text(party.get("addrs3")),
                "pin": _safe_text(party.get("pin")),
                "togstin": _safe_text(gstin_value),
                "pos": _safe_text(pos_code),
                "gsttype": _safe_text(gst_type),
                "invtype": _safe_text(_map_inv_type(data.get("salesType"))),
                "pono": _safe_text(data.get("poNo")),
                "podt": _safe_text(data.get("poDate")),
                "vehicleno": _safe_text(data.get("vehicleNo")),
                "amount": total_amount,
                "cgstamt": cgst_total,
                "sgstamt": sgst_total,
                "igstamt": igst_total,
                "posttaxper": _parse_number(posttax1.get("per")),
                "posttaxamt": _parse_number(posttax1.get("amt")),
                "posttaxacname": _safe_text(posttax1.get("ledger")),
                "posttaxamt2": _parse_number(posttax2.get("amt")),
                "posttaxacname2": _safe_text(posttax2.get("ledger")),
                "invamt": _parse_number(row["total_amount"]),
                "lrno": _safe_text(data.get("lrNo")),
                "transname": _safe_text(transporter_name),
                "transgstin": _safe_text(transport.get("gstin") if transport else None),
                "ewbno": _safe_text(data.get("eWayBillNo")),
                "freightype": _safe_text(_map_freight_type(data.get("freightType"))),
                "invseries": _safe_text(inv_series),
                "invno": inv_no,
                "itemdetails": item_details,
            })

        return {"saleinv": saleinv}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/sync/push")
def sync_push_invoices(payload: ImportRequest):
    """
    Import/Update invoices from External Source (Saral JSON Format).
    """
    try:
        conn = sqlite3.connect(DB_NAME)
        c = conn.cursor()
        
        updated_ids = []
        created_ids = []
        
        for inv in payload.saleinv:
            # 1. Map Saral JSON -> UI JSON
            ui_data = _map_saral_invoice_to_ui(inv)
            
            # 2. Extract Keys
            invoice_no = str(ui_data.get("billNo", "0"))
            party_name = ui_data.get("partyName", "Unknown")
            invoice_date = ui_data.get("date", "")
            
            # Calculate Total from Items if missing
            total_amount = inv.get("invamt") or 0.0
            
            full_json = json.dumps(ui_data)
            current_time = datetime.now().isoformat()
            
            # 3. Upsert
            c.execute("SELECT id FROM invoices WHERE invoice_no = ?", (invoice_no,))
            existing = c.fetchone()
            
            if existing:
                c.execute('''
                    UPDATE invoices 
                    SET invoice_date = ?, party_name = ?, total_amount = ?, full_json = ?, updated_at = ?
                    WHERE invoice_no = ?
                ''', (invoice_date, party_name, total_amount, full_json, current_time, invoice_no))
                updated_ids.append(invoice_no)
            else:
                c.execute('''
                    INSERT INTO invoices (invoice_no, invoice_date, party_name, total_amount, full_json, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                ''', (invoice_no, invoice_date, party_name, total_amount, full_json, current_time))
                created_ids.append(invoice_no)
        
        conn.commit()
        conn.close()
        
        return {
            "status": "success",
            "message": f"Processed {len(payload.saleinv)} invoices",
            "details": {
                "created": created_ids,
                "updated": updated_ids
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Sync Push Failed: {str(e)}")

@app.get("/sync/pull")
def sync_pull_invoices(
    last_sync: str = Query(..., description="ISO Timestamp (e.g. 2025-01-01T00:00:00)"),
):
    """
    Get invoices modified since 'last_sync' in Saral JSON Format.
    Reuse logic from export_invoices but filter by updated_at.
    """
    try:
        # Validate Timestamp
        try:
            sync_dt = datetime.fromisoformat(last_sync.replace('Z', '+00:00'))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid timestamp format. Use ISO 8601.")

        conn = sqlite3.connect(DB_NAME)
        conn.row_factory = sqlite3.Row
        c = conn.cursor()

        # FETCH MASTERS (Reuse export logic for enrichment)
        c.execute("SELECT master_type, name, full_json FROM masters")
        master_rows = c.fetchall()
        
        party_lookup = {}
        item_lookup = {}
        transport_lookup = {}
        
        for row in master_rows:
            mtype = row["master_type"]
            name = (row["name"] or "").strip()
            if not name: continue
            try:
                payload = json.loads(row["full_json"])
            except: continue
            key = name.lower()
            if mtype == "party": party_lookup[key] = payload
            elif mtype == "item": item_lookup[key] = payload
            elif mtype == "transport": transport_lookup[key] = payload

        # FETCH INVOICES (Filtered by updated_at)
        c.execute("SELECT invoice_no, invoice_date, party_name, total_amount, full_json FROM invoices WHERE updated_at > ?", (last_sync,))
        invoices = c.fetchall()
        conn.close()

        # REUSE EXPORT LOGIC (Copy-Pasted logic adjusted for loop)
        saleinv = []
        for row in invoices:
            # ... (Logic identical to export_invoices loop) ...
            try:
                data = json.loads(row["full_json"] or "{}")
            except: data = {}
            
            party_name = row["party_name"] or ""
            party = party_lookup.get(party_name.strip().lower(), {})
            gstin_value = data.get("gstin") or party.get("gstin") or ""
            
            # Helper for Export Mapping
            # (We duplicate this block to ensure stability without refactoring the whole export function right now)
            # In a real refactor, we would extract 'map_invoice_to_saral' as a shared function.
            
            inv_date = row["invoice_date"] or ""
            pos_value = data.get("pos") or ""
            pos_code = _gst_state_code(pos_value) or _gst_state_code(gstin_value)
            
            inv_series_raw = data.get("billSeries") or ""
            inv_series = f"{inv_series_raw}/" if inv_series_raw else ""
            try: inv_no = int(row["invoice_no"])
            except: inv_no = row["invoice_no"]
            
            items = data.get("items") or []
            item_details = []
            
            # Aggregates
            total_amount = 0.0
            cgst_total = 0.0
            sgst_total = 0.0
            igst_total = 0.0
            
            gst_type = _map_gst_type(data.get("gstType"))

            for item in items:
                if not isinstance(item, dict): continue
                details = item.get("details") or {}
                item_name_raw = details.get("item_name") or item.get("ledger") or ""
                normalized_name = _normalize_item_name(item_name_raw)
                item_master = item_lookup.get(normalized_name.lower(), {})
                
                qty = _parse_number(item.get("qty"))
                rate = _parse_number(item.get("rate"))
                base_amt = _parse_number(details.get("base_amt")) or (qty * rate)
                gst_per = _parse_number(details.get("gst_per") or item.get("gstRate"))
                taxable_amt = _parse_number(item.get("amount"))
                
                # Recalc Taxes for Export Consistency
                if gst_type == "C":
                    cgst_per = round(gst_per / 2, 2)
                    sgst_per = round(gst_per / 2, 2)
                    igst_per = 0.0
                elif gst_type == "I":
                    cgst_per = 0.0
                    sgst_per = 0.0
                    igst_per = gst_per
                else:
                    cgst_per = sgst_per = igst_per = 0.0

                cgst_amt = _parse_number(item.get("cgst"))
                sgst_amt = _parse_number(item.get("sgst"))
                igst_amt = _parse_number(item.get("igst"))
                tot_amt = _parse_number(item.get("total"))
                
                total_amount += taxable_amt
                cgst_total += cgst_amt
                sgst_total += sgst_amt
                igst_total += igst_amt
                
                dis1_per, dis1_amt = _resolve_adjustment(details, "dis1", base_amt)
                dis2_per, dis2_amt = _resolve_adjustment(details, "dis2", base_amt)
                add1_per, add1_amt = _resolve_adjustment(details, "add1", base_amt)
                add2_per, add2_amt = _resolve_adjustment(details, "add2", base_amt)

                item_details.append({
                    "itemname": _safe_text(item_name_raw),
                    "itemdesc": _safe_text(details.get("description")),
                    "saleac": _safe_text(details.get("sales_ledger") or item_master.get("saleacname")),
                    "hsncode": _safe_text(details.get("hsn_code") or item_master.get("hsncode")),
                    "gstunit": _safe_text(details.get("gst_unit") or item_master.get("unitcode") or item.get("unit")),
                    "qty": qty,
                    "altunitqty": _parse_number(details.get("altunitqty")),
                    "rate": rate,
                    "amount": taxable_amt,
                    "dedper1": dis1_per, "dedamt1": dis1_amt,
                    "dedper2": dis2_per, "dedamt2": dis2_amt,
                    "dedper3": 0, "dedamt3": 0,
                    "addper1": add1_per, "addamt1": add1_amt,
                    "addper2": add2_per, "addamt2": add2_amt,
                    "netamount": taxable_amt,
                    "gstper": gst_per,
                    "cgstper": cgst_per, "cgstamt": cgst_amt,
                    "sgstper": sgst_per, "sgstamt": sgst_amt,
                    "igstper": igst_per, "igstamt": igst_amt,
                    "totamt": tot_amt,
                    "goodserflag": _safe_text(item_master.get("goodserflag")),
                    "stockflag": _safe_text(item_master.get("stockflag")),
                })

            posttax1 = data.get("postTax1") or {}
            posttax2 = data.get("postTax2") or {}
            transporter_name = data.get("transporter") or ""
            transport = transport_lookup.get(transporter_name.strip().lower(), {})
            
            saleinv.append({
                "invdt": _safe_text(inv_date),
                "drcrflag": "C" if data.get("memoType") == "Cash" else "D",
                "partyname": _safe_text(party_name),
                "addrs1": _safe_text(party.get("addrs1")),
                "addrs2": _safe_text(party.get("addrs2")),
                "addrs3": _safe_text(party.get("addrs3")),
                "pin": _safe_text(party.get("pin")),
                "togstin": _safe_text(gstin_value),
                "pos": _safe_text(pos_code),
                "gsttype": _safe_text(gst_type),
                "invtype": _safe_text(_map_inv_type(data.get("salesType"))),
                "pono": _safe_text(data.get("poNo")),
                "podt": _safe_text(data.get("poDate")),
                "vehicleno": _safe_text(data.get("vehicleNo")),
                "amount": total_amount,
                "cgstamt": cgst_total,
                "sgstamt": sgst_total,
                "igstamt": igst_total,
                "posttaxper": _parse_number(posttax1.get("per")),
                "posttaxamt": _parse_number(posttax1.get("amt")),
                "posttaxacname": _safe_text(posttax1.get("ledger")),
                "posttaxamt2": _parse_number(posttax2.get("amt")),
                "posttaxacname2": _safe_text(posttax2.get("ledger")),
                "invamt": _parse_number(row["total_amount"]),
                "lrno": _safe_text(data.get("lrNo")),
                "transname": _safe_text(transporter_name),
                "transgstin": _safe_text(transport.get("gstin") if transport else None),
                "ewbno": _safe_text(data.get("eWayBillNo")),
                "freightype": _safe_text(_map_freight_type(data.get("freightType"))),
                "invseries": _safe_text(inv_series),
                "invno": inv_no,
                "itemdetails": item_details,
            })

        return {"saleinv": saleinv}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- ROUTES: MASTERS (Generic) ---

@app.post("/master")
def save_master(payload: MasterRequest):
    """
    Saves a Master record (Party, Item, Transport, etc.).
    Always creates a NEW record for now (Phase 1).
    """
    try:
        conn = sqlite3.connect(DB_NAME)
        c = conn.cursor()
        
        if payload.type == "party":
            mapped = _map_ui_to_saral(payload.data, _PARTY_UI_TO_SARAL)
            master_name = mapped.get("acname") or payload.name
        elif payload.type == "item":
            mapped = _map_ui_to_saral(payload.data, _ITEM_UI_TO_SARAL)
            master_name = mapped.get("itemname") or payload.name
        else:
            mapped = payload.data
            master_name = payload.name

        json_str = json.dumps(mapped)
        current_time = datetime.now().isoformat()

        c.execute('''
            INSERT INTO masters (master_type, name, full_json, updated_at)
            VALUES (?, ?, ?, ?)
        ''', (payload.type, master_name, json_str, current_time))
        
        master_id = c.lastrowid
        conn.commit()
        conn.close()
        
        return {"message": "Master Saved", "id": master_id, "type": payload.type}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/master")
def list_masters(type: str = Query(..., description="Master Type: party, item, cash_party, transport, freight")):
    """
    Returns list of masters filtered by type.
    Returns full JSON so frontend can populate dropdowns.
    """
    try:
        conn = sqlite3.connect(DB_NAME)
        conn.row_factory = sqlite3.Row
        c = conn.cursor()
        
        c.execute("SELECT id, name, full_json FROM masters WHERE master_type = ? ORDER BY name ASC", (type,))
        rows = c.fetchall()
        conn.close()
        
        results = []
        for row in rows:
            raw_data = json.loads(row["full_json"])
            if type == "party":
                data = _map_saral_to_ui(raw_data, _PARTY_UI_TO_SARAL)
            elif type == "item":
                data = _map_saral_to_ui(raw_data, _ITEM_UI_TO_SARAL)
            else:
                data = raw_data
            results.append({
                "id": row["id"],
                "name": row["name"],
                "data": data
            })
            
        return {"masters": results, "count": len(results)}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def read_root():
    return {"status": "Lotus Backend Running", "mode": "Phase 1 - Internal JSON"}
