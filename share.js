export const SHARE_HTML = `
<style>
.shareGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
.shareGrid button{margin:0;width:100%}
.btnWA{background:linear-gradient(180deg,#4ade80,#22c55e);color:#052e16}
.btnFB{background:linear-gradient(180deg,#60a5fa,#1877f2);color:#fff}
.btnTT{background:linear-gradient(180deg,#3f3f46,#000);color:#fff;border:1px solid #52525b}
.btnYT{background:linear-gradient(180deg,#f87171,#dc2626);color:#fff}
.btnCopy{background:#333;color:#eee}
.qrBox{text-align:center;margin-top:12px}
.qrBox img{background:#fff;padding:8px;border-radius:12px;width:160px;height:160px}
</style>
<div class="card">
<h3 id="shareTitle">📣 Ajak teman mining bareng</h3>
<div class="small" id="shareDesc">Koinnya dibagi rata, makin ramai makin seru. Bagikan link ini ke temanmu:</div>
<div class="shareGrid">
<button class="btnWA" onclick="shareWA()">💬 WhatsApp</button>
<button class="btnFB" onclick="shareFB()">📘 Facebook</button>
<button class="btnTT" onclick="shareTikTok()">🎵 TikTok</button>
<button class="btnYT" onclick="shareYouTube()">▶️ YouTube</button>
<button class="btnCopy" id="btnCopyLink" onclick="copyLink()">🔗 Copy Link</button>
<button class="btnCopy" id="btnQR" onclick="toggleQR()">💚 QR WeChat</button>
</div>
<div class="qrBox" id="qrBox" style="display:none">
<img src="https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=https%3A%2F%2Fgreen-bar-6fec.tarnasuyana1.workers.dev%2F" alt="QR Tarnacoin">
<div class="small" id="qrDesc">Scan pakai WeChat buat buka tambang Tarnacoin</div>
</div>
<div class="small" id="shareMsg"></div>
</div>
<script>
var LINK_TAMBANG = "https://green-bar-6fec.tarnasuyana1.workers.dev/";
var TEKS_AJAKAN = "⛏️ Tarnacoin (TRNA), koin adil untuk semua HP. Klik Mulai Mining, tunggu 1 menit, koinnya masuk. Tanpa VGA, gratis: ";
var KAMUS_SHARE = {
  zh:{title:"📣 邀请朋友一起挖矿",desc:"奖励平分，人越多越热闹。把链接分享给朋友：",copy:"🔗 复制链接",qr:"💚 微信二维码",qrDesc:"用微信扫码打开 Tarnacoin 矿场",copied:"链接已复制，粘贴到 TikTok / YouTube 即可",copied2:"链接已复制！"},
  en:{title:"📣 Invite friends to mine together",desc:"Rewards are shared equally, more miners more fun. Share this link:",copy:"🔗 Copy Link",qr:"💚 WeChat QR",qrDesc:"Scan with WeChat to open the Tarnacoin mine",copied:"Link copied, paste it on TikTok / YouTube",copied2:"Link copied!"},
  ar:{title:"📣 ادعُ أصدقاءك للتعدين معا",desc:"المكافأة توزع بالتساوي. شارك هذا الرابط:",copy:"🔗 نسخ الرابط",qr:"💚 رمز وي تشات",qrDesc:"امسح بوي تشات لفتح منجم Tarnacoin",copied:"تم نسخ الرابط",copied2:"تم نسخ الرابط!"},
  ja:{title:"📣 友達を誘って一緒にマイニング",desc:"報酬は山分け、人数が多いほど楽しい。リンクを共有:",copy:"🔗 リンクをコピー",qr:"💚 WeChat QR",qrDesc:"WeChatでスキャンして開く",copied:"リンクをコピーしました",copied2:"リンクをコピーしました！"}
};
function shareWA(){
  window.open("https://wa.me/?text=" + encodeURIComponent(TEKS_AJAKAN + LINK_TAMBANG), "_blank");
}
function shareFB(){
  window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(LINK_TAMBANG), "_blank");
}
function shareTikTok(){
  navigator.clipboard.writeText(TEKS_AJAKAN + LINK_TAMBANG);
  var k = KAMUS_SHARE[localStorage.getItem("tarna_lang")];
  document.getElementById("shareMsg").textContent = k ? k.copied : "Link sudah kesalin, tempel di bio atau komentar TikTok ya";
  window.open("https://www.tiktok.com/", "_blank");
}
function shareYouTube(){
  navigator.clipboard.writeText(TEKS_AJAKAN + LINK_TAMBANG);
  var k = KAMUS_SHARE[localStorage.getItem("tarna_lang")];
  document.getElementById("shareMsg").textContent = k ? k.copied : "Link sudah kesalin, tempel di deskripsi video atau postingan komunitas YouTube ya";
  window.open("https://www.youtube.com/", "_blank");
}
function copyLink(){
  navigator.clipboard.writeText(LINK_TAMBANG);
  var k = KAMUS_SHARE[localStorage.getItem("tarna_lang")];
  document.getElementById("shareMsg").textContent = k ? k.copied2 : "Link sudah kesalin!";
}
function toggleQR(){
  var b = document.getElementById("qrBox");
  b.style.display = b.style.display === "none" ? "block" : "none";
}
document.addEventListener("DOMContentLoaded", function(){
  var k = KAMUS_SHARE[localStorage.getItem("tarna_lang")];
  if(!k) return;
  document.getElementById("shareTitle").textContent = k.title;
  document.getElementById("shareDesc").textContent = k.desc;
  document.getElementById("btnCopyLink").textContent = k.copy;
  document.getElementById("btnQR").textContent = k.qr;
  document.getElementById("qrDesc").textContent = k.qrDesc;
});
</script>
`;
