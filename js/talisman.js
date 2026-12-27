/* 지율 — talisman.html : 맞춤 디지털 기원 부적 (HTML5 Canvas)
 *  · 7종 부적 · 이름/한자/생년/기원문 각인 · 붉은 인주 원형 「王」 정품 낙관 + 배경 보안 패턴
 *  · 결제 전: 큰 샘플 워터마크 / 결제 확인 후: 워터마크 제거 · A4 PDF · PNG · 휴대폰 배경 PNG */
(function () {
  'use strict';
  var J = window.JIYUL, PAY = window.PAYMENT_CONFIG, Store = window.JIYUL_STORE, Auth = window.JIYUL_AUTH;
  var $ = function (id) { return document.getElementById(id); };

  var TYPES = [
    { key: 'business', ko: '사업번창', hanja: '事業繁昌', bless: '商運亨通 財源廣進' },
    { key: 'wealth', ko: '재물운', hanja: '財運亨通', bless: '財源廣進 金玉滿堂' },
    { key: 'pass', ko: '합격·승진', hanja: '合格昇進', bless: '金榜題名 步步高昇' },
    { key: 'health', ko: '건강기원', hanja: '健康祈願', bless: '身體康寧 壽福康寧' },
    { key: 'ward', ko: '액운방지', hanja: '厄運防除', bless: '厄運退散 百災消除' },
    { key: 'love', ko: '인연화합', hanja: '因緣和合', bless: '良緣和合 百年好合' },
    { key: 'newyear', ko: '2027 정미년 대길', hanja: '丁未大吉', bless: '丁未大吉 萬事如意' }
  ];
  var state = { type: TYPES[0], unlocked: false, orderId: null };

  var SERIF = '"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo","Batang",Georgia,serif';
  var SANS = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  var RED = '#a3261f', RED2 = '#B82924', CREAM = '#f7efe0';

  function seedRng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function cnNum(n) {
    var d = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    if (n < 10) return d[n];
    if (n === 10) return '十';
    if (n < 20) return '十' + d[n - 10];
    var t = Math.floor(n / 10), o = n % 10;
    return d[t] + '十' + (o ? d[o] : '');
  }
  function cnYear(y) { return String(y).split('').map(function (c) { return ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'][parseInt(c, 10)]; }).join(''); }
  function spacedText(ctx, text, x, y, gap) {
    var chars = Array.from(String(text));
    var total = 0, ws = chars.map(function (c) { var w = ctx.measureText(c).width; total += w; return w; });
    total += gap * (chars.length - 1);
    var cx = x - total / 2;
    ctx.textAlign = 'left';
    chars.forEach(function (c, i) { ctx.fillText(c, cx, y); cx += ws[i] + gap; });
    ctx.textAlign = 'center';
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* ── 700×990 좌표계에 부적 본체를 그린다 ── */
  function drawArt(ctx, opt, watermark) {
    var W = 700, H = 990;
    // 한지 배경
    ctx.fillStyle = '#f6eddc'; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(350, 470, 120, 350, 495, 620);
    g.addColorStop(0, 'rgba(255,250,236,0.55)'); g.addColorStop(1, 'rgba(196,164,110,0.20)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var rnd = seedRng(20261227);
    for (var i = 0; i < 900; i++) {
      var x = rnd() * W, y = rnd() * H, r = rnd() * 1.8 + 0.3;
      ctx.fillStyle = 'rgba(' + (120 + Math.floor(rnd() * 60)) + ',' + (90 + Math.floor(rnd() * 50)) + ',50,' + (0.03 + rnd() * 0.08).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    for (var f = 0; f < 70; f++) {
      var fx = rnd() * W, fy = rnd() * H, fl = 20 + rnd() * 80;
      ctx.strokeStyle = 'rgba(130,100,60,' + (0.03 + rnd() * 0.05).toFixed(3) + ')'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + (rnd() - 0.5) * 24, fy + fl); ctx.stroke();
    }

    // 배경 보안 패턴 (도용 방지) — 은은한 대각 반복
    ctx.save();
    ctx.translate(350, 495); ctx.rotate(-0.52);
    ctx.fillStyle = 'rgba(150, 95, 45, 0.075)';
    ctx.font = '700 21px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var yy = -620; yy <= 620; yy += 118) {
      for (var xx = -640; xx <= 640; xx += 236) {
        ctx.fillText('JIYUL 知律 · 王', xx + ((Math.round(yy / 118) % 2) ? 118 : 0), yy);
      }
    }
    ctx.restore();

    // 테두리 (주홍 액자)
    ctx.strokeStyle = RED; ctx.lineWidth = 10; ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.lineWidth = 2.5; ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.strokeStyle = 'rgba(200,162,74,0.65)'; ctx.lineWidth = 1.5; ctx.strokeRect(48, 48, W - 96, H - 96);
    // 네 모서리 回 문양
    [[36, 36, 1, 1], [W - 36, 36, -1, 1], [36, H - 36, 1, -1], [W - 36, H - 36, -1, -1]].forEach(function (c) {
      ctx.strokeStyle = RED; ctx.lineWidth = 2.5;
      ctx.strokeRect(c[0] + c[2] * 4, c[1] + c[3] * 4, c[2] * 30, c[3] * 30);
      ctx.strokeRect(c[0] + c[2] * 12, c[1] + c[3] * 12, c[2] * 14, c[3] * 14);
    });

    // 상단 표제
    ctx.fillStyle = RED; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 25px ' + SERIF;
    spacedText(ctx, '知律 符籍', 350, 82, 10);
    ctx.strokeStyle = RED; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(250, 100); ctx.lineTo(450, 100); ctx.stroke();

    // 부적 주문(主文) 세로 4자
    var chars = Array.from(opt.type.hanja);
    ctx.fillStyle = RED; ctx.font = '700 108px ' + SERIF;
    var startY = 192, gapY = 112;
    chars.forEach(function (ch, i) {
      var cy = startY + i * gapY;
      // 금박 테두리 효과
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(200,162,74,0.55)';
      ctx.strokeText(ch, 350, cy);
      ctx.fillText(ch, 350, cy);
    });

    // 축원 8자
    ctx.fillStyle = '#7a1f18'; ctx.font = '700 33px ' + SERIF;
    spacedText(ctx, opt.type.bless, 350, 616, 8);

    // 기원 문구 (3줄 랩)
    var wish = (opt.wish || '소원성취 萬事如意').trim();
    var lines = []; var cur = '';
    Array.from(wish).forEach(function (ch) {
      if (cur.length >= 12) { lines.push(cur); cur = ''; }
      cur += ch;
    });
    if (cur) lines.push(cur);
    lines = lines.slice(0, 3);
    ctx.fillStyle = '#3a2a1a'; ctx.font = '600 27px ' + SERIF;
    lines.forEach(function (ln, i) { spacedText(ctx, ln, 350, 668 + i * 38, 3); });

    // 이름 · 생년 · 발행일
    var nm = (opt.hanja || '').trim() || (opt.name || '').trim() || '지율';
    ctx.fillStyle = '#1c2433'; ctx.font = '700 36px ' + (/[\u4e00-\u9fff]/.test(nm) ? SERIF : SANS);
    ctx.fillText(nm + ' 願', 350, 790);
    ctx.fillStyle = '#5a4632'; ctx.font = '600 22px ' + SANS;
    if (opt.birth) ctx.fillText(opt.birth + ' 生', 350, 830);
    var dt = opt.date || new Date();
    ctx.fillStyle = '#6b4a2a'; ctx.font = '600 20px ' + SERIF;
    ctx.fillText(cnYear(dt.getFullYear()) + '年 ' + cnNum(dt.getMonth() + 1) + '月 ' + cnNum(dt.getDate()) + '日 發行', 350, 868);

    // 하단 문구
    ctx.fillStyle = 'rgba(70,48,24,0.78)'; ctx.font = '700 15px ' + SANS;
    spacedText(ctx, '知律 JIYUL · 지율 맞춤 기원 부적', 306, 936, 1.8);

    // 정품 붉은 인주 원형 「王」 낙관 (미리보기·정품 모두 항상 유지)
    (function drawSeal() {
      var cx = 608, cy = 878, r = 56;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(184,41,36,0.93)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(120,20,16,0.95)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r - 8, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(247,239,224,0.9)'; ctx.stroke();
      ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 11px ' + SERIF; ctx.fillText('知 律', cx, cy - 36);
      ctx.font = '700 50px ' + SERIF; ctx.fillText('王', cx, cy + 3);
      ctx.font = '700 8.5px ' + SANS; ctx.fillText('J I Y U L', cx, cy + 37);
      ctx.restore();
    })();

    // 결제 전 샘플 워터마크
    if (watermark) {
      ctx.save();
      ctx.translate(350, 470); ctx.rotate(-0.48);
      ctx.fillStyle = 'rgba(163,38,31,0.22)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 56px ' + SANS; ctx.fillText('지율 샘플 미리보기', 0, -46);
      ctx.fillText('무단도용금지', 0, 26);
      ctx.font = '800 30px ' + SANS; ctx.fillText('JIYUL PREVIEW', 0, 84);
      ctx.restore();
      // 반복 작은 워터마크
      ctx.save(); ctx.translate(350, 495); ctx.rotate(-0.52);
      ctx.fillStyle = 'rgba(163,38,31,0.15)'; ctx.font = '700 18px ' + SANS; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var wy = -560; wy <= 560; wy += 150) {
        for (var wx = -560; wx <= 560; wx += 300) ctx.fillText('지율 샘플 미리보기 · 무단도용금지', wx + ((Math.round(wy / 150) % 2) ? 150 : 0), wy);
      }
      ctx.restore();
    }
    return { seal: { cx: 608, cy: 878, r: 56 } };
  }

  function currentOpt() {
    var sel = document.querySelector('input[name="tlType"]:checked');
    var idx = sel ? parseInt(sel.value, 10) : 0;
    return {
      type: TYPES[idx] || TYPES[0],
      name: ($('tlName').value || '').trim(),
      hanja: ($('tlHanja').value || '').trim(),
      birth: ($('tlBirth').value || '').trim(),
      wish: ($('tlWish').value || '').trim(),
      date: new Date()
    };
  }

  function redraw() {
    state.type = currentOpt().type;
    var cv = $('talismanCanvas'), ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.scale(cv.width / 700, cv.height / 990);
    drawArt(ctx, currentOpt(), !state.unlocked);
    ctx.restore();
  }

  function renderWallpaperCanvas() {
    var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
    var ctx = cv.getContext('2d');
    // 바깥: 딥 네이비 + 골드 프레임
    var g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#16273f'); g.addColorStop(1, '#0b1525');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
    ctx.strokeStyle = 'rgba(200,162,74,0.8)'; ctx.lineWidth = 4; ctx.strokeRect(26, 26, 1028, 1868);
    ctx.strokeStyle = 'rgba(200,162,74,0.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(42, 42, 996, 1836);
    // 상단 브랜드
    ctx.fillStyle = '#e3c77c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 44px ' + SERIF; ctx.fillText('知 律', 540, 96);
    ctx.font = '700 20px ' + SANS; spacedText(ctx, 'JIYUL · 지율 맞춤 기원 부적', 540, 140, 5);
    // 중앙 부적 (스케일 1080/700)
    var k = 1080 / 700, artH = 990 * k, top = (1920 - artH) / 2;
    ctx.save(); ctx.translate(0, top); ctx.scale(k, k);
    drawArt(ctx, currentOpt(), !state.unlocked);
    ctx.restore();
    // 하단 안내
    ctx.fillStyle = 'rgba(227,199,124,0.85)'; ctx.font = '600 22px ' + SANS;
    ctx.fillText('지율 (知律 · JIYUL) · jiyul.dangttuk.kr 예정 · 무단 복제·배포 금지', 540, 1880);
    return cv;
  }

  /* ── 다운로드 ── */
  function downloadBlob(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  function safeName() {
    var o = currentOpt();
    return '지율_' + o.type.ko.replace(/[^\w가-힣]+/g, '') + '_' + (o.name || '지율').replace(/[^\w가-힣]+/g, '');
  }
  function requireUnlocked() {
    if (state.unlocked) return true;
    J.toast('결제 확인 후 워터마크 없는 파일을 다운로드할 수 있습니다.');
    openBuy();
    return false;
  }
  function downloadWallpaper() {
    if (!requireUnlocked()) return;
    renderWallpaperCanvas().toBlob(function (blob) { if (blob) downloadBlob(blob, safeName() + '_휴대폰배경.png'); }, 'image/png');
  }
  function downloadPNG() {
    if (!requireUnlocked()) return;
    var cv = $('talismanCanvas');
    cv.toBlob(function (blob) { if (blob) downloadBlob(blob, safeName() + '_부적.png'); }, 'image/png');
  }

  function buildPdfFromJpeg(jpeg, w, h) {
    var chunks = [], len = 0, off = {};
    var enc = new TextEncoder();
    function push(u8) { chunks.push(u8); len += u8.length; }
    function pushStr(s) { push(enc.encode(s)); }
    function startObj(n) { off[n] = len; pushStr(n + ' 0 obj\n'); }
    pushStr('%PDF-1.4\n');
    startObj(1); pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    startObj(2); pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    startObj(3); pushStr('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
    startObj(4); pushStr('<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
    push(jpeg); pushStr('\nendstream\nendobj\n');
    var content = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
    startObj(5); pushStr('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n');
    var xref = len;
    var x = 'xref\n0 6\n0000000000 65535 f \n';
    for (var i = 1; i <= 5; i++) x += ('0000000000' + off[i]).slice(-10) + ' 00000 n \n';
    pushStr(x);
    pushStr('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(chunks, { type: 'application/pdf' });
  }
  function dataURLtoUint8(dataURL) {
    var b64 = dataURL.split(',')[1];
    var bin = atob(b64), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }
  function downloadPDF() {
    if (!requireUnlocked()) return;
    var cv = $('talismanCanvas');
    var jpeg = dataURLtoUint8(cv.toDataURL('image/jpeg', 0.92));
    downloadBlob(buildPdfFromJpeg(jpeg, cv.width, cv.height), safeName() + '_A4인쇄용.pdf');
  }

  function saveOrder() {
    var o = currentOpt(), u = Auth.current();
    var list = Store.get(Store.keys.talismans, []);
    var item = {
      id: J.uid('TL'), email: u ? u.email : '', userName: u ? u.name : '',
      name: o.name, hanja: o.hanja, birth: o.birth, wish: o.wish,
      type: o.type.key, typeLabel: o.type.ko + ' (' + o.type.hanja + ')',
      price: PAY.talismanPrice, status: '결제 대기 · 원장님 확인 후 안내', createdAt: new Date().toISOString()
    };
    list.push(item); Store.set(Store.keys.talismans, list);
    return item;
  }

  function openBuy() {
    var ck = $('tlConsentChk'), cm = $('tlMsg');
    if (!ck || !ck.checked) {
      if (cm) { cm.textContent = '개인정보 수집·이용 및 청약철회 제한 안내 동의(필수)에 체크해 주세요.'; cm.className = 'form-msg is-err'; }
      try { ck.focus(); ck.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      return;
    }
    if (cm) { cm.textContent = ''; cm.className = 'form-msg'; }
    var o = currentOpt();
    J.openPaymentModal({
      title: '지율 맞춤 디지털 기원 부적 — ' + o.type.ko,
      price: PAY.talismanPrice,
      desc: '「' + o.type.hanja + '」 부적 · 이름 각인: ' + (o.hanja || o.name || '지율') + (o.birth ? ' · 생년: ' + o.birth : '') + '. 결제 확인 후 워터마크 없는 A4 인쇄용 PDF · 고화질 PNG · 휴대폰 배경화면 PNG를 드립니다. 신용카드 · 가상계좌 · 계좌이체 · 무통장입금 지원 (당뚝마을 KICC 안전결제).',
      url: PAY.talismanUrl,
      unlinked: '50,000원 맞춤 부적의 온라인 결제 연결을 준비 중입니다. 원장님 확인 후 카드결제·가상계좌·무통장입금 안내를 드리며, 결제 확인 시 워터마크 없는 부적 파일을 발송·개방합니다. (고객센터 054-443-6655)',
      honest: '결제 전에는 샘플 워터마크가 표시되며, 결제 확인 후에만 워터마크 없는 파일을 내려받을 수 있습니다. (가짜 결제 성공 처리 없음)',
      claimType: 'talisman', claimLabel: '맞춤 디지털 기원 부적 50,000원',
      legal: '전통 민속문화 기반의 기원·심리적 위안·기념용 디지털 아트 콘텐츠이며, 의학적·재정적 효능을 보장하지 않습니다.'
    });
    saveOrder();
  }

  /* 결제 서버 검증 후에만 해제 (PAY.verified + PAY.verify 가 있을 때만 동작) */
  function unlockWithOrder(orderId) {
    if (!PAY.verified || typeof PAY.verify !== 'function') return Promise.resolve(false);
    return PAY.verify(orderId).then(function (ok) {
      if (ok) { state.unlocked = true; state.orderId = orderId; redraw(); updateDownloadUI(); }
      return !!ok;
    });
  }
  function updateDownloadUI() {
    var on = state.unlocked;
    ['dlPdfBtn', 'dlPngBtn', 'dlWallBtn'].forEach(function (id) { $(id).disabled = !on; });
    $('dlLockNote').textContent = on ? '✅ 결제 확인 완료 — 워터마크 없는 파일을 다운로드할 수 있습니다.' : '🔒 결제 확인 후 워터마크 없는 파일을 다운로드할 수 있습니다.';
  }

  J.ready(function () {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
    // 종류 라디오 생성
    var box = $('tlTypeList');
    TYPES.forEach(function (t, i) {
      var lab = document.createElement('label'); lab.className = 'tl-type';
      lab.innerHTML = '<input type="radio" name="tlType" value="' + i + '"' + (i === 0 ? ' checked' : '') + '><span>' + J.esc(t.ko) + '<small class="notranslate">' + t.hanja + ' · ' + t.bless + '</small></span>';
      box.appendChild(lab);
    });
    ['tlName', 'tlHanja', 'tlBirth', 'tlWish'].forEach(function (id) { $(id).addEventListener('input', redraw); });
    box.addEventListener('change', redraw);
    $('buyBtn').addEventListener('click', openBuy);
    var ckEl = $('tlConsentChk');
    if (ckEl) ckEl.addEventListener('change', function () { var cm = $('tlMsg'); if (cm && ckEl.checked) { cm.textContent = ''; cm.className = 'form-msg'; } });
    $('dlPdfBtn').addEventListener('click', downloadPDF);
    $('dlPngBtn').addEventListener('click', downloadPNG);
    $('dlWallBtn').addEventListener('click', downloadWallpaper);
    $('tlPrintBtn').addEventListener('click', function () { J.printPage(); });
    redraw();
    updateDownloadUI();
    // 결제 리턴 확인
    var q = J.query();
    if (q.jiyul_talisman_paid && q.order_id) unlockWithOrder(q.order_id);
    window.JIYUL_TALISMAN = { redraw: redraw, unlockWithOrder: unlockWithOrder, buildPdfFromJpeg: buildPdfFromJpeg, downloadPNG: downloadPNG, downloadPDF: downloadPDF, downloadWallpaper: downloadWallpaper, _state: state, _types: TYPES };
  });
})();
