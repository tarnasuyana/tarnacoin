import { HEADER_HTML } from "./header.js";
import { SHARE_HTML } from "./share.js";
import { WALLET_HTML } from "./wallet.js";
function wrapDB(d1) {
  return {
    async get(k) {
      const r = await d1.prepare("SELECT v FROM kv WHERE k = ?").bind(k).first();
      return r ? r.v : null;
    },
    async put(k, v) {
      await d1.prepare("INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(k, String(v)).run();
    }
  };
}
async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function json(obj) {
  return new Response(JSON.stringify(obj, null, 2), {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" }
  });
}
async function addHistory(env, address, item) {
  const key = "history:" + address;
  let list = [];
  try { list = JSON.parse(await env.DB.get(key) || "[]"); } catch (e) { list = []; }
  list.unshift(item);
  await env.DB.put(key, JSON.stringify(list.slice(0, 50)));
}
const BLOCK_SECONDS = 60;
const INITIAL_REWARD = 1;
const HALVING_INTERVAL = 10500000;
const MAX_SUPPLY = 21000000;
const MIN_PRESENCE_MS = 40000;
function blockReward(height) {
  const halvings = Math.floor(height / HALVING_INTERVAL);
  if (halvings >= 33) return 0;
  return INITIAL_REWARD / Math.pow(2, halvings);
}
async function checkSecret(env, address, secret) {
  const stored = await env.DB.get("secret:" + address);
  if (stored === null) return false;
  return stored === await sha256(secret);
}
async function getMiners(env, epoch) {
  let list = [];
  try { list = JSON.parse(await env.DB.get("miners:" + epoch) || "[]"); } catch (e) { list = []; }
  return list.map(m => typeof m === "string" ? { address: m, joined: epoch * BLOCK_SECONDS * 1000, last: epoch * BLOCK_SECONDS * 1000 } : m);
}
async function distributeEpoch(env, epoch) {
  const currentEpoch = Math.floor(Date.now() / (BLOCK_SECONDS * 1000));
  if (epoch >= currentEpoch) return { error: "Blok belum selesai" };
  if (await env.DB.get("distributed:" + epoch) !== null) return { error: "Reward blok ini sudah dibagikan" };
  const miners = await getMiners(env, epoch);
  const epochEnd = (epoch + 1) * BLOCK_SECONDS * 1000;
  const eligible = miners.filter(m => (m.last - m.joined) >= MIN_PRESENCE_MS && m.last >= epochEnd - 15000);
  await env.DB.put("distributed:" + epoch, "1");
  if (!eligible.length) return { error: "Tidak ada penambang yang hadir cukup lama di blok ini", miners: 0 };
  const height = Number(await env.DB.get("height") || "0") + 1;
  const issued = Number(await env.DB.get("issued") || "0");
  let reward = blockReward(height - 1);
  if (issued + reward > MAX_SUPPLY) reward = Math.max(0, MAX_SUPPLY - issued);
  const share = (reward * 0.95) / eligible.length;
  const bonus = reward * 0.05;
  const winner = eligible[Math.floor(Math.random() * eligible.length)].address;
  const now = Date.now();
  await env.DB.put("height", String(height));
  await env.DB.put("issued", String(issued + reward));
  await env.DB.put("last_hash", await sha256(height + epoch + eligible.map(m => m.address).join(",")));
  for (const miner of eligible) {
    const dapat = share + (miner.address === winner ? bonus : 0);
    const bal = Number(await env.DB.get("balance:" + miner.address) || "0");
    await env.DB.put("balance:" + miner.address, String(bal + dapat));
    await addHistory(env, miner.address, { type: "Mining blok #" + height + " (" + eligible.length + " penambang)" + (miner.address === winner ? " 🎉 Menang undian 5%" : ""), amount: dapat, counterpart: "", time: now });
  }
  return { message: "Block distributed", block_height: height, reward, miners: eligible.length, share, bonus, winner, eligible: eligible.map(m => m.address) };
}
const APP = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tarnacoin</title>
<meta name="description" content="Koin adil untuk semua HP. Mining tanpa VGA, reward dibagi rata, supply 21 juta.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tarnacoin">
<meta property="og:title" content="⛏️ Tarnacoin (TRNA)">
<meta property="og:description" content="Koin adil untuk semua HP. Klik Mulai Mining, tunggu 1 menit, koinnya masuk. Tanpa VGA.">
<meta property="og:url" content="https://green-bar-6fec.tarnasuyana1.workers.dev/">
<meta name="theme-color" content="#f5b301">
<style>
*{box-sizing:border-box}
body{font-family:system-ui,sans-serif;background:radial-gradient(circle at top,#2a2103,#111 60%);color:#eee;margin:0;padding:16px;max-width:560px;margin-left:auto;margin-right:auto}
h2{text-align:center;font-size:30px;margin:10px 0 2px;color:#f5b301}
h3{margin:4px 0 10px}
.card{background:rgba(29,29,29,.92);border:1px solid #333;border-radius:16px;padding:16px;margin:12px 0;box-shadow:0 4px 18px rgba(0,0,0,.45)}
button{background:linear-gradient(180deg,#ffd34d,#f5b301);color:#111;border:0;border-radius:10px;padding:12px 18px;font-weight:bold;cursor:pointer;margin:4px 4px 4px 0}
button:active{transform:scale(.98)}
button:disabled{opacity:.5}
button.ghost{background:#333;color:#eee}
input{width:100%;padding:12px;border-radius:10px;border:1px solid #444;background:#222;color:#eee;margin:6px 0}
.small{color:#aaa;font-size:13px;word-break:break-all}
.big{font-size:34px;font-weight:bold;color:#f5b301;margin:8px 0}
.tx{border-top:1px solid #333;padding:8px 0;font-size:14px}
.plus{color:#4ade80}.minus{color:#f87171}
.barWrap{background:#333;border-radius:10px;height:18px;overflow:hidden;margin:8px 0}
.bar{background:linear-gradient(90deg,#b97e00,#ffd34d);height:100%;width:0%;transition:width .25s}
.walletItem{border-top:1px solid #333;padding:10px 0}
.warning{display:none;background:#7f1d1d;border:1px solid #f87171;color:#fecaca;border-radius:10px;padding:12px;margin:10px 0;font-weight:bold}
summary{cursor:pointer;padding:6px 0}
</style></head><body>
\${HEADER_HTML}
<h2>⛏️ Tarnacoin <span class="small">v1.8</span></h2>
<div class="small" style="text-align:center">Koin adil untuk semua HP • Supply 21 juta • Tanpa VGA</div>
<div class="card">
<div class="small">Alamat wallet yang lagi aktif</div>
<div class="small" id="addr">-</div>
<button class="ghost" onclick="copyAddr()">Copy alamat</button>
<button onclick="copySecret()">🔑 Backup Secret wallet ini</button>
<div class="small" id="secretBox"></div>
<div class="small" id="toast" style="color:#4ade80"></div>
<div class="big"><span id="bal">0</span> TRNA</div>
<button id="refreshBtn" onclick="checkBalance(true)">Refresh saldo</button>
<div class="small" id="updated"></div>
</div>
<div class="card">
<h3>Mining adil</h3>
<div class="small" id="chainInfo">Memuat data blok...</div>
<div class="warning" id="mineWarning">⚠️ Anda sedang menambang! Jangan tutup tab ini, nanti koin tidak masuk.</div>
<button id="mineBtn" onclick="toggleMine()">▶️ Mulai mining</button>
<div class="barWrap"><div class="bar" id="mineBar"></div></div>
<div class="small" id="mineStats">1 blok tiap 1 menit, 95% reward dibagi rata ke penambang yang hadir minimal 40 detik, 5% diundi ke satu penambang. HP dan GPU sama rata.</div>
<div class="small" id="mineHash"></div>
<div>Estimasi bagianmu blok ini: <b><span id="pending">0</span> TRNA</b> <span class="small">+ peluang undian 5%</span></div>
<div class="small" id="mineMsg"></div>
</div>
\${SHARE_HTML}
<div class="card">
<h3>Kirim</h3>
<label>Alamat tujuan</label>
<input id="to" placeholder="TRNA...">
<label>Jumlah</label>
<input id="amount" type="number" placeholder="10">
<button onclick="send()">Kirim</button>
<div class="small">Transaksi langsung masuk setelah terkirim.</div>
</div>
<div class="card">
<h3>Riwayat transaksi</h3>
<div id="history"><div class="small">Belum ada transaksi</div></div>
</div>
<div class="card">
<h3>Daftar wallet di perangkat ini</h3>
<div class="small">Tiap wallet punya tombol Backup Secret sendiri-sendiri.</div>
<div id="walletList"></div>
<button class="ghost" onclick="renameCurrent()">✏️ Kasih nama wallet yang lagi aktif</button>
</div>
<div class="card">
<details>
<summary><b>Pengaturan lanjutan</b> <span class="small">(import / buat wallet baru)</span></summary>
<div class="small" style="margin-top:10px">Import butuh alamat DAN secret, dua-duanya dari catatan backup kamu.</div>
<label>Alamat wallet</label>
<input id="impAddr" placeholder="TRNA...">
<label>Secret wallet</label>
<input id="impSecret" placeholder="secret">
<button onclick="importWallet()">Import wallet ini</button>
<hr style="border-color:#333">
<button class="ghost" onclick="newWallet()">Buat wallet baru</button>
</details>
</div>
<script>
let address = localStorage.getItem("trna_address") || "";
let secret = localStorage.getItem("trna_secret") || "";
function el(id){ return document.getElementById(id); }
function toast(t){ el("toast").textContent = t; }
function esc(t){ return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
function randHex(n){
  const a = new Uint8Array(n); crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2,"0")).join("");
}
async function call(path){
  const sep = path.indexOf("?") >= 0 ? "&" : "?";
  const r = await fetch(path + sep + "_=" + Date.now(), { cache: "no-store" });
  return await r.json();
}
function loadWallets(){
  try { return JSON.parse(localStorage.getItem("trna_wallets") || "[]"); } catch(e){ return []; }
}
function rememberWallet(name){
  let list = loadWallets();
  let found = list.find(function(w){ return w.address === address; });
  if(found){ found.secret = secret; if(name) found.name = name; }
  else list.push({ name: name || ("Wallet " + (list.length + 1)), address: address, secret: secret });
  localStorage.setItem("trna_wallets", JSON.stringify(list));
  renderWallets();
}
function renderWallets(){
  const list = loadWallets();
  if(!list.length){ el("walletList").innerHTML = '<div class="small">Belum ada wallet tersimpan</div>'; return; }
  el("walletList").innerHTML = list.map(function(w, i){
    const aktif = w.address === address;
    const pendek = w.address.slice(0, 12) + "..." + w.address.slice(-6);
    return '<div class="walletItem"><b>' + esc(w.name) + '</b>' + (aktif ? ' <span class="plus">● aktif</span>' : "") +
      '<div class="small">' + pendek + '</div>' +
      (aktif ? "" : '<button class="ghost" onclick="switchWallet(' + i + ')">Pakai</button>') +
      '<button class="ghost" onclick="copyText(\\'' + w.address + '\\')">Copy alamat</button>' +
      '<button onclick="copySecretFor(' + i + ')">🔑 Backup Secret ' + esc(w.name) + '</button>' +
      (aktif ? "" : '<button class="ghost" onclick="deleteWallet(' + i + ')">Hapus</button>') +
      '</div>';
  }).join("");
}
function copySecretFor(i){
  const w = loadWallets()[i];
  if(!w) return;
  if(confirm("Copy secret " + w.name + " (" + w.address.slice(0,12) + "...)? Tempel hanya di catatan aman, jangan kirim ke siapa pun.")){
    navigator.clipboard.writeText(w.secret);
    toast("Secret " + w.name + " tersalin, simpan di catatan ya");
  }
}
async function switchWallet(i){
  if(mining) await stopMine();
  const w = loadWallets()[i];
  if(!w) return;
  if(!confirm("Pindah pakai " + w.name + "?")) return;
  address = w.address; secret = w.secret;
  localStorage.setItem("trna_address", address);
  localStorage.setItem("trna_secret", secret);
  el("addr").textContent = address;
  hideSecret();
  await claim();
  renderWallets();
  checkBalance();
  toast("Sekarang pakai " + w.name);
}
function deleteWallet(i){
  let list = loadWallets();
  const w = list[i];
  if(!w) return;
  if(w.address === address){ alert("Wallet yang lagi aktif tidak bisa dihapus dari daftar"); return; }
  if(!confirm("Hapus " + w.name + " dari daftar perangkat ini? Saldonya tetap ada, tapi butuh alamat + secret buat import lagi.")) return;
  list.splice(i, 1);
  localStorage.setItem("trna_wallets", JSON.stringify(list));
  renderWallets();
  toast(w.name + " dihapus dari daftar");
}
function renameCurrent(){
  const nama = prompt("Nama wallet yang lagi aktif:", "");
  if(nama) rememberWallet(nama.trim());
}
function copyText(t){
  navigator.clipboard.writeText(t);
  toast("Alamat tersalin");
}
async function ensureWallet(){
  if(!address || !secret){
    address = "TRNA" + randHex(20);
    secret = randHex(32);
    localStorage.setItem("trna_address", address);
    localStorage.setItem("trna_secret", secret);
  }
  el("addr").textContent = address;
  await claim();
  rememberWallet();
}
async function claim(){
  return await call("/wallet/claim?address=" + encodeURIComponent(address) + "&secret=" + encodeURIComponent(secret));
}
async function checkBalance(manual){
  const btn = el("refreshBtn");
  if(manual){ btn.textContent = "Memuat..."; btn.disabled = true; }
  try {
    const d = await call("/balance?address=" + encodeURIComponent(address));
    el("bal").textContent = d.balance ?? 0;
    el("updated").textContent = "Terakhir update: " + new Date().toLocaleTimeString("id-ID");
    loadHistory();
    loadChain();
    return d;
  } catch(e) {
    el("updated").textContent = "Gagal refresh, cek koneksi";
  } finally {
    if(manual){ btn.textContent = "Refresh saldo"; btn.disabled = false; }
  }
}
async function loadChain(){
  try {
    const d = await call("/chain");
    el("chainInfo").textContent = "Blok #" + d.block_height + " • Reward blok: " + d.block_reward + " TRNA • Tercetak: " + d.issued + " / 21.000.000 • Halving berikutnya di blok " + d.next_halving;
    if(mining){
      el("pending").textContent = d.miners > 0 ? (d.block_reward * 0.95 / d.miners).toFixed(4) : (d.block_reward * 0.95);
      el("mineStats").textContent = "Penambang blok ini: " + d.miners + " • Blok selesai dalam " + d.seconds_left + " detik • 95% dibagi rata, 5% diundi";
    }
  } catch(e) {}
}
async function loadHistory(){
  try {
    const d = await call("/history?address=" + encodeURIComponent(address));
    const list = d.history || [];
    if(!list.length){ el("history").innerHTML = '<div class="small">Belum ada transaksi</div>'; return; }
    el("history").innerHTML = list.map(function(t){
      const sign = t.amount >= 0 ? "+" : "";
      const cls = t.amount >= 0 ? "plus" : "minus";
      const waktu = new Date(t.time).toLocaleString("id-ID");
      return '<div class="tx"><span class="' + cls + '">' + sign + t.amount + ' TRNA</span> ' + t.type +
        '<div class="small">' + (t.counterpart || "") + '</div>' +
        '<div class="small">' + waktu + '</div></div>';
    }).join("");
  } catch(e) {}
}
let mining = false, mineTimer = null, myEpoch = null, epochEnd = 0, attempts = 0, claiming = false, lastBeat = 0;
function toggleMine(){ mining ? stopMine() : startMine(); }
async function joinEpoch(){
  const d = await call("/mine/join?address=" + encodeURIComponent(address) + "&secret=" + encodeURIComponent(secret));
  if(d.error){ alert(d.error); return false; }
  myEpoch = d.epoch;
  epochEnd = d.epoch_end;
  attempts = 0;
  lastBeat = Date.now();
  el("mineMsg").textContent = "Kamu terdaftar di blok menit ini. Tetap di tab ini minimal 40 detik biar dapat bagian.";
  loadChain();
  return true;
}
async function startMine(){
  if(!(await joinEpoch())) return;
  mining = true;
  el("mineBtn").textContent = "⏹️ Berhenti mining";
  el("mineWarning").style.display = "block";
  mineTimer = setInterval(tickMine, 250);
}
async function stopMine(){
  mining = false;
  clearInterval(mineTimer);
  el("mineBtn").textContent = "▶️ Mulai mining";
  el("mineWarning").style.display = "none";
  el("mineBar").style.width = "0%";
  el("pending").textContent = "0";
  el("mineHash").textContent = "";
  el("mineMsg").textContent = "Mining dihentikan.";
  if(myEpoch !== null){
    await call("/mine/leave?address=" + encodeURIComponent(address) + "&secret=" + encodeURIComponent(secret) + "&epoch=" + myEpoch);
    myEpoch = null;
  }
  loadChain();
}
function tickMine(){
  const sisa = epochEnd - Date.now();
  const progress = Math.max(0, Math.min(1, 1 - sisa / 60000));
  attempts += Math.round(200 + Math.random() * 300);
  el("mineBar").style.width = (progress * 100) + "%";
  el("mineHash").textContent = "Hash: " + randHex(32) + " • Percobaan: " + attempts.toLocaleString("id-ID");
  if(Date.now() - lastBeat >= 10000 && sisa > 0){
    lastBeat = Date.now();
    call("/mine/heartbeat?address=" + encodeURIComponent(address) + "&secret=" + encodeURIComponent(secret) + "&epoch=" + myEpoch);
  }
  if(sisa <= 0 && !claiming) finishEpoch();
}
async function finishEpoch(){
  claiming = true;
  const epochLama = myEpoch;
  const d = await call("/mine/claim?address=" + encodeURIComponent(address) + "&secret=" + encodeURIComponent(secret) + "&epoch=" + epochLama);
  if(d.error) el("mineMsg").textContent = d.error;
  else el("mineMsg").textContent = "Blok #" + d.block_height + " selesai, kamu dapat " + d.your_share + " TRNA dari " + d.miners + " penambang." + (d.winner === address ? " 🎉 Kamu menang undian 5%!" : "");
  checkBalance();
  if(mining) await joinEpoch();
  claiming = false;
}
async function wakeUp(){
  if(!mining || claiming) return;
  if(myEpoch === null){ await joinEpoch(); return; }
  if(Date.now() >= epochEnd) finishEpoch();
}
document.addEventListener("visibilitychange", function(){
  if(!document.hidden) wakeUp();
});
window.addEventListener("focus", wakeUp);
window.addEventListener("online", wakeUp);
window.addEventListener("beforeunload", function(e){
  if(mining){
    e.preventDefault();
    e.returnValue = "Anda sedang menambang, koin bisa tidak masuk kalau tab ditutup.";
  }
});
async function send(){
  const to = el("to").value.trim();
  const amount = el("amount").value;
  if(!to){ alert("Alamat tujuan kosong"); return; }
  if(to === address){ alert("Itu alamat wallet kamu sendiri"); return; }
  if(!(Number(amount) > 0)){ alert("Jumlah harus lebih dari 0"); return; }
  if(!confirm("Kirim " + amount + " TRNA ke " + to.slice(0,12) + "...?")) return;
  await claim();
  const d = await call("/send?from=" + encodeURIComponent(address) + "&to=" + encodeURIComponent(to) + "&amount=" + encodeURIComponent(amount) + "&secret=" + encodeURIComponent(secret));
  alert(d.error || d.message || "Tidak ada respon dari server");
  checkBalance();
}
function copyAddr(){ copyText(address); }
function copySecret(){
  if(confirm("Copy secret wallet yang lagi aktif? Tempel hanya di tempat aman, jangan kirim ke siapa pun.")){
    navigator.clipboard.writeText(secret);
    toast("Secret wallet aktif tersalin, simpan di catatan ya");
  }
}
function hideSecret(){ el("secretBox").textContent = ""; }
async function importWallet(){
  const a = el("impAddr").value.trim();
  const s = el("impSecret").value.trim();
  if(!a || !s){ alert("Alamat dan secret harus diisi dua-duanya"); return; }
  if(!confirm("Import dan pindah pakai wallet " + a.slice(0,12) + "...? Wallet lama tetap ada di daftar.")) return;
  const d = await call("/wallet/claim?address=" + encodeURIComponent(a) + "&secret=" + encodeURIComponent(s));
  if(d.error){ alert("Gagal import: " + d.error + ". Wallet aktif kamu tidak berubah."); return; }
  if(mining) await stopMine();
  address = a; secret = s;
  localStorage.setItem("trna_address", address);
  localStorage.setItem("trna_secret", secret);
  el("addr").textContent = address;
  el("impSecret").value = "";
  hideSecret();
  rememberWallet();
  toast("Wallet ter-import dan tersimpan di daftar");
  checkBalance();
}
async function newWallet(){
  if(!confirm("Buat wallet baru? Wallet lama tetap ada di daftar perangkat ini.")) return;
  if(mining) await stopMine();
  address = "TRNA" + randHex(20);
  secret = randHex(32);
  localStorage.setItem("trna_address", address);
  localStorage.setItem("trna_secret", secret);
  el("addr").textContent = address;
  hideSecret();
  await claim();
  rememberWallet();
  checkBalance();
  toast("Wallet baru dibuat, jangan lupa Backup Secret-nya");
}
ensureWallet().then(function(){ checkBalance(); });
setInterval(function(){ checkBalance(); wakeUp(); }, 5000);
<\/script></body></html>`;
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const q = url.searchParams;
    env = { ...env, RAWDB: env.DB, DB: wrapDB(env.DB) };
    if (path === "/app" || path === "/") {
      return new Response(APP, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
    if (path === "/wallet") {
      return new Response(WALLET_HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
    if (path === "/wallet/claim") {
      const address = q.get("address") || "";
      const secret = q.get("secret") || "";
      if (!address || !secret) return json({ error: "Address and secret required" });
      const stored = await env.DB.get("secret:" + address);
      const hash = await sha256(secret);
      if (stored !== null && stored !== hash) return json({ error: "Wrong secret for this wallet" });
      if (stored === null) await env.DB.put("secret:" + address, hash);
      if (await env.DB.get("balance:" + address) === null) {
        await env.DB.put("balance:" + address, "0");
      }
      return json({ message: "Wallet claimed", address });
    }
    if (path === "/balance") {
      const address = q.get("address") || "";
      const bal = await env.DB.get("balance:" + address);
      return json({ address, balance: Number(bal || "0") });
    }
    if (path === "/history") {
      const address = q.get("address") || "";
      let list = [];
      try { list = JSON.parse(await env.DB.get("history:" + address) || "[]"); } catch (e) { list = []; }
      return json({ address, history: list });
    }
    if (path === "/chain") {
      const epoch = Math.floor(Date.now() / (BLOCK_SECONDS * 1000));
      await distributeEpoch(env, epoch - 1);
      const height = Number(await env.DB.get("height") || "0");
      const issued = Number(await env.DB.get("issued") || "0");
      const miners = await getMiners(env, epoch);
      return json({
        block_height: height,
        block_reward: blockReward(height),
        issued: issued,
        max_supply: MAX_SUPPLY,
        next_halving: (Math.floor(height / HALVING_INTERVAL) + 1) * HALVING_INTERVAL,
        miners: miners.length,
        seconds_left: BLOCK_SECONDS - Math.floor((Date.now() / 1000) % BLOCK_SECONDS)
      });
    }
    if (path === "/mine/join") {
      const address = q.get("address") || "";
      const secret = q.get("secret") || "";
      if (!(await checkSecret(env, address, secret))) return json({ error: "Wrong secret" });
      const epoch = Math.floor(Date.now() / (BLOCK_SECONDS * 1000));
      await distributeEpoch(env, epoch - 1);
      const miners = await getMiners(env, epoch);
      const now = Date.now();
      const found = miners.find(m => m.address === address);
      if (found) found.last = now;
      else miners.push({ address, joined: now, last: now });
      await env.DB.put("miners:" + epoch, JSON.stringify(miners));
      return json({ message: "Joined", epoch, epoch_end: (epoch + 1) * BLOCK_SECONDS * 1000, miners: miners.length });
    }
    if (path === "/mine/heartbeat") {
      const address = q.get("address") || "";
      const secret = q.get("secret") || "";
      const epoch = Number(q.get("epoch") || "0");
      if (!(await checkSecret(env, address, secret))) return json({ error: "Wrong secret" });
      const miners = await getMiners(env, epoch);
      const found = miners.find(m => m.address === address);
      if (found) {
        found.last = Date.now();
        await env.DB.put("miners:" + epoch, JSON.stringify(miners));
      }
      return json({ message: "OK" });
    }
    if (path === "/mine/leave") {
      const address = q.get("address") || "";
      const secret = q.get("secret") || "";
      const epoch = Number(q.get("epoch") || "0");
      if (!(await checkSecret(env, address, secret))) return json({ error: "Wrong secret" });
      let miners = await getMiners(env, epoch);
      miners = miners.filter(m => m.address !== address);
      await env.DB.put("miners:" + epoch, JSON.stringify(miners));
      return json({ message: "Left", miners: miners.length });
    }
    if (path === "/mine/claim") {
      const address = q.get("address") || "";
      const secret = q.get("secret") || "";
      const epoch = Number(q.get("epoch") || "0");
      if (!(await checkSecret(env, address, secret))) return json({ error: "Wrong secret" });
      const d = await distributeEpoch(env, epoch);
      if (d.error) return json(d);
      return json({ ...d, your_share: d.eligible.includes(address) ? d.share + (d.winner === address ? d.bonus : 0) : 0 });
    }
    if (path === "/send") {
      const from = q.get("from") || "";
      const to = q.get("to") || "";
      const amount = Number(q.get("amount") || "0");
      const secret = q.get("secret") || "";
      if (!(amount > 0)) return json({ error: "Amount must be greater than 0" });
      if (!to.startsWith("TRNA")) return json({ error: "Alamat tujuan harus diawali TRNA" });
      if (from === to) return json({ error: "Tidak bisa kirim ke wallet sendiri" });
      const fromBal = await env.DB.get("balance:" + from);
      if (fromBal === null) return json({ error: "Sender wallet not found" });
      let toBal = await env.DB.get("balance:" + to);
      if (toBal === null) {
        await env.DB.put("balance:" + to, "0");
        toBal = "0";
      }
      if (!(await checkSecret(env, from, secret))) return json({ error: "Wrong secret" });
      if (Number(fromBal) < amount) return json({ error: "Insufficient balance" });
      await env.DB.put("balance:" + from, String(Number(fromBal) - amount));
      await env.DB.put("balance:" + to, String(Number(toBal) + amount));
      const now = Date.now();
      await addHistory(env, from, { type: "Kirim", amount: -amount, counterpart: "ke " + to, time: now });
      await addHistory(env, to, { type: "Terima", amount: amount, counterpart: "dari " + from, time: now });
      return json({ message: "Sent", from, to, amount, your_new_balance: Number(fromBal) - amount });
    }
    if (path === "/admin") {
      return new Response(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Admin Tarnacoin</title></head>
<body style="font-family:system-ui;background:#111;color:#eee;padding:16px;max-width:480px;margin:auto">
<h2>🧹 Admin Tarnacoin</h2>
<p>Menghapus data penambang dan tanda reward yang umurnya lewat 7 hari. Saldo, secret, dan riwayat tidak disentuh.</p>
<input id="key" type="password" placeholder="Kunci admin" style="width:100%;padding:12px;border-radius:10px;border:1px solid #444;background:#222;color:#eee">
<button onclick="bersih()" style="background:#f5b301;border:0;border-radius:10px;padding:12px 18px;font-weight:bold;margin-top:10px">Bersihkan data lama</button>
<pre id="hasil"></pre>
<script>
async function bersih(){
  const r = await fetch("/admin/cleanup?key=" + encodeURIComponent(document.getElementById("key").value));
  document.getElementById("hasil").textContent = JSON.stringify(await r.json(), null, 2);
}
<\/script></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
    if (path === "/admin/cleanup") {
      if (!env.ADMIN_KEY || q.get("key") !== env.ADMIN_KEY) return json({ error: "Kunci admin salah" });
      const batas = Math.floor(Date.now() / (BLOCK_SECONDS * 1000)) - 10080;
      const hasil = await env.RAWDB.prepare(
        "DELETE FROM kv WHERE (k LIKE 'miners:%' OR k LIKE 'distributed:%') AND CAST(substr(k, instr(k, ':') + 1) AS INTEGER) < ?"
      ).bind(batas).run();
      return json({ message: "Bersih-bersih selesai", baris_terhapus: hasil.meta.changes, batas_epoch: batas });
    }
    const height = Number(await env.DB.get("height") || "0");
    return json({ name: "Tarnacoin Node", symbol: "TRNA", version: "1.8.0", network: "testnet", block_height: height, max_supply: MAX_SUPPLY, app: "/app" });
  }
};
