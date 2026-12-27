/* 지율 — election-talisman.html : 당선 기원부적 (當選 祈願符)
 *  · 3등급 자동 배정 (구매자 직접 선택 불가) · 3종 공통 10,000,000원
 *      관운·리더십 참고 지표 JA.scores(r).election  ≥75 → 上品 · 黃金王符 (황금 王)
 *                                                    65~74 → 中品 · 白銀王符 (은빛 王)
 *                                                    ≤64  → 下品 · 漆黑王符 (흑빛 王)
 *  · 만세력(SajuEngine.compute) 으로 이름·생년월일(양/음력)·시각(모름 가능)·기원 문구를 각인해
 *    Canvas 1080×1920 로 합성 → 결제 전: 워터마크 미리보기 / 결제(입금) 확인 후: 워터마크 없는 원본 PNG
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

  /* ── 3등급 (시안 2026-12-27 그대로 이식) ── */
  var TIERS = {
    gold: {
      key: 'gold', min: 75, max: 100,
      hanja: '上品 · 黃金王符', edition: '황금 王 에디션', name: '黃金王 · 황금 王 에디션',
      trait: '관운이 크게 열리는 결',
      desc: '관운·리더십 참고 지표 75점 이상 구간 — 황금빛 王이 은은히 빛나는 上品 · 黃金王符로 자동 배정됩니다.',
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
      key: 'silver', min: 65, max: 74,
      hanja: '中品 · 白銀王符', edition: '은빛 王 에디션', name: '白銀王 · 은빛 王 에디션',
      trait: '차분히 쌓아 빛나는 결',
      desc: '관운·리더십 참고 지표 65~74점 구간 — 백은(白銀) 王이 차분히 비치는 中品 · 白銀王符로 자동 배정됩니다.',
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
      key: 'black', min: 0, max: 64,
      hanja: '下品 · 漆黑王符', edition: '흑빛 王 에디션', name: '漆黑王 · 흑빛 王 에디션',
      trait: '절제의 기운 — 묵직하게 지키고 다지는 결',
      desc: '관운·리더십 참고 지표 64점 이하 구간 — 흑요석빛 王이 은은한 윤곽으로 빛나는 下品 · 漆黑王符로 자동 배정됩니다.',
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

  var state = { unlocked: false, orderId: null, match: null, input: null };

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
    // 부제
    ctx.font = '400 29px ' + SERIF;
    ctx.save();
    ctx.fillStyle = T.textSoft; ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 10;
    drawSpaced(ctx, '당선 기원부적 · ' + T.edition, 540, 482 + 17, 29 * 0.20);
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
      { t: '전통 명리 참고용 · 개인 기원 디지털 아트', y: 1428, size: 22, font: SERIF, c: T.textSoft, sp: 0.10, alpha: 1 },
      { t: '당선을 보장하거나 예측하지 않습니다', y: 1456, size: 18, font: SERIF, c: T.muted, sp: 0.04, alpha: 1 },
      { t: '청약철회 제한 사전 고지 · 다운로드(열람) 개시 후', y: 1479, size: 17, font: SANS, c: T.muted, sp: 0.04, alpha: 0.95 },
      { t: '지율 知律 · JIYUL · jiyul.dangttuk.kr', y: 1501, size: 15, font: SANS, c: T.muted, sp: 0.14, alpha: 0.85 }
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
    drawTalisman(ctx, state.match ? state.match.key : 'gold', previewOpt(), !state.unlocked);
  }
  function drawThumbs() {
    TIER_ORDER.forEach(function (k) {
      var cv = $('etThumb' + k.charAt(0).toUpperCase() + k.slice(1)); if (!cv || !bgReady(k)) return;
      var ctx = cv.getContext('2d');
      drawTalisman(ctx, k, { name: '○○○', birthYear: '○○○○', wish: DEFAULT_WISH, sample: true }, false);
    });
  }

  function renderMatch(m) {
    var box = $('etResult'); if (!box) return;
    if (!m || !m.ok) {
      box.innerHTML = '<p class="form-msg is-err">생년월일을 확인해 주세요. (양력 1900~2100 · 음력 1900~2050)</p>';
      return;
    }
    var T = m.tier;
    box.innerHTML =
      '<div class="et-res-top"><span class="et-auto">자동 배정</span><span class="et-score">관운·리더십 참고 지표 <b>' + m.score + '</b>점</span></div>' +
      '<div class="et-res-tier et-t-' + T.key + '"><span class="et-hanja notranslate">' + J.esc(T.hanja) + '</span><span class="et-edition">' + J.esc(T.edition) + '</span></div>' +
      '<p class="et-trait"><b>기운의 결</b> — ' + J.esc(T.trait) + '</p>' +
      '<p class="et-desc">' + J.esc(T.desc) + '</p>' +
      '<p class="et-res-note">※ 관운·리더십 참고 지표는 전통 명리 규칙으로 계산한 0~100 참고 값이며, 당선 여부를 예측하거나 보장하지 않습니다. 등급은 구매자가 직접 고를 수 없습니다.</p>';
  }

  var refreshTimer = null;
  function refresh() {
    var form = readForm();
    var m = computeMatch(form);
    state.input = form;
    if (m.ok) state.match = m;
    renderMatch(m);
    drawPreview();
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
      typeLabel: '당선 기원부적 — ' + m.tier.hanja + ' (' + m.tier.edition + ')',
      tier: m.key, electionScore: m.score, price: PRICE,
      status: '결제 대기 · 원장님 확인 후 안내', createdAt: new Date().toISOString()
    };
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
    var T = m.tier, f = state.input || readForm();
    var who = (f.hanja || f.name || '성명 미입력');
    J.openPaymentModal({
      title: '지율 당선 기원부적 — ' + T.hanja + ' (' + T.edition + ')',
      price: PRICE,
      desc: '당선 기원부적 · 자동 배정 등급 ' + T.hanja + ' (' + T.edition + ') · 관운·리더십 참고 지표 ' + m.score + '점 · 각인: ' + who + ' · 生年 ' + m.result.solar.y + '. 결제(입금)·상담 확인 후 워터마크 없는 1080×1920 고해상도 PNG 파일을 원장님 확인을 거쳐 발송·개방합니다.',
      unlinked: '1,000만 원 당선 기원부적은 온라인 카드결제 연결을 준비 중입니다(당뚝마을 KICC 가맹점 상태 확인 중 · 온라인 카드결제는 아직 확정되지 않았습니다). 원장님 확인 후 계좌이체·무통장 입금(농협 777-02-319666 조영덕) 및 파일 발송 절차를 안내드립니다. 문의: 054-443-6655 · 카카오톡 채널 https://pf.kakao.com/_ZubkX',
      honest: '결제 전에는 워터마크가 있는 미리보기만 표시되며, 입금·결제 확인 후 원장님 확인을 거쳐 워터마크 없는 원본 PNG가 열립니다. (가짜 결제 성공 처리 없음 — 서버 승인 확인 전에는 자동으로 열리지 않습니다)',
      claimType: 'election_talisman',
      claimLabel: '당선 기원부적 10,000,000원 · ' + T.hanja,
      legal: '전통 명리 참고용 · 개인 기원 디지털 아트 / 당선을 보장하거나 예측하지 않습니다 / 청약철회 제한 사전 고지(다운로드·열람 개시 후)'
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
    var tierKo = m && m.ok ? (m.key === 'gold' ? '황금王' : m.key === 'silver' ? '은빛王' : '흑빛王') : '당선';
    return '지율_당선기원부적_' + tierKo + '_' + who;
  }
  function downloadPng() {
    if (!checkConsent()) return;
    if (!state.unlocked) {
      J.toast('결제(입금) 확인 후 원장님 확인을 거쳐 잠금이 해제됩니다.');
      openBuy(false);
      return;
    }
    var cv = $('etCanvas');
    cv.toBlob(function (blob) { if (blob) downloadBlob(blob, safeName() + '_1080x1920.png'); }, 'image/png');
  }

  /* 결제 서버 검증 후에만 해제 (PAY.verified + PAY.verify 가 있을 때만 동작) */
  function unlockWithOrder(orderId) {
    if (!PAY.verified || typeof PAY.verify !== 'function') return Promise.resolve(false);
    return PAY.verify(orderId).then(function (ok) {
      if (ok) { state.unlocked = true; state.orderId = orderId; drawPreview(); updateDownloadUI(); }
      return !!ok;
    });
  }
  function updateDownloadUI() {
    var on = state.unlocked;
    var note = $('etDlNote');
    if (note) note.textContent = on
      ? '✅ 결제 확인 완료 — 워터마크 없는 1080×1920 고해상도 PNG를 다운로드할 수 있습니다.'
      : '🔒 결제(입금)·상담 확인 후 원장님 확인을 거쳐 워터마크 없는 1080×1920 PNG 다운로드가 열립니다.';
  }

  /* 검증용: 1080×1920 PNG 합성을 직접 확인할 수 있는 로컬 렌더 API */
  function buildDataURL(preview) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    drawTalisman(ctx, state.match ? state.match.key : 'gold', previewOpt(), preview !== false);
    return cv.toDataURL('image/png');
  }

  J.ready(function () {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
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
    updateDownloadUI();

    // 결제 리턴 확인 (PAY.verified + verify 가 설정된 경우에만 해제)
    var q = J.query();
    if (q.jiyul_election_talisman_paid && q.order_id) unlockWithOrder(q.order_id);

    window.JIYUL_ELECTION_TALISMAN = {
      state: state, refresh: refresh, unlockWithOrder: unlockWithOrder, downloadPng: downloadPng,
      openBuy: function () { openBuy(true); }, buildDataURL: buildDataURL, drawTalisman: drawTalisman,
      _tiers: TIERS, _tierOf: tierOf, _price: PRICE
    };
  });
})();
