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

const APP = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tarnacoin Wallet</title>
<style>
body{font-family:sans-serif;background:#0b1020;color:#eee;margin:0;padding:20px}
h1{color:#f5b301}
input{width:100%;padding:12px;margin:6px 0;border-radius:8px;border:1px solid #333;background:#161c33;color:#eee;box-sizing:border-box}
button{width:100%;padding:14px;margin:6px 0;border:0;border-radius:8px;background:#f5b301;color:#111;font-weight:bold;font-size:16px}
button.alt{background:#2a3357;color:#eee}
pre{background:#161c33;padding:14px;border-radius:8px;white-space:pre-wrap;word-break:break-all}
label{font-size:13px;color:#9aa3c7}
</style>
</head>
<body>
<h1>Tarnacoin</h1>
<p>Testnet wallet. No real value.</p>
<label>Your address</label>
<input id="address" placeholder="TRNA...">
<label>Your secret</label>
<input id="secret" type="password" placeholder="Your secret">
<button class="alt" onclick="createWallet()">Create new wallet</button>
<button onclick="checkBalance()">Check balance</button>
<button onclick="mine()">Mine a block (+50 TRNA)</button>
<label>Send to address</label>
<input id="to" placeholder="TRNA...">
<label>Amount</label>
<input id="amount" type="number" placeholder="10">
<button onclick="send()">Send</button>
<pre id="out">Ready.</pre>
<script>
const $ = id => document.getElementById(id);
$("address").value = localStorage.getItem("trna_address") || "";
$("secret").value = localStorage.getItem("trna_secret") || "";
function save(){ localStorage.setItem("trna_address", $("address").value); localStorage.setItem("trna_secret", $("secret").value); }
async function call(path){
  $("out").textContent = "Loading...";
  const r = await fetch(path);
  const data = await r.json();
  $("out").textContent = JSON.stringify(data, null, 2);
  return data;
}
async function createWallet(){
  const d = await call("/wallet/new");
  if(d.address){ $("address").value = d.address; $("secret").value = d.secret; save(); }
}
function checkBalance(){ save(); call("/balance?address=" + encodeURIComponent($("address").value)); }
function mine(){ save(); call("/mine?address=" + encodeURIComponent($("address").value)); }
function send(){ save(); call("/send?from=" + encodeURIComponent($("address").value) + "&to=" + encodeURIComponent($("to").value) + "&amount=" + encodeURIComponent($("amount").value) + "&secret=" + encodeURIComponent($("secret").value)); }
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const q = url.searchParams;

    if (path === "/app") {
      return new Response(APP, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }

    if (path === "/wallet/new") {
      const bytes = crypto.getRandomValues(new Uint8Array(20));
      const address = "TRNA" + [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
      const secretBytes = crypto.getRandomValues(new Uint8Array(16));
      const secret = [...secretBytes].map(b => b.toString(16).padStart(2, "0")).join("");
      await env.DB.put("balance:" + address, "0");
      await env.DB.put("secret:" + address, await sha256(secret));
      return json({ address, secret, balance: 0, warning: "Save BOTH. The secret is your password, never share it." });
    }

    if (path === "/wallet/claim") {
      const address = q.get("address") || "";
      const secret = q.get("secret") || "";
      if (secret.length < 8) return json({ error: "Secret must be at least 8 characters" });
      if (await env.DB.get("balance:" + address) === null) return json({ error: "Wallet not found" });
      if (await env.DB.get("secret:" + address) !== null) return json({ error: "Wallet already has a secret" });
      await env.DB.put("secret:" + address, await sha256(secret));
      return json({ message: "Wallet locked with your secret", address });
    }

    if (path === "/balance") {
      const address = q.get("address") || "";
      const balance = await env.DB.get("balance:" + address);
      if (balance === null) return json({ error: "Wallet not found" });
      return json({ address, balance: Number(balance) });
    }

    if (path === "/mine") {
      const address = q.get("address") || "";
      const balance = await env.DB.get("balance:" + address);
      if (balance === null) return json({ error: "Wallet not found. Create one at /wallet/new" });
      const height = Number(await env.DB.get("height") || "0") + 1;
      const prevHash = await env.DB.get("last_hash") || "genesis";
      const reward = 50;
      const hash = await sha256(height + prevHash + address + Date.now());
      await env.DB.put("height", String(height));
      await env.DB.put("last_hash", hash);
      await env.DB.put("balance:" + address, String(Number(balance) + reward));
      return json({ message: "Block mined", block_height: height, reward, miner: address, hash, prev_hash: prevHash });
    }

    if (path === "/send") {
      const from = q.get("from") || "";
      const to = q.get("to") || "";
      const amount = Number(q.get("amount") || "0");
      const secret = q.get("secret") || "";
      if (!(amount > 0)) return json({ error: "Amount must be greater than 0" });
      const fromBal = await env.DB.get("balance:" + from);
      const toBal = await env.DB.get("balance:" + to);
      if (fromBal === null) return json({ error: "Sender wallet not found" });
      if (toBal === null) return json({ error: "Recipient wallet not found" });
      const stored = await env.DB.get("secret:" + from);
      if (stored === null) return json({ error: "Sender wallet has no secret yet. Lock it at /wallet/claim" });
      if (stored !== await sha256(secret)) return json({ error: "Wrong secret" });
      if (Number(fromBal) < amount) return json({ error: "Insufficient balance" });
      await env.DB.put("balance:" + from, String(Number(fromBal) - amount));
      await env.DB.put("balance:" + to, String(Number(toBal) + amount));
      return json({ message: "Sent", from, to, amount, your_new_balance: Number(fromBal) - amount });
    }

    const height = Number(await env.DB.get("height") || "0");
    return json({
      name: "Tarnacoin Node",
      symbol: "TRNA",
      version: "0.4.0",
      network: "testnet",
      block_height: height,
      message: "The first Tarnacoin node is alive",
      app: "/app",
      endpoints: ["/wallet/new", "/balance?address=YOUR_ADDRESS", "/mine?address=YOUR_ADDRESS", "/send?from=YOUR_ADDRESS&to=RECIPIENT&amount=10&secret=YOUR_SECRET"]
    });
  }
};
