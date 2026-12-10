(function(){
const P = window.PRODUCTS, CUR = window.CURRENCY || "";
const $ = s => document.querySelector(s);
const app = $("#app"), q = $("#q");
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const img = p => encodeURI(p.image);

// ---------- prices (file defaults + local admin overrides) ----------
let local = JSON.parse(localStorage.getItem("gym_prices") || "{}");
const MODELS = window.MODELS || ["ALPHA","ALPHA NEW","ALPHA PLUS"];
const priceOf = (p, m) => { const l = local[p.id]; if (l && typeof l === "object" && l[m] != null) return l[m]; const d = window.PRICES[p.id]; return d ? d[m] : undefined; };
const fmt = n => CUR + Number(n).toLocaleString("en-IN");
let model = localStorage.getItem("gym_model"); if (!MODELS.includes(model)) model = MODELS[0];
const modelBar = () => `<div class="models" role="tablist">${MODELS.map(m => `<button class="mbtn ${m===model?"on":""}" data-model="${esc(m)}">${esc(m)}</button>`).join("")}</div>`;
const unitOf = p => (window.UNITS || {})[p.id] || "";
const labelOf = p => (window.PRICE_LABELS || {})[p.id] || "";
const rateText = (p, v) => v ? fmt(v) + (unitOf(p) ? " / " + unitOf(p) : "") : labelOf(p) || "Price on request";
const priceHtml = (p, cls="price") => { const v = priceOf(p, model);
  return `<div class="${cls}${v ? "" : labelOf(p) ? " sizes" : " na"}">${esc(rateText(p, v))}</div>`; };

// ---------- cart ----------
let cart = JSON.parse(localStorage.getItem("gym_cart") || "{}"); // id -> qty
const saveCart = () => { localStorage.setItem("gym_cart", JSON.stringify(cart)); renderCart(); };
const byId = id => P.find(p => p.id === id);
const splitKey = k => { const i = k.lastIndexOf("|"); return { id: k.slice(0,i), model: k.slice(i+1) }; };
const cartItem = k => { const { id, model } = splitKey(k); const p = byId(id); return p && MODELS.includes(model) ? { p, model } : null; };
function addToCart(id, model, n=1){ const k = id + "|" + model; cart[k] = (cart[k]||0) + n; saveCart(); toast("Added to cart"); }
function renderCart(){
  const ids = Object.keys(cart).filter(cartItem);
  const cc = $("#cartCount"), nc = ids.reduce((s,id)=>s+cart[id],0);
  if (cc.textContent != nc){ cc.textContent = nc; cc.classList.remove("bump"); void cc.offsetWidth; cc.classList.add("bump"); }
  const tc = $("#tabCount"); tc.textContent = nc; tc.hidden = !nc;
  let total = 0, anyNA = false;
  $("#cartItems").innerHTML = ids.length ? ids.map(id => {
    const { p, model } = cartItem(id), v = priceOf(p, model); if (v) total += v*cart[id]; else anyNA = true;
    return `<div class="ci"><img src="${img(p)}" alt=""><div class="t"><b>${esc(p.code)}</b> · ${esc(model)}<br>${esc(p.name)}<br>${esc(rateText(p, v))}${v && unitOf(p) ? ` × ${cart[id]} ${unitOf(p)}` : ""}</div>
      <div class="qty"><button data-d="-1" data-id="${esc(id)}">−</button><span>${cart[id]}</span><button data-d="1" data-id="${esc(id)}">+</button></div>
      <button class="rm" data-rm="${esc(id)}" title="Remove">✕</button></div>`;
  }).join("") : `<p class="empty">Your cart is empty.</p>`;
  $("#cartTotal").textContent = fmt(total) + (anyNA ? " + items on request" : "");
}
$("#cartItems").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.rm) delete cart[b.dataset.rm];
  else if (b.dataset.d){ cart[b.dataset.id] += +b.dataset.d; if (cart[b.dataset.id] < 1) delete cart[b.dataset.id]; }
  saveCart();
});
const drawer = $("#drawer"), scrim = $("#scrim");
const openCart = o => { drawer.hidden = scrim.hidden = !o; };
$("#cartBtn").onclick = () => openCart(true);
$("#closeCart").onclick = scrim.onclick = () => openCart(false);
$("#clearCart").onclick = () => { cart = {}; saveCart(); };
$("#makeQuote").onclick = () => {
  if (!Object.keys(cart).some(cartItem)) return toast("Cart is empty");
  openCart(false);
  if (location.hash === "#/quote") route(); else location.hash = "#/quote";
};
function quoteView(){
  const lines = Object.keys(cart).filter(cartItem).map(key => { const { p, model } = cartItem(key);
    return { key, p, model, qty: cart[key], rate: priceOf(p, model) || 0, unit: unitOf(p), note: labelOf(p), full: img(p) }; });
  window.Quote.render(app, { lines, setQty: (key, n) => { cart[key] = n; saveCart(); } });
}
$("#copyOrder").onclick = () => {
  const lines = Object.keys(cart).filter(cartItem).map(id => { const { p, model } = cartItem(id), v = priceOf(p, model);
    return `${p.code} (${model}) - ${p.name} x${cart[id]}${unitOf(p) ? " " + unitOf(p) : ""}` + (v ? ` = ${fmt(v*cart[id])}` : ` (${labelOf(p) || "price on request"})`); });
  if (!lines.length) return toast("Cart is empty");
  navigator.clipboard.writeText(lines.join("\n") + "\n" + $("#cartTotal").textContent).then(()=>toast("Order copied"), ()=>toast("Copy failed"));
};
let tt; function toast(m){ const t=$("#toast"); t.textContent=m; t.hidden=false; clearTimeout(tt); tt=setTimeout(()=>t.hidden=true,1600); }

