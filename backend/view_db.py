import sqlite3
import json

# Connect to the database
conn = sqlite3.connect("lotus_invoices.db")
cursor = conn.cursor()

# Get all the saved invoices
cursor.execute("SELECT * FROM invoices")
rows = cursor.fetchall()

print(f"\nFound {len(rows)} Saved Invoices:\n")

for row in rows:
    # The JSON text is hidden in column #5
    bill_no = row[1]
    party_name = row[3]
    raw_json_text = row[5]
    
    print(f"--- INVOICE #{bill_no} : {party_name} ---")
    
    # This turns the text back into colorful JSON
    pretty_json = json.loads(raw_json_text)
    print(json.dumps(pretty_json, indent=4))
    print("\n" + "="*50 + "\n")

conn.close()
