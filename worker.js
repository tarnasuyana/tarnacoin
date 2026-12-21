export default {
  async fetch(request) {
    const status = {
      nama: "Tarnacoin Node",
      simbol: "TRNA",
      versi: "0.1.2",
      jaringan: "testnet",
      tinggi_blok: 0,
      pesan: "Node pertama Tarnacoin hidup"
    };
    return new Response(JSON.stringify(status, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      }
    });
  }
};
