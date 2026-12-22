async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function json(obj) {
  return new Response(JSON.stringify(obj, null, 2), {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
  });
}

async function initDb(env) {
  await env.DB_D1.batch([
    env.DB_D1.prepare("CREATE TABLE IF NOT EXISTS wallets (address TEXT PRIMARY KEY, balance INTEGER NOT NULL DEFAULT 0, secret_hash TEXT)"),
    env.DB_D1.prepare("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)")
  ]);
}

async function getWallet(env, address) {
  let row = await env.DB_D1.prepare("SELECT address, balance, secret_hash FROM wallets WHERE address = ?").bind(address).first();
  if (row) return row;
  const kvBalance = await env.DB.get("balance:" + address);
  if (kvBalance === null) return null;
  const kvSecret = await env.DB.get("secret:" + address);
  await env.DB_D1.prepare("INSERT OR IGNORE INTO wallets (address, balance, secret_hash) VALUES (?, ?, ?)")
    .bind(address, Number(kvBalance), kvSecret).run();
  return { address, balance: Number(kvBalance), secret_hash: kvSecret };
}

async function getMeta(env, key, fallback) {
  const row = await env.DB_D1.prepare("SELECT value FROM meta WHERE key = ?").bind(key).first();
  if (row) return row.value;
  const kv = await env.DB.get(key);
  if (kv !== null) {
    await env.DB_D1.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)").bind(key, kv).run();
    return kv;
  }
  return fallback;
}

async function setMeta(env, key, value) {
  await env.DB_D1.prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(key, String(value)).run();
}

