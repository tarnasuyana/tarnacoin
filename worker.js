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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const q = url.searchParams;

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
      version: "0.3.0",
      network: "testnet",
      block_height: height,
      message: "The first Tarnacoin node is alive",
      endpoints: ["/wallet/new", "/wallet/claim?address=YOUR_ADDRESS&secret=YOUR_SECRET", "/balance?address=YOUR_ADDRESS", "/mine?address=YOUR_ADDRESS", "/send?from=YOUR_ADDRESS&to=RECIPIENT&amount=10&secret=YOUR_SECRET"]
    });
  }
};
