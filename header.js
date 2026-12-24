export const HEADER_HTML = `
<style>
.tarnaHeader{position:sticky;top:0;z-index:50;background:rgba(10,10,10,.92);backdrop-filter:blur(8px);border-bottom:1px solid #27272a;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;margin:-16px -16px 12px}
.tarnaLogo{font-weight:900;font-size:18px;color:#fff;text-decoration:none}
.tarnaLogo span{color:#c084fc}
.tarnaMenu{display:flex;align-items:center;gap:8px}
.tarnaBtn{background:#27272a;color:#fff;border:0;padding:8px 12px;border-radius:999px;font-size:12px;font-weight:bold;text-decoration:none;cursor:pointer}
.tarnaBtn.gold{background:#facc15;color:#000}
.tarnaBtn.white{background:#fff;color:#000}
.langWrap{position:relative}
.langDrop{display:none;position:absolute;right:0;top:40px;background:#18181b;border:1px solid #3f3f46;border-radius:16px;padding:8px;width:160px;z-index:60;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.langDrop button{display:block;width:100%;text-align:left;background:transparent;color:#eee;border:0;padding:8px 12px;border-radius:12px;font-size:12px;font-weight:bold;cursor:pointer}
.langDrop button.aktif{background:#9333ea;color:#fff}
@media(max-width:640px){.sembunyiHP{display:none}}
</style>
<header class="tarnaHeader notranslate" translate="no">
<a href="https://tarna.ai.id/" class="tarnaLogo">TARNA <span>AI</span></a>
<div class="tarnaMenu">
<div class="langWrap">
<button class="tarnaBtn" id="langBtn" onclick="bukaBahasa()">🌐 🇮🇩 ID ▼</button>
<div class="langDrop" id="langDrop">
<button data-lang="id" onclick="pilihBahasa('id')">🇮🇩 ID</button>
<button data-lang="zh" onclick="pilihBahasa('zh')">🇨🇳 中文</button>
<button data-lang="en" onclick="pilihBahasa('en')">🇺🇸 EN</button>
<button data-lang="ar" onclick="pilihBahasa('ar')">🇸🇦 عربي</button>
<button data-lang="ja" onclick="pilihBahasa('ja')">🇯🇵 日本語</button>
</div>
</div>
<a href="https://tarna.ai.id/chat?mode=chat" class="tarnaBtn sembunyiHP" id="btnChat">💬 Chat</a>
<a href="https://tarna.ai.id/beli" class="tarnaBtn gold sembunyiHP" id="btnBeli">💎 Beli Token</a>
<a href="https://tarna.ai.id/" class="tarnaBtn white" id="btnLogin">Login Google</a>
</div>
</header>
<script>
var KAMUS_HEADER = {
  id:{label:"🌐 🇮🇩 ID ▼",chat:"💬 Chat",beli:"💎 Beli Token",login:"Login Google"},
  zh:{label:"🌐 🇨🇳 中文 ▼",chat:"💬 聊天",beli:"💎 购买代币",login:"谷歌登录"},
  en:{label:"🌐 🇺🇸 EN ▼",chat:"💬 Chat",beli:"💎 Buy Token",login:"Login Google"},
  ar:{label:"🌐 🇸🇦 عربي ▼",chat:"💬 محادثة",beli:"💎 شراء رمز",login:"تسجيل دخول جوجل"},
  ja:{label:"🌐 🇯🇵 日本語 ▼",chat:"💬 チャット",beli:"💎 トークン購入",login:"Googleログイン"}
};
var KAMUS = [
["Koin adil untuk semua HP • Supply 21 juta • Tanpa VGA",{zh:"人人可挖的公平币 • 总量2100万 • 无需显卡",en:"Fair coin for every phone • 21 million supply • No GPU",ar:"عملة عادلة لكل هاتف • 21 مليون • بدون كرت شاشة",ja:"全てのスマホに公平なコイン • 2100万枚 • GPU不要"}],
["1 blok tiap 1 menit, 95% reward dibagi rata ke penambang yang hadir minimal 40 detik, 5% diundi ke satu penambang. HP dan GPU sama rata.",{zh:"每1分钟一个区块，95%奖励平分给在线至少40秒的矿工，5%抽奖给一位矿工。手机和显卡一视同仁。",en:"1 block every minute, 95% shared equally among miners present at least 40 seconds, 5% raffled to one miner. Phones and GPUs are equal.",ar:"كتلة كل دقيقة، 95% توزع بالتساوي، 5% سحب لواحد.",ja:"1分ごとに1ブロック、95%を40秒以上参加したマイナーで山分け、5%は抽選。"}],
["⚠️ Anda sedang menambang! Jangan tutup tab ini, nanti koin tidak masuk.",{zh:"⚠️ 正在挖矿！不要关闭此页面，否则币不会到账。",en:"⚠️ You are mining! Do not close this tab or coins will not arrive.",ar:"⚠️ أنت تعدّن! لا تغلق الصفحة.",ja:"⚠️ マイニング中！タブを閉じないでください。"}],
["Estimasi bagianmu blok ini:",{zh:"本区块预计收益：",en:"Your estimated share this block:",ar:"حصتك المتوقعة:",ja:"このブロックの見込み:"}],
["+ peluang undian 5%",{zh:"+ 5%抽奖机会",en:"+ 5% raffle chance",ar:"+ فرصة سحب 5%",ja:"+ 5%抽選チャンス"}],
["Transaksi langsung masuk setelah terkirim.",{zh:"发送后立即到账。",en:"Transactions arrive immediately after sending.",ar:"تصل المعاملة فورا.",ja:"送信後すぐ届きます。"}],
["Daftar wallet di perangkat ini",{zh:"本设备钱包列表",en:"Wallets on this device",ar:"محافظ هذا الجهاز",ja:"この端末のウォレット"}],
["✏️ Kasih nama wallet ini",{zh:"✏️ 给钱包起名",en:"✏️ Name this wallet",ar:"✏️ سمِّ هذه المحفظة",ja:"✏️ ウォレットに名前"}],
["Import wallet (alamat)",{zh:"导入钱包（地址）",en:"Import wallet (address)",ar:"استيراد محفظة (العنوان)",ja:"ウォレット取込（アドレス）"}],
["Import wallet (secret)",{zh:"导入钱包（密钥）",en:"Import wallet (secret)",ar:"استيراد محفظة (السر)",ja:"ウォレット取込（シークレット）"}],
["Riwayat transaksi",{zh:"交易记录",en:"Transaction history",ar:"سجل المعاملات",ja:"取引履歴"}],
["Belum ada transaksi",{zh:"暂无交易",en:"No transactions yet",ar:"لا معاملات بعد",ja:"取引はまだありません"}],
["Belum ada wallet tersimpan",{zh:"暂无保存的钱包",en:"No saved wallets yet",ar:"لا محافظ محفوظة",ja:"保存済みウォレットなし"}],
["Alamat wallet",{zh:"钱包地址",en:"Wallet address",ar:"عنوان المحفظة",ja:"ウォレットアドレス"}],
["Copy alamat",{zh:"复制地址",en:"Copy address",ar:"نسخ العنوان",ja:"アドレスをコピー"}],
["Refresh saldo",{zh:"刷新余额",en:"Refresh balance",ar:"تحديث الرصيد",ja:"残高を更新"}],
["Mining adil",{zh:"公平挖矿",en:"Fair mining",ar:"تعدين عادل",ja:"公平マイニング"}],
["Memuat data blok...",{zh:"正在加载区块数据...",en:"Loading block data...",ar:"جار تحميل البيانات...",ja:"ブロック読込中..."}],
["▶️ Mulai mining",{zh:"▶️ 开始挖矿",en:"▶️ Start mining",ar:"▶️ ابدأ التعدين",ja:"▶️ マイニング開始"}],
["⏹️ Berhenti mining",{zh:"⏹️ 停止挖矿",en:"⏹️ Stop mining",ar:"⏹️ أوقف التعدين",ja:"⏹️ マイニング停止"}],
["Alamat tujuan",{zh:"收款地址",en:"Destination address",ar:"عنوان المستلم",ja:"送金先アドレス"}],
["Lihat Secret",{zh:"查看密钥",en:"View Secret",ar:"عرض السر",ja:"シークレット表示"}],
["Copy secret",{zh:"复制密钥",en:"Copy secret",ar:"نسخ السر",ja:"シークレットをコピー"}],
["Sembunyikan secret",{zh:"隐藏密钥",en:"Hide secret",ar:"إخفاء السر",ja:"シークレットを隠す"}],
["Buat wallet baru",{zh:"创建新钱包",en:"Create new wallet",ar:"إنشاء محفظة جديدة",ja:"新しいウォレット"}],
["Terakhir update:",{zh:"最后更新：",en:"Last updated:",ar:"آخر تحديث:",ja:"最終更新:"}],
["Penambang blok ini:",{zh:"本区块矿工：",en:"Miners this block:",ar:"معدّنو هذه الكتلة:",ja:"このブロックのマイナー:"}],
["Blok selesai dalam",{zh:"区块结束倒计时",en:"Block ends in",ar:"تنتهي الكتلة خلال",ja:"ブロック終了まで"}],
["detik • 95% dibagi rata, 5% diundi",{zh:"秒 • 95%平分，5%抽奖",en:"seconds • 95% shared, 5% raffled",ar:"ثانية • 95% بالتساوي، 5% سحب",ja:"秒 • 95%山分け、5%抽選"}],
["Reward blok:",{zh:"区块奖励：",en:"Block reward:",ar:"مكافأة الكتلة:",ja:"ブロック報酬:"}],
["Tercetak:",{zh:"已铸造：",en:"Issued:",ar:"المصدر:",ja:"発行済:"}],
["Halving berikutnya di blok",{zh:"下次减半区块",en:"Next halving at block",ar:"التنصيف القادم عند كتلة",ja:"次の半減期ブロック"}],
["Kamu terdaftar di blok menit ini. Tetap di tab ini minimal 40 detik biar dapat bagian.",{zh:"你已加入本分钟区块。请停留至少40秒才能获得收益。",en:"You are registered in this minute block. Stay at least 40 seconds to get your share.",ar:"أنت مسجل في هذه الكتلة. ابق 40 ثانية على الأقل.",ja:"このブロックに登録済み。40秒以上滞在してください。"}],
["Mining dihentikan.",{zh:"挖矿已停止。",en:"Mining stopped.",ar:"توقف التعدين.",ja:"マイニング停止。"}],
["Jumlah",{zh:"数量",en:"Amount",ar:"الكمية",ja:"数量"}],
["Kirim",{zh:"发送",en:"Send",ar:"إرسال",ja:"送金"}],
["Wallet",{zh:"钱包",en:"Wallet",ar:"المحفظة",ja:"ウォレット"}],
["Import",{zh:"导入",en:"Import",ar:"استيراد",ja:"取込"}],
["Pakai",{zh:"使用",en:"Use",ar:"استخدم",ja:"使う"}],
["Hapus",{zh:"删除",en:"Delete",ar:"حذف",ja:"削除"}],
["Blok #",{zh:"区块 #",en:"Block #",ar:"كتلة #",ja:"ブロック #"}]
];
var bahasaAktif = localStorage.getItem("tarna_lang") || "id";
function bukaBahasa(){
  var d = document.getElementById("langDrop");
  d.style.display = d.style.display === "block" ? "none" : "block";
}
function pilihBahasa(kode){
  localStorage.setItem("tarna_lang", kode);
  location.reload();
}
function terjemahkanTeks(teks){
  if(bahasaAktif === "id") return teks;
  var hasil = teks;
  var urut = KAMUS.slice().sort(function(a,b){ return b[0].length - a[0].length; });
  for(var i=0;i<urut.length;i++){
    var tujuan = urut[i][1][bahasaAktif];
    if(tujuan) hasil = hasil.split(urut[i][0]).join(tujuan);
  }
  return hasil;
}
function terjemahkanHalaman(){
  var h = KAMUS_HEADER[bahasaAktif] || KAMUS_HEADER.id;
  document.getElementById("langBtn").textContent = h.label;
  document.getElementById("btnChat").textContent = h.chat;
  document.getElementById("btnBeli").textContent = h.beli;
  document.getElementById("btnLogin").textContent = h.login;
  var tombol = document.querySelectorAll("#langDrop button");
  tombol.forEach(function(b){ if(b.dataset.lang === bahasaAktif) b.classList.add("aktif"); });
  if(bahasaAktif === "id") return;
  var jalan = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  var simpul = [];
  while(jalan.nextNode()) simpul.push(jalan.currentNode);
  simpul.forEach(function(n){
    if(n.parentElement && n.parentElement.closest(".tarnaHeader")) return;
    if(n.parentElement && n.parentElement.closest("#addr")) return;
    var baru = terjemahkanTeks(n.nodeValue);
    if(baru !== n.nodeValue) n.nodeValue = baru;
  });
}
document.addEventListener("DOMContentLoaded", function(){
  terjemahkanHalaman();
  var sibuk = false;
  new MutationObserver(function(){
    if(sibuk || bahasaAktif === "id") return;
    sibuk = true;
    setTimeout(function(){ terjemahkanHalaman(); sibuk = false; }, 300);
  }).observe(document.body, {childList:true, subtree:true, characterData:true});
});
</script>
`;
