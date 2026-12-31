import { getOrderByReference, getOrderPayment } from "@/lib/services/orders";
import { getStoreConfig } from "@/lib/settings";
import { formatDate, formatMoney, paymentChannelMeta } from "@/lib/utils";

/** Printable invoice (browser "Print → Save as PDF"). */
export async function GET(_request: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const order = getOrderByReference(decodeURIComponent(reference));
  if (!order) return new Response("Order not found", { status: 404 });

  const config = getStoreConfig();
  const payment = getOrderPayment(order.id);
  const address = order.shipping_address;

  const rows = (order.items ?? [])
    .map(
      (item) => `<tr>
        <td><strong>${escapeHtml(item.name)}</strong><div class="muted">${escapeHtml(item.sku)}</div></td>
        <td class="center">${item.quantity}</td>
        <td class="right">${formatMoney(item.unit_price)}</td>
        <td class="right">${formatMoney(item.line_total)}</td>
      </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>Invoice ${order.reference} — ${config.storeName}</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  *{box-sizing:border-box} body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;color:#141a23;margin:0;background:#f4f6f9;padding:32px}
  .sheet{max-width:780px;margin:0 auto;background:#fff;border-radius:16px;padding:40px;box-shadow:0 10px 40px -20px rgba(0,0,0,.25)}
  .top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;border-bottom:1px solid #e7eaf0;padding-bottom:24px}
  .brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px;letter-spacing:-.02em}
  .mark{width:36px;height:36px;border-radius:11px;background:linear-gradient(135deg,#ff7a38,#c23a00);display:grid;place-items:center;color:#fff;font-size:16px}
  h1{font-size:22px;margin:0 0 4px} .muted{color:#6f7c90;font-size:12px}
  .pill{display:inline-block;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;background:#eafbf3;color:#0c8455}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:24px 0}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6f7c90;border-bottom:1px solid #e7eaf0;padding:10px 8px}
  td{padding:12px 8px;border-bottom:1px solid #f4f6f9;vertical-align:top}
  .right{text-align:right}.center{text-align:center}
  .totals{margin-left:auto;width:280px;margin-top:16px;font-size:13px}
  .totals div{display:flex;justify-content:space-between;padding:6px 0}
  .totals .grand{border-top:1px solid #e7eaf0;margin-top:6px;padding-top:10px;font-weight:800;font-size:16px}
  .footer{margin-top:32px;border-top:1px solid #e7eaf0;padding-top:16px;font-size:11px;color:#6f7c90;display:flex;justify-content:space-between;gap:16px}
  @media print{body{background:#fff;padding:0}.sheet{box-shadow:none;border-radius:0;padding:24px}}
</style></head>
<body><div class="sheet">
  <div class="top">
    <div>
      <div class="brand"><span class="mark">M</span> Morgan<span style="color:#ff5a00">Deals</span></div>
      <div class="muted" style="margin-top:8px">${escapeHtml(config.address)}<br/>${escapeHtml(config.supportEmail)} · ${escapeHtml(config.supportPhone)}</div>
    </div>
    <div style="text-align:right">
      <h1>Invoice</h1>
      <div class="muted">${order.reference}</div>
      <div class="muted">${formatDate(order.placed_at, "long")}</div>
      <div style="margin-top:8px"><span class="pill">${order.payment_status}</span></div>
    </div>
  </div>

  <div class="grid">
    <div>
      <div class="muted" style="text-transform:uppercase;letter-spacing:.08em;font-weight:700;margin-bottom:6px">Billed to</div>
      <strong>${escapeHtml(order.customer_name)}</strong>
      <div class="muted">${escapeHtml(order.customer_email)}<br/>${escapeHtml(order.customer_phone)}</div>
    </div>
    <div>
      <div class="muted" style="text-transform:uppercase;letter-spacing:.08em;font-weight:700;margin-bottom:6px">Delivery address</div>
      <strong>${escapeHtml(address.recipient_name ?? order.customer_name)}</strong>
      <div class="muted">${escapeHtml(address.line1 ?? "")}${address.area ? `, ${escapeHtml(address.area)}` : ""}<br/>
      ${escapeHtml(address.city ?? "")}, ${escapeHtml(address.region ?? "")}</div>
    </div>
  </div>

  <table>
    <thead><tr><th>Item</th><th class="center">Qty</th><th class="right">Unit price</th><th class="right">Amount</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>

  <div class="totals">
    <div><span class="muted">Subtotal</span><span>${formatMoney(order.subtotal)}</span></div>
    ${order.discount_total > 0 ? `<div><span class="muted">Discount</span><span>− ${formatMoney(order.discount_total)}</span></div>` : ""}
    <div><span class="muted">Delivery</span><span>${order.shipping_total === 0 ? "Free" : formatMoney(order.shipping_total)}</span></div>
    <div class="grand"><span>Total paid</span><span>${formatMoney(order.total)}</span></div>
  </div>

  <div class="footer">
    <div>Payment method: ${escapeHtml(paymentChannelMeta(order.payment_channel).label)}${
      payment?.provider_reference ? ` · Ref ${escapeHtml(payment.provider_reference)}` : ""
    }</div>
    <div>Thank you for shopping with ${escapeHtml(config.storeName)}.</div>
  </div>
</div></body></html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
