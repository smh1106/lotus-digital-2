# LOTUS DIGITAL - PROJECT CONTEXT

## 1. Project Identity & Philosophy
**Mission:** Build a keyboard-first, high-speed accounting web application that replicates the efficiency of "XP-era" desktop software (like Saral/Tally) but with modern web technologies.
**Core Values:**
- **Speed > Polish:** Data entry speed is paramount.
- **Keyboard First:** Mouse usage should be optional for data entry.
- **Fidelity:** Mimic existing workflows (Enter key behavior, shortcuts) to reduce retraining.
- **Phase 1 Strategy:** "Get it working" using JSON blobs in SQLite. Relational normalization comes later.

## 2. Tech Stack
- **Frontend:** Next.js 15+ (App Router), Tailwind CSS, Lucide React, Sonner (Toasts).
- **Backend:** Python (FastAPI), Uvicorn.
- **Database:** SQLite (local file `backend/lotus_invoices.db`).
- **State Management:** React local state + Session Storage for drafts.

## 3. File Structure & Key Modules

### Frontend (`app/`)
| Path | Purpose |
| :--- | :--- |
| `app/sales/add/page.tsx` | **Main Data Entry UI.** The heart of the application. Contains the Invoice Form, Grid, and Totals. |
| `app/sales/_components/` | Shared UI components. |
| `.../ghost.tsx` | **Ghost Inputs:** Unstyled inputs that look like text. Core visual pattern. |
| `.../modals.tsx` | **All Popups:** P1 (Ledger), P2 (Item), P3-P6 Masters. |
| `.../search-dropdown.tsx` | **Smart Dropdown:** Handles filtering, arrow navigation, and selection. |
| `.../saral-row.tsx` | **Label-Input Wrapper:** Standardized row layout for forms. |
| `app/sales/_hooks/` | Logic extraction. |
| `.../use-popup-manager.ts` | Manages the stack of open modals. |
| `.../use-smart-navigation.ts` | **Euclidean Spatial Navigation:** Arrow keys move focus based on physical pixel position. |
| `app/sales/_utils/` | |
| `.../invoice-calculations.ts` | Math logic for line items (Tax, Discounts, Totals). |
| `.../constants.ts` | Static data (GST State Codes, etc.). |
| `app/sales/page.tsx` | Sales list/landing screen before opening add/edit flows. |
| `app/home/page.tsx` | Main home dashboard/navigation entry. |

### Backend (`backend/`)
| Path | Purpose |
| :--- | :--- |
| `main.py` | FastAPI application. Defines `POST /invoice`, `GET /invoice/export`, `POST /master`, `GET /master`. |
| `lotus_invoices.db` | SQLite database file. |

## 4. UI/UX Patterns (The "Rules")

### A. Ghost Inputs
- **Concept:** Inputs should blend into the page. No borders/backgrounds unless focused.
- **Implementation:** `GhostInput`, `GhostSelect`, `GhostDateInput` in `ghost.tsx`.
- **Behavior:** Controlled vs Uncontrolled - `value={undefined}` triggers uncontrolled mode.

### B. Spatial Navigation (`useSmartNavigation`)
- **Concept:** User moves focus using Arrow Keys (Up/Down/Left/Right).
- **Mechanism:** Calculates Euclidean distance between the current element and potential candidates in the direction of the keypress.
- **Constraint:** Does NOT override standard dropdown navigation or text caret movement.

### C. Popups (P1 - P6)
- **Keys:** `Alt+1` to `Alt+6` (or `+` key on specific fields).
- **Behavior:** Stack-based. Opening P3 (Item Master) on top of P2 (Item Entry) works.
- **Save:** `Alt+S` triggers save in all modals.

### D. Search Dropdown
- **Behavior:**
    - Type to filter.
    - Arrow keys to navigate list.
    - Enter to select.
    - `+` key triggers specific "Add Master" modal (e.g., Party Master).
- **Data Source:** Fetches from `GET /master?type=...`.

## 5. Data Architecture (Phase 1)

**Database Schema (SQLite):**
1.  **`invoices` table:**
    - `invoice_no` (Primary Lookup).
    - `full_json` (TEXT): Stores the entire invoice state as a JSON blob.
    - `total_amount` (REAL): For basic reporting.
2.  **`masters` table:**
    - `master_type` (TEXT): 'party', 'item', 'transport', 'freight'.
    - `name` (TEXT): For dropdown searching.
    - `full_json` (TEXT): Stores the complete master definition.

