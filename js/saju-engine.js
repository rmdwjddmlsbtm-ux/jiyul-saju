/* 2027 신년운세 · 정통 사주팔자 계산 엔진 (순수 자바스크립트, DOM 의존 없음)
 *
 *  - 년주: 입춘(立春) 절입 시각 기준 (예: 1995-01-15 → 甲戌년)
 *  - 월주: 12절(小寒·立春·驚蟄·淸明·立夏·芒種·小暑·立秋·白露·寒露·立冬·大雪) 절입 시각 기준 + 오호둔법
 *  - 일주: 율리우스일(JDN) 기반 60갑자 (기준: 2000-01-01 = 戊午日)
 *  - 시주: 오서둔법 (일간 기준 자시 천간)
 *  - 음력→양력: 한국 음력 데이터(1900~2050, KARI 기준) saju-lunar-data.js
 *  - 절입 시각: saju-jie-data.js (KST, 1899~2100)
 *
 *  테스트에서도 쓰도록 globalThis.SajuEngine 으로 내보냅니다.
 */
(function (global) {
  'use strict';

  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEMS_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCHES_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCH_ANIMAL = ['쥐', '소', '범', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var BRANCH_ANIMAL_HANJA = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'];
  // 오행: 0 木 1 火 2 土 3 金 4 水
  var ELEM_HANJA = ['木', '火', '土', '金', '水'];
  var ELEM_KO = ['목', '화', '토', '금', '수'];
  var ELEM_EN = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  // 지지 본기(本氣) 천간 인덱스
  var BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];
  // 지장간: [본기, 중기, 여기]
  var HIDDEN = [
    [9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4],
    [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]
  ];
  var HIDDEN_ROLE = ['본기', '중기', '여기'];

  var JIE_NAMES_KO = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설'];
  var JIE_NAMES_HANJA = ['小寒', '立春', '驚蟄', '淸明', '立夏', '芒種', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'];
  // 12절 → 월지(月支) 인덱스: 소한→丑(1) … 입춘→寅(2) … 대설→子(0)
  var JIE_BRANCH = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0];

  var TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];

  function mod(n, m) { return ((n % m) + m) % m; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ─────────── 음력 데이터 ─────────── */
  function lunarInfo(year) {
    var L = global.SAJU_LUNAR_DATA;
    if (!L || year < L.startYear || year > L.endYear) return null;
    var row = L.rows[year - L.startYear];
    return {
      y: parseInt(row.slice(0, 4), 10),
      m: parseInt(row.slice(4, 6), 10),
      d: parseInt(row.slice(6, 8), 10),
      leap: parseInt(row.slice(8, 10), 10),
      mask: parseInt(row.slice(10, 13), 16),
      leapBig: parseInt(row.slice(13, 14), 10)
    };
  }
  function lunarMonthDays(info, month, isLeap) {
    if (isLeap) return info.leapBig ? 30 : 29;
    return ((info.mask >> (month - 1)) & 1) ? 30 : 29;
  }

  /* 음력 → 양력. 실패 시 {error: '...'} */
  function lunarToSolar(ly, lm, ld, isLeap) {
    var minY = global.SAJU_LUNAR_DATA.startYear, maxY = global.SAJU_LUNAR_DATA.endYear;
    if (ly < minY || ly > maxY) return { error: 'lunar_range' };
    var info = lunarInfo(ly);
    if (!info) return { error: 'lunar_range' };
    if (lm < 1 || lm > 12) return { error: 'invalid_date' };
    if (isLeap && info.leap !== lm) return { error: 'no_leap_month' };
    var dim = lunarMonthDays(info, lm, isLeap);
    if (ld < 1 || ld > dim) return { error: 'invalid_day' };
    var before = 0;
    for (var m = 1; m < lm; m++) {
      before += lunarMonthDays(info, m, false);
      if (info.leap === m) before += lunarMonthDays(info, m, true); // 윤달은 해당 달 다음에 온다
    }
    if (isLeap) before += lunarMonthDays(info, lm, false);
    var off = before + ld - 1;
    var baseDays = daysFromCivil(info.y, info.m, info.d);
    var d = new Date((baseDays + off) * 86400000);
    var sy = d.getUTCFullYear(), sm = d.getUTCMonth() + 1, sd = d.getUTCDate();
    if (sy > 2050) return { error: 'lunar_range' };
    return { y: sy, m: sm, d: sd };
  }

  /* 양력 → 음력 (표시용) */
  function solarToLunar(y, m, d) {
    var L = global.SAJU_LUNAR_DATA;
    if (!L) return null;
    var dayNum = daysFromCivil(y, m, d);
    var ly = null, lo = L.startYear, hi = L.endYear;
    // 음력 연도 찾기: 1/1 양력일이 dayNum 이하인 가장 큰 해
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      var info = lunarInfo(mid);
      var ny = daysFromCivil(info.y, info.m, info.d);
      if (ny <= dayNum) { ly = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    if (ly === null) return null;
    var inf = lunarInfo(ly);
    var off = dayNum - daysFromCivil(inf.y, inf.m, inf.d);
    // 윤달 포함 월 순회
    var month = 0, isLeap = false, left = off;
    for (var mm = 1; mm <= 12; mm++) {
      var dim = lunarMonthDays(inf, mm, false);
      if (left < dim) { month = mm; isLeap = false; break; }
      left -= dim;
      if (inf.leap === mm) {
        var dl = lunarMonthDays(inf, mm, true);
        if (left < dl) { month = mm; isLeap = true; break; }
        left -= dl;
      }
      month = mm; isLeap = false;
    }
    if (month === 0) return { y: ly, m: 12, d: 31, leap: false, outOfTable: true };
    return { y: ly, m: month, d: left + 1, leap: isLeap, outOfTable: false };
  }

  /* ─────────── 날짜 유틸 ─────────── */
  // 1970-01-01 을 0으로 하는 일련번호 (그레고리력)
  function daysFromCivil(y, m, d) {
    return Math.round(Date.UTC(y, m - 1, d) / 86400000);
  }
  function civilFromDays(n) {
    var dt = new Date(n * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }

  /* ─────────── 12절 절입 시각 테이블 ─────────── */
  function jieString(year, index) {
    var J = global.SAJU_JIE_DATA;
    var i = (year - J.startYear) * 12 + index;
    if (i < 0 || i * 8 + 8 > J.terms.length) return null;
    return J.terms.substr(i * 8, 8);
  }
  function jieParts(year, index) {
    var s = jieString(year, index);
    if (!s) return null;
    return {
      year: year, index: index,
      month: parseInt(s.slice(0, 2), 10), day: parseInt(s.slice(2, 4), 10),
      hour: parseInt(s.slice(4, 6), 10), minute: parseInt(s.slice(6, 8), 10),
      key: parseInt(s, 10)
    };
  }
  // 절입 시각을 "벽시계 KST 값을 UTC 필드에 담은" 의사 타임스탬프(ms)로
  function jiePseudoMs(p) { return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); }

  function findJie(year, month, day, hour, minute) {
    var key = month * 1000000 + day * 10000 + hour * 100 + minute;
    for (var i = 11; i >= 0; i--) {
      var p = jieParts(year, i);
      if (p && p.key <= key) return p;
    }
    var prev = jieParts(year - 1, 11); // 전년 대설
    return prev;
  }
  function nextJieAfter(p) {
    if (p.index < 11) return jieParts(p.year, p.index + 1);
    return jieParts(p.year + 1, 0);
  }
  function prevJieBefore(p) {
    if (p.index > 0) return jieParts(p.year, p.index - 1);
    return jieParts(p.year - 1, 11);
  }

  /* ─────────── 십신 ─────────── */
  function tenGod(dayStem, targetStem) {
    var de = STEM_ELEM[dayStem], te = STEM_ELEM[targetStem];
    var same = (dayStem % 2) === (targetStem % 2);
    var rel = mod(te - de, 5);
    if (rel === 0) return same ? '비견' : '겁재';
    if (rel === 1) return same ? '식신' : '상관';
    if (rel === 2) return same ? '편재' : '정재';
    if (rel === 3) return same ? '편관' : '정관';
    return same ? '편인' : '정인'; // rel === 4
  }

  function pillarObj(cycleIdx) {
    return { stem: cycleIdx % 10, branch: cycleIdx % 12, cycle: cycleIdx, hanja: STEMS[cycleIdx % 10] + BRANCHES[cycleIdx % 12], ko: STEMS_KO[cycleIdx % 10] + BRANCHES_KO[cycleIdx % 12] };
  }
  function yearCycle(sajuYear) { return mod(sajuYear - 4, 60); } // 1984 甲子 = 0

  /* ─────────── 핵심 계산 ─────────── */
  function compute(input) {
    var name = input.name || '';
    var gender = input.gender === 'F' ? 'F' : 'M';
    var calendar = input.calendar === 'lunar' ? 'lunar' : 'solar';
    var iy = parseInt(input.year, 10), im = parseInt(input.month, 10), id = parseInt(input.day, 10);
    if (!iy || !im || !id) return { ok: false, error: 'invalid_date' };

    var solar = { y: iy, m: im, d: id };
    var lunar = null;
    if (calendar === 'lunar') {
      var conv = lunarToSolar(iy, im, id, !!input.leap);
      if (conv.error) return { ok: false, error: conv.error };
      solar = conv;
      lunar = { y: iy, m: im, d: id, leap: !!input.leap };
    } else {
      if (solar.y < 1900 || solar.y > 2100) return { ok: false, error: 'solar_range' };
      // 양력 날짜 유효성
      var chk = civilFromDays(daysFromCivil(solar.y, solar.m, solar.d));
      if (chk.y !== solar.y || chk.m !== solar.m || chk.d !== solar.d) return { ok: false, error: 'invalid_date' };
      var lu = solarToLunar(solar.y, solar.m, solar.d);
      if (lu && !lu.outOfTable) lunar = { y: lu.y, m: lu.m, d: lu.d, leap: lu.leap };
    }
    if (solar.y < 1900 || solar.y > 2100) return { ok: false, error: 'solar_range' };

    var timeKnown = input.timeKnown !== false;
    var hour = timeKnown ? clampInt(input.hour, 0, 23) : 0;
    var minute = timeKnown ? clampInt(input.minute, 0, 59) : 0;
    var tstAdjust = !!input.tstAdjust && timeKnown;

    // 한국 표준시 −30분 보정(동경 127.5° 평균태양시) : 시각을 30분 앞당김
    var dateNum = daysFromCivil(solar.y, solar.m, solar.d);
    var adjHour = hour, adjMinute = minute;
    if (tstAdjust) {
      var tot = hour * 60 + minute - 30;
      if (tot < 0) { tot += 1440; dateNum -= 1; }
      adjHour = Math.floor(tot / 60); adjMinute = tot % 60;
    }
    var effDate = civilFromDays(dateNum); // 보정 후 날짜

    // ── 년주 (입춘 기준) ──
    var lichun = jieParts(effDate.y, 1);
    var yKey = effDate.m * 1000000 + effDate.d * 10000 + adjHour * 100 + adjMinute;
    var sajuYear = (yKey >= lichun.key) ? effDate.y : effDate.y - 1;
    var yCycle = yearCycle(sajuYear);
    var yearP = pillarObj(yCycle);

    // ── 월주 (12절 절입 기준 + 오호둔법) ──
    var jie = findJie(effDate.y, effDate.m, effDate.d, adjHour, adjMinute);
    var monthBranch = JIE_BRANCH[jie.index];
    var yearStem = yCycle % 10;
    var inStem = ((yearStem % 5) * 2 + 2) % 10; // 인월 천간 (오호둔: 甲己丙作首)
    var monthStem = mod(inStem + (monthBranch - 2 + 12) % 12, 10);
    var monthP = { stem: monthStem, branch: monthBranch, hanja: STEMS[monthStem] + BRANCHES[monthBranch], ko: STEMS_KO[monthStem] + BRANCHES_KO[monthBranch], jie: jie };

    // ── 일주 (JDN 기반) ──
    var dayCycle = mod(dateNum + 17, 60); // 1970-01-01 = 辛巳(17)
    if (timeKnown && adjHour === 23) dayCycle = mod(dayCycle + 1, 60); // 자시초(23시)부터 다음 날 일주
    var dayP = pillarObj(dayCycle);

    // ── 시주 (오서둔법) ──
    var hourP = null;
    if (timeKnown) {
      var hBranch = Math.floor((adjHour + 1) / 2) % 12;
      var hStem = mod((dayP.stem % 5) * 2 + hBranch, 10);
      hourP = { stem: hStem, branch: hBranch, hanja: STEMS[hStem] + BRANCHES[hBranch], ko: STEMS_KO[hStem] + BRANCHES_KO[hBranch] };
    }

    // ── 십신 부여 ──
    var dm = dayP.stem; // 일간
    function decorate(p, isDay) {
      var out = {
        stem: p.stem, branch: p.branch,
        stemHanja: STEMS[p.stem], branchHanja: BRANCHES[p.branch],
        stemKo: STEMS_KO[p.stem], branchKo: BRANCHES_KO[p.branch],
        stemElem: STEM_ELEM[p.stem], branchElem: BRANCH_ELEM[p.branch],
        hanja: p.hanja, ko: p.ko,
        tenGodStem: isDay ? '일간' : tenGod(dm, p.stem),
        tenGodBranch: tenGod(dm, BRANCH_MAIN[p.branch]),
        hidden: HIDDEN[p.branch].map(function (s, i) {
          return { stem: s, hanja: STEMS[s], ko: STEMS_KO[s], elem: STEM_ELEM[s], tenGod: tenGod(dm, s), role: HIDDEN_ROLE[i] };
        })
      };
      return out;
    }
    var pillars = {
      year: decorate(yearP, false),
      month: decorate(monthP, false),
      day: decorate(dayP, true),
      hour: hourP ? decorate(hourP, false) : null
    };
    pillars.month.jieName = JIE_NAMES_KO[jie.index];
    pillars.month.jieHanja = JIE_NAMES_HANJA[jie.index];
    pillars.month.jieTime = jieString(jie.year, jie.index);

    // ── 오행 분포 (천간 + 지지) ──
    var counts = [0, 0, 0, 0, 0];
    var letters = [
      { kind: 'stem', pos: 'year', elem: STEM_ELEM[yearP.stem] },
      { kind: 'branch', pos: 'year', elem: BRANCH_ELEM[yearP.branch] },
      { kind: 'stem', pos: 'month', elem: STEM_ELEM[monthStem] },
      { kind: 'branch', pos: 'month', elem: BRANCH_ELEM[monthBranch] },
      { kind: 'stem', pos: 'day', elem: STEM_ELEM[dayP.stem] },
      { kind: 'branch', pos: 'day', elem: BRANCH_ELEM[dayP.branch] }
    ];
    if (hourP) {
      letters.push({ kind: 'stem', pos: 'hour', elem: STEM_ELEM[hourP.stem] });
      letters.push({ kind: 'branch', pos: 'hour', elem: BRANCH_ELEM[hourP.branch] });
    }
    letters.forEach(function (l) { counts[l.elem]++; });
    var totalLetters = letters.length;
    var pct = counts.map(function (c) { return Math.round(c / totalLetters * 100); });

    // ── 십신 집계 (천간 4 + 지지 본기) ──
    var tgCount = {};
    TEN_GODS.forEach(function (t) { tgCount[t] = 0; });
    ['year', 'month', 'hour'].forEach(function (k) {
      if (pillars[k]) tgCount[pillars[k].tenGodStem]++;
    });
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      if (pillars[k]) tgCount[pillars[k].tenGodBranch]++;
    });

    // ── 신강/신약 (간략 판단) ──
    var de = STEM_ELEM[dm];
    var gen = mod(de + 4, 5); // 나를 생하는 오행(인성)
    var support = 0, drain = 0;
    function addWeight(elem, w) { if (elem === de || elem === gen) support += w; else drain += w; }
    addWeight(STEM_ELEM[yearP.stem], 1);
    addWeight(BRANCH_ELEM[yearP.branch], 2);
    addWeight(STEM_ELEM[monthStem], 1);
    addWeight(BRANCH_ELEM[monthBranch], 3); // 월령 가중
    addWeight(STEM_ELEM[dayP.stem], 1);
    addWeight(BRANCH_ELEM[dayP.branch], 2);
    if (hourP) { addWeight(STEM_ELEM[hourP.stem], 1); addWeight(BRANCH_ELEM[hourP.branch], 2); }
    var ratio = support / (support + drain);
    var strength = { ratio: Math.round(ratio * 1000) / 10, support: support, drain: drain };
    if (ratio >= 0.6) strength.label = '신강';
    else if (ratio <= 0.42) strength.label = '신약';
    else strength.label = '중화';

    // ── 보완 오행 (간략 용신 가이드) ──
    // 신강 → 덜어내는 오행(식상·재성·관성) 중 부족한 것 / 신약 → 채워주는 오행(인성·비겁) 중 부족한 것 / 중화 → 가장 적은 오행
    var elemOrder = [0, 1, 2, 3, 4];
    var pick;
    if (strength.label === '신강') {
      var drainElems = [mod(de + 1, 5), mod(de + 2, 5), mod(de + 3, 5)]; // 식상, 재성, 관성
      pick = drainElems.slice().sort(function (a, b) { return counts[a] - counts[b] || elemOrder.indexOf(a) - elemOrder.indexOf(b); })[0];
    } else if (strength.label === '신약') {
      var supElems = [mod(de + 4, 5), de]; // 인성, 비겁
      pick = supElems.slice().sort(function (a, b) { return counts[a] - counts[b] || elemOrder.indexOf(a) - elemOrder.indexOf(b); })[0];
    } else {
      pick = elemOrder.slice().sort(function (a, b) { return counts[a] - counts[b] || a - b; })[0];
    }
    var lucky = LUCKY_ELEM[pick];
    lucky.element = pick;
    lucky.elemHanja = ELEM_HANJA[pick];
    lucky.elemKo = ELEM_KO[pick];

    // ── 대운 ──
    var yangYear = (yearP.stem % 2) === 0; // 甲丙戊庚壬 = 양
    var isMale = gender === 'M';
    var forward = (yangYear && isMale) || (!yangYear && !isMale); // 양남음녀 순행
    // 출생 시각(보정 반영) → 절입 시각과의 차이
    var birthMs;
    if (timeKnown) birthMs = Date.UTC(effDate.y, effDate.m - 1, effDate.d, adjHour, adjMinute);
    else birthMs = Date.UTC(solar.y, solar.m - 1, solar.d, 12, 0); // 시간 모름: 정오 기준(대운수는 ±0.25일 오차)
    var refJie = forward ? nextJieAfter(jie) : jie; // 순행: 다음 절까지 / 역행: 현재 절부터
    var refMs = jiePseudoMs(refJie);
    var diffDays = Math.abs(refMs - birthMs) / 86400000;
    var yearsFloat = diffDays / 3; // 3일 = 1년
    var duYears = Math.floor(yearsFloat + 1e-9);
    var duMonths = Math.round((yearsFloat - duYears) * 12);
    if (duMonths === 12) { duYears += 1; duMonths = 0; }
    // 월주 60갑자 인덱스
    var monthCycle = -1;
    for (var c = 0; c < 60; c++) {
      if (c % 10 === monthStem && c % 12 === monthBranch) { monthCycle = c; break; }
    }
    var daeunList = [];
    for (var k = 0; k < 10; k++) {
      var cyc = mod(monthCycle + (forward ? (k + 1) : -(k + 1)), 60);
      daeunList.push({
        ganji: STEMS[cyc % 10] + BRANCHES[cyc % 12],
        ko: STEMS_KO[cyc % 10] + BRANCHES_KO[cyc % 12],
        stem: cyc % 10, branch: cyc % 12,
        tenGod: tenGod(dm, cyc % 10),
        tenGodBranch: tenGod(dm, BRANCH_MAIN[cyc % 12]),
        startAge: duYears + k * 10,
        endAge: duYears + k * 10 + 9
      });
    }
    // 대운 시작 나이(만 나이 기준)
    var daeun = {
      forward: forward,
      direction: forward ? '순행' : '역행',
      daysDiff: Math.round(diffDays * 100) / 100,
      years: duYears,
      months: duMonths,
      ageText: duYears + '세 ' + duMonths + '개월',
      refJie: { name: JIE_NAMES_KO[refJie.index], hanja: JIE_NAMES_HANJA[refJie.index], year: refJie.year, month: refJie.month, day: refJie.day, hour: refJie.hour, minute: refJie.minute },
      list: daeunList
    };

    // ── 2027 정미년 세운 ──
    var y2027cycle = yearCycle(2027); // 丁未
    var sewoon = {
      year: 2027,
      stem: y2027cycle % 10, branch: y2027cycle % 12,
      ganji: STEMS[y2027cycle % 10] + BRANCHES[y2027cycle % 12],
      ko: STEMS_KO[y2027cycle % 10] + BRANCHES_KO[y2027cycle % 12],
      tenGodStem: tenGod(dm, y2027cycle % 10),
      tenGodBranch: tenGod(dm, BRANCH_MAIN[y2027cycle % 12]),
      /***** 2027년은 丁未년으로 고정 *****/
      lichun: jieString(2027, 1)
    };

    // ── 2027년 1~12월 월운 (절기 월주 기준) ──
    var monthly = [];
    for (var mi = 0; mi < 12; mi++) {
      var startP = jieParts(2027, mi); // 소한(1월) … 대설(12월)
      var endP = (mi < 11) ? jieParts(2027, mi + 1) : jieParts(2028, 0);
      // 이 절이 속한 월주의 간지: 절입 시각 '직후'로 해 그 절의 달을 계산
      var mBranch = JIE_BRANCH[startP.index];
      var mLichun = jieParts(startP.year, 1);
      var mSajuYear = (jKeyOf(startP) >= mLichun.key) ? startP.year : startP.year - 1;
      var mYearCycle = yearCycle(mSajuYear);
      var mInStem = ((mYearCycle % 10) % 5) * 2 + 2;
      var mStem = mod(mInStem + (mBranch - 2 + 12) % 12, 10);
      monthly.push({
        month: mi + 1,
        jie: JIE_NAMES_KO[JIE_BRANCH.indexOf(mBranch)],
        jieHanja: JIE_NAMES_HANJA[JIE_BRANCH.indexOf(mBranch)],
        start: fmtYmd(startP.year, startP.month, startP.day),
        startTime: fmtTime(startP.hour, startP.minute),
        end: fmtYmd(endP.year, endP.month, endP.day),
        endTime: fmtTime(endP.hour, endP.minute),
        stem: mStem, branch: mBranch,
        hanja: STEMS[mStem] + BRANCHES[mBranch],
        ko: STEMS_KO[mStem] + BRANCHES_KO[mBranch],
        tenGodStem: tenGod(dm, mStem),
        tenGodBranch: tenGod(dm, BRANCH_MAIN[mBranch]),
        branchElem: BRANCH_ELEM[mBranch]
      });
    }

    var result = {
      ok: true,
      name: name,
      gender: gender,
      calendar: calendar,
      timeKnown: timeKnown,
      tstAdjust: tstAdjust,
      solar: solar,
      lunar: lunar,
      birthText: buildBirthText(solar, lunar, calendar, timeKnown, hour, minute, tstAdjust),
      dayMaster: {
        stem: dm, hanja: STEMS[dm], ko: STEMS_KO[dm],
        element: de, elemHanja: ELEM_HANJA[de], elemKo: ELEM_KO[de],
        yinYang: dm % 2 === 0 ? '양(陽)' : '음(陰)'
      },
      pillars: pillars,
      jie: { name: JIE_NAMES_KO[jie.index], hanja: JIE_NAMES_HANJA[jie.index], time: jieString(jie.year, jie.index), year: jie.year },
      elements: { counts: counts, pct: pct, total: totalLetters, hanja: ELEM_HANJA, ko: ELEM_KO },
      tenGodCounts: tgCount,
      strength: strength,
      lucky: lucky,
      daeun: daeun,
      sewoon: sewoon,
      monthly: monthly
    };
    return result;
  }

  function jKeyOf(p) { return p.month * 1000000 + p.day * 10000 + p.hour * 100 + p.minute; }
  function clampInt(v, lo, hi) { v = parseInt(v, 10); if (isNaN(v)) v = lo; return Math.max(lo, Math.min(hi, v)); }
  function fmtYmd(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }
  function fmtTime(h, mi) { return pad2(h) + ':' + pad2(mi); }
  function buildBirthText(solar, lunar, calendar, timeKnown, hour, minute, tstAdjust) {
    var s = '양력 ' + solar.y + '년 ' + solar.m + '월 ' + solar.d + '일';
    if (lunar) s += ' (음력 ' + lunar.y + '.' + lunar.m + '.' + lunar.d + (lunar.leap ? ' 윤달' : '') + ')';
    if (timeKnown) s += ' ' + pad2(hour) + ':' + pad2(minute) + (tstAdjust ? ' (표준시 −30분 보정)' : '');
    else s += ' · 시각 모름(3주 6자)';
    return s;
  }

  var LUCKY_ELEM = [
    { hanja: '木', ko: '목', color: '청색·녹색', colorHex: '#2f7d4f', direction: '동쪽', numbers: '3 · 8', foods: '신선한 채소·새싹채소·녹차·견과류' },
    { hanja: '火', ko: '화', color: '붉은색·주황색', colorHex: '#c8452c', direction: '남쪽', numbers: '2 · 7', foods: '커피·홍차·붉은 곡물(팥)·매콤한 음식' },
    { hanja: '土', ko: '토', color: '노란색·갈색', colorHex: '#b8860b', direction: '중앙(남서·북동)', numbers: '5 · 10', foods: '단호박·고구마·기장·곡물밥' },
    { hanja: '金', ko: '금', color: '흰색·금속빛', colorHex: '#8a8f98', direction: '서쪽', numbers: '4 · 9', foods: '배·무·버섯·흰살 생선·겨자' },
    { hanja: '水', ko: '수', color: '검정·짙은 파랑', colorHex: '#1f3a5f', direction: '북쪽', numbers: '1 · 6', foods: '해조류·검은콩·생선·미역국' }
  ];

  global.SajuEngine = {
    STEMS: STEMS, STEMS_KO: STEMS_KO, BRANCHES: BRANCHES, BRANCHES_KO: BRANCHES_KO,
    BRANCH_ANIMAL: BRANCH_ANIMAL, BRANCH_ANIMAL_HANJA: BRANCH_ANIMAL_HANJA,
    ELEM_HANJA: ELEM_HANJA, ELEM_KO: ELEM_KO, ELEM_EN: ELEM_EN,
    STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM, BRANCH_MAIN: BRANCH_MAIN, HIDDEN: HIDDEN, HIDDEN_ROLE: HIDDEN_ROLE,
    JIE_NAMES_KO: JIE_NAMES_KO, JIE_NAMES_HANJA: JIE_NAMES_HANJA, JIE_BRANCH: JIE_BRANCH, TEN_GODS: TEN_GODS,
    tenGod: tenGod, compute: compute, lunarToSolar: lunarToSolar, solarToLunar: solarToLunar,
    daysFromCivil: daysFromCivil, civilFromDays: civilFromDays,
    jieParts: jieParts, jieString: jieString, jiePseudoMs: jiePseudoMs, findJie: findJie,
    nextJieAfter: nextJieAfter, prevJieBefore: prevJieBefore,
    yearCycle: yearCycle, pillarObj: pillarObj
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