const APP = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tarnacoin - Tambang Uji Coba</title>
<style>
body{font-family:sans-serif;background:#111;color:#eee;text-align:center;padding:20px}
.logo{width:120px;height:120px;border-radius:50%;background:#f5b301;color:#111;font-size:28px;font-weight:bold;display:flex;align-items:center;justify-content:center;margin:0 auto}
button{background:#f5b301;border:0;padding:14px 28px;font-size:18px;border-radius:10px;font-weight:bold;color:#111}
button:disabled{background:#777}
.kecil{padding:8px 16px;font-size:14px}
input{width:90%;padding:12px;margin:6px 0;border-radius:10px;border:0;font-size:16px;box-sizing:border-box}
#hasil,#riwayat{word-break:break-all;text-align:left;background:#222;padding:14px;border-radius:10px;margin-top:16px}
.saldo{font-size:28px;color:#f5b301;font-weight:bold}
#alamat{word-break:break-all;background:#222;padding:12px;border-radius:10px;margin:10px 0;color:#f5b301}
#kunci{display:none;background:#3a1414;border:1px solid #a33;padding:14px;border-radius:10px;margin:10px 0;word-break:break-all}
</style>
</head>
<body>
<div class="logo">TRNA</div>
<h1>Tarnacoin (TRNA)</h1>
<p>Versi uji coba. Koin di halaman ini belum koin asli.</p>
<div>Alamat dompet kamu</div>
<div id="alamat">Memuat...</div>
<button class="kecil" onclick="salin()">Salin Alamat</button>
<div style="margin-top:18px">Kunci rahasia kamu</div>
<div id="kunci"></div>
<button class="kecil" onclick="lihatKunci()">Lihat / Sembunyikan Kunci</button>
<p style="color:#f88">Jangan kirim kunci ini ke siapa pun.</p>
<div style="margin-top:18px">Saldo kamu</div>
<div class="saldo"><span id="saldo">0</span> TRNA</div>
<p>Tinggi blok: <span id="blok">0</span></p>
<button id="tombol" onclick="tambang()">Mulai Menambang</button>
<div id="hasil">Blok belum ditambang.</div>
<h2>Kirim TRNA</h2>
<input id="tujuan" placeholder="Alamat tujuan TRNA...">
<input id="jumlah" type="number" placeholder="Jumlah TRNA">
<br>
<button class="kecil" onclick="kirim()">Kirim</button>
<div id="riwayat">Belum ada kiriman.</div>
<script>
let alamat = localStorage.getItem("trna_address") || "";
let kunci = localStorage.getItem("trna_secret") || "";
async function muat(){
  if(!alamat){
    const r = await fetch("/wallet/new");
    const d = await r.json();
    alamat = d.address; kunci = d.secret;
    localStorage.setItem("trna_address", alamat);
    localStorage.setItem("trna_secret", kunci);
  }
  document.getElementById("alamat").textContent = alamat;
  document.getElementById("kunci").textContent = kunci || "(dompet lama, kunci tersimpan di tempat lain)";
  await segarkan();
}
async function segarkan(){
  const r = await fetch("/balance?address=" + encodeURIComponent(alamat));
  const d = await r.json();
  if(d.balance !== undefined) document.getElementById("saldo").textContent = d.balance;
  const r2 = await fetch("/info");
  const d2 = await r2.json();
  document.getElementById("blok").textContent = d2.block_height;
}
function salin(){ navigator.clipboard.writeText(alamat); alert("Alamat tersalin"); }
function lihatKunci(){
  const el = document.getElementById("kunci");
  el.style.display = el.style.display === "block" ? "none" : "block";
}
async function tambang(){
  const tombol = document.getElementById("tombol");
  const hasil = document.getElementById("hasil");
  tombol.disabled = true;
  tombol.textContent = "Menambang...";
  const r = await fetch("/mine?address=" + encodeURIComponent(alamat));
  const d = await r.json();
  if(d.error){ hasil.textContent = d.error; }
  else{
    hasil.innerHTML = "<b>Blok " + d.block_height + " ketemu!</b><br>Penambang: " + d.miner + "<br>Hash: " + d.hash + "<br>Hash sebelumnya: " + d.prev_hash + "<br>Hadiah uji coba: " + d.reward + " TRNA";
  }
  await segarkan();
  tombol.disabled = false;
  tombol.textContent = "Tambang Blok Berikutnya";
}
async function kirim(){
  const tujuan = document.getElementById("tujuan").value.trim();
  const jumlah = Number(document.getElementById("jumlah").value);
  if(!tujuan.startsWith("TRNA")){ alert("Alamat tujuan harus diawali TRNA"); return; }
  if(!(jumlah > 0)){ alert("Jumlah harus lebih dari 0"); return; }
  const r = await fetch("/send?from=" + encodeURIComponent(alamat) + "&to=" + encodeURIComponent(tujuan) + "&amount=" + encodeURIComponent(jumlah) + "&secret=" + encodeURIComponent(kunci));
  const d = await r.json();
  if(d.error){ alert(d.error); return; }
  document.getElementById("riwayat").textContent = "Kirim " + d.amount + " TRNA ke " + d.to + ". Saldo baru: " + d.your_new_balance + " TRNA";
  await segarkan();
}
muat();
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const q = url.searchParams;
    await initDb(env);

    if (path === "/" || path === "/app") {
      return new Response(APP, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }

    if (path === "/wallet/new") {
      const bytes = crypto.getRandomValues(new Uint8Array(20));
      const address = "TRNA" + [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
      const secretBytes = crypto.getRandomValues(new Uint8Array(16));
      const secret = [...secretBytes].map(b => b.toString(16).padStart(2, "0")).join("");
      await env.DB_D1.prepare("INSERT INTO wallets (address, balance, secret_hash) VALUES (?, 0, ?)")
        .bind(address, await sha256(secret)).run();
      return json({ address, secret, balance: 0, warning: "Save BOTH. The secret is your password, never share it." });
    }

    if (path === "/wallet/claim") {
      const address = q.get("address") || "";
      const secret = q.get("secret") || "";
      if (secret.length < 8) return json({ error: "Secret must be at least 8 characters" });
      const wallet = await getWallet(env, address);
      if (!wallet) return json({ error: "Wallet not found" });
      if (wallet.secret_hash !== null) return json({ error: "Wallet already has a secret" });
      await env.DB_D1.prepare("UPDATE wallets SET secret_hash = ? WHERE address = ?")
        .bind(await sha256(secret), address).run();
      return json({ message: "Wallet locked with your secret", address });
    }

    if (path === "/balance") {
      const address = q.get("address") || "";
      const wallet = await getWallet(env, address);
      if (!wallet) return json({ error: "Wallet not found" });
      return json({ address, balance: Number(wallet.balance) });
    }

    if (path === "/mine") {
      const address = q.get("address") || "";
      const wallet = await getWallet(env, address);
      if (!wallet) return json({ error: "Wallet not found. Create one at /wallet/new" });
      const height = Number(await getMeta(env, "height", "0")) + 1;
      const prevHash = await getMeta(env, "last_hash", "genesis");
      const reward = 50;
      const hash = await sha256(height + prevHash + address + Date.now());
      await setMeta(env, "height", height);
      await setMeta(env, "last_hash", hash);
      await env.DB_D1.prepare("UPDATE wallets SET balance = balance + ? WHERE address = ?").bind(reward, address).run();
      return json({ message: "Block mined", block_height: height, reward, miner: address, hash, prev_hash: prevHash });
    }

    if (path === "/send") {
      const from = q.get("from") || "";
      const to = q.get("to") || "";
      const amount = Number(q.get("amount") || "0");
      const secret = q.get("secret") || "";
      if (!(amount > 0)) return json({ error: "Amount must be greater than 0" });
      const sender = await getWallet(env, from);
      const recipient = await getWallet(env, to);
      if (!sender) return json({ error: "Sender wallet not found" });
      if (!recipient) return json({ error: "Recipient wallet not found" });
      if (sender.secret_hash === null) return json({ error: "Sender wallet has no secret yet. Lock it at /wallet/claim" });
      if (sender.secret_hash !== await sha256(secret)) return json({ error: "Wrong secret" });
      if (Number(sender.balance) < amount) return json({ error: "Insufficient balance" });
      await env.DB_D1.batch([
        env.DB_D1.prepare("UPDATE wallets SET balance = balance - ? WHERE address = ?").bind(amount, from),
        env.DB_D1.prepare("UPDATE wallets SET balance = balance + ? WHERE address = ?").bind(amount, to)
      ]);
      return json({ message: "Sent", from, to, amount, your_new_balance: Number(sender.balance) - amount });
    }

    const height = Number(await getMeta(env, "height", "0"));
    return json({
      name: "Tarnacoin Node",
      symbol: "TRNA",
      version: "0.6.0",
      network: "testnet",
      storage: "D1",
      block_height: height,
      message: "The first Tarnacoin node is alive",
      app: "/app",
      endpoints: ["/wallet/new", "/balance?address=YOUR_ADDRESS", "/mine?address=YOUR_ADDRESS", "/send?from=YOUR_ADDRESS&to=RECIPIENT&amount=10&secret=YOUR_SECRET"]
    });
  }
};
