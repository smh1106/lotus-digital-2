# Lotus Digital - Backend API Documentation

This document outlines how to interact with the Lotus Digital FastAPI backend. It provides details on each endpoint, including expected payloads and example requests.

**Base URL:** `http://localhost:8000`

When using a Cloudflare Tunnel, replace the base URL with the `trycloudflare.com` address provided when you start the tunnel.

---

## 1. Invoices

### Create or Update an Invoice

**What it does:** Use this to save a new invoice or make changes to an existing one. The system uses the `invoice_no` to know whether it's a new invoice or an update.

- **Endpoint:** `POST /invoice`
- **Headers:** `Content-Type: application/json`
- **Information to Send (Payload):** You need to provide the invoice information in a structured format (JSON). This includes the invoice number, date, customer name, total amount, and a detailed breakdown of all items and charges inside `invoice_data`.

#### Example Request (`curl`)

**What this example does:** This example saves an invoice (`INV-002`) for a customer named 'SEZ Exports LLC'. It includes one item (USB Keyboard) and adds an extra freight charge.

```bash
curl -X POST http://localhost:8000/invoice \
-H "Content-Type: application/json" \
-d '{
    "invoice_no": "INV-002",
    "date": "2024-08-16",
    "party_name": "SEZ Exports LLC",
    "total_amount": 1050.00,
    "invoice_data": {
        "sales_ledger": "Export Sales",
        "salesType": "SEZ Export With Payment",
        "refIgst": "Yes",
        "items": [
            {
                "item_name": "USB Keyboard",
                "qty": 10,
                "rate": 100,
                "gst_pc": 18,
                "hsn_code": "847160"
            }
        ],
        "post_tax_1_ledger": "Freight Charges",
        "post_tax_1_amt": 50.00
    }
}'
```

---

## 2. Masters

Masters are core records like parties (customers/suppliers), items, etc.

### Create a Master Record

Creates a new master record.

- **Endpoint:** `POST /master`
- **Headers:** `Content-Type: application/json`
- **Payload:** A JSON object specifying the master `type`, `name`, and its `data`.
- **Valid `type` values:** `party`, `item`, `cash_party`, `transport`, `freight`, `ledger`.

#### Example Request (`curl` for creating a 'party')

```bash
curl -X POST http://localhost:8000/master \
-H "Content-Type: application/json" \
-d '{
    "type": "party",
    "name": "Local Retailers",
    "data": {
        "gstin": "29ABCDE1234F1Z5",
        "address": "123 Commerce St, Bangalore",
        "under_group": "Sundry Debtors"
    }
}'
```

### Get Master Records

Fetches a list of master records of a specific type. This is used to populate dropdowns in the UI.

- **Endpoint:** `GET /master`
- **Query Parameter:** `type` (required) - The type of master to fetch (e.g., `party`, `item`).

#### Example Request (`curl` for fetching all 'item' masters)

```bash
curl -X GET "http://localhost:8000/master?type=item"
```

#### Example Response

```json
{
    "masters": [
        {
            "id": 1,
            "name": "Wireless Mouse",
            "data": { "hsn_code": "847160", "gst_pc": 18 }
        },
        {
            "id": 2,
            "name": "USB Keyboard",
            "data": { "hsn_code": "847160", "gst_pc": 18 }
        }
    ]
}
```

---

## 3. Data Export

### Export Invoices for Saral

Generates a JSON file of invoices formatted for compatibility with the legacy "Saral" software.

- **Endpoint:** `GET /invoice/export`

#### Example Request (`curl`)

```bash
curl -X GET http://localhost:8000/invoice/export -o sales_export.json
```
*The `-o sales_export.json` flag will save the output directly to a file.*