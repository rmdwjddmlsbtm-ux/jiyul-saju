/* 지율 — election-talisman.html : 당선 기원부적 (當選 祈願符)
 *  · 세 가지 王의 기운(黃金王符 · 白銀王符 · 漆黑王符) 중 하나가 전통 명리에 따라 자동 배정 · 구매자 선택 불가
 *  · 3종 공통 10,000,000원
 *  · 결제·입금 확인 전(state.unlocked === false): 「봉인된 王의 부적」만 표시 —
 *      어떤 王이 배정되었는지 화면·DOM·모달·저장 내역 어디에도 노출하지 않는다.
 *  · 결제·입금 확인 후(state.unlocked === true): 봉인 해제 연출과 함께 배정된 王의 기운
 *      (黃金王符 / 白銀王符 / 漆黑王符 — 색·기운 명칭만, 서열·점수 표기 없음)과
 *      개인 각인 1080×1920 원본 PNG 다운로드가 열린다.
 *  · 가짜 결제 성공 처리 금지: PAY.verified + PAY.verify 서버 검증이 있을 때만 잠금 해제
 *  · 전통 명리 참고용 · 개인 기원 디지털 아트 / 당선을 보장하거나 예측하지 않습니다 */
(function () {
  'use strict';
  var J = window.JIYUL, E = window.SajuEngine, JA = window.JIYUL_ANALYSIS,
      PAY = window.PAYMENT_CONFIG, Store = window.JIYUL_STORE, Auth = window.JIYUL_AUTH;
  var $ = function (id) { return document.getElementById(id); };

  var PRICE = 10000000;                    // 3종 공통 1,000만 원
  var W = 1080, H = 1920;
  var ASSET = 'assets/election-talisman/';
  var SERIF = '"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo","Batang",Georgia,serif';
  var SANS = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  var DEFAULT_WISH = '뜻하신 자리에 오르시어 크게 빛나소서';

  /* ── 세 가지 王의 기운 (품격 명칭만 — 서열·점수 표기 없음) ── */
  var TIERS = {
    gold: {
      key: 'gold',
      hanja: '黃金王符', edition: '황금 王', name: '黃金王符 · 황금 王',
      trait: '관운이 크게 열리는 결',
      desc: '黃金王符 — 황금빛 王이 은은히 빛나는 부적. 관운이 크게 열리는 기운의 결.',
      bg: ASSET + 'bg_gold.jpg',
      text: '#f7e8c0', textSoft: '#dfc588', muted: '#c9ac6d', accent: '#e3c77c',
      line: 'rgba(227,199,124,.58)', panelBg: 'rgba(18,8,3,.46)', panelLine: 'rgba(227,199,124,.42)',
      seal: ['#cf4034', '#a3261f', '#7c1b15'], sealInk: '#fbeccd', sealRing: 'rgba(251,236,205,.34)',
      titleStops: [[0, '#fff8dc'], [0.28, '#f2d992'], [0.50, '#c9993c'], [0.70, '#f7e7b2'], [1, '#b98a34']],
      titleGlow: 'rgba(240,200,110,.85)',
      glow: '#ffcf6a', glowOp: 0.55, bodyOp: 0.86,
      wangFill: ['#fff6d2', '#f1d993', '#caa046', '#8d681d', '#e3c474', '#f7e8b6', '#bd8f3a', '#7d5c20'],
      wangStroke: '#fff3cf', wangStrokeOp: 0.55, wangStrokeW: 3,
      overlayRadial: 'rgba(255,182,64,.15)',
      overlayLinear: null, overlayVignette: 'rgba(0,0,0,.30)',
      patternCol: '#f3d68d', tagBg: 'rgba(26,12,4,.92)'
    },
    silver: {
      key: 'silver',
      hanja: '白銀王符', edition: '은빛 王', name: '白銀王符 · 은빛 王',
      trait: '차분히 쌓아 빛나는 결',
      desc: '白銀王符 — 백은(白銀) 王이 차분히 비치는 부적. 차분히 쌓아 빛나는 기운의 결.',
      bg: ASSET + 'bg_silver.jpg',
      text: '#eef3fa', textSoft: '#cfdaea', muted: '#a9b9cf', accent: '#cdd9ea',
      line: 'rgba(205,217,234,.55)', panelBg: 'rgba(5,12,24,.46)', panelLine: 'rgba(205,217,234,.40)',
      seal: ['#c93b2f', '#9d2a22', '#751a14'], sealInk: '#fbeccd', sealRing: 'rgba(251,236,205,.32)',
      titleStops: [[0, '#ffffff'], [0.28, '#e2eaf6'], [0.50, '#9db0cc'], [0.70, '#eef3fb'], [1, '#8ea2c0']],
      titleGlow: 'rgba(180,205,245,.85)',
      glow: '#c6dcff', glowOp: 0.50, bodyOp: 0.86,
      wangFill: ['#ffffff', '#e4ecf8', '#b3c3da', '#7f93b0', '#d7e2f3', '#f6f9ff', '#a7b9d2', '#7387a4'],
      wangStroke: '#f4f8ff', wangStrokeOp: 0.55, wangStrokeW: 3,
      overlayRadial: 'rgba(150,185,235,.16)',
      overlayLinear: null, overlayVignette: 'rgba(0,0,0,.34)',
      patternCol: '#dfe8f6', tagBg: 'rgba(6,14,28,.92)'
    },
    black: {
      key: 'black',
      hanja: '漆黑王符', edition: '흑빛 王', name: '漆黑王符 · 흑빛 王',
      trait: '절제의 기운 — 묵직하게 지키고 다지는 결',
      desc: '漆黑王符 — 흑요석빛 王이 은은한 윤곽으로 빛나는 부적. 절제의 기운으로 묵직하게 지키고 다지는 결.',
      bg: ASSET + 'bg_black.jpg',
      text: '#e6e6df', textSoft: '#c4c4bb', muted: '#9c9c93', accent: '#b3b3aa',
      line: 'rgba(179,179,170,.46)', panelBg: 'rgba(0,0,0,.52)', panelLine: 'rgba(179,179,170,.36)',
      seal: ['#b83a2f', '#8d241d', '#64140f'], sealInk: '#f4e6c8', sealRing: 'rgba(244,230,200,.30)',
      titleStops: [[0, '#f4f4ec'], [0.28, '#ccccc3'], [0.50, '#85857f'], [0.70, '#d9d9d0'], [1, '#6c6c67']],
      titleGlow: 'rgba(210,210,200,.80)',
      glow: '#c9c9c0', glowOp: 0.38, bodyOp: 0.95,
      wangFill: ['#4a4a48', '#2e2e30', '#18181b', '#08080a', '#1e1e22', '#3c3c3c', '#151518', '#050506'],
      wangStroke: '#b9b9b0', wangStrokeOp: 0.72, wangStrokeW: 3.4,
      overlayRadial: 'rgba(215,215,205,.11)',
      overlayLinear: ['rgba(0,0,0,.56)', 'rgba(0,0,0,.34)', 'rgba(0,0,0,.60)'], overlayVignette: null,
      patternCol: '#cfcfc6', tagBg: 'rgba(8,8,8,.94)'
    }
  };
  var TIER_ORDER = ['gold', 'silver', 'black'];

  var DL_KEY = 'jiyul_election_talisman_dl_v1';   // 1회 한정 발급(출력) 잠금 기록
  var state = { unlocked: false, orderId: null, match: null, input: null, downloaded: false, downloadedAt: null };

  /* 내부 배정 규칙 (화면·문구에는 노출하지 않는다) */
  function tierOf(score) { return score >= 75 ? 'gold' : (score >= 65 ? 'silver' : 'black'); }

  /* ───────────────────────── Canvas 렌더러 (1080×1920) ───────────────────────── */
  var bgImgs = {};
  function loadBg(key) {
    var T = TIERS[key];
    if (!bgImgs[key]) {
      var im = new Image();
      im.onload = function () { onBgReady(); };
      im.src = T.bg;
      bgImgs[key] = im;
    }
    return bgImgs[key];
  }
  function bgReady(key) { var im = bgImgs[key]; return !!(im && im.complete && im.naturalWidth); }
  function onBgReady() {
    drawPreview();
    drawThumbs();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  /* CSS letter-spacing 처럼 글자 사이에만 spacing — 잉크 영역 기준 가운데 정렬 */
  function inkWidth(ctx, text, spacing) {
    var chars = Array.from(String(text)), total = 0;
    chars.forEach(function (c) { total += ctx.measureText(c).width; });
    return total + spacing * Math.max(0, chars.length - 1);
  }
  function drawSpaced(ctx, text, cx, y, spacing) {
    var chars = Array.from(String(text));
    var x = cx - inkWidth(ctx, text, spacing) / 2;
    var prev = ctx.textAlign; ctx.textAlign = 'left';
    chars.forEach(function (c) { ctx.fillText(c, x, y); x += ctx.measureText(c).width + spacing; });
    ctx.textAlign = prev;
  }
  function drawSegs(ctx, segs, cx, y, spacing) {
    var total = 0;
    segs.forEach(function (s) { total += inkWidth(ctx, s.text, spacing); });
    total += spacing * Math.max(0, segs.length - 1);
    var x = cx - total / 2;
    var prev = ctx.textAlign; ctx.textAlign = 'left';
    segs.forEach(function (s) {
      ctx.fillStyle = s.c;
      Array.from(String(s.text)).forEach(function (ch) {
        ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + spacing;
      });
      x += spacing; // 세그먼트 사이 간격
    });
    ctx.textAlign = prev;
  }
  function fitSize(ctx, text, maxW, base, weight, family, spRatio) {
    var size = base;
    for (; size > 14; size -= 1) {
      ctx.font = weight + ' ' + size + 'px ' + family;
      if (inkWidth(ctx, text, size * spRatio) <= maxW) break;
    }
    return size;
  }
  function fitSegs(ctx, segs, maxW, base, weight, family, spRatio) {
    var size = base;
    for (; size > 14; size -= 1) {
      ctx.font = weight + ' ' + size + 'px ' + family;
      var total = 0;
      segs.forEach(function (s) { total += inkWidth(ctx, s.text, size * spRatio); });
      total += (size * spRatio) * Math.max(0, segs.length - 1);
      if (total <= maxW) break;
    }
    return size;
  }

  function drawOverlay(ctx, T) {
    // 1) 중앙 발광 (radial ellipse 52% 34% at 50% 46%)
    ctx.save();
    ctx.translate(540, 883); ctx.scale(1, 653 / 562);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, 562);
    g.addColorStop(0, T.overlayRadial); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 562, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 2) 비네트 또는 세로 그라디언트
    if (T.overlayLinear) {
      var lg = ctx.createLinearGradient(0, 0, 0, H);
      lg.addColorStop(0, T.overlayLinear[0]); lg.addColorStop(0.42, T.overlayLinear[1]); lg.addColorStop(1, T.overlayLinear[2]);
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
    } else {
      ctx.save();
      ctx.translate(540, 960); ctx.scale(1, 1766 / 1037);
      var vg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1037);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.58, 'rgba(0,0,0,0)'); vg.addColorStop(1, T.overlayVignette);
      ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(0, 0, 1037, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawPattern(ctx, T) {
    ctx.save();
    ctx.globalAlpha = 0.028;
    ctx.fillStyle = T.patternCol;
    ctx.font = '700 19px ' + SERIF;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.translate(540, 900); ctx.rotate(-26 * Math.PI / 180);
    for (var yy = -1188; yy <= 1188; yy += 132) {
      var odd = Math.round(yy / 132) % 2;
      for (var xx = -810; xx <= 810; xx += 270) ctx.fillText('JIYUL 知律 · 王', xx + (odd ? 135 : 0), yy);
    }
    ctx.restore();
  }

  function drawTierPill(ctx, T) {
    var size = 25, sp = size * 0.32;
    ctx.font = '400 ' + size + 'px ' + SERIF;
    var tw = inkWidth(ctx, T.hanja, sp);
    var ph = 46, py = 300, pw = tw + 62, px = 540 - pw / 2;
    roundRect(ctx, px, py, pw, ph, 23);
    ctx.fillStyle = 'rgba(0,0,0,.24)'; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = T.line; ctx.stroke();
    ctx.fillStyle = T.accent; ctx.textBaseline = 'middle';
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 6;
    drawSpaced(ctx, T.hanja, 540, py + ph / 2 + 1, sp);
    ctx.restore();
  }

  function drawTitleBlock(ctx, T) {
    var sp = 86 * 0.13, cy = 376 + 93 / 2;
    ctx.textBaseline = 'middle';
    ctx.font = '900 86px ' + SERIF;
    // 발광
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = T.titleGlow; ctx.shadowColor = T.titleGlow; ctx.shadowBlur = 22;
    drawSpaced(ctx, '當選 祈願符', 540, cy + 1, sp);
    ctx.restore();
    // 금속 그라디언트
    var g = ctx.createLinearGradient(0, 376, 0, 376 + 93);
    T.titleStops.forEach(function (st) { g.addColorStop(st[0], st[1]); });
    ctx.save();
    ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2;
    drawSpaced(ctx, '當選 祈願符', 540, cy, sp);
    ctx.restore();
    // 부제 — 색·기운 명칭만
    ctx.font = '400 29px ' + SERIF;
    ctx.save();
    ctx.fillStyle = T.textSoft; ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 10;
    drawSpaced(ctx, T.hanja + ' · ' + T.edition, 540, 482 + 17, 29 * 0.20);
    ctx.restore();
  }

  function drawSideSlogans(ctx, T) {
    ctx.save();
    ctx.font = '400 38px ' + SERIF; ctx.textBaseline = 'middle';
    ctx.fillStyle = T.muted; ctx.globalAlpha = 0.95;
    ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 10;
    var step = 38 * 1.34;
    [['官運亨通', 190 + 19], ['步步高昇', 1080 - 190 - 19]].forEach(function (row) {
      Array.from(row[0]).forEach(function (ch, i) { ctx.fillText(ch, row[1], 728 + 19 + i * step); });
    });
    ctx.restore();
  }

  function drawWang(ctx, T) {
    var cx = 540, cy = 532 + 304; // 836
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 478px ' + SERIF;
    // 1) 뒤 발광
    ctx.save();
    ctx.globalAlpha = T.glowOp; ctx.fillStyle = T.glow;
    ctx.shadowColor = T.glow; ctx.shadowBlur = 54;
    ctx.fillText('王', cx, cy);
    ctx.restore();
    // 2) 옅은 외곽 번짐
    ctx.save();
    ctx.globalAlpha = 0.22; ctx.lineWidth = 14; ctx.strokeStyle = T.glow;
    ctx.lineJoin = 'round'; ctx.shadowColor = T.glow; ctx.shadowBlur = 20;
    ctx.strokeText('王', cx, cy);
    ctx.restore();
    // 3) 금속/백은/흑요석 본체
    var g = ctx.createLinearGradient(240 + 0.08 * 600, 532, 240 + 0.25 * 600, 532 + 600);
    var n = T.wangFill.length;
    T.wangFill.forEach(function (c, i) { g.addColorStop(i / (n - 1), c); });
    var sg = ctx.createLinearGradient(0, 532, 0, 532 + 600);
    sg.addColorStop(0, T.wangStroke); sg.addColorStop(0.5, 'rgba(255,255,255,.12)'); sg.addColorStop(1, T.wangStroke);
    ctx.save();
    ctx.globalAlpha = T.bodyOp;
    ctx.lineJoin = 'round'; ctx.lineWidth = T.wangStrokeW; ctx.strokeStyle = sg;
    ctx.strokeText('王', cx, cy);
    ctx.fillStyle = g; ctx.fillText('王', cx, cy);
    ctx.restore();
    ctx.restore();
  }

  function drawEngravePanel(ctx, T, opt) {
    var px = 200, py = 1152, pw = 680, ph = 142;
    roundRect(ctx, px, py, pw, ph, 4);
    ctx.fillStyle = T.panelBg; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = T.panelLine; ctx.stroke();

    // 태그 (각 인 / 각 인 예 시)
    var tag = opt.sample ? '각 인 예 시' : '각 인';
    var tsize = 18, tsp = tsize * 0.34;
    ctx.font = '400 ' + tsize + 'px ' + SANS;
    var tw = inkWidth(ctx, tag, tsp);
    var boxW = tw + 26, boxH = 25;
    roundRect(ctx, 540 - boxW / 2, py - 13, boxW, boxH, 2);
    ctx.fillStyle = T.tagBg; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = T.panelLine; ctx.stroke();
    ctx.fillStyle = T.muted; ctx.textBaseline = 'middle';
    drawSpaced(ctx, tag, 540, py - 13 + boxH / 2 + 1, tsp);

    // 1줄: 성명 ○○○ ・ 生年 ○○○○
    var l1 = '성명 ' + (opt.name || '○○○') + ' ・ 生年 ' + (opt.birthYear || '○○○○');
    var s1 = fitSize(ctx, l1, pw - 44, 28, '400', SERIF, 0.10);
    ctx.font = '400 ' + s1 + 'px ' + SERIF; ctx.fillStyle = T.text; ctx.textBaseline = 'middle';
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6;
    drawSpaced(ctx, l1, 540, py + 30 + 17, s1 * 0.10);
    ctx.restore();

    // 2줄: 「기원 문구」
    var wish = (opt.wish || DEFAULT_WISH);
    var segs = [{ text: '「', c: T.textSoft }, { text: wish, c: T.accent }, { text: '」', c: T.textSoft }];
    var s2 = fitSegs(ctx, segs, pw - 44, 27, '400', SERIF, 0.04);
    ctx.font = '400 ' + s2 + 'px ' + SERIF;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6;
    drawSegs(ctx, segs, 540, py + 79 + 16, s2 * 0.04);
    ctx.restore();
  }

  function drawSeal(ctx, T) {
    ctx.save();
    ctx.translate(540, 1360); ctx.rotate(-4 * Math.PI / 180);
    // 바깥 테두리 링
    ctx.beginPath(); ctx.arc(0, 0, 55.5, 0, Math.PI * 2); ctx.strokeStyle = T.sealRing; ctx.lineWidth = 3; ctx.stroke();
    // 인주 원형
    var g = ctx.createRadialGradient(-12, -16, 4, 0, 0, 52);
    g.addColorStop(0, T.seal[0]); g.addColorStop(0.52, T.seal[1]); g.addColorStop(1, T.seal[2]);
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 47, 0, Math.PI * 2); ctx.lineWidth = 1.6; ctx.strokeStyle = T.sealRing; ctx.stroke();
    // 글자
    ctx.fillStyle = T.sealInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '400 13px ' + SERIF; drawSpaced(ctx, '知 律', 0, -34, 3);
    ctx.font = '900 46px ' + SERIF; ctx.fillText('王', 0, 3);
    ctx.font = '700 9px ' + SANS; drawSpaced(ctx, 'JIYUL', 0, 35, 2.2);
    ctx.restore();
  }

  function drawFooterNotice(ctx, T) {
    var lines = [
      { t: '발급일로부터 1년간 마음을 다잡는 부적 · 출력하여 몸에 늘 지니고 다니시길 권합니다', y: 1426, size: 17, font: SANS, c: T.textSoft, sp: 0.02, alpha: 0.92 },
      { t: '전통 명리 참고용 · 개인 기원 디지털 아트', y: 1458, size: 22, font: SERIF, c: T.textSoft, sp: 0.10, alpha: 1 },
      { t: '당선을 보장하거나 예측하지 않습니다', y: 1484, size: 18, font: SERIF, c: T.muted, sp: 0.04, alpha: 1 },
      { t: '청약철회 제한 사전 고지 · 다운로드(열람) 개시 후', y: 1506, size: 17, font: SANS, c: T.muted, sp: 0.04, alpha: 0.95 },
      { t: '지율 知律 · JIYUL · jiyul.dangttuk.kr', y: 1528, size: 15, font: SANS, c: T.muted, sp: 0.14, alpha: 0.85 }
    ];
    ctx.textBaseline = 'top';
    lines.forEach(function (l) {
      ctx.save();
      ctx.font = '400 ' + l.size + 'px ' + l.font;
      ctx.fillStyle = l.c; ctx.globalAlpha = l.alpha;
      ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 8;
      drawSpaced(ctx, l.t, 540, l.y, l.size * l.sp);
      ctx.restore();
    });
  }

  function drawWatermark(ctx) {
    // 큰 대각 워터마크
    ctx.save();
    ctx.translate(540, 900); ctx.rotate(-0.42);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8;
    ctx.fillStyle = 'rgba(255,255,255,.34)';
    ctx.font = '900 70px ' + SANS;
    ctx.fillText('지율 샘플 미리보기', 0, -54);
    ctx.fillText('무단도용금지', 0, 34);
    ctx.font = '800 36px ' + SANS;
    ctx.fillText('JIYUL PREVIEW', 0, 106);
    ctx.restore();
    // 반복 작은 워터마크
    ctx.save();
    ctx.translate(540, 960); ctx.rotate(-26 * Math.PI / 180);
    ctx.fillStyle = 'rgba(255,255,255,.17)';
    ctx.font = '700 22px ' + SANS; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var wy = -1180; wy <= 1180; wy += 190) {
      var odd = Math.round(wy / 190) % 2;
      for (var wx = -740; wx <= 740; wx += 370) ctx.fillText('지율 샘플 미리보기 · 무단도용금지', wx + (odd ? 185 : 0), wy);
    }
    ctx.restore();
  }

  /* opt: { name, birthYear, wish, sample } / watermark: true → 결제 전 미리보기 */
  function drawTalisman(ctx, tierKey, opt, watermark) {
    var T = TIERS[tierKey] || TIERS.gold;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a0b'; ctx.fillRect(0, 0, W, H);
    var bg = bgImgs[tierKey] || loadBg(tierKey);
    if (bg && bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0, W, H);

    drawOverlay(ctx, T);
    drawPattern(ctx, T);
    drawTierPill(ctx, T);
    drawTitleBlock(ctx, T);
    drawSideSlogans(ctx, T);
    drawWang(ctx, T);
    drawEngravePanel(ctx, T, opt || {});
    drawSeal(ctx, T);
    drawFooterNotice(ctx, T);
    if (watermark) drawWatermark(ctx);
    ctx.restore();
  }

  /* ───────────────────────── 봉인(블라인드) 렌더러 — 결제 전 표시 ─────────────────────────
   *  황금·은빛·흑빛 3색이 은은하게 겹친 암전 실루엣 + 封印 인장 + 봉인 해제 안내.
   *  배정된 王(색·기운)에 대한 어떤 단서도 담지 않는다. */
  function drawSealed(ctx) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1) 암전 배경
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b0c12'); bg.addColorStop(0.46, '#100f16'); bg.addColorStop(1, '#06060a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // 2) 황금 · 은빛 · 흑빛 세 기운이 은은하게 겹친 발광
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [
      { x: 350, y: 820, r: 640, c: '227,199,124', a: 0.20 },   // 黃金
      { x: 730, y: 820, r: 640, c: '205,217,234', a: 0.17 },   // 白銀
      { x: 540, y: 1040, r: 700, c: '146,146,142', a: 0.15 }   // 漆黑
    ].forEach(function (o) {
      var g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      g.addColorStop(0, 'rgba(' + o.c + ',' + o.a + ')');
      g.addColorStop(0.55, 'rgba(' + o.c + ',' + (o.a * 0.32).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + o.c + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    // 3) 은은한 인장 패턴
    drawPattern(ctx, { patternCol: '#d9c894' });

    // 4) 두 겹 봉인 테두리
    roundRect(ctx, 64, 64, W - 128, H - 128, 24);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(214,190,128,.42)'; ctx.stroke();
    roundRect(ctx, 84, 84, W - 168, H - 168, 16);
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(205,217,234,.28)'; ctx.stroke();
    // 네 모서리 장식
    [[64, 64], [W - 64, 64], [64, H - 64], [W - 64, H - 64]].forEach(function (p) {
      ctx.save(); ctx.translate(p[0], p[1]);
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(227,199,124,.55)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(227,199,124,.60)'; ctx.fill();
      ctx.restore();
    });

    // 5) 봉인 끈 — 금·은 두 줄이 교차
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(227,199,124,.34)';
    ctx.beginPath(); ctx.moveTo(84, 520); ctx.lineTo(W - 84, 1320); ctx.stroke();
    ctx.strokeStyle = 'rgba(205,217,234,.30)';
    ctx.beginPath(); ctx.moveTo(W - 84, 520); ctx.lineTo(84, 1320); ctx.stroke();
    ctx.restore();

    // 6) 王 암전 실루엣 (뒤 옅은 광 + 어두운 본체)
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 600px ' + SERIF;
    ctx.save();
    ctx.fillStyle = 'rgba(220,205,160,.14)';
    ctx.shadowColor = 'rgba(226,208,156,.55)'; ctx.shadowBlur = 90;
    ctx.fillText('王', 540, 900);
    ctx.restore();
    ctx.save();
    var core = ctx.createLinearGradient(0, 600, 0, 1200);
    core.addColorStop(0, 'rgba(9,9,13,.90)');
    core.addColorStop(0.5, 'rgba(14,13,19,.84)');
    core.addColorStop(1, 'rgba(6,6,10,.92)');
    ctx.fillStyle = core;
    ctx.fillText('王', 540, 900);
    ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(232,214,160,.22)';
    ctx.strokeText('王', 540, 900);
    ctx.restore();

    // 7) 封印 인장
    drawSealStamp(ctx, 540, 900, 310);

    // 8) 제목
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px ' + SANS;
    ctx.fillStyle = 'rgba(205,217,234,.62)';
    drawSpaced(ctx, '當選 祈願符 · SEALED', 540, 250, 26 * 0.34);

    ctx.font = '900 82px ' + SERIF;
    var tg = ctx.createLinearGradient(0, 320, 0, 410);
    tg.addColorStop(0, '#fff6da'); tg.addColorStop(0.35, '#e7cf95'); tg.addColorStop(0.62, '#cdd9ea'); tg.addColorStop(1, '#8f8c84');
    ctx.save();
    ctx.fillStyle = 'rgba(226,208,156,.35)'; ctx.shadowColor = 'rgba(226,208,156,.55)'; ctx.shadowBlur = 28;
    drawSpaced(ctx, '봉인된 王의 부적', 540, 366, 82 * 0.05);
    ctx.restore();
    ctx.fillStyle = tg; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    drawSpaced(ctx, '봉인된 王의 부적', 540, 366, 82 * 0.05);
    ctx.restore();

    // 9) 봉인 해제 안내 문구
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '400 42px ' + SERIF;
    ctx.fillStyle = '#d9cdb0'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 8;
    drawSpaced(ctx, '결제·입금 확인 후', 540, 1272, 42 * 0.10);
    var ug = ctx.createLinearGradient(0, 1318, 0, 1392);
    ug.addColorStop(0, '#fff6da'); ug.addColorStop(0.5, '#e7cf95'); ug.addColorStop(1, '#c5b285');
    ctx.font = '900 60px ' + SERIF;
    ctx.save();
    ctx.fillStyle = 'rgba(226,208,156,.35)'; ctx.shadowColor = 'rgba(226,208,156,.55)'; ctx.shadowBlur = 22;
    drawSpaced(ctx, '봉인이 해제됩니다', 540, 1352, 60 * 0.06);
    ctx.restore();
    ctx.fillStyle = ug; ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 6;
    drawSpaced(ctx, '봉인이 해제됩니다', 540, 1352, 60 * 0.06);
    ctx.font = '400 25px ' + SANS;
    ctx.fillStyle = 'rgba(196,204,220,.86)'; ctx.shadowBlur = 4;
    drawSpaced(ctx, '전통 명리에 따라 세 가지 王의 기운 중 하나가 자동 배정되어 봉인되었습니다', 540, 1410, 25 * 0.02);
    ctx.font = '400 19px ' + SANS;
    ctx.fillStyle = 'rgba(214,200,164,.88)';
    drawSpaced(ctx, '발급일로부터 1년간 마음을 다잡는 부적 · 출력하여 몸에 늘 지니고 다니시길 권합니다', 540, 1445, 19 * 0.01);
    ctx.restore();

    // 10) 하단 법적 고지
    var lines = [
      { t: '전통 명리 참고용 · 개인 기원 디지털 아트', y: 1479, size: 21, font: SERIF, c: '#d9cdb0', sp: 0.10, alpha: 1 },
      { t: '당선을 보장하거나 예측하지 않습니다', y: 1505, size: 18, font: SERIF, c: '#a9a69a', sp: 0.04, alpha: 1 },
      { t: '청약철회 제한 사전 고지 · 다운로드(열람) 개시 후', y: 1527, size: 17, font: SANS, c: '#a9a69a', sp: 0.04, alpha: 0.95 },
      { t: '지율 知律 · JIYUL · jiyul.dangttuk.kr', y: 1549, size: 15, font: SANS, c: '#a9a69a', sp: 0.14, alpha: 0.85 }
    ];
    ctx.textBaseline = 'top';
    lines.forEach(function (l) {
      ctx.save();
      ctx.font = '400 ' + l.size + 'px ' + l.font;
      ctx.fillStyle = l.c; ctx.globalAlpha = l.alpha;
      ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 8;
      drawSpaced(ctx, l.t, 540, l.y, l.size * l.sp);
      ctx.restore();
    });

    ctx.restore();
  }

  function drawSealStamp(ctx, cx, cy, size) {
    var s = size / 2;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-5 * Math.PI / 180);
    // 옅은 붉은 발광
    ctx.save();
    ctx.shadowColor = 'rgba(190,48,38,.55)'; ctx.shadowBlur = 46;
    roundRect(ctx, -s, -s, size, size, 20);
    var g = ctx.createLinearGradient(-s, -s, s, s);
    g.addColorStop(0, '#d24a3c'); g.addColorStop(0.5, '#a3261f'); g.addColorStop(1, '#771812');
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    // 테두리
    roundRect(ctx, -s, -s, size, size, 20);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(251,236,205,.42)'; ctx.stroke();
    roundRect(ctx, -s + 15, -s + 15, size - 30, size - 30, 12);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(251,236,205,.58)'; ctx.stroke();
    // 글자 封印 (세로)
    ctx.fillStyle = '#fbeccd'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 4;
    ctx.font = '900 ' + Math.round(size * 0.35) + 'px ' + SERIF;
    ctx.fillText('封', 0, -size * 0.17);
    ctx.fillText('印', 0, size * 0.19);
    ctx.restore();
  }

  /* ───────────────────────── 폼 · 자동 배정 ───────────────────────── */
  function fillSelects() {
    var ys = $('etYear'), ms = $('etMonth');
    for (var i = 2100; i >= 1900; i--) { var o = document.createElement('option'); o.value = i; o.textContent = i + '년'; ys.appendChild(o); }
    for (var m = 1; m <= 12; m++) { var om = document.createElement('option'); om.value = m; om.textContent = m + '월'; ms.appendChild(om); }
    ys.value = '1990'; ms.value = '1'; refreshDays(); $('etDay').value = '1';
  }
  function calendar() { return (document.querySelector('input[name="etCalendar"]:checked') || {}).value || 'solar'; }
  function refreshDays() {
    var ds = $('etDay'), keep = ds.value;
    var y = parseInt($('etYear').value, 10), m = parseInt($('etMonth').value, 10), max;
    if (calendar() === 'lunar') {
      var L = window.SAJU_LUNAR_DATA, info = L.rows[y - L.startYear];
      var mask = info ? parseInt(info.slice(10, 13), 16) : 0;
      var leapMonth = info ? parseInt(info.slice(8, 10), 10) : 0;
      var leap = $('etLeapChk').checked;
      if (leap && leapMonth === m) max = info.slice(13, 14) === '1' ? 30 : 29;
      else max = ((mask >> (m - 1)) & 1) ? 30 : 29;
    } else max = new Date(y, m, 0).getDate();
    ds.innerHTML = '';
    for (var d = 1; d <= max; d++) { var o = document.createElement('option'); o.value = d; o.textContent = d + '일'; ds.appendChild(o); }
    if (keep && parseInt(keep, 10) <= max) ds.value = keep;
  }
  function syncCalendarUI() {
    var isLunar = calendar() === 'lunar';
    $('etLeapWrap').hidden = !isLunar;
    if (!isLunar) $('etLeapChk').checked = false;
    refreshDays();
  }
  function readForm() {
    var unk = $('etTimeUnknown').checked, tv = $('etTime').value || '';
    var sp = tv ? tv.split(':') : ['0', '0'];
    return {
      name: ($('etName').value || '').trim(),
      hanja: ($('etHanja').value || '').trim(),
      gender: 'M', // 관운·리더십 참고 지표(election)는 성별과 무관하게 같은 값 (SajuEngine 검증)
      calendar: calendar(), leap: calendar() === 'lunar' && $('etLeapChk').checked,
      year: parseInt($('etYear').value, 10), month: parseInt($('etMonth').value, 10), day: parseInt($('etDay').value, 10),
      timeKnown: !unk && !!tv, hour: parseInt(sp[0], 10) || 0, minute: parseInt(sp[1], 10) || 0, tstAdjust: false
    };
  }
  function computeMatch(form) {
    var r = E.compute(form);
    if (!r || !r.ok) return { error: (r && r.error) || 'invalid_date' };
    var score = JA.scores(r).election;
    var key = tierOf(score);
    return { ok: true, result: r, input: form, score: score, key: key, tier: TIERS[key] };
  }
  function previewOpt() {
    var f = state.input || readForm();
    var wish = ($('etWish').value || '').trim() || DEFAULT_WISH;
    var name = f.hanja || f.name || '○○○';
    var yr = (state.match && state.match.ok) ? String(state.match.result.solar.y) : '○○○○';
    return { name: name, birthYear: yr, wish: wish, sample: !f.name && !f.hanja };
  }
  function drawPreview() {
    var cv = $('etCanvas'); if (!cv) return;
    var ctx = cv.getContext('2d');
    if (!state.unlocked) { drawSealed(ctx); return; }
    drawTalisman(ctx, state.match ? state.match.key : 'gold', previewOpt(), false);
  }
  function drawThumbs() {
    TIER_ORDER.forEach(function (k) {
      var cv = $('etThumb' + k.charAt(0).toUpperCase() + k.slice(1)); if (!cv || !bgReady(k)) return;
      var ctx = cv.getContext('2d');
      drawTalisman(ctx, k, { name: '○○○', birthYear: '○○○○', wish: DEFAULT_WISH, sample: true }, false);
    });
  }

  var SEALED_CARD_HTML =
    '<div class="et-res-top"><span class="et-seal-chip notranslate">封印</span><span class="et-seal-state">봉인 중</span></div>' +
    '<p class="et-seal-line"><b>봉인 중 · 결제 확인 후 배정된 王의 기운과 각인 원본이 공개됩니다</b></p>' +
    '<p class="et-res-note">전통 명리에 따라 세 가지 왕(王)의 기운(황금·은빛·흑빛) 중 하나가 자동 배정되어 봉인됩니다. 결제·입금 확인 후 봉인이 해제되어 배정된 王의 기운과 개인 각인 원본이 공개됩니다.</p>';

  function renderMatch(m) {
    var box = $('etResult'); if (!box) return;
    // 결제·입금 확인 전: 어떤 王이 배정되었는지·어떤 값인지 일절 표시하지 않는다.
    if (!state.unlocked) {
      box.className = 'et-result is-sealed';
      box.innerHTML = SEALED_CARD_HTML;
      return;
    }
    if (!m || !m.ok) {
      box.className = 'et-result';
      box.innerHTML = '<p class="form-msg is-err">생년월일을 확인해 주세요. (양력 1900~2100 · 음력 1900~2050)</p>';
      return;
    }
    var T = m.tier;
    box.className = 'et-result is-unsealed';
    box.innerHTML =
      '<div class="et-res-top"><span class="et-auto">봉인 해제</span><span class="et-unsealed">결제 확인 완료</span></div>' +
      '<div class="et-res-tier et-t-' + T.key + '"><span class="et-hanja notranslate">' + J.esc(T.hanja) + '</span><span class="et-edition">' + J.esc(T.edition) + '</span></div>' +
      '<p class="et-trait"><b>기운의 결</b> — ' + J.esc(T.trait) + '</p>' +
      '<p class="et-desc">' + J.esc(T.desc) + '</p>' +
      '<p class="et-res-note">※ 전통 명리에 따라 세 가지 王의 기운 가운데 하나가 자동 배정된 결과이며, 구매자가 직접 고를 수 없습니다. 당선 여부를 예측하거나 보장하지 않습니다.</p>';
  }

  var refreshTimer = null;
  function refresh() {
    var form = readForm();
    var m = computeMatch(form);
    state.input = form;
    if (m.ok) state.match = m;
    renderMatch(m);
    drawPreview();
    syncLockedUI();
  }
  function scheduleRefresh() {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refresh, 90);
  }

  /* ───────────────────────── 동의 · 결제/상담 게이트 · 다운로드 ───────────────────────── */
  function checkConsent() {
    var ck = $('etConsentChk'), msg = $('etMsg');
    if (!ck || !ck.checked) {
      if (msg) { msg.textContent = '개인정보 수집·이용 및 청약철회 제한 안내 동의(필수)에 체크해 주세요.'; msg.className = 'form-msg is-err'; }
      try { ck.focus(); ck.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      return false;
    }
    if (msg) { msg.textContent = ''; msg.className = 'form-msg'; }
    return true;
  }

  function saveOrder() {
    var m = state.match; if (!m || !m.ok) return null;
    var f = state.input || readForm(), u = Auth.current();
    var list = Store.get(Store.keys.talismans, []);
    var item = {
      id: J.uid('ET'), email: u ? u.email : '', userName: u ? u.name : '',
      name: f.name, hanja: f.hanja, birth: m.result.birthText || (f.year + '-' + J.pad2(f.month) + '-' + J.pad2(f.day)),
      wish: ($('etWish').value || '').trim(),
      type: 'election_talisman',
      typeLabel: state.unlocked
        ? ('당선 기원부적 — ' + m.tier.hanja + ' (' + m.tier.edition + ')')
        : '당선 기원부적 — 3종 중 1종 자동 배정 · 비공개 봉인',
      sealed: !state.unlocked,
      price: PRICE,
      status: '결제 대기 · 원장님 확인 후 안내', createdAt: new Date().toISOString()
    };
    // 봉인 중에는 배정된 王·참고 지표 값을 저장 내역에도 남기지 않는다.
    if (state.unlocked) { item.tier = m.key; }
    list.push(item); Store.set(Store.keys.talismans, list);
    return item;
  }

  function openBuy(save) {
    if (!checkConsent()) return;
    var m = state.match;
    if (!m || !m.ok) {
      var msg = $('etMsg'); if (msg) { msg.textContent = '생년월일을 먼저 확인해 주세요.'; msg.className = 'form-msg is-err'; }
      return;
    }
    var f = state.input || readForm();
    var who = (f.hanja || f.name || '성명 미입력');
    var year = m.result.solar.y;
    var sealed = !state.unlocked;
    var T = m.tier;
    var title, desc, claimLabel;
    if (sealed) {
      title = '지율 당선 기원부적 (3종 중 1종 자동 배정 · 비공개 봉인)';
      desc = '당선 기원부적 · 전통 명리에 따라 세 가지 왕(王)의 기운(황금·은빛·흑빛) 중 하나가 자동 배정되어 봉인됩니다. 배정된 王의 기운과 개인 각인 원본은 결제·입금 확인 후 봉인이 해제되어 공개됩니다. 각인: ' + who + ' · 生年 ' + year + '. 결제(입금)·상담 확인 후 워터마크 없는 1080×1920 고해상도 PNG 파일을 원장님 확인을 거쳐 발송·개방합니다.';
      claimLabel = '당선 기원부적 10,000,000원 · 3종 중 1종 자동 배정(비공개 봉인)';
    } else {
      title = '지율 당선 기원부적 — ' + T.hanja + ' (' + T.edition + ')';
      desc = '당선 기원부적 · ' + T.hanja + ' (' + T.edition + ') · 각인: ' + who + ' · 生年 ' + year + '. 결제(입금)·상담 확인 후 워터마크 없는 1080×1920 고해상도 PNG 파일을 원장님 확인을 거쳐 발송·개방합니다.';
      claimLabel = '당선 기원부적 10,000,000원 · ' + T.hanja;
    }
    J.openPaymentModal({
      title: title,
      price: PRICE,
      desc: desc,
      unlinked: '1,000만 원 당선 기원부적은 온라인 카드결제 연결을 준비 중입니다(당뚝마을 KICC 가맹점 상태 확인 중 · 온라인 카드결제는 아직 확정되지 않았습니다). 원장님 확인 후 계좌이체·무통장 입금(농협 351-0443-7851-53 조영덕) 및 파일 발송 절차를 안내드립니다. 문의: 054-443-6655 · 카카오톡 채널 https://pf.kakao.com/_ZubkX',
      honest: '결제 전에는 봉인된 王의 부적만 표시되며, 입금·결제 확인 후 원장님 확인을 거쳐 봉인이 해제되어 워터마크 없는 원본 PNG가 열립니다. 원본 PNG는 1회 한정으로 발급(출력)되며, 발급 후에는 재발급·재다운로드가 불가합니다. 전통 기원 관례상 발급일로부터 1년간 마음을 다잡는 부적으로 모시며, 출력하여 지갑·안주머니 등 몸에 늘 지니고 다니시길 권합니다. (가짜 결제 성공 처리 없음 — 서버 승인 확인 전에는 자동으로 열리지 않습니다)',
      claimType: 'election_talisman',
      claimLabel: claimLabel,
      legal: '전통 명리에 따라 세 가지 왕(王)의 기운(황금·은빛·흑빛) 중 하나가 자동 배정되어 봉인되며, 결제·열람 개시 후에는 청약철회가 제한됩니다 / 전통 명리 참고용 · 개인 기원 디지털 아트 / 당선을 보장하거나 예측하지 않습니다'
    });
    if (save !== false) saveOrder();
  }

  function downloadBlob(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  function safeName() {
    var m = state.match, f = state.input || readForm();
    var who = (f.name || f.hanja || '지율').replace(/[^\w가-힣]+/g, '');
    var tierKo = m && m.ok ? m.tier.hanja : '당선';
    return '지율_당선기원부적_' + tierKo + '_' + who;
  }
  /* 1회 한정 발급(출력) — 다운로드 직전 확인 모달 → 실행 직후 잠금 */
  function openDownloadConfirm() {
    J.openModal(
      '<h3>1회 한정 발급(출력) 확인</h3>' +
      '<div class="modal-price">1회 한정 발급</div>' +
      '<p>배정된 王의 기운과 개인 각인이 들어간 <b>1080×1920 고해상도 PNG</b>입니다. 이 파일은 <b>딱 1회만 출력·저장(다운로드)</b>할 수 있습니다.</p>' +
      '<div class="warn-box"><b>한 번만 출력·저장할 수 있으니, 프린터 연결 또는 저장 위치를 꼭 확인한 뒤 진행해 주세요.</b> 발급(다운로드)이 완료되면 버튼이 잠기며 재발급·재다운로드는 불가합니다.</div>' +
      '<p class="hint" style="font-size:12px;color:var(--muted)">전통 기원 관례상 발급일로부터 1년간 마음을 다잡는 부적으로 모시며, 출력하여 지갑·안주머니 등 몸에 늘 지니고 다니시길 권합니다. 전통 명리 참고용 · 개인 기원 디지털 아트이며 당선을 보장하거나 예측하지 않습니다.</p>' +
      '<div class="btn-row" style="margin-top:12px">' +
        '<button type="button" class="btn btn-ghost" data-modal-close>취소</button>' +
        '<button type="button" class="btn btn-gold" id="etDlConfirmBtn">확인 — 1회 한정 발급(출력) 진행</button>' +
      '</div>'
    );
    var b = $('etDlConfirmBtn');
    if (b) b.addEventListener('click', doDownload);
  }

  function doDownload() {
    if (!state.unlocked || state.downloaded) return;
    J.closeModal();
    var cv = $('etCanvas');
    if (!cv) return;
    cv.toBlob(function (blob) {
      if (!blob) { J.toast('이미지 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.'); return; }
      downloadBlob(blob, safeName() + '_1080x1920.png');
      lockDownload();
    }, 'image/png');
  }

  function lockDownload() {
    state.downloaded = true;
    state.downloadedAt = new Date().toISOString();
    Store.set(DL_KEY, { downloadedOnce: true, downloadedAt: state.downloadedAt, orderId: state.orderId || '' });
    // 신청 내역(관리자·회원 포털 노출)에도 발급 이력을 남긴다.
    var list = Store.get(Store.keys.talismans, []);
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i] && list[i].type === 'election_talisman') {
        list[i].downloadedOnce = true; list[i].downloadedAt = state.downloadedAt;
        break;
      }
    }
    Store.set(Store.keys.talismans, list);
    syncLockedUI();
    J.toast('1회 한정 발급(출력)이 완료되었습니다. 재발급·재다운로드는 불가합니다.');
  }

  function downloadPng() {
    if (!checkConsent()) return;
    if (!state.unlocked) {
      J.toast('결제·입금 확인 후 봉인이 해제되면 고해상도 PNG를 내려받을 수 있습니다.');
      openBuy(false);
      return;
    }
    if (state.downloaded) {
      J.toast('1회 한정 발급(출력)이 완료되었습니다. 재발급·재다운로드는 불가합니다.');
      syncLockedUI();
      return;
    }
    openDownloadConfirm();
  }

  /* 봉인 해제 연출 */
  function playUnseal(cb) {
    var stage = document.querySelector('.talisman-stage');
    var fx = $('etUnsealFx');
    if (!stage || !fx) { if (cb) cb(); return; }
    fx.hidden = false; fx.classList.remove('is-on');
    void fx.offsetWidth;
    fx.classList.add('is-on');
    stage.classList.add('is-unsealing');
    setTimeout(function () {
      if (cb) cb();
      stage.classList.remove('is-unsealing');
      fx.classList.remove('is-on');
      setTimeout(function () { fx.hidden = true; }, 700);
    }, 1300);
  }

  /* 결제 서버 검증 후에만 해제 (PAY.verified + PAY.verify 가 있을 때만 동작) */
  function unlockWithOrder(orderId) {
    if (!PAY.verified || typeof PAY.verify !== 'function') return Promise.resolve(false);
    return PAY.verify(orderId).then(function (ok) {
      if (ok) {
        state.unlocked = true; state.orderId = orderId;
        playUnseal(function () {
          renderMatch(state.match);
          drawPreview();
          syncLockedUI();
        });
      }
      return !!ok;
    });
  }

  function syncLockedUI() {
    var on = state.unlocked;
    var note = $('etDlNote');
    if (note) note.textContent = !on
      ? '🔒 결제(입금)·상담 확인 후 원장님 확인을 거쳐 봉인이 해제되며, 워터마크 없는 1080×1920 PNG 다운로드가 열립니다.'
      : (state.downloaded
        ? '1회 한정 발급(출력)이 완료되었습니다. 재발급·재다운로드는 불가합니다.'
        : '✅ 결제 확인 완료 — 봉인이 해제되었습니다. 워터마크 없는 1080×1920 고해상도 PNG는 1회 한정으로 발급(출력)됩니다.');
    var pn = $('etPreviewNote');
    if (pn) pn.textContent = on
      ? '✅ 봉인 해제 — 배정된 王의 기운과 개인 각인 원본이 공개되었습니다.'
      : '🔒 결제 전 — 봉인된 王의 부적만 표시됩니다. 결제·입금 확인 후 봉인이 해제되며 배정된 王의 기운과 개인 각인 원본이 공개됩니다.';
    var dlBtn = $('etDlBtn');
    if (dlBtn) {
      var done = on && state.downloaded;
      dlBtn.disabled = !!done;
      dlBtn.setAttribute('aria-disabled', done ? 'true' : 'false');
      dlBtn.textContent = done
        ? '1회 한정 발급(출력)이 완료되었습니다. 재발급·재다운로드는 불가합니다.'
        : '고해상도 PNG 다운로드 (1080×1920)';
      if (done) dlBtn.style.whiteSpace = 'normal';
    }
    var cv = $('etCanvas');
    if (cv) {
      var lbl = (on && state.match && state.match.ok)
        ? ('지율 당선 기원부적 — ' + state.match.tier.hanja + ' (' + state.match.tier.edition + ') 미리보기 (1080×1920)')
        : '지율 당선 기원부적 — 봉인된 王의 부적 (결제·입금 확인 후 봉인 해제)';
      cv.setAttribute('aria-label', lbl);
    }
  }

  /* 검증용: 1080×1920 PNG 합성을 직접 확인할 수 있는 로컬 렌더 API */
  function buildDataURL(preview) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    if (!state.unlocked) drawSealed(ctx);
    else drawTalisman(ctx, state.match ? state.match.key : 'gold', previewOpt(), preview !== false);
    return cv.toDataURL('image/png');
  }

  function loadDownloadLock() {
    var dl = Store.get(DL_KEY, null);
    if (dl && dl.downloadedOnce) { state.downloaded = true; state.downloadedAt = dl.downloadedAt || null; }
  }

  J.ready(function () {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
    loadDownloadLock();
    fillSelects();
    syncCalendarUI();
    document.querySelectorAll('input[name="etCalendar"]').forEach(function (r) { r.addEventListener('change', syncCalendarUI); });
    $('etLeapChk').addEventListener('change', refreshDays);
    ['etYear', 'etMonth', 'etDay'].forEach(function (id) { $(id).addEventListener('change', scheduleRefresh); });
    $('etTimeUnknown').addEventListener('change', function () { $('etTime').disabled = $('etTimeUnknown').checked; scheduleRefresh(); });
    ['etName', 'etHanja', 'etTime', 'etWish'].forEach(function (id) { $(id).addEventListener('input', scheduleRefresh); });
    $('etBuyBtn').addEventListener('click', function () { openBuy(true); });
    $('etDlBtn').addEventListener('click', downloadPng);
    var ckEl = $('etConsentChk');
    if (ckEl) ckEl.addEventListener('change', function () { var cm = $('etMsg'); if (cm && ckEl.checked) { cm.textContent = ''; cm.className = 'form-msg'; } });

    TIER_ORDER.forEach(loadBg);
    refresh();

    // 결제 리턴 확인 (PAY.verified + verify 가 설정된 경우에만 해제)
    var q = J.query();
    if (q.jiyul_election_talisman_paid && q.order_id) unlockWithOrder(q.order_id);

    window.JIYUL_ELECTION_TALISMAN = {
      state: state, refresh: refresh, unlockWithOrder: unlockWithOrder, downloadPng: downloadPng,
      openBuy: function () { openBuy(true); }, buildDataURL: buildDataURL, drawTalisman: drawTalisman,
      drawSealed: drawSealed, _tiers: TIERS, _tierOf: tierOf, _price: PRICE
    };
  });
})();
