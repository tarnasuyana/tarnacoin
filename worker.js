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

    if (path === "/wallet/new") {
      const bytes = crypto.getRandomValues(new Uint8Array(20));
      const address = "TRNA" + [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
      await env.DB.put("balance:" + address, "0");
      return json({ address, balance: 0, warning: "Save this address. Testnet only, no real value." });
    }

    if (path === "/balance") {
      const address = url.searchParams.get("address") || "";
      const balance = await env.DB.get("balance:" + address);
      if (balance === null) return json({ error: "Wallet not found" });
      return json({ address, balance: Number(balance) });
    }

    if (path === "/mine") {
      const address = url.searchParams.get("address") || "";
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

    const height = Number(await env.DB.get("height") || "0");
    return json({
      name: "Tarnacoin Node",
      symbol: "TRNA",
      version: "0.2.0",
      network: "testnet",
      block_height: height,
      message: "The first Tarnacoin node is alive",
      endpoints: ["/wallet/new", "/balance?address=YOUR_ADDRESS", "/mine?address=YOUR_ADDRESS"]
    });
  }
};