// ---------- search ----------
function score(p, term){
  const t = term.toLowerCase(), c = p.code.toLowerCase(), f = p.image.toLowerCase().replace(/\.png$/,"");
  if (c === t || f === t) return 0;
  if (c.startsWith(t) || f.startsWith(t)) return 1;
  if (c.includes(t) || f.includes(t)) return 2;
  if (p.name.toLowerCase().includes(t)) return 3;
  if (p.category.toLowerCase().includes(t)) return 4;
  return 9;
}
const norm = s => s.trim().toLowerCase().replace(/[\s_]+/g,"-");

// ---------- views ----------
let cat = "ALL";
function cardHtml(p, i=0){
  return `<a class="card" style="--i:${Math.min(i,16)}" href="#/product/${encodeURIComponent(p.id)}"><div class="img"><img loading="lazy" src="${img(p)}" alt="${esc(p.name)}"></div>
    <div class="info"><div class="code">${esc(p.code)}</div><div class="pname">${esc(p.name)}</div>${priceHtml(p)}</div></a>`;
}
function listView(term){
  const cats = ["ALL", ...new Set(P.map(p => p.category))];
  let items = P;
  if (term){ const t = norm(term);
    items = P.map(p => [score(p,t), p]).filter(x => x[0] < 9).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  }
  if (cat !== "ALL") items = items.filter(p => p.category === cat);
  app.innerHTML = `<div class="chips">${cats.map(c=>`<button class="chip ${c===cat?"on":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <div class="meta">${items.length} product${items.length===1?"":"s"}${term?` for “${esc(term)}”`:""} · prices shown for ${esc(model)}</div>
    ${items.length ? `<div class="grid">${items.map((p,i)=>cardHtml(p,i)).join("")}</div>` : `<div class="empty">No product found. Try another code or name.</div>`}`;
  const on = app.querySelector(".chip.on"); // keep the chosen category in view on narrow screens
  if (on) on.parentNode.scrollLeft = on.offsetLeft - 16;
}
function detailView(id){
  const p = byId(id);
  if (!p){ app.innerHTML = `<div class="empty">Product not found. <a href="#/">Back</a></div>`; return; }
  const admin = location.hash.includes("admin");
  const rel = P.filter(x => x.category === p.category && x.id !== p.id).slice(0,6);
  const desc = window.DESCRIPTIONS[p.id] || "";
  app.innerHTML = `<a class="back" href="#/">← All products</a>
  <div class="detail"><div class="pic"><img src="${img(p)}" alt="${esc(p.name)}"></div>
    <div><div class="code">${esc(p.code)}</div><h1>${esc(p.name)}</h1>
      ${priceHtml(p,"bigprice")}
      ${desc ? `<p>${esc(desc)}</p>` : ""}
      <dl><dt>Item code</dt><dd>${esc(p.code)}</dd><dt>Category</dt><dd>${esc(p.category)}</dd><dt>Catalogue page</dt><dd>${p.page}</dd></dl>
      <div class="pmodel"><span>Select model</span>${modelBar()}</div>
      <div class="row"><div class="qty"><button id="qm">−</button><span id="qv">1</span><button id="qp">+</button></div>
      ${unitOf(p) ? `<span class="unit">Quantity in ${unitOf(p)}</span>` : ""}
      <button class="primary" id="add">Add to cart</button></div></div></div>
  ${rel.length ? `<div class="related"><h3>More in ${esc(p.category)}</h3><div class="grid">${rel.map((p,i)=>cardHtml(p,i)).join("")}</div></div>` : ""}`;
  let n = 1; const qv = $("#qv");
  $("#qm").onclick = () => qv.textContent = n = Math.max(1, n-1);
  $("#qp").onclick = () => qv.textContent = ++n;
  $("#add").onclick = () => addToCart(p.id, model, n);
  window.scrollTo(0,0);
}
function adminView(){
  app.innerHTML = `<div class="adminbar"><b>Price editor</b> Enter prices; saved in this browser.
    <button class="ghost" id="exp">Export prices</button><button class="ghost" id="clr">Reset local</button></div>
    <div class="grid admin">${P.map(p => `<div class="card"><div class="img"><img loading="lazy" src="${img(p)}"></div>
      <div class="info"><div class="code">${esc(p.code)}</div><div class="pname">${esc(p.name)}</div>
      ${MODELS.map(m => `<label class="mrow"><span class="mn">${esc(m)}</span><input type="number" min="0" data-id="${esc(p.id)}" data-m="${esc(m)}" value="${priceOf(p,m)||""}" placeholder="Price"></label>`).join("")}</div></div>`).join("")}</div>`;
  app.oninput = e => { const i = e.target; if (!i.dataset.id) return;
    const id = i.dataset.id, m = i.dataset.m, d = window.PRICES[id] || {};
    if (!local[id] || typeof local[id] !== "object") local[id] = { ...d };
    if (i.value) local[id][m] = +i.value; else delete local[id][m];
    localStorage.setItem("gym_prices", JSON.stringify(local)); };
  $("#exp").onclick = () => { const all = {}; P.forEach(p => { const o = {}; MODELS.forEach(m => { const v = priceOf(p, m); if (v) o[m] = v; }); if (Object.keys(o).length) all[p.id] = o; });
    const txt = "window.PRICES = " + JSON.stringify(all, null, 2) + ";";
    navigator.clipboard.writeText(txt).then(()=>toast("Copied. Paste into prices.js"), ()=>prompt("Copy:", txt)); };
  $("#clr").onclick = () => { local = {}; localStorage.removeItem("gym_prices"); adminView(); };
}

// ---------- router ----------
function route(){
  const h = location.hash;
  document.body.dataset.view = h.startsWith("#/product/") ? "product" : h === "#/admin" ? "admin" : h === "#/quote" ? "quote" : "list";
  app.oninput = null;
  const view = document.body.dataset.view;
  $("#appTitle").textContent = view === "product" ? "Product" : view === "quote" ? "Quotation" : view === "admin" ? "Prices" : "";
  document.querySelector('[data-tab="home"]').classList.toggle("on", view === "list");
  if (h.startsWith("#/product/")) detailView(decodeURIComponent(h.slice(10).split("?")[0]));
  else if (h === "#/admin") adminView();
  else if (h === "#/quote") quoteView();
  else listView(q.value);
  renderCart();
}
function doSearch(){
  const t = q.value.trim();
  if (t){ // exact code → jump straight to its detail page
    const n = norm(t), exact = P.filter(p => score(p,n) === 0);
    if (exact.length === 1 && location.hash !== "#/product/" + encodeURIComponent(exact[0].id)) { location.hash = "#/product/" + encodeURIComponent(exact[0].id); return; }
  }
  if (location.hash !== "#/" && location.hash !== "") location.hash = "#/"; else listView(q.value);
}
q.addEventListener("input", () => { if (location.hash === "#/" || !location.hash) listView(q.value); });
q.addEventListener("keydown", e => { if (e.key === "Enter") doSearch(); });
$("#searchBtn").onclick = doSearch;
const pickModel = e => {
  const mb = e.target.closest(".mbtn"); if (!mb) return false;
  model = mb.dataset.model; localStorage.setItem("gym_model", model);
  const y = window.scrollY; route(); window.scrollTo(0, y); return true;
};
app.addEventListener("click", e => {
  if (pickModel(e)) return;
 const c = e.target.closest(".chip"); if (c){ cat = c.dataset.cat; listView(q.value); } });
// ---------- phone app bar and tab bar ----------
$("#appBack").onclick = () => { if (history.length > 1) history.back(); else location.hash = "#/"; };
const goHome = () => { if (location.hash === "#/" || !location.hash) route(); else location.hash = "#/"; };
$(".tabbar").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const tab = b.dataset.tab;
  if (tab === "home"){ q.value = ""; cat = "ALL"; goHome(); window.scrollTo(0,0); }
  else if (tab === "search"){ window.scrollTo(0,0); q.focus(); }
  else if (tab === "cart") openCart(true);
  else $("#makeQuote").click();
});
new ResizeObserver(() => document.documentElement.style.setProperty("--th", $(".top").offsetHeight + "px")).observe($(".top"));
window.addEventListener("hashchange", route);
route();
})();
