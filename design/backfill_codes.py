"""Adds demo codes to orders that were paid before code delivery existed (same note format as CodeDeliveryConsumer)."""
import secrets, subprocess
A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
def code():
    s = "".join(secrets.choice(A) for _ in range(12)); return f"PIX-{s[:4]}-{s[4:8]}-{s[8:]}"
q = ("SET NOCOUNT ON; SELECT oi.OrderId, oi.Quantity, p.Name FROM OrderItem oi JOIN [Order] o ON o.Id = oi.OrderId JOIN Product p ON p.Id = oi.ProductId "
     "WHERE o.PaymentStatusId = 30 AND NOT EXISTS (SELECT 1 FROM OrderNote n WHERE n.OrderId = o.Id AND n.Note LIKE 'Code |%')")
out = subprocess.run(["sqlcmd", "-S", "localhost", "-E", "-d", "PixelKeys", "-h", "-1", "-W", "-s", "\t", "-f", "65001", "-Q", q], capture_output=True, text=True, encoding="utf-8").stdout
rows = [l.split("\t") for l in out.splitlines() if l.strip()]
sql = ["SET NOCOUNT ON;"]
for oid, qty, name in rows:
    for _ in range(max(1, int(qty))):
        sql.append(f"INSERT INTO OrderNote (OrderId, Note, DownloadId, DisplayToCustomer, CreatedOnUtc) VALUES ({oid}, N'Code | {name.replace(chr(39), chr(39)*2)} | {code()}', 0, 1, GETUTCDATE());")
open("backfill_codes.sql", "w", encoding="utf-8-sig").write("\n".join(sql) + "\n")
print(len(sql) - 1, "codes for", len({r[0] for r in rows}), "orders")
