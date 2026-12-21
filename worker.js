export default {
  async fetch(request) {
    const status = {
      name: "Tarnacoin Node",
      symbol: "TRNA",
      version: "0.1.4",
      network: "testnet",
      block_height: 0,
      message: "The first Tarnacoin node is alive"
    };
    return new Response(JSON.stringify(status, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      }
    });
  }
};