**Mapping Logic (`main.py`):**
- The backend maps UI keys (e.g., `sales_ledger`) to legacy "Saral" keys (e.g., `saleacname`) to ensure data compatibility with older systems if needed.

## 6. Feature Deep Dive: Sales Entry

**File:** `app/sales/add/page.tsx`

### A. State Management
- **Drafts:** Auto-saves to `sessionStorage` (`invoice_draft`). Restores on load.
- **Bi-directional Calculations (Post Tax):**
    - **Post Tax 1 & 2:** Entering `%` calculates `Amt`. Entering `Amt` calculates `%`.
    - **Logic:** `PostTax2` is calculated on `(Bill Total + PostTax1)`.
    - **Dropdowns:** Post Tax ledgers fetch from the **Party** master list (`partyDropdownOptions`).
- **Billing Details Additions:** `salesType`, `memoType`, and `refIgst` are persisted in draft and saved to `invoice_data`.
  - **Memo = Cash:** Party Name locks to "Cash On Hand"; Party Ledger UI is disabled/greyed.
  - **SEZ Sales Types:** `Ref. IGST` (Yes/No, default Yes) is shown only for:
    - `SEZ Export With Payment`
    - `SEZ Export Without Payment`
  - **SEZ With Payment Override:** GST Type is forced to `Interstate (IGST)`, overriding party-vs-ship GST logic.
- **Export Trigger:** Header `Export` button calls `GET /invoice/export`, then downloads JSON with file name range derived from `saleinv[].invdt`.

### B. Calculations (`calculateItemTotals`)
- **Formula:** `Base = Qty * Rate` -> `Taxable = Base - Dis + Add` -> `Tax = Taxable * GST%`.
- **GST Type:** Determined by Party GSTIN vs Company GSTIN (Local vs Interstate).
- **Sales Type Effective GST Overrides (Bill-level):**
  - **Merchant Export:** Effective GST used for tax calc is `0.1%`.
  - **SEZ Export Without Payment:** Effective GST used for tax calc is `0%`.
  - **Important:** Item master GST values are preserved in item data; overrides only affect bill calculation and GST% display in grid.

### C. The Grid
- **Dynamic:** Rows added automatically or via "Add New Item".
- **Config:** "Settings" icon toggles column visibility (Discount, Add, Units, etc.).
- **Contextual GST% Display:**
  - Merchant Export shows `0.1` in GST% column.
  - SEZ Export Without Payment shows `0` in GST% column.
  - In these override modes, GST% input is read-only in the grid.

### D. Freight Modal (Loading Cr)
- **Source:** Uses saved Party masters (`GET /master?type=party`).
- **Filter:** Only parties with `under_group` or `party_group` containing "bank" or "cash" appear in Loading Cr.

## 7. Backend API Reference

### `POST /invoice`
- **Payload:** `{ invoice_no, date, party_name, total_amount, invoice_data: {...} }`
- **Action:** Upserts based on `invoice_no`.

### `POST /master`
- **Payload:** `{ type, name, data: {...} }`
- **Types:** `party`, `item`, `cash_party`, `transport`, `freight`, `ledger` (mapped to party internally).
- **Action:** Creates a new record.

### `GET /master?type=...`
- **Response:** `{ masters: [ { id, name, data: {...} }, ... ] }`
- **Used By:** Search Dropdowns.

### `GET /invoice/export`
- **Response:** `{ saleinv: [...] }` with Saral-compatible invoice shape.
- **Used By:** `app/sales/add/page.tsx` Export button.
- **Sales Type (`invtype`) Mapping:**
  - `Regular` -> `R`
  - `Deemed Export` -> `D`
  - `SEZ Export With Payment` -> `sewp`
  - `SEZ Export Without Payment` -> `sewop`
  - `Merchant Export` -> `M`

## 8. Common Terms / Glossary
- **Saral:** The legacy desktop software this app is inspired by.
- **Ledger:** Account/Party.
- **HSN:** Harmonized System of Nomenclature (Item Code).
- **GSTIN:** Tax Identification Number.

## 9. Quick File Clues (Where to Change What)
- **Sales Type UI labels/options:** `app/sales/add/page.tsx`
- **Export payload and code mappings (`invtype`, GST type, freight type):** `backend/main.py`
- **Tax math for items:** `app/sales/_utils/invoice-calculations.ts`
- **Popup behaviors and save shortcuts:** `app/sales/_components/modals.tsx`, `app/sales/_hooks/use-popup-manager.ts`
- **Master-field mapping to Saral keys:** `backend/main.py` (`_PARTY_UI_TO_SARAL`, `_ITEM_UI_TO_SARAL`)
