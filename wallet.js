export const WALLET_HTML = `
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tarnacoin Wallet - Devnet</title>
<script src="https://unpkg.com/@solana/web3.js@1.98.4/lib/index.iife.min.js"></script>
<style>
body{margin:0;font-family:system-ui,sans-serif;background:#0b1220;color:#e5e7eb}
.wrap{max-width:480px;margin:0 auto;padding:16px}
.card{background:#111827;border:1px solid #1f2937;border-radius:16px;padding:16px;margin:12px 0}
h2{margin:4px 0}
.small{font-size:13px;color:#9ca3af;word-break:break-all}
.saldo{font-size:34px;font-weight:800;color:#4ade80}
button{width:100%;padding:13px;margin:6px 0;border:0;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer}
button:disabled{opacity:.5}
.btnHijau{background:linear-gradient(180deg,#4ade80,#22c55e);color:#052e16}
.btnGelap{background:#1f2937;color:#e5e7eb}
input,textarea{width:100%;box-sizing:border-box;padding:12px;margin:6px 0;border-radius:12px;border:1px solid #374151;background:#0b1220;color:#e5e7eb;font-size:15px}
.badge{display:inline-block;background:#713f12;color:#fde68a;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700}
a{color:#4ade80}
</style>
</head>
<body>
<div class="wrap">
<h2>👛 Tarnacoin Wallet</h2>
<span class="badge">DEVNET - KOIN LATIHAN, JANGAN ISI SOL ASLI</span>

<div class="card" id="kotakBuat">
<button class="btnHijau" onclick="buatWallet()">Buat Wallet Baru</button>
<div class="small">Atau impor pakai kunci rahasia yang pernah disimpan:</div>
<textarea id="inputKunci" rows="3" placeholder="Tempel kunci rahasia di sini"></textarea>
<button class="btnGelap" onclick="imporWallet()">Impor Wallet</button>
</div>

<div class="card" id="kotakWallet" style="display:none">
<div class="small">Alamat wallet kakak:</div>
<div class="small" id="alamat" style="color:#fff;font-size:14px"></div>
<button class="btnGelap" onclick="salinAlamat()">📋 Salin Alamat</button>
<div class="small" style="margin-top:10px">Saldo:</div>
<div class="saldo" id="saldo">- SOL</div>
<button class="btnHijau" onclick="mintaAirdrop()">🚰 Minta 1 SOL Latihan Gratis</button>
<button class="btnGelap" onclick="cekSaldo()">🔄 Cek Saldo</button>
<button class="btnGelap" onclick="buatWalletLagi()">➕ Buat Wallet Baru Lagi</button>
<div class="small">Atau ganti ke wallet lain pakai kunci rahasianya:</div>
<textarea id="inputKunci2" rows="3" placeholder="Tempel kunci rahasia wallet lain"></textarea>
<button class="btnGelap" onclick="imporWallet2()">Impor Wallet Lain</button>
</div>

<div class="card" id="kotakKirim" style="display:none">
<h3>Kirim SOL Latihan</h3>
<input id="tujuan" placeholder="Alamat tujuan">
<input id="jumlah" type="number" step="0.01" placeholder="Jumlah SOL, contoh 0.1">
<button class="btnHijau" id="tombolKirim" onclick="kirimSOL()">Kirim</button>
</div>

<div class="card" id="kotakKunci" style="display:none">
<h3>🔑 Kunci Rahasia</h3>
<div class="small">Simpan ini di tempat aman. Siapa pegang kunci ini, dia pegang wallet-nya. Jangan kirim ke siapa pun, termasuk ke saya.</div>
<textarea id="kunciRahasia" rows="3" readonly></textarea>
<button class="btnGelap" onclick="salinKunci()">📋 Salin Kunci Rahasia</button>
</div>

<div class="small" id="pesan"></div>
<p class="small"><a href="/">← Balik ke tambang Tarnacoin</a></p>
</div>

<script>
var koneksi = new solanaWeb3.Connection("https://api.devnet.solana.com", "confirmed");
var wallet = null;

function pesan(t){ document.getElementById("pesan").textContent = t; }
function pesanHTML(t){ document.getElementById("pesan").innerHTML = t; }

function tampilkan(){
  document.getElementById("kotakBuat").style.display = "none";
  document.getElementById("kotakWallet").style.display = "block";
  document.getElementById("kotakKirim").style.display = "block";
  document.getElementById("kotakKunci").style.display = "block";
  document.getElementById("alamat").textContent = wallet.publicKey.toBase58();
  document.getElementById("kunciRahasia").value = JSON.stringify(Array.from(wallet.secretKey));
  cekSaldo();
}

function buatWallet(){
  wallet = solanaWeb3.Keypair.generate();
  localStorage.setItem("tarna_wallet_devnet", JSON.stringify(Array.from(wallet.secretKey)));
  tampilkan();
  pesan("Wallet jadi kak. Salin kunci rahasianya dan simpan baik-baik ya.");
}

function buatWalletLagi(){
  var yakin = confirm("Buat wallet baru lagi?\\n\\nWallet yang sekarang cuma bisa dibuka lagi pakai kunci rahasianya. Pastikan kunci wallet ini sudah kakak simpan di catatan.");
  if(!yakin) return;
  buatWallet();
  alert("Wallet baru jadi kak.\\n\\nAlamatnya: " + wallet.publicKey.toBase58() + "\\n\\nJangan lupa salin dan simpan kunci rahasianya.");
}

function imporDari(idKotak){
  try{
    var arr = JSON.parse(document.getElementById(idKotak).value.trim());
    wallet = solanaWeb3.Keypair.fromSecretKey(new Uint8Array(arr));
    localStorage.setItem("tarna_wallet_devnet", JSON.stringify(arr));
    tampilkan();
    pesan("Wallet berhasil diimpor.");
    alert("Wallet berhasil diimpor kak.\\n\\nAlamatnya: " + wallet.publicKey.toBase58());
  }catch(e){ pesan("Kuncinya tidak kebaca kak, cek lagi tempelannya."); }
}
function imporWallet(){ imporDari("inputKunci"); }
function imporWallet2(){ imporDari("inputKunci2"); }

async function cekSaldo(){
  if(!wallet) return;
  try{
    var lamports = await koneksi.getBalance(wallet.publicKey);
    document.getElementById("saldo").textContent = (lamports / solanaWeb3.LAMPORTS_PER_SOL) + " SOL";
  }catch(e){ pesan("Gagal cek saldo, jaringan lagi sibuk. Coba lagi."); }
}

async function mintaAirdrop(){
  pesan("Lagi minta ke keran devnet, tunggu sebentar...");
  try{
    var tanda = await koneksi.requestAirdrop(wallet.publicKey, solanaWeb3.LAMPORTS_PER_SOL);
    await koneksi.confirmTransaction(tanda);
    pesan("Berhasil kak, 1 SOL latihan masuk.");
    alert("Berhasil kak, 1 SOL latihan masuk.");
    cekSaldo();
  }catch(e){ pesan("Kerannya lagi pelit kak, kena batas. Tunggu semenit terus coba lagi."); }
}

async function kirimSOL(){
  var tombol = document.getElementById("tombolKirim");
  try{
    var alamatTujuan = document.getElementById("tujuan").value.trim();
    var tujuan = new solanaWeb3.PublicKey(alamatTujuan);
    var jumlah = parseFloat(document.getElementById("jumlah").value);
    if(!jumlah || jumlah <= 0){ alert("Jumlahnya isi dulu kak."); return; }
    if(alamatTujuan === wallet.publicKey.toBase58()){ alert("Itu alamat wallet kakak sendiri."); return; }
    var yakin = confirm("Kirim " + jumlah + " SOL latihan ke alamat ini?\\n\\n" + alamatTujuan + "\\n\\nFee jaringan kira-kira 0.000005 SOL.\\nPencet OK buat kirim, Batal buat urungkan.");
    if(!yakin){ pesan("Kirim dibatalkan."); return; }
    tombol.disabled = true;
    tombol.textContent = "Lagi ngirim, tunggu...";
    pesan("Lagi ngirim ke jaringan Solana, jangan pencet lagi...");
    var tx = new solanaWeb3.Transaction().add(
      solanaWeb3.SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: tujuan,
        lamports: Math.round(jumlah * solanaWeb3.LAMPORTS_PER_SOL)
      })
    );
    var tanda = await solanaWeb3.sendAndConfirmTransaction(koneksi, tx, [wallet]);
    pesanHTML("✅ Terkirim kak, " + jumlah + " SOL ke " + alamatTujuan + "<br>Bukti transaksinya: <a href=\\"https://explorer.solana.com/tx/" + tanda + "?cluster=devnet\\" target=\\"_blank\\">klik buat lihat di explorer</a>");
    alert("✅ Berhasil terkirim kak!\\n\\n" + jumlah + " SOL sudah masuk ke alamat tujuan.");
    document.getElementById("jumlah").value = "";
    cekSaldo();
  }catch(e){
    pesan("Gagal kirim kak: " + e.message);
    alert("Gagal kirim kak:\\n\\n" + e.message);
  }finally{
    tombol.disabled = false;
    tombol.textContent = "Kirim";
  }
}

function salinAlamat(){ navigator.clipboard.writeText(wallet.publicKey.toBase58()); pesan("Alamat kesalin."); }
function salinKunci(){ navigator.clipboard.writeText(document.getElementById("kunciRahasia").value); pesan("Kunci rahasia kesalin. Simpan di tempat aman ya kak."); }

var tersimpan = localStorage.getItem("tarna_wallet_devnet");
if(tersimpan){
  wallet = solanaWeb3.Keypair.fromSecretKey(new Uint8Array(JSON.parse(tersimpan)));
  tampilkan();
}
</script>
</body>
</html>
`;
