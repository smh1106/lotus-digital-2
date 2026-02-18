import fs from "fs";
import path from "path";

const API_BASE = "http://localhost:8000";
const ROOT = process.cwd();

const FILES = {
  party: path.join(ROOT, "saraljson", "MEENA ENTERPRISE_Account_Master.Json"),
  item: path.join(ROOT, "saraljson", "MEENA ENTERPRISE_Item_Master.Json"),
};

const PARTY_UI_TO_SARAL = {
  gst_no: "gstin",
  name: "acname",
  legal_name: "legalname",
  dealer_type: "dealertype",
  under_group: "grpdesc",
  party_group: "partygrpname",
  pan: "pan",
  tan: "tan",
  msme: "msmeno",
  gst_state: "gststate",
  addr1: "addrs1",
  addr2: "addrs2",
  pin: "pin",
  contact_person: "contactname",
  email: "email",
  mobile1: "mobile1",
  mobile2: "mobile2",
  bank_ac: "bankacno",
  ifsc: "ifsc",
  bank_name: "bankname",
  branch: "bankbrname",
  op_bal: "yropbal",
  city: "addrs3",
};

const ITEM_UI_TO_SARAL = {
  item_name: "itemname",
  item_group: "itemgrpname",
  unit: "unitcode",
  hsn_code: "hsncode",
  gst_rate: "gstrate",
  gst_unit: "unit",
  gst_type: "gstratetype",
  eway_unit: "ewayunitcode",
  cess_per: "cessrate",
  qty_cess: "qtycessrate",
  part_code: "partno",
  gst_conv: "unitconvfact",
  conv_fact: "convfactor",
  rate_type: "unitratetype",
  sales_rate: "salerate",
  purch_rate: "purchrate",
  mrp: "mrp",
  stock_flag: "stockflag",
  tcs_per: "tcsrate",
  type: "goodserflag",
  sr_no_stk: "srnostockflag",
  sales_ledger: "saleacname",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const mapSaralToUi = (record, mapping) => {
  const ui = {};
  for (const [uiKey, saralKey] of Object.entries(mapping)) {
    if (record[saralKey] !== undefined && record[saralKey] !== null && record[saralKey] !== "") {
      ui[uiKey] = record[saralKey];
    }
  }
  return ui;
};

const loadSaralRecords = (type) => {
  const filePath = FILES[type];
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing file: ${filePath}`);
  }
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (type === "party") return raw.acmast || [];
  if (type === "item") return raw.item || [];
  return [];
};

const fetchExistingNames = async (type) => {
  try {
    const res = await fetch(`${API_BASE}/master?type=${type}`);
    if (!res.ok) return new Set();
    const payload = await res.json();
    const names = (payload.masters || []).map((m) => m.name).filter(Boolean);
    return new Set(names);
  } catch (err) {
    return new Set();
  }
};

const importType = async (type, records, mapping) => {
  const existing = await fetchExistingNames(type);
  let created = 0;
  let skipped = 0;
  let failed = 0;

  for (const record of records) {
    const data = mapSaralToUi(record, mapping);
    const name = type === "party" ? data.name : data.item_name;
    if (!name) {
      skipped += 1;
      continue;
    }
    if (existing.has(name)) {
      skipped += 1;
      continue;
    }

    const res = await fetch(`${API_BASE}/master`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, name, data }),
    });

    if (res.ok) {
      created += 1;
      existing.add(name);
    } else {
      failed += 1;
    }
    await sleep(15);
  }

  console.log(`${type}: created ${created}, skipped ${skipped}, failed ${failed}`);
};

const run = async () => {
  const arg = (process.argv[2] || "all").toLowerCase();
  if (!["party", "item", "all"].includes(arg)) {
    console.log("Usage: node backend/import_saral_masters.mjs [party|item|all]");
    process.exit(1);
  }

  if (arg === "party" || arg === "all") {
    const records = loadSaralRecords("party");
    await importType("party", records, PARTY_UI_TO_SARAL);
  }

  if (arg === "item" || arg === "all") {
    const records = loadSaralRecords("item");
    await importType("item", records, ITEM_UI_TO_SARAL);
  }
};

run().catch((err) => {
  console.error("Import failed:", err.message || err);
  process.exit(1);
});
