// Quotation builder: A4 layout from the cart, saved as PDF through the browser's print dialog.
// Business and customer details are typed in the form and kept only in this browser.
(function(){
const GST_DEFAULT = 18;
// A line starting with spaces stays under the bullet above it.
const TERMS = [
  "Delivery: 60 Working Days From the date of order.",
  "Payment Terms: A) 50% Advance along with Purchase order.",
  "B) Balance 50% against proforma Invoice, 2 weeks prior to delivery.",
  "Warranty Terms-",
  "  1) 10 years warranty on Frame.",
  "  2) Two year Standard Warranty on complete machine if any manufacturing issue.",
  "Transportation of items to the location is in customer scope.",
  "Prices are exclusive of 18% GST.",
  "10 Years Warranty : Structural Frame, Guide Rods and Weight Stacks.",
  "  5 Years Warranty : Bushings, Bearing & Pulleys.",
  "  6 Months Warranty : Cables & Upholstery.",
  "  Warranty : 1 Year Labour warranty (Consumables, Rubber & Plastic Parts not covered)",
  "  ",
  "  NOTE: Warranties applicable only under normal gym conditions and under expert supervisions. All the above warranties are valid provided the service AMC (Annual Maintenance contract) has been procured exclusively from FITWAVE.",
  "Restocking Charges: 1% of the Invoice Value per day.",
  "Cancellation of Order: No Refund of advances and No cancellation after issue of Advance & Purchase Order",
  "After expiration of the warranty period as stated above, we shall no longer accept warranty claims and all obligations for warranty shall terminate",
  "NOTE: It is agreed that the Delivery of the ordered equipment shall be delivered as per the issued Purchase Order. It may change in case of Public holidays / Weekly off. If Buyers fails to take the delivery in the stipulated period as per the Purchase order / Proforma Invoice / Quotation / Terms, then the Delivery of equipment would be further delayed by 60 Days. If the Equipment is not installed at the time of Delivery, there would be 3% installation charges of total value and the traveling expenses and accommodation of our engineer / technician shall be borne by the buyer on actual. GST 18% is applicable on installation charges and other expenses. Installation would be done by our technician and placement of the equipment would be done by the buyer",
  "This warranty will not cover (a) any defects or malfunction in the equipment that result from the installation, storage, usage, operation and maintenance by the buyer or third persons, (b) equipment that have been repaired or modified by the buyer or any non-authorized person or without following our instructions regarding maintenance, (c) normal wear and tear of the product, (d) any loss, personal injury, damage in property caused by installation, storage, usage, operation and maintenance of the equipment by the buyer or third parties or (e) any damage or defects in the equipment that result from fortuitous facts and force majeure",
  "It is agreed that any dispute arising in respect of this order shall be decided by a competent Court in Mumbai Jurisdiction",
  "MANUFACTURING PROCESS-",
  "  All FITWAVE gym equipment is manufactured using 12-gauge CRC (Cold Rolled Close Annealed) tubing, ensuring superior strength, stability, and durability.",
  "  ",
  "  We use modern and advanced machinery in our manufacturing process to ensure precision and high-quality standards, including:",
  "  ",
  "  Sheet Laser Cutting Machine for accurate and clean sheet cutting.",
  "  ",
  "  Tube Laser Cutting Machine for precise and burr-free tube cutting.",
  "  ",
  "  CNC Tube Bending Machine for consistent and accurate bending of tubes and handles.",
  "  ",
  "  Housings, rods, and cylinders are manufactured using CNC Lathe Machines to maintain tight tolerances and excellent finish.",
  "  Upholstery boards are cut and shaped using CNC Wooden Router Machines, ensuring uniformity and perfect alignment across all units.",
  "  ",
  "  Powder Coating Process:",
  "  ",
  "  All components undergo Sand Blasting – one of the most advanced surface treatment processes – which:",
  "  Removes rust, scale, and surface impurities.",
  "  ",
  "  Increases surface adhesion for better powder coating."
].join("\n");

const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || "{}")); } catch(e){ return d; } };
const iso = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const niceDate = s => s ? new Date(s + "T00:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}).replace(/ /g,"-") : "";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = n => Number(n).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const num = s => { const v = parseFloat(String(s).replace(/[^0-9.]/g,"")); return isFinite(v) ? v : 0; };

function words(n){
  const a = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
  const b = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
  const two = x => x < 20 ? a[x] : (b[Math.floor(x/10)] + " " + a[x%10]).trim();
  const out = x => {
    const parts = [];
    if (x >= 10000000){ parts.push(out(Math.floor(x/10000000)) + " Crore"); x %= 10000000; }
    if (x >= 100000){ parts.push(two(Math.floor(x/100000)) + " Lakh"); x %= 100000; }
    if (x >= 1000){ parts.push(two(Math.floor(x/1000)) + " Thousand"); x %= 1000; }
    if (x >= 100){ parts.push(a[Math.floor(x/100)] + " Hundred"); x %= 100; }
    if (x) parts.push(two(x));
    return parts.join(" ");
  };
  return "Rupees " + (out(Math.round(n)) || "Zero") + " only";
}

const SHEET_CSS = `
#sheet{width:210mm;margin:0 auto;color:#000;font:9.5pt/1.4 Calibri,"Segoe UI",Arial,sans-serif;text-align:left}
#sheet *{box-sizing:border-box}
#sheet .pg{width:210mm;height:297mm;padding:10mm;background:#fff;overflow:hidden;position:relative}
#sheet .wm{position:absolute;left:25mm;top:68.5mm;width:160mm;height:160mm;object-fit:contain;opacity:.07;pointer-events:none}
#sheet table{width:100%;border-collapse:collapse}
#sheet .qhead{display:flex;text-align:center;justify-content:space-between;align-items:center;gap:8mm;padding-bottom:4mm}
#sheet .qhead .who{flex:1;min-width:0}
#sheet h1{margin:0 0 1mm;font-size:18pt;line-height:1.15}
#sheet .qhead img{width:28mm;height:28mm;object-fit:contain;flex:none}
#sheet h2{text-align:center;font-size:13pt;margin:0;padding:1mm 0 3mm}
#sheet .qmeta{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:3mm}
#sheet .r{text-align:right}
#sheet .big{font-size:13pt}
#sheet .box{border:1px solid #333;margin:0 0 3mm}
#sheet .box td,#sheet .box th{border:1px solid #333;padding:1.5mm 2mm;vertical-align:top;text-align:left}
#sheet .addr{table-layout:fixed}
#sheet .addr td{padding:0}
#sheet .addr .h{font-weight:700;padding:1.5mm 2mm;border-bottom:1px solid #333}
#sheet .addr .b{padding:1.5mm 2mm}
#sheet .items{table-layout:fixed}
#sheet .items td{overflow-wrap:anywhere}
#sheet .items td.r,#sheet .items td.n{text-align:right}
#sheet .items .im img{display:block;width:100%;height:19mm;object-fit:contain}
#sheet .ed{outline:0;border-radius:3px;min-height:1.4em}
#sheet .sum{table-layout:fixed}
#sheet .sum .tot{padding:0}
#sheet .sum .tot div{display:flex;justify-content:space-between;gap:2mm;padding:1.5mm 2mm;border-bottom:1px solid #333}
#sheet .sum .tot .grand{font-weight:700}
#sheet #qwords{font-weight:700;font-size:10.5pt}
#sheet .terms{padding:2mm}
#sheet .terms ul{margin:1mm 0 0;padding-left:5mm}
#sheet .terms .ln{min-height:1.4em}
#sheet .terms li.cont{list-style:none}
#sheet .sign .left{vertical-align:bottom}
#sheet .sign .sg{width:60mm;height:32mm;text-align:center;position:relative}
#sheet .sign .sg b{position:absolute;left:0;right:0;bottom:1.5mm}
`;
const PAGE_CSS = `
#sheet .pg{box-shadow:0 10px 30px rgba(16,24,40,.16);margin:0 0 14px}
#sheet .ed:hover,#sheet .ed:focus{background:#f6e6fa}
@media print{
  #sheet .pg{box-shadow:none;margin:0;height:296.5mm;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  #sheet .pg:last-child{break-after:auto}
  #sheet .ed:hover,#sheet .ed:focus{background:none}
}`;

function loadThumbs(done){
  if (window.THUMBS) return done();
  const tag = document.createElement("script");
  tag.src = "thumbs.js";
  tag.onload = tag.onerror = () => { window.THUMBS = window.THUMBS || {}; done(); };
  document.head.appendChild(tag);
}

function pageImage(page){
  const copy = page.cloneNode(true);
  copy.querySelectorAll("[contenteditable]").forEach(e => e.removeAttribute("contenteditable"));
  const W = page.offsetWidth, H = page.offsetHeight, S = 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W*S}" height="${H*S}" viewBox="0 0 ${W} ${H}"><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" id="sheet"><style><![CDATA[${SHEET_CSS}]]></style>${new XMLSerializer().serializeToString(copy)}</div></foreignObject></svg>`;
  return new Promise((ok, fail) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas"); c.width = W*S; c.height = H*S;
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0);
      try { ok({ data: atob(c.toDataURL("image/jpeg", .92).split(",")[1]), w: c.width, h: c.height }); } catch(e){ fail(e); }
    };
    im.onerror = fail;
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}

// minimal PDF: one full-page JPEG per A4 page
function makePdf(images){
  const parts = [], offsets = []; let len = 0;
  const put = s => { parts.push(s); len += s.length; };
  const obj = (n, body) => { offsets[n] = len; put(n + " 0 obj\n" + body + "\nendobj\n"); };
  put("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Count " + images.length + " /Kids [" + images.map((_,i) => (3+i*3) + " 0 R").join(" ") + "] >>");
  images.forEach((im, i) => {
    const n = 3 + i*3, draw = "q 595.28 0 0 841.89 0 0 cm /Im0 Do Q";
    obj(n, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 " + (n+2) + " 0 R >> >> /Contents " + (n+1) + " 0 R >>");
    obj(n+1, "<< /Length " + draw.length + " >>\nstream\n" + draw + "\nendstream");
    obj(n+2, "<< /Type /XObject /Subtype /Image /Width " + im.w + " /Height " + im.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + im.data.length + " >>\nstream\n" + im.data + "\nendstream");
  });
  const xref = len, count = offsets.length;
  put("xref\n0 " + count + "\n0000000000 65535 f \n" + offsets.slice(1).map(o => String(o).padStart(10,"0") + " 00000 n \n").join(""));
  put("trailer\n<< /Size " + count + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
  const all = parts.join(""), bytes = new Uint8Array(all.length);
  for (let i = 0; i < all.length; i++) bytes[i] = all.charCodeAt(i) & 255;
  return new Blob([bytes], { type:"application/pdf" });
}

const edits = { rate:{}, desc:{} }; // per cart line, for this visit

function render(app, ctx){
  const company = load("fw_company", { name:"FITWAVE EQUIPMENTS & GYM GEARS", address:"", phone:"", email:"", gstin:"", bank:"" });
  const today = new Date(), later = new Date(today.getTime() + 15*86400000);
  const q = load("fw_quote", { no:"1001", date:"", valid:"", gst:GST_DEFAULT, cname:"", cphone:"", caddr:"", saddr:"", notes:"", terms:TERMS });
  // replace the short wording saved by the earlier version, unless it was edited
  if (q.terms.length === 1151 && q.terms.startsWith("Delivery: 60 working days from the date ")) q.terms = TERMS;
  if (!q.date) q.date = iso(today);
  if (!q.valid) q.valid = iso(later);

  if (!ctx.lines.length){ app.innerHTML = `<div class="empty">Your cart is empty. <a href="#/">Add products</a> to make a quotation.</div>`; return; }

  const field = (obj, k, label, type="text") => type === "area"
    ? `<label class="wide">${label}<textarea data-o="${obj}" data-k="${k}" rows="${k==="terms"?6:3}">${esc((obj==="c"?company:q)[k])}</textarea></label>`
    : `<label>${label}<input type="${type}" data-o="${obj}" data-k="${k}" value="${esc((obj==="c"?company:q)[k])}"></label>`;

  app.innerHTML = `
  <div class="qbar">
    <a class="back" href="#/">← All products</a>
    <span class="qbtns"><button class="ghost" id="qprint" type="button">Print</button><button class="primary" id="qdown" type="button">Download PDF (A4)</button></span>
  </div>
  <div class="qform">
    <fieldset><legend>Customer</legend>
      ${field("q","cname","Name")}${field("q","cphone","Phone","tel")}
      ${field("q","caddr","Billing address","area")}${field("q","saddr","Shipping address (blank = same)","area")}
    </fieldset>
    <fieldset><legend>Quotation</legend>
      ${field("q","no","Quotation no.")}${field("q","gst","GST %","number")}
      ${field("q","date","Date","date")}${field("q","valid","Valid till","date")}
      ${field("q","notes","Notes","area")}
    </fieldset>
    <details><summary>Your business details and terms (saved in this browser)</summary><fieldset>
      ${field("c","name","Business name")}${field("c","gstin","GSTIN")}
      ${field("c","phone","Phone","tel")}${field("c","email","Email","email")}
      ${field("c","address","Address","area")}${field("c","bank","Bank details (one per line)","area")}
      ${field("q","terms","Terms & conditions (one per line)","area")}
    </fieldset></details>
    <p class="qhint">In the sheet below you can click a description, quantity or rate to change it. <b>Download PDF</b> saves the pages exactly as shown.</p>
    <p class="qwarn" id="qwarn" hidden></p>
  </div>
  <div class="sheetwrap"><div id="sheet"></div></div>`;
  if (!document.getElementById("sheetCss")){
    const st = document.createElement("style"); st.id = "sheetCss"; st.textContent = SHEET_CSS + PAGE_CSS; document.head.appendChild(st);
  }

  const sheet = app.querySelector("#sheet");
  const rateOf = l => l.key in edits.rate ? edits.rate[l.key] : (l.rate || 0);
  const lines = text => String(text).split("\n").map(s => s.trim()).filter(Boolean);
  const bullets = text => String(text).split("\n").reduce((out, line) => {
    if (out.length && (/^\s/.test(line) || !line)) out[out.length-1].push(line.trim());
    else if (line.trim()) out.push([line.trim()]);
    return out;
  }, []);
  const multi = text => lines(text).map(esc).join("<br>");

  function drawSheet(){
    const addr = (title, text) => `<td><div class="h">${title}</div><div class="b"><b>${esc(q.cname) || "&nbsp;"}</b>${text ? "<br>" + multi(text) : ""}${q.cphone ? "<br><b>Phone :</b> " + esc(q.cphone) : ""}</div></td>`;
    const rows = ctx.lines.map((l, i) => {
      const desc = l.key in edits.desc ? edits.desc[l.key] : `Model: ${l.model}${l.note ? "\n" + l.note : ""}`;
      const r = rateOf(l);
      return `<tr data-key="${esc(l.key)}"><td class="n">${i+1}</td><td class="im"><img src="${window.THUMBS[l.p.image] || l.full}" alt=""/></td>
        <td><b>${esc(l.p.name)}</b><div class="ed" contenteditable="true" data-f="desc">${esc(desc).replace(/\n/g,"<br>")}</div></td>
        <td>${esc(l.p.code.startsWith("(") ? "-" : l.p.code)}</td>
        <td class="r"><div class="ed" contenteditable="true" data-f="qty">${l.qty}</div></td>
        <td>${esc(l.unit || "no.s")}</td>
        <td class="r"><div class="ed" contenteditable="true" data-f="rate">${r ? money(r) : "On request"}</div></td>
        <td class="r amt">${r ? money(r*l.qty) : "-"}</td></tr>`;
    });
    const bank = lines(company.bank).length ? `<b>Bank Details :</b><br>${multi(company.bank)}` : "";
    const header = `<div class="qhead"><img src="${window.QLOGO || "logo-full.png"}" alt="Fitwave"/><div class="who"><h1>${esc(company.name)}</h1>
        ${company.address ? `<div><b>${multi(company.address)}</b></div>` : ""}
        <div>${[company.phone && "☎ " + esc(company.phone), company.email && "✉ " + esc(company.email)].filter(Boolean).join("&emsp;")}</div></div>
        <img src="${window.PLOGO || "partner-logo.png"}" alt="Rai Fitness"/></div>`;
    const intro = `<div class="intro"><h2>QUOTATION</h2>
        <div class="qmeta"><div>${company.gstin ? "<b>GSTIN :</b> " + esc(company.gstin) : ""}</div>
          <div class="r"><div><b>Quotation No. :</b> <b class="big">${esc(q.no)}</b></div><div><b>Date :</b> ${niceDate(q.date)}</div><div><b>Valid till :</b> ${niceDate(q.valid)}</div></div></div>
        <table class="box addr"><tbody><tr>${addr("Billing Address", q.caddr)}${addr("Shipping Address", q.saddr || q.caddr)}</tr></tbody></table></div>`;
    const items = body => `<table class="box items"><colgroup><col style="width:8mm"/><col style="width:22mm"/><col/><col style="width:25mm"/><col style="width:12mm"/><col style="width:11mm"/><col style="width:23mm"/><col style="width:25mm"/></colgroup>
        <thead><tr><th>No.</th><th>Image</th><th>Item &amp; Description</th><th>Item Code</th><th>Qty</th><th>Unit</th><th>Rate (₹)</th><th>Amount (₹)</th></tr></thead>
        <tbody>${body}</tbody></table>`;
    const sum = `<table class="box sum"><tbody><tr>
        <td class="bank">${bank}</td>
        <td class="words"><b>Total Quotation Amount in Words :</b><div id="qwords">${words(ctx.lines.reduce((t,l) => t + rateOf(l)*l.qty, 0) * (1 + num(q.gst)/100))}</div></td>
        <td class="tot"><div><span>Total (₹)</span><b id="qtotal"></b></div><div><span>GST ${esc(q.gst)}% (₹)</span><b id="qgst"></b></div><div class="grand"><span>Grand Total (₹)</span><b id="qgrand"></b></div></td></tr></tbody></table>`;
    const terms = (list, title) => {
      const groups = [];
      list.forEach(l => { if (l.first || !groups.length) groups.push({ cont: !l.first, lines: [] }); groups[groups.length-1].lines.push(l.text); });
      return `<div class="box terms">${title ? "<b>Terms &amp; Conditions :</b>" : ""}<ul>${groups.map(g => `<li${g.cont ? ' class="cont"' : ""}>${g.lines.map(t => `<div class="ln">${esc(t) || "&#160;"}</div>`).join("")}</li>`).join("")}</ul></div>`;
    };
    const sign = `<table class="box sign"><tbody>
        ${q.notes.trim() ? `<tr><td colspan="2"><b>Notes :</b> ${multi(q.notes)}</td></tr>` : ""}
        <tr><td class="left"><div>Total Qty : <b class="big" id="qqty"></b></div><div>This is a computer-generated quotation. E. &amp; O. E.</div></td>
        <td class="sg"><div>For, ${esc(company.name)}</div><b>Authorised Signatory</b></td></tr></tbody></table>`;

    // measure each block, then share them out over fixed A4 pages
    const termList = bullets(q.terms).flatMap(t => t.map((text, i) => ({ text, first: i === 0 }))), keepHeight = sheet.offsetHeight;
    sheet.style.minHeight = keepHeight + "px";
    sheet.innerHTML = `<div class="pg">${header}${intro}${items(rows.join(""))}${sum}${terms(termList, true)}${sign}</div>`;
    const probe = sheet.firstChild, gap = probe.offsetWidth * 3 / 210;
    const high = sel => probe.querySelector(sel).offsetHeight;
    const pad = probe.offsetWidth * 20 / 210, headHigh = high(".qhead"), room = probe.offsetWidth * 297 / 210 - pad - headHigh - 6;
    const headRow = high(".items thead") + gap + 2, introHigh = high(".intro"), sumHigh = high(".sum") + gap, signHigh = high(".sign") + gap;

    // use smaller photos when that keeps every item and the totals on page 1
    const trs = [...probe.querySelectorAll(".items tbody tr")], photos = [...probe.querySelectorAll(".items .im img")];
    const heights = () => trs.map(tr => tr.offsetHeight);
    let photo = "", rowHigh = heights();
    for (const mm of [17, 15, 13, 11]){
      if (introHigh + headRow + rowHigh.reduce((a,b) => a+b, 0) + sumHigh <= room) break;
      photo = mm + "mm"; photos.forEach(i => i.style.height = photo); rowHigh = heights();
    }
    if (introHigh + headRow + rowHigh.reduce((a,b) => a+b, 0) + sumHigh > room){
      photo = ""; photos.forEach(i => i.style.height = ""); rowHigh = heights();
    }

    // the letterhead is on page 1 (and a terms page that starts fresh), not on pages that continue
    const pages = [];
    const limit = () => pages.length ? room + headHigh : room;
    let used = introHigh, top = intro, chunk = [];
    const close = (tail="") => { pages.push({ head: !pages.length, body: top + (chunk.length ? items(chunk.join("")) : "") + tail }); top = ""; chunk = []; used = 0; };
    rows.forEach((row, i) => {
      const need = rowHigh[i] + (chunk.length ? 0 : headRow);
      if (used + need > limit() && (chunk.length || top)) close();
      used += rowHigh[i] + (chunk.length ? 0 : headRow);
      chunk.push(row);
    });
    if (used + sumHigh > limit()){
      // never leave the totals alone: take the last item to the new page with them
      const last = chunk.length > 1 ? chunk.pop() : null;
      close();
      if (last){ chunk.push(last); used = headRow + rowHigh[rowHigh.length-1]; }
    }
    let space = limit() - used - sumHigh;   // what is left under the totals
    close(sum);

    // terms start under the totals when a few lines fit there, then carry on to the next page
    const box = probe.querySelector(".terms");
    const lineHeights = () => [...box.querySelectorAll(".ln")].map(l => l.offsetHeight);
    const baseHigh = () => box.offsetHeight - lineHeights().reduce((a,b) => a+b, 0) + gap;
    const flow = space >= baseHigh() + 80;
    let fontStyle = "";
    if (!flow){
      // own page: shrink a little if that keeps terms, notes and signature together
      let size = 9.5;
      while (size > 7.6 && box.offsetHeight + gap + signHigh > room){ size -= 0.2; box.style.fontSize = size + "pt"; }
      fontStyle = box.style.fontSize;
    }
    const lineHigh = lineHeights(), base = baseHigh();
    sheet.style.minHeight = "";

    let fresh = !flow, title = true, part = [], partHigh = base;
    if (fresh) space = room;
    const placeTerms = () => {
      const html = terms(part, title);
      if (fresh) pages.push({ head: true, body: html }); else pages[pages.length-1].body += html;
      title = false; part = [];
    };
    termList.forEach((line, i) => {
      if (part.length && partHigh + lineHigh[i] > space){
        placeTerms();
        pages.push({ head: false, body: "" }); fresh = false;
        space = room + headHigh; partHigh = base;
      }
      part.push(line); partHigh += lineHigh[i];
    });
    if (part.length) placeTerms(); else partHigh = 0;
    if (partHigh + signHigh > space) pages.push({ head: false, body: sign }); else pages[pages.length-1].body += sign;

    sheet.innerHTML = pages.map(p => `<div class="pg">${p.head ? header : ""}${p.body}<img class="wm" src="${window.QLOGO || "logo-full.png"}" alt=""/></div>`).join("");
    sheet.querySelectorAll(".terms").forEach(e => { e.style.fontSize = fontStyle; });
    sheet.querySelectorAll(".items .im img").forEach(i => { i.style.height = photo; });
    totals();
    fit();
  }

  // on phones, shrink the A4 pages to the screen width
  function fit(){
    const wrap = sheet.parentNode;
    sheet.style.transform = ""; wrap.style.height = "";
    const s = wrap.clientWidth / sheet.offsetWidth;
    if (window.innerWidth > 720 || !(s < 1)) return;
    sheet.style.transformOrigin = "0 0"; sheet.style.transform = `scale(${s})`;
    wrap.style.height = Math.ceil(sheet.offsetHeight * s) + "px";
  }
  window.onresize = () => { if (sheet.isConnected && sheet.firstChild) fit(); };

  function totals(){
    const total = ctx.lines.reduce((s,l) => s + rateOf(l)*l.qty, 0);
    const gst = Math.round(total * num(q.gst) / 100);
    sheet.querySelector("#qtotal").textContent = money(total);
    sheet.querySelector("#qgst").textContent = money(gst);
    sheet.querySelector("#qgrand").textContent = money(total + gst);
    sheet.querySelector("#qwords").textContent = words(total + gst);
    sheet.querySelector("#qqty").textContent = ctx.lines.reduce((s,l) => s + l.qty, 0);
    const missing = ctx.lines.filter(l => !rateOf(l)).map(l => l.p.code.startsWith("(") ? l.p.name : l.p.code);
    const w = app.querySelector("#qwarn");
    w.hidden = !missing.length;
    w.textContent = missing.length ? "No rate for " + missing.join(", ") + ". These are not in the total: type a rate in the sheet." : "";
  }

  app.querySelector(".qform").addEventListener("input", e => {
    const t = e.target, k = t.dataset.k; if (!k) return;
    const obj = t.dataset.o === "c" ? company : q;
    obj[k] = t.value;
    localStorage.setItem(t.dataset.o === "c" ? "fw_company" : "fw_quote", JSON.stringify(obj));
    drawSheet();
  });
  sheet.addEventListener("input", e => {
    const el = e.target.closest(".ed"); if (!el) return;
    const tr = el.closest("tr"), l = ctx.lines.find(x => x.key === tr.dataset.key);
    if (el.dataset.f === "desc") edits.desc[l.key] = el.innerText;
    if (el.dataset.f === "rate") edits.rate[l.key] = num(el.innerText);
    if (el.dataset.f === "qty"){ const n = num(el.innerText); if (n > 0){ l.qty = n; ctx.setQty(l.key, n); } }
    const r = rateOf(l);
    tr.querySelector(".amt").textContent = r ? money(r*l.qty) : "-";
    totals();
  });
  sheet.addEventListener("focusout", e => { if (e.target.closest(".ed")) drawSheet(); });

  const fileName = () => ["Quotation", q.cname.trim(), q.no, q.date].filter(Boolean).join("_").replace(/[\\/:*?"<>|]+/g, "-");
  async function buildPdf(){
    const images = [];
    for (const page of sheet.querySelectorAll(".pg")) images.push(await pageImage(page));
    return makePdf(images);
  }
  window.Quote.build = buildPdf;
  app.querySelector("#qdown").onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = "Preparing…";
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await buildPdf()); a.download = fileName() + ".pdf";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch(err){
      console.error(err); alert("Could not create the PDF here. Use Print and choose Save as PDF.");
    }
    btn.disabled = false; btn.textContent = "Download PDF (A4)";
  };

  app.querySelector("#qprint").onclick = () => {
    const old = document.title;
    document.title = fileName();
    addEventListener("afterprint", () => { document.title = old; }, { once:true });
    window.print();
  };

  loadThumbs(drawSheet);
  window.scrollTo(0,0);
}

window.Quote = { render, words };
})();
