/* 지율 (知律 · JIYUL) — 명리 분석·리포트 생성
 *  · 만세력 계산(SajuEngine) + 해설 데이터(JIYUL_CONTENT, SAJU_CONTENT.Y2027)로
 *    분야별 리포트 · 선거관운 심층 · 대통령 특별관 · 주요 전환점 · 오늘의 일진 · 자동 참고 답변을 만듭니다.
 *  · 모든 문구는 문화·상담 참고용이며 의학·투자·법률·선거 결과 판단의 근거가 아닙니다.
 */
(function (global) {
  'use strict';

  var E = global.SajuEngine;
  var C = global.JIYUL_CONTENT;
  var SC = global.SAJU_CONTENT || {};
  var JY = global.JIYUL || null;
  var JA = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ── KST 현재 시각 ── */
  JA.kstNow = function () {
    var now = new Date(Date.now() + 9 * 3600 * 1000);
    return {
      y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate(),
      hh: now.getUTCHours(), mm: now.getUTCMinutes(), wd: now.getUTCDay()
    };
  };
  JA.dateLabel = function (y, m, d) {
    var wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return y + '년 ' + m + '월 ' + d + '일 (' + wd + ')';
  };

  /* ── 세운(연도별 간지·십신) ── */
  JA.yearFortune = function (dm, year) {
    var cyc = E.yearCycle(year), s = cyc % 10, b = cyc % 12;
    return { year: year, hanja: E.STEMS[s] + E.BRANCHES[b], ko: E.STEMS_KO[s] + E.BRANCHES_KO[b], stem: s, branch: b, tgStem: E.tenGod(dm, s), tgBranch: E.tenGod(dm, E.BRANCH_MAIN[b]) };
  };

  /* ── 파생 정보 ── */
  JA.derive = function (r) {
    var dm = r.dayMaster.stem, dmChar = E.STEMS[dm];
    var birthYear = r.solar.y;
    var now = JA.kstNow();
    function findDaeun(year) {
      var age = year - birthYear, l = r.daeun.list;
      for (var i = 0; i < l.length; i++) if (age >= l[i].startAge && age <= l[i].endAge) return l[i];
      return l.length ? l[l.length - 1] : null;
    }
    var counts = r.elements.counts, maxE = 0, minE = 0;
    counts.forEach(function (c, i) { if (c > counts[maxE]) maxE = i; if (c < counts[minE]) minE = i; });
    var mb = r.pillars.month.branch; // 0子 1丑 2寅 …
    var season = (mb >= 2 && mb <= 4) ? '봄(목)' : (mb >= 5 && mb <= 7) ? '여름(화)' : (mb >= 8 && mb <= 10) ? '가을(금)' : '겨울(수)';
    return {
      dm: dm, dmChar: dmChar, dmKo: E.STEMS_KO[dm], dmElem: E.STEM_ELEM[dm], dmInfo: C.DM[dmChar],
      birthYear: birthYear, ageNow: now.y - birthYear, age2027: 2027 - birthYear,
      nowDaeun: findDaeun(now.y), daeun2027: findDaeun(2027),
      tgPresent: E.TEN_GODS.filter(function (g) { return r.tenGodCounts[g] > 0; }),
      maxE: maxE, minE: minE, counts: counts, season: season
    };
  };

  /* ── 분야별 참고 점수 (0~100, 절대적 예측 아님) ── */
  JA.scores = function (r) {
    var tgc = r.tenGodCounts;
    function w(list) { return list.reduce(function (a, g) { return a + (tgc[g] || 0); }, 0); }
    var jae = w(['편재', '정재']), sik = w(['식신', '상관']), gwan = w(['편관', '정관']), in_ = w(['정인', '편인']), bi = w(['비견', '겁재']);
    var st = r.strength.label;
    var adj = st === '신강' ? 4 : st === '신약' ? -4 : 2;
    var counts = r.elements.counts, maxC = Math.max.apply(null, counts), minC = Math.min.apply(null, counts);
    var dmChar = r.dayMaster ? E.STEMS[r.dayMaster.stem] : E.STEMS[r.pillars.day.stem];
    var isMale = r.gender === 'M';
    var s = {};
    s.business = clamp(44 + jae * 7 + sik * 5 + gwan * 3 + bi + adj, 30, 97);
    s.career = clamp(43 + gwan * 8 + in_ * 6 + sik * 3 + adj + (st === '중화' ? 4 : 0), 30, 97);
    s.health = clamp(74 - (maxC - minC) * 6 + (st === '중화' ? 8 : 0), 32, 96);
    s.wealth = clamp(42 + jae * 8 + sik * 4 + adj - (bi >= 3 ? 4 : 0), 30, 97);
    s.love = clamp(44 + (isMale ? jae : gwan) * 7 + sik * 4 + counts[1] * 2 + adj, 30, 97);
    var y2027 = SC.Y2027 && SC.Y2027[dmChar];
    s.newyear = y2027 ? clamp(y2027.scores.total * 18 + adj, 35, 96) : clamp(60 + adj, 35, 95);
    s.election = clamp(40 + gwan * 8 + in_ * 6 + bi * 2 + jae * 2 + adj, 30, 97);
    s.presidential = clamp(38 + gwan * 8 + in_ * 7 + bi * 3 + jae * 2 + sik * 2 + adj, 30, 97);
    s.general = Math.round((s.business + s.career + s.health + s.wealth + s.love) / 5);
    return s;
  };

  JA.oneLiner = function (r) {
    var d = JA.derive(r);
    return d.dmInfo.title + ' · ' + r.strength.label + ' — ' + d.dmInfo.kw + '. ' + C.STRENGTH[r.strength.label].short;
  };

  JA.scoreLabels = {
    general: '총운', business: '사업·창업운', career: '출신·승진·시험·관운', health: '건강운',
    wealth: '재물운', love: '애정·궁합운', newyear: '2027 신년운세', election: '선거·관운·리더십', presidential: '대통령·국가리더십',
    exam: '합격운·시험운', job: '취업·이직·승진운', money: '재물·투자·금전운', marriage: '연애·결혼·인연운',
    study: '학업·진로·적성운', move: '이사·부동산·매매운', contract: '계약·소송·구설·대인운', family: '자녀·가족·해외/여행운'
  };

  /* ── 귀인·살 (만세력 계산) ── */
  var MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];   // 일간별 문창귀인 지지
  var HAKTANG = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];    // 일간별 학당귀인 지지
  var HONGYEOM = [6, 8, 2, 7, 4, 4, 10, 9, 0, 8];   // 일간별 홍염살 지지
  var CHEONEUL = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5]]; // 일간별 천을귀인
  function yeokmaOf(b) { return [8, 0, 4].indexOf(b) >= 0 ? 2 : [2, 6, 10].indexOf(b) >= 0 ? 8 : [5, 9, 1].indexOf(b) >= 0 ? 11 : 5; }
  function dohwaOf(b) { return [8, 0, 4].indexOf(b) >= 0 ? 9 : [2, 6, 10].indexOf(b) >= 0 ? 3 : [5, 9, 1].indexOf(b) >= 0 ? 6 : 0; }
  JA.stars = function (r) {
    var dm = r.dayMaster.stem;
    var branches = ['year', 'month', 'day', 'hour'].filter(function (k) { return r.pillars[k]; }).map(function (k) { return r.pillars[k].branch; });
    var yb = r.pillars.year.branch, db = r.pillars.day.branch;
    var res = {
      munchang: branches.indexOf(MUNCHANG[dm]) >= 0,
      haktang: branches.indexOf(HAKTANG[dm]) >= 0,
      hongyeom: branches.indexOf(HONGYEOM[dm]) >= 0,
      cheoneul: branches.indexOf(CHEONEUL[dm][0]) >= 0 || branches.indexOf(CHEONEUL[dm][1]) >= 0,
      yeokma: branches.indexOf(yeokmaOf(yb)) >= 0 || branches.indexOf(yeokmaOf(db)) >= 0,
      dohwa: branches.indexOf(dohwaOf(yb)) >= 0 || branches.indexOf(dohwaOf(db)) >= 0
    };
    res.names = [];
    if (res.munchang) res.names.push('문창귀인');
    if (res.haktang) res.names.push('학당귀인');
    if (res.cheoneul) res.names.push('천을귀인');
    if (res.hongyeom) res.names.push('홍염살');
    if (res.dohwa) res.names.push('도화살');
    if (res.yeokma) res.names.push('역마살');
    return res;
  };

  JA.topicScore = function (r, cat) {
    var T = C.TOPICS[cat]; if (!T) return 60;
    var tgc = r.tenGodCounts, good = 0, bad = 0, st = JA.stars(r);
    T.goodRules.forEach(function (g) { good += (tgc[g] || 0); });
    T.badRules.forEach(function (g) { bad += (tgc[g] || 0); });
    var adj = r.strength.label === '중화' ? 4 : r.strength.label === '신강' ? 2 : -2;
    var bonus = st.names.length * 3;
    if (cat === 'move' || cat === 'family') bonus += st.yeokma ? 6 : 0;
    if (cat === 'marriage') bonus += st.dohwa ? 5 : 0;
    if (cat === 'exam' || cat === 'study') bonus += (st.munchang ? 5 : 0) + (st.haktang ? 4 : 0) + (st.cheoneul ? 3 : 0);
    if (cat === 'contract') bonus += st.cheoneul ? 5 : 0;
    return clamp(46 + good * 6 - bad * 3 + bonus + adj, 30, 96);
  };

  /* 확장 주제 8종 리포트 */
  JA.buildTopicReport = function (r, cat) {
    var T = C.TOPICS[cat];
    if (!T) return [];
    var d = JA.derive(r), D = d.dmInfo, S = C.STRENGTH[r.strength.label], tgc = r.tenGodCounts, st = JA.stars(r);
    var out = [];
    function sec(title, html) { out.push({ title: title, html: html }); }
    function p(t) { return '<p>' + esc(t) + '</p>'; }
    var dtext = { exam: D.career, job: D.career, money: D.wealth, marriage: D.love, study: D.core, move: D.wealth, contract: D.caution, family: D.love }[cat];
    var goodCnt = 0, badCnt = 0;
    T.goodRules.forEach(function (g) { goodCnt += (tgc[g] || 0); });
    T.badRules.forEach(function (g) { badCnt += (tgc[g] || 0); });
    var starNames = st.names.length ? st.names.join(', ') : '두드러진 귀인·살 없음(평범한 흐름)';
    var dayB = r.pillars.day.branch, yearB = r.pillars.year.branch;
    var chungMonths = [], hyeongMonths = [];
    r.monthly.forEach(function (m) {
      if ((m.branch + 6) % 12 === dayB || (m.branch + 6) % 12 === yearB) chungMonths.push(m.month + '월(' + m.hanja + ')');
      if (inPairs(m.branch, dayB, BRANCH_HYEONG) || inPairs(m.branch, yearB, BRANCH_HYEONG)) hyeongMonths.push(m.month + '월(' + m.hanja + ')');
    });
    var mGood = [], mBad = [];
    r.monthly.forEach(function (m) {
      if (T.goodRules.indexOf(m.tenGodStem) >= 0) mGood.push(m.month + '월(' + m.hanja + ' · ' + m.tenGodStem + ')');
      if (T.badRules.indexOf(m.tenGodStem) >= 0) mBad.push(m.month + '월(' + m.hanja + ' · ' + m.tenGodStem + ')');
    });
    /* 1. 계산 근거 */
    var starsHtml = '<div class="kv"><b>일간</b><span>' + D.title + ' · ' + r.strength.label + ' (' + r.strength.ratio + '%)</span></div>' +
      '<div class="kv"><b>관련 십신</b><span>' + T.goodRules.map(function (g) { return g + ' ' + (tgc[g] || 0); }).join(' · ') + ' (+), ' +
      T.badRules.map(function (g) { return g + ' ' + (tgc[g] || 0); }).join(' · ') + ' (−)</span></div>' +
      '<div class="kv"><b>귀인·살</b><span>' + esc(starNames) + '</span></div>' +
      '<div class="kv"><b>오행 분포</b><span>' + E.ELEM_HANJA.map(function (h, i) { return h + ' ' + r.elements.counts[i]; }).join(' · ') + ' — 가장 두터운 ' + C.ELEM[d.maxE].ko + ', 가장 적은 ' + C.ELEM[d.minE].ko + '</span></div>' +
      '<div class="kv"><b>대운</b><span>' + r.daeun.direction + ' · ' + r.daeun.ageText + ' 시작' + (d.daeun2027 ? ' · 2027년 현재 대운 ' + d.daeun2027.ganji + '(' + d.daeun2027.tenGod + ')' : '') + '</span></div>' +
      '<div class="kv"><b>2027 세운</b><span class="notranslate">' + r.sewoon.ganji + '</span> (' + r.sewoon.tenGodStem + ' · ' + r.sewoon.tenGodBranch + ')</span></div>' +
      '<div class="kv"><b>일지·년지</b><span class="notranslate">' + r.pillars.day.branchHanja + ' / ' + r.pillars.year.branchHanja + '</span></div>';
    sec('1. 만세력 계산 근거 — 오행·십신·귀인·합충', starsHtml);
    /* 2. 해석 */
    sec('2. ' + T.title + ' 해석', p(T.approach) + p(dtext) + p(S.short) + p('참고 점수: ' + JA.topicScore(r, cat) + '점 — 점수는 명리 규칙에 따른 참고 지표이며 미래를 예측·보증하지 않습니다.'));
    /* 3. 2027 좋은 달·주의 달 */
    sec('3. 2027년 좋은 달 · 주의 달', '<p>이 주제에 힘이 실리는 달: <b>' + esc(mGood.join(', ') || '차분히 준비하는 해') + '</b></p>' +
      '<p>한 번 더 살펴보면 좋은 달: <b>' + esc(mBad.join(', ') || '없음') + '</b></p>' +
      (chungMonths.length ? '<p>일지·년지와 충(沖)하는 달: <b>' + esc(chungMonths.join(', ')) + '</b> — 계약·이동·중요 결정을 한 번 더 점검하기 좋은 달입니다.</p>' : '') +
      (hyeongMonths.length ? '<p>일지·년지와 형(刑)하는 달: <b>' + esc(hyeongMonths.join(', ')) + '</b> — 일정·대화에서 마찰이 생기지 않게 여유를 두세요.</p>' : '') +
      monthlyTable(r, cat === 'exam' || cat === 'job' ? 'career' : cat === 'money' ? 'wealth' : cat === 'marriage' ? 'love' : 'general'));
    /* 4. 실천 조언 */
    sec('4. 실천 조언', '<ol>' + T.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') +
      '<li>보완 오행 ' + esc(r.lucky.elemHanja + '(' + r.lucky.elemKo + ')') + ' — ' + esc(r.lucky.color) + ', ' + esc(r.lucky.direction) + ' 방향, 숫자 ' + esc(r.lucky.numbers) + ', 음식 ' + esc(r.lucky.foods) + '</li></ol>');
    if (cat === 'marriage') {
      sec('5. 궁합 안내', '<p>상대 사주와 함께 보는 육십갑자 궁합은 <a href="https://culture.dangttuk.kr/compatibility.html" target="_blank" rel="noopener">글로벌 인연 궁합보기(compatibility)</a>에서 이어 볼 수 있으며, 두 사람의 사주를 깊이 다루는 풀이는 1:1 VIP 영상·대면 면담(기본 200만 원~)에서 상담합니다.</p>');
    }
    sec((cat === 'marriage' ? '6' : '5') + '. 법적·윤리적 고지', '<p>' + esc('본 서비스(지율)는 전통 명리학·만세력을 기반으로 한 문화·상담 참고 콘텐츠입니다. 의학적 진단·처방, 금융·투자 자문, 법률 판단, 선거 당락 보증을 제공하지 않으며 결과는 참고용으로만 활용해 주세요.') + '</p>');
    return out;
  };

  JA.scoreBars = function (r, keys) {
    var s = JA.scores(r);
    var html = '<div class="score-grid">';
    keys.forEach(function (k) {
      var v = s[k];
      html += '<div class="score-item"><small>' + esc(JA.scoreLabels[k]) + '</small><strong>' + v + '점</strong>' +
        '<div class="sbar"><i style="width:' + v + '%"></i></div></div>';
    });
    return html + '</div><p class="hint" style="font-size:11.5px;color:var(--muted)">※ 점수는 명리 규칙에 따른 참고 지표(0~100)로 미래를 예측·보증하지 않습니다.</p>';
  };

  /* ── 공통 조각 ── */
  function tgSummaryList(r, names) {
    var tgc = r.tenGodCounts, out = [];
    names.forEach(function (g) {
      if (tgc[g] > 0) out.push('<li><b>' + g + ' ' + tgc[g] + '개</b> — ' + esc(C.TG[g].one) + '</li>');
    });
    if (!out.length) out.push('<li>두드러진 별이 적어 균형형으로 봅니다.</li>');
    return '<ul>' + out.join('') + '</ul>';
  }
  function strongElemBlock(r) {
    var d = JA.derive(r);
    var mx = C.ELEM[d.maxE], mn = C.ELEM[d.minE];
    return '<p><b>' + mx.hanja + '(' + mx.ko + ') ' + d.counts[d.maxE] + '개</b>로 가장 두텁고, <b>' + mn.hanja + '(' + mn.ko + ') ' + d.counts[d.minE] + '개</b>로 가장 적습니다. ' + esc(mx.strong) + '</p>' +
      '<p>' + esc(mn.weak) + '</p>';
  }
  function luckyBlock(r) {
    var l = r.lucky;
    return '<div class="kv"><b>보완 오행</b><span>' + esc(l.elemHanja + '(' + l.elemKo + ')') + ' — ' + esc(l.color) + ', ' + esc(l.direction) + ' 방향, 숫자 ' + esc(l.numbers) + '</span></div>' +
      '<div class="kv"><b>음식</b><span>' + esc(l.foods) + '</span></div>' +
      '<div class="kv"><b>생활</b><span>색·방위·숫자를 의식적으로 곁에 두고, 위 음식을 식탁에 자주 올려 보세요.</span></div>';
  }
  function daeunHTML(r, highlightYear) {
    var d = JA.derive(r);
    var nowD = highlightYear ? (highlightYear === 2027 ? d.daeun2027 : d.nowDaeun) : d.nowDaeun;
    var list = r.daeun.list.map(function (x) {
      var now = nowD && x.ganji === nowD.ganji && x.startAge === nowD.startAge;
      return '<div class="daeun-chip' + (now ? ' is-now' : '') + '"><b>' + x.ganji + '</b><small>' + x.startAge + '~' + x.endAge + '세 · ' + x.tenGod + '</small></div>';
    }).join('');
    return '<div class="daeun-flow">' + list + '</div>' +
      '<p style="font-size:13px;color:var(--ink-2)">대운은 ' + r.daeun.direction + '이며 ' + r.daeun.ageText + '에 시작합니다. ' +
      (nowD ? '지금(기준 ' + (highlightYear || d.nowYear || '2026') + '년)은 <b>' + nowD.ganji + '(' + nowD.tenGod + ')</b> 대운 구간입니다.' : '') + '</p>';
  }
  function daeunText(r, highlightYear) {
    var d = JA.derive(r);
    var nowD = highlightYear === 2027 ? d.daeun2027 : d.nowDaeun;
    if (!nowD) return '';
    return '현재 대운은 ' + nowD.ganji + '(' + nowD.tenGod + '·' + nowD.tenGodBranch + ')이며 ' + nowD.startAge + '~' + nowD.endAge + '세 구간입니다.';
  }
  function y2027Block(r) {
    var dmChar = E.STEMS[r.dayMaster.stem];
    var Y = SC.Y2027 && SC.Y2027[dmChar];
    if (!Y) return '';
    return '<p>' + esc(Y.general) + '</p>';
  }
  function monthlyTable(r, focus) {
    var s = JA.scores(r);
    var rows = r.monthly.map(function (m) {
      var flag = '';
      if (focus === 'business' && ['정관', '정재', '식신', '편재'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-ok">추진</span>';
      else if (focus === 'business' && ['편관', '겁재', '상관'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-warn">점검</span>';
      else if (focus === 'career' && ['정관', '정인', '식신'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-ok">기회</span>';
      else if (focus === 'career' && ['편관', '상관', '겁재'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-warn">주의</span>';
      else if (focus === 'health' && ['편관', '상관', '겁재'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-warn">휴식</span>';
      else if (focus === 'wealth' && ['정재', '편재', '식신'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-ok">재물</span>';
      else if (focus === 'wealth' && ['겁재', '편관', '상관'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-warn">지출주의</span>';
      else if (focus === 'love' && ['정관', '정재', '정인', '식신'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-ok">인연</span>';
      else if (focus === 'love' && ['상관', '겁재', '편관'].indexOf(m.tenGodStem) >= 0) flag = '<span class="badge badge-warn">말조심</span>';
      return '<tr><td class="num">' + m.month + '월 (' + m.jie + ')</td><td class="notranslate"><b>' + m.hanja + '</b></td><td>' + m.tenGodStem + ' · ' + m.tenGodBranch + '</td><td class="num">' + m.start + '~' + m.end + '</td><td>' + flag + '</td></tr>';
    }).join('');
    return '<div class="table-wrap"><table class="tbl"><thead><tr><th>월</th><th>월주</th><th>십신(천간·지지)</th><th>절입 구간</th><th>흐름</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function goodBadMonths(r, focus) {
    var good = { business: ['정재', '편재', '식신', '정관'], career: ['정관', '정인', '식신'], health: ['정인', '식신'], wealth: ['정재', '편재', '식신'], love: ['정관', '정재', '정인', '식신'], general: ['정관', '정재', '정인', '식신'], newyear: ['정관', '정재', '정인', '식신'] }[focus] || [];
    var bad = ['겁재', '편관', '상관'];
    var g = [], b = [];
    r.monthly.forEach(function (m) {
      if (good.indexOf(m.tenGodStem) >= 0) g.push(m.month + '월(' + m.hanja + ')');
      if (bad.indexOf(m.tenGodStem) >= 0) b.push(m.month + '월(' + m.hanja + ')');
    });
    return { good: g, bad: b };
  }

  /* ═════════ 2027 정미년 돈 방향 · 재물 흐름 가이드 (신년운세 전용 참고 콘텐츠) ═════════ */
  var ELEM_SEASON = ['봄(2~4월)', '여름(5~7월)', '환절기(계절 끝 무렵)', '가을(8~10월)', '겨울(11~1월)'];
  var DIR_NOTE = {
    0: '동쪽은 성장·시작의 기운입니다. 새 고객·새 판로·새 계약처럼 일을 처음 여는 자리에 참고하세요.',
    1: '남쪽은 활기·표현·홍보의 기운입니다. 눈에 띄는 홍보물·발표·전시·판매대처럼 사람의 시선을 끄는 자리에 참고하세요.',
    2: '중앙(남서·북동)은 안정·신뢰·축적의 기운입니다. 매장·사무실의 중심 자리와 꾸준히 쌓는 장부·저축에 참고하세요.',
    3: '서쪽은 결실·정리·계약의 기운입니다. 계약·정산·자격·연금처럼 마무리해 남기는 일에 참고하세요.',
    4: '북쪽은 지혜·이동·유통의 기운입니다. 이동·유통·온라인·상담처럼 정보가 오가는 일에 참고하세요.'
  };
  var MONEY_LEGAL = '※ 이 가이드는 금융·투자 자문, 원금·수익 보장이 아니며 전통 명리학 기반 참고 정보입니다. 큰 금액의 계약·투자는 반드시 본인 판단과 전문가 상담을 거치세요.';

  JA.moneyGuide = function (r) {
    var de = r.dayMaster.element;            // 0목 1화 2토 3금 4수
    var wealthElem = (de + 2) % 5;            // 내가 극하는 오행 = 재성(財星)
    var W = C.ELEM[wealthElem];
    var L = r.lucky;
    var tgc = r.tenGodCounts || {};
    var jeong = tgc['정재'] || 0, pyeon = tgc['편재'] || 0;
    var jae = jeong + pyeon;
    var sik = (tgc['식신'] || 0) + (tgc['상관'] || 0);
    var bi = (tgc['비견'] || 0) + (tgc['겁재'] || 0);
    var gb = goodBadMonths(r, 'wealth');
    var elemMonths = r.monthly.filter(function (m) { return m.branchElem === wealthElem; }).map(function (m) { return m.month + '월(' + m.hanja + ')'; });
    var ss = r.sewoon ? r.sewoon.tenGodStem : '';
    var ssIra = ['식신', '상관', '편관', '정관', '정인', '편인', '비견'].indexOf(ss) >= 0 ? '이라' : '라';
    var sewoonNote = ['정재', '편재', '식신'].indexOf(ss) >= 0
      ? '2027 정미년 세운 천간이 ' + ss + ssIra + ' 재물을 만드는 흐름이 한 해 내내 받쳐 줍니다.'
      : (['겁재', '상관', '편관'].indexOf(ss) >= 0
        ? '2027 정미년 세운 천간이 ' + ss + ssIra + ' 지출·경쟁·변동의 기운이 함께 옵니다. 수입을 지키는 데 더 신경 쓰세요.'
        : '2027 정미년 세운 천간이 ' + ss + ssIra + ' 재물은 급하게 늘리기보다 기반을 다지는 흐름입니다.');

    var dirText = '재성(財星)은 내가 극하는 오행으로, 일간 ' + r.dayMaster.hanja + '(' + r.dayMaster.ko + '·' + r.dayMaster.elemKo + ') 기준 ' + W.hanja + '(' + W.ko + ')입니다. 재물이 모이는 방향은 ' + W.direction + '입니다. ' + DIR_NOTE[wealthElem];
    var luckyText = '보완 오행 ' + L.elemHanja + '(' + L.elemKo + ') — ' + L.direction + ' 방향, ' + L.color + ', 숫자 ' + L.numbers + '. 지갑·장부·업무 자리에 상징적으로 두면 마음을 다잡는 데 도움이 됩니다.';

    var seasonText = '재물의 계절은 ' + W.ko + ' 기운의 ' + ELEM_SEASON[wealthElem] + '입니다. 2027년 월운(24절기 절입 기준)에서 돈이 들어오기 좋은 달은 ' +
      (gb.good.length ? gb.good.join(', ') : '뚜렷하게 두드러지는 달이 없어 준비·정리의 달로 보세요') + '입니다.' +
      (elemMonths.length ? ' 그중 재성 오행(' + W.hanja + ')이 드는 달은 ' + elemMonths.join(', ') + '입니다.' : '') + ' ' + sewoonNote;

    var cautionText = '2027년 월운에서 지출·투자에 조심할 달은 ' +
      (gb.bad.length ? gb.bad.join(', ') : '없음') + '입니다. 이 달에는 큰 지출·보증·충동 투자·동업 분쟁을 경계하고, 계약은 하루 묵혀 다시 읽어 보세요.' +
      (bi >= 2 ? ' 원국에 비겁(비견·겁재)이 ' + bi + '개로 지출·경쟁의 힘이 있어 더 신경 쓰면 좋습니다.' : '');

    var styleLabel, styleText;
    if (jae === 0) {
      styleLabel = '식상·관성형 — 실력·자격·직장으로 쌓는 방식';
      styleText = '원국에 재성이 겉으로 드러나지 않았습니다. 이럴 때는 돈을 직접 좇기보다 식상 ' + sik + '개(실력·표현·기술)와 인성·관성(자격·직장·신뢰)을 쌓아 수입이 따라오게 만드는 방식이 잘 맞습니다.';
    } else if (pyeon > jeong) {
      styleLabel = '편재형 — 사업·유통·영업';
      styleText = '편재 ' + pyeon + '개(정재 ' + jeong + '개)로 편재가 더 두텁습니다. 사업·유통·영업·중개·콘텐츠 판매처럼 기회를 잡아 회전하는 방식이 잘 맞습니다. 큰 한 건보다 작은 거래를 자주 성사시키는 쪽이 유리합니다.';
    } else if (jeong > pyeon) {
      styleLabel = '정재형 — 안정·근로·임대';
      styleText = '정재 ' + jeong + '개(편재 ' + pyeon + '개)로 정재가 더 두텁습니다. 급여·전문직·자격·강의·임대처럼 한 번 세운 구조에서 반복 수입이 나오는 안정형 방식이 잘 맞습니다.';
    } else {
      styleLabel = '정재·편재 균형형 — 고정 수입 + 기회 수입';
      styleText = '정재와 편재가 함께 있어(각 ' + jeong + '개) 한 손엔 고정 수입, 다른 손엔 기회 수입을 두는 복수 수입원 구조가 잘 맞습니다.';
    }
    if (r.strength.label === '신강') styleText += ' 일간이 강한 편이라 재성을 감당할 힘이 있어 수입 구조를 넓히는 쪽이 유리합니다.';
    else if (r.strength.label === '신약') styleText += ' 일간이 약한 편이라 무리한 확장·큰 빚·보증은 피하고, 체력이 받쳐 주는 범위에서 수입을 늘리세요.';
    else styleText += ' 일간과 재성이 균형을 이뤄 안정적으로 키우기 좋습니다.';
    if (bi >= 2) styleText += ' 비겁이 ' + bi + '개라 동업·보증·대여는 반드시 서면으로 범위와 기간을 정하세요.';

    var tips = [
      '수입이 들어오면 먼저 10~20%를 자동이체·적립식으로 떼어 두세요. 먼저 떼는 저축이 가장 확실한 재물 처방입니다.',
      '돈이 들어오기 좋은 달(' + (gb.good.slice(0, 4).join(', ') || '—') + ')에 계약·정산·영업·지원서 접수를 몰아 두세요.',
      '지출·투자 조심할 달(' + (gb.bad.slice(0, 4).join(', ') || '—') + ')에는 큰 지출·보증·충동 투자를 미루고 하루 묵혀 결정하세요.',
      '보증·동업·대여는 서면으로 범위와 기간을 정하고, 변동성 큰 투자는 여유자금의 일부로만 한정하세요.',
      '보완 오행 ' + L.elemKo + '의 색(' + L.color + ')·방위(' + L.direction + ')·숫자(' + L.numbers + ')를 지갑·장부에 상징적으로 두면 마음을 다잡는 데 도움이 됩니다.'
    ];

    return {
      wealthElem: wealthElem, wealthHanja: W.hanja, wealthKo: W.ko, wealthDir: W.direction,
      dirText: dirText, luckyDir: L.direction, luckyElemKo: L.elemKo, luckyText: luckyText,
      seasonText: seasonText, cautionText: cautionText,
      goodMonths: gb.good, badMonths: gb.bad,
      styleLabel: styleLabel, styleText: styleText, tips: tips, legal: MONEY_LEGAL
    };
  };

  /* 무료 미리보기 박스 (2027 신년운세 결과 화면 — 결제 전 표시) */
  JA.moneyGuidePreviewHTML = function (r) {
    var g = JA.moneyGuide(r);
    var good = g.goodMonths.length ? g.goodMonths.join(', ') : '—';
    var bad = g.badMonths.length ? g.badMonths.join(', ') : '—';
    return '<h4>💰 2027 정미년 돈 방향 · 재물 흐름 미리보기</h4>' +
      '<div class="kv"><b>재물이 모이는 방향</b><span><b class="notranslate">' + esc(g.wealthHanja + '(' + g.wealthKo + ') → ' + g.wealthDir) + '</b> <small style="color:var(--muted)">· 보완 방향 ' + esc(g.luckyDir) + '(' + esc(g.luckyElemKo) + ')</small></span></div>' +
      '<div class="kv"><b>돈이 들어오기 좋은 달</b><span>' + esc(good) + '</span></div>' +
      '<div class="kv"><b>지출·투자 조심할 달</b><span>' + esc(bad) + '</span></div>' +
      '<div class="kv"><b>나에게 맞는 돈 버는 방식</b><span>' + esc(g.styleLabel) + '</span></div>' +
      '<p class="hint" style="margin:8px 0 0;font-size:12.5px">→ 방향 해석·계절·월별 시기·현실 재무 팁 전체는 아래 상세 리포트의 「💰 2027 정미년 돈 방향 · 재물 흐름 가이드」(5,000원)에서 이어집니다.</p>' +
      '<p class="mp-legal">' + esc(g.legal) + '</p>';
  };

  /* 상세 리포트 섹션 — 💰 2027 정미년 돈 방향 · 재물 흐름 가이드 */
  JA.moneyGuideSectionHTML = function (r) {
    var g = JA.moneyGuide(r);
    return '<div class="money-guide-card">' +
      '<div class="kv"><b>① 재물이 모이는 방향</b><span>' + esc(g.dirText) + '</span></div>' +
      '<div class="kv"><b>② 돈이 좋은 시기</b><span>' + esc(g.seasonText) + '</span></div>' +
      '<div class="kv"><b>③ 조심할 달</b><span>' + esc(g.cautionText) + '</span></div>' +
      '<div class="kv"><b>④ 돈 버는 방식</b><span><b>' + esc(g.styleLabel) + '</b> — ' + esc(g.styleText) + '</span></div>' +
      '<div class="kv"><b>⑤ 현실 재무 팁</b><span><ul style="margin:0;padding-left:18px">' + g.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></span></div>' +
      '<div class="kv"><b>보완 오행 방향</b><span>' + esc(g.luckyText) + '</span></div>' +
      '</div>' +
      '<p class="money-guide-legal">' + esc(g.legal) + '</p>';
  };

  /* ═════════ 일반 분야별 정밀 리포트 ═════════ */
  JA.buildReport = function (r, category) {
    category = category || 'general';
    if (C.TOPICS && C.TOPICS[category]) return JA.buildTopicReport(r, category);
    var d = JA.derive(r), D = d.dmInfo, S = C.STRENGTH[r.strength.label], tgc = r.tenGodCounts;
    var out = [];
    function sec(title, html) { out.push({ title: title, html: html }); }
    function p(t) { return '<p>' + esc(t) + '</p>'; }

    if (category === 'general') {
      sec('1. 일간 본질과 타고난 기질', p(D.core) + p(D.deep) + p('주의점: ' + D.caution) + p(S.general) + p(S.tip));
      sec('2. 계절과 오행 균형', p('태어난 달은 ' + d.season + '의 계절로, 월지 ' + r.pillars.month.branchHanja + '가 사주의 기후를 정합니다.') + strongElemBlock(r));
      sec('3. 십신이 말하는 나의 무기', tgSummaryList(r, ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인']) + p('가장 힘 있는 별을 중심으로 일의 방향을 잡아 보세요.'));
      sec('4. 보완 오행 처방', luckyBlock(r));
      sec('5. 대운(大運)의 큰 흐름', daeunHTML(r, 2027) + p(daeunText(r, 2027)));
      sec('6. 2027 정미년 세운', p('2027 정미년(丁未) — 세운 천간은 ' + r.sewoon.tenGodStem + ', 지지 본기는 ' + r.sewoon.tenGodBranch + '입니다.') + y2027Block(r));
      sec('7. 2027년 월별 흐름', monthlyTable(r, 'general'));
      sec('8. 실천 조언', '<ol><li>보완 오행(' + r.lucky.elemKo + ')의 색·방위·음식을 생활에 가까이 두세요.</li><li>현재 대운의 십신(' + (d.daeun2027 ? d.daeun2027.tenGod : '-') + ')이 가리키는 일에 시간을 집중하세요.</li><li>큰 결정은 2027년 월별 흐름표에서 “주의” 달을 피해 검토하세요.</li></ol>');
    }

    if (category === 'business') {
      sec('1. 창업가 기질 — 일간 본질', p(D.business) + p(D.deep) + p(S.business));
      sec('2. 재성 구조 — 돈이 되는 사업', tgSummaryList(r, ['편재', '정재', '식신', '상관']) + p('재성(편재·정재)은 돈과 자원, 식상(식신·상관)은 재성을 만들어 내는 아이디어와 실행입니다. 두 별이 함께 있을 때 매출의 씨앗이 됩니다.'));
      sec('3. 관성·비겁 — 조직·계약·동업', tgSummaryList(r, ['정관', '편관', '비견', '겁재']) + p('관성은 자격·계약·기관, 비겁은 동료·경쟁자입니다. 이 구조를 보면 동업과 혼자 시작하는 것 중 무엇이 맞는지 가늠할 수 있습니다.') + p(D.caution));
      sec('4. 사업 타이밍 — 대운·세운', daeunHTML(r, 2027) + p(daeunText(r, 2027) + ' 2027 정미년 세운은 ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '로, 사업의 밑그림을 다지는 데 의미 있는 해입니다.') + y2027Block(r));
      sec('5. 2027 월별 사업 달력', (function () {
        var gb = goodBadMonths(r, 'business');
        return '<p>추진하기 좋은 달: <b>' + (gb.good.join(', ') || '차분히 준비') + '</b> / 점검할 달: <b>' + (gb.bad.join(', ') || '없음') + '</b></p>' + monthlyTable(r, 'business');
      })());
      sec('6. 주의할 점과 실천', '<ul><li>' + esc(D.caution) + '</li><li>보완 오행 ' + esc(r.lucky.elemKo) + ' — ' + esc(r.lucky.color) + ', ' + esc(r.lucky.direction) + ' 방향을 사무실·영업에 활용해 보세요.</li><li>계약·정산은 서류로 남기고, 큰 지출은 하루 묵혀 결정하세요.</li></ul>');
    }

    if (category === 'career') {
      sec('1. 출신·직장운의 바탕', p(D.career) + p(D.deep) + p(S.career));
      sec('2. 관성 — 승진·시험·자격·조직', tgSummaryList(r, ['정관', '편관']) + p('관성은 직책·시험·자격의 별입니다. 정관은 안정된 직장과 공식 자리, 편관은 도전과 권한을 뜻합니다.'));
      sec('3. 인성 — 학문·후원·자격', tgSummaryList(r, ['정인', '편인']) + p('인성은 배움·자격·윗사람의 후원입니다. 시험·승인·서류 일에 힘을 실어 줍니다.'));
      sec('4. 식상 — 평가·발표·성과', tgSummaryList(r, ['식신', '상관']) + p('식상은 내 실력을 밖으로 드러내는 별입니다. 발표·보고·포트폴리오에서 차이를 만듭니다.'));
      sec('5. 2027 시험·승진 타이밍', daeunHTML(r, 2027) + p(daeunText(r, 2027) + ' 2027 세운은 ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '입니다.') + (function () { var gb = goodBadMonths(r, 'career'); return '<p>기회의 달: <b>' + (gb.good.join(', ') || '준비의 달') + '</b> / 주의할 달: <b>' + (gb.bad.join(', ') || '없음') + '</b></p>'; })() + monthlyTable(r, 'career'));
      sec('6. 주의점', '<ul><li>' + esc(D.caution) + '</li><li>윗사람과의 언쟁은 이득이 없습니다. 한 박자 눌러 말하세요.</li><li>공식 일정·서류 마감을 달력에 미리 박아 두세요.</li></ul>');
    }

    if (category === 'health') {
      sec('1. 타고난 체질', p(D.health) + p(S.health));
      sec('2. 오행 편중이 부르는 약한 부위', strongElemBlock(r) + '<div class="kv"><b>가장 두터운 오행</b><span>' + C.ELEM[d.maxE].hanja + '(' + C.ELEM[d.maxE].ko + ') — ' + esc(C.ELEM[d.maxE].organ) + '</span></div><div class="kv"><b>가장 적은 오행</b><span>' + C.ELEM[d.minE].hanja + '(' + C.ELEM[d.minE].ko + ') — ' + esc(C.ELEM[d.minE].organ) + '</span></div>');
      sec('3. 2027 건강 흐름', p('2027 정미년 세운은 ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '입니다. ' + (['편관', '상관', '겁재'].indexOf(r.sewoon.tenGodStem) >= 0 ? '무리한 일정과 과로를 경계하고, 정기 점검을 미리 달력에 넣어 두세요.' : '큰 변동보다 생활 리듬을 다지기 좋은 흐름입니다.')) + (function () { var gb = goodBadMonths(r, 'health'); return '<p>특히 쉬어 가면 좋은 달: <b>' + (gb.bad.join(', ') || '없음') + '</b></p>'; })());
      sec('4. 생활 처방', luckyBlock(r) + '<p>규칙적인 수면과 가벼운 걷기(하루 30분), 물 자주 마시기를 기본으로 하세요.</p>');
      sec('5. 꼭 기억할 점', '<p>이 건강운 풀이는 전통 명리학에 기반한 문화·참고 콘텐츠이며 의학적 진단·처방이 아닙니다. 몸에 이상이 느껴지면 반드시 의료기관에서 진료를 받으세요.</p><div class="safety-box safety-box--medical"><b class="sb-title">🩺 의료법 안전 고지</b><p>본 서비스(임신기도·건강운·명리 상담 등)는 전통 문화·마음 위안 참고 콘텐츠이며, 의학적 진단·치료·난임 진료 또는 임신·건강을 보장·대체하지 않습니다. 건강 이상이나 난임은 반드시 전문 의료기관과 상담하세요.</p></div>');
    }

    if (category === 'wealth') {
      sec('1. 재물 그릇', p(D.wealth) + p(S.wealth));
      sec('2. 재성 구조 — 버는 힘', tgSummaryList(r, ['편재', '정재', '식신', '상관']) + p('재성은 재물, 식상은 재물을 만드는 재능과 활동입니다. 이 별들의 강약이 수입의 성격을 말해 줍니다.'));
      sec('3. 재물의 색 — 대운·세운', daeunHTML(r, 2027) + p(daeunText(r, 2027) + ' 2027 정미년 세운은 ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '로, ' + (['정재', '편재', '식신'].indexOf(r.sewoon.tenGodStem) >= 0 ? '수입을 정리하고 늘리기 좋은 흐름입니다.' : '지출을 다스리고 기반을 다지는 흐름입니다.')) + (function () { var gb = goodBadMonths(r, 'wealth'); return '<p>재물에 유리한 달: <b>' + (gb.good.join(', ') || '-') + '</b> / 지출주의 달: <b>' + (gb.bad.join(', ') || '없음') + '</b></p>'; })());
      sec('4. 재물을 지키는 법', '<ul><li>수입의 일정 비율을 자동이체·적립식으로 먼저 떼어 두세요.</li><li>보증·동업 투자·충동 지출을 경계하세요.</li><li>보완 오행 ' + esc(r.lucky.elemKo) + '의 색·방위·숫자(' + esc(r.lucky.numbers) + ')를 지갑·장부에 상징적으로 두면 마음을 다잡는 데 도움이 됩니다.</li><li>이 풀이는 재무·투자 자문이 아니며 투자 판단의 근거가 될 수 없습니다.</li></ul>');
    }

    if (category === 'love') {
      sec('1. 애정 성향', p(D.love) + p(D.deep));
      sec('2. 배우자·인연의 별', tgSummaryList(r, r.gender === 'M' ? ['정재', '편재'] : ['정관', '편관']) + p(r.gender === 'M' ? '남성 사주에서는 재성(정재·편재)이 배우자·연인의 인연을 상징합니다.' : '여성 사주에서는 관성(정관·편관)이 배우자·연인의 인연을 상징합니다.') + p(S.love));
      sec('3. 2027 인연 흐름', p('2027 정미년 세운은 ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '입니다. ' + (['정관', '정재', '정인', '식신'].indexOf(r.sewoon.tenGodStem) >= 0 ? '인연을 만나고 관계를 깊게 하기에 좋은 흐름입니다.' : '감정의 기복과 말실수를 다스리며 서로의 속도를 맞추는 것이 좋습니다.')) + (function () { var gb = goodBadMonths(r, 'love'); return '<p>인연의 달: <b>' + (gb.good.join(', ') || '-') + '</b> / 말조심할 달: <b>' + (gb.bad.join(', ') || '없음') + '</b></p>'; })() + monthlyTable(r, 'love'));
      sec('4. 궁합을 키우는 포인트', '<ul><li>보완 오행 ' + esc(r.lucky.elemKo) + '(' + esc(r.lucky.color) + ')을 상대와 함께하는 자리에 두면 기분이 편해집니다.</li><li>서운함은 쌓지 말고 그날그날 부드럽게 표현하세요.</li><li>상대 사주와 함께 보는 궁합 풀이는 1:1 VIP 면담에서 다룰 수 있습니다.</li></ul>');
    }

    if (category === 'newyear') {
      var Y = SC.Y2027 && SC.Y2027[d.dmChar];
      sec('1. 2027 정미년(丁未年) 총평', p(Y ? Y.summary : '') + p(Y ? Y.general : '') + p('2027년 세운 십신은 ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '입니다.'));
      sec('2. 💰 2027 정미년 돈 방향 · 재물 흐름 가이드', JA.moneyGuideSectionHTML(r));
      if (Y) {
        sec('3. 분야별 2027 운세', '<div class="kv"><b>재물운</b><span>' + esc(Y.wealth) + '</span></div><div class="kv"><b>직업·사업운</b><span>' + esc(Y.career) + '</span></div><div class="kv"><b>건강운</b><span>' + esc(Y.health) + '</span></div><div class="kv"><b>인연·가족운</b><span>' + esc(Y.love) + '</span></div>');
        sec('4. 2027 분야별 참고 점수', JA.scoreBars(r, ['newyear', 'wealth', 'career', 'health', 'love']));
      }
      sec('5. 현재 대운의 흐름', daeunHTML(r, 2027) + p(daeunText(r, 2027)));
      sec('6. 2027년 월별 흐름', monthlyTable(r, 'newyear'));
      sec('7. 2027년을 보내는 지혜', '<ul><li>보완 오행 ' + esc(r.lucky.elemKo) + ' — ' + esc(r.lucky.color) + ', ' + esc(r.lucky.direction) + ', 숫자 ' + esc(r.lucky.numbers) + '</li><li>세운의 십신(' + r.sewoon.tenGodStem + ')이 가리키는 일에 한 가지 목표를 집중하세요.</li><li>큰 결정은 월별 흐름표의 “주의” 달을 피해 점검하세요.</li><li>이 풀이는 문화·재미 참고 콘텐츠이며 의학·재무·법적 판단의 근거가 될 수 없습니다.</li></ul>');
    }

    return out;
  };

  /* ═════════ 선거 · 관운 · 리더십 심층 (99,000원) ═════════ */
  JA.electionPreview = function (r) {
    var tgc = r.tenGodCounts;
    var gwan = (tgc['정관'] || 0) + (tgc['편관'] || 0);
    var in_ = (tgc['정인'] || 0) + (tgc['편인'] || 0);
    var bi = (tgc['비견'] || 0) + (tgc['겁재'] || 0);
    var d = JA.derive(r);
    var gText = gwan >= 2 ? '관성이 뚜렷해 책임·직책이 따라오는 구조입니다.' : gwan === 1 ? '관성이 한 자리 있어 공식적인 기회에 힘이 실립니다.' : '관성이 겉으로 드러나지 않아 인성·식상으로 명분을 세우는 방식이 잘 맞습니다.';
    var iText = in_ >= 1 ? '인성 ' + in_ + '개 — 후원·배움·명분의 힘이 있습니다.' : '인성이 드러나지 않아 스스로 명분을 쌓아야 합니다.';
    var bText = bi >= 2 ? '비겁 ' + bi + '개 — 동료·지지 기반이 두터운 편입니다.' : '비겁이 적어 지지층 결속에 더 신경 쓰면 좋습니다.';
    return '<p><b>관성(정관·편관) ' + gwan + '개</b> · ' + gText + '</p>' +
      '<p><b>인성(정인·편인) ' + in_ + '개</b> · ' + iText + '</p>' +
      '<p><b>' + bText + '</b></p>' +
      '<p><b>신강·신약</b> ' + r.strength.label + ' — ' + esc(C.STRENGTH[r.strength.label].election) + '</p>' +
      '<p><b>대운 흐름</b> ' + (d.daeun2027 ? d.daeun2027.ganji + '(' + d.daeun2027.tenGod + ') · ' + d.daeun2027.startAge + '~' + d.daeun2027.endAge + '세' : '-') + '</p>';
  };

  JA.buildElectionReport = function (r) {
    var d = JA.derive(r), D = d.dmInfo, S = C.STRENGTH[r.strength.label], tgc = r.tenGodCounts;
    var out = [];
    function sec(title, html) { out.push({ title: title, html: html }); }
    function p(t) { return '<p>' + esc(t) + '</p>'; }
    var gwan = (tgc['정관'] || 0) + (tgc['편관'] || 0), in_ = (tgc['정인'] || 0) + (tgc['편인'] || 0), bi = (tgc['비견'] || 0) + (tgc['겁재'] || 0), jae = (tgc['편재'] || 0) + (tgc['정재'] || 0), sik = (tgc['식신'] || 0) + (tgc['상관'] || 0);

    sec('1. 관운(官運)의 그릇 — 관성 구조', tgSummaryList(r, ['정관', '편관']) +
      p('관성은 자리와 책임의 별입니다. 정관은 질서와 명분, 편관은 결단과 권한을 뜻합니다. ' +
        (gwan >= 2 ? '이 사주는 관성이 ' + gwan + '개로 뚜렷해 조직·공직의 자리에서 책임을 지는 관운이 두터운 편입니다.' :
         gwan === 1 ? '관성이 1개 있어 공식적인 자격과 절차를 통해 자리를 얻는 방식이 잘 맞습니다.' :
         '관성이 겉으로 드러나지 않아, 인성(명분·후원)과 식상(표현·설득)으로 지지를 만들어 내는 방식이 잘 맞습니다.') +
        (gwan === 0 ? ' 편관이 없으니 강한 밀어붙이기보다 신뢰의 축적이 관운의 열쇠입니다.' : '')) +
      p(S.election));

    sec('2. 인덕(人德)과 지지 기반 — 비겁·인성', tgSummaryList(r, ['비견', '겁재', '정인', '편인']) +
      p('인덕은 사람이 따르는 힘입니다. 비겁 ' + bi + '개, 인성 ' + in_ + '개로 보면 ' +
        (bi >= 2 ? '동료·지지층이 함께 움직이는 결속형입니다.' : bi === 1 ? '소수의 신뢰하는 사람을 중심으로 움직이는 편입니다.' : '혼자 서기보다 후원과 참모의 도움이 필요합니다.') + ' ' +
        (in_ >= 1 ? '인성이 받쳐 주어 후원·명분의 힘이 있습니다.' : '인성이 드러나지 않아 명분을 직접 쌓아야 합니다.')) +
      p(D.election));

    sec('3. 리더십 성향', p(D.election) + p(D.deep) + '<div class="kv"><b>추진 방식</b><span>' + esc(S.election) + '</span></div><div class="kv"><b>주의점</b><span>' + esc(D.caution) + '</span></div>');

    sec('4. 대중 설득력 — 식상·재성', tgSummaryList(r, ['식신', '상관', '편재', '정재']) +
      p('식상 ' + sik + '개, 재성 ' + jae + '개입니다. ' +
        (sik >= 2 ? '표현과 설득의 힘이 좋아 말과 글로 여론을 움직이는 데 유리합니다. 다만 말이 앞서면 역풍이 되니 한 박자 눌러 말하세요.' :
         sik === 1 ? '표현력이 있어 대중과의 접점을 만들 수 있으니, 준비된 메시지를 반복해서 전하세요.' :
         '말보다 실천과 표정·태도로 신뢰를 보여 주는 방식이 잘 맞습니다.') + ' ' +
        (jae >= 2 ? '재성이 받쳐 주어 민생·실용의 언어가 통합니다.' : '재성이 적어 민생의 구체적인 언어를 더 준비하면 좋습니다.')));

    var years = [2026, 2027, 2028, 2029, 2030];
    var rows = years.map(function (y) {
      var f = JA.yearFortune(d.dm, y);
      return '<tr' + (y === 2027 ? ' class="is-now"' : '') + '><td class="num">' + y + '</td><td class="notranslate"><b>' + f.hanja + '</b></td><td>' + f.tgStem + ' · ' + f.tgBranch + '</td><td>' + (['정관', '정재', '정인', '식신'].indexOf(f.tgStem) >= 0 ? '<span class="badge badge-ok">관운 양호</span>' : ['편관', '상관', '겁재'].indexOf(f.tgStem) >= 0 ? '<span class="badge badge-warn">신중·점검</span>' : '<span class="badge">차분히</span>') + '</td></tr>';
    }).join('');
    sec('5. 시기 흐름 — 대운·세운(2026~2030)', daeunHTML(r, 2027) + p(daeunText(r, 2027)) +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>연도</th><th>간지</th><th>십신(천간·지지)</th><th>관운 흐름</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p style="font-size:12.5px;color:var(--muted)">※ 위 표는 명리 규칙에 따른 참고 지표이며 당선·낙선을 예측하지 않습니다.</p>');

    var cautionMonths = r.monthly.filter(function (m) { return ['편관', '상관', '겁재'].indexOf(m.tenGodStem) >= 0; }).map(function (m) { return m.month + '월(' + m.hanja + ' · ' + m.tenGodStem + ')'; });
    var goodMonths = r.monthly.filter(function (m) { return ['정관', '정인', '식신', '정재'].indexOf(m.tenGodStem) >= 0; }).map(function (m) { return m.month + '월(' + m.hanja + ' · ' + m.tenGodStem + ')'; });
    sec('6. 2027년 전략적 주의 시기', '<p>차분히 점검하면 좋은 달: <b>' + esc(goodMonths.join(', ') || '-') + '</b></p><p>말과 일정을 한 번 더 살펴보면 좋은 달: <b>' + esc(cautionMonths.join(', ') || '-') + '</b></p>' + monthlyTable(r, 'career') +
      p('주의 시기는 “위험 예고”가 아니라 계약·일정·건강·대화를 한 번 더 점검하기 좋은 전환기입니다.'));

    sec('7. 실전 조언 5', '<ol>' +
      '<li>명분을 한 문장으로 정리하세요. 관성이 약하면 명분이, 강하면 겸손이 관운을 완성합니다.</li>' +
      '<li>지지 기반(비겁·인성)을 먼저 챙기세요. 같은 방향의 사람을 오래 곁에 두는 것이 가장 큰 자산입니다.</li>' +
      '<li>보완 오행 ' + esc(r.lucky.elemKo) + ' — ' + esc(r.lucky.color) + ', ' + esc(r.lucky.direction) + ' 방향, 숫자 ' + esc(r.lucky.numbers) + '을 일정과 연설·복장에 참고하세요.</li>' +
      '<li>2027년 주의 달에는 큰 발표·계약 전에 하루 앞당겨 검토하세요.</li>' +
      '<li>당선·낙선을 단정하지 말고, 시기 흐름을 “준비의 달력”으로만 활용하세요.</li></ol>');
    sec('8. 법적·윤리적 고지', '<p>' + esc(C.ELECTION.legal) + '</p>');
    return out;
  };

  /* ═════════ 대통령 · 국가리더십 특별관 (5,000,000원) ═════════ */
  JA.presidentialPreview = function (r, roleKey) {
    var role = C.ROLES[roleKey] || C.ROLES.aspirant;
    var tgc = r.tenGodCounts;
    var gwan = (tgc['정관'] || 0) + (tgc['편관'] || 0), in_ = (tgc['정인'] || 0) + (tgc['편인'] || 0), bi = (tgc['비견'] || 0) + (tgc['겁재'] || 0);
    var d = JA.derive(r);
    return '<p><b>' + role.icon + ' ' + role.name + '</b> — ' + esc(role.stage) + '</p>' +
      '<p>' + esc(role.desc) + '</p>' +
      '<p><b>관성</b> ' + gwan + '개 · <b>인성</b> ' + in_ + '개 · <b>비겁</b> ' + bi + '개 · <b>' + r.strength.label + '</b></p>' +
      '<p><b>현재 대운</b> ' + (d.daeun2027 ? d.daeun2027.ganji + '(' + d.daeun2027.tenGod + ')' : '-') + ' · <b>2027 세운</b> ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '</p>' +
      '<p style="font-size:12px;color:var(--muted)">※ 무료 맛보기입니다. 역할별 심층 풀이(장기 대운·세운·오행 보완·팀 궁합)는 5,000,000원 특별 리포트에서 이어집니다.</p>';
  };

  var BRANCH_HE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var BRANCH_SANHE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var BRANCH_CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  var BRANCH_HYEONG = [[2, 5], [5, 8], [8, 2], [1, 10], [10, 7], [7, 1], [0, 3], [4, 4], [6, 6], [9, 9], [11, 11]];
  function inPairs(a, b, pairs) { for (var i = 0; i < pairs.length; i++) { if ((pairs[i][0] === a && pairs[i][1] === b) || (pairs[i][0] === b && pairs[i][1] === a)) return true; } return false; }
  function inGroup(a, b, groups) { for (var i = 0; i < groups.length; i++) { var g = groups[i]; if (g.indexOf(a) >= 0 && g.indexOf(b) >= 0 && a !== b) return true; } return false; }

  function partnerBlock(r, partnerR) {
    if (!partnerR) return '<p>상대 사주가 입력되지 않아 팀 궁합 장은 생략합니다. 운동원·캠프라면 후보자·출마자의 사주를 함께 넣어 상호 오행 조합을 볼 수 있습니다.</p>';
    var my = JA.derive(r), pt = JA.derive(partnerR);
    var me = my.dmElem, pe = pt.dmElem;
    var rel;
    if (me === pe) rel = { label: '비견(같은 오행)', text: '서로 같은 오행으로 동지적 관계입니다. 뜻이 통하는 대신 역할 분담과 결정권을 분명히 해야 다툼이 줄어듭니다.' };
    else if ((pe + 1) % 5 === me) rel = { label: '상대가 나를 생(生)', text: '상대의 오행이 나를 북돋아 주는 관계입니다. 후보자·출마자가 운동원에게 힘과 방향을 주는 구조로, 신뢰가 쌓이면 오래 갑니다.' };
    else if ((me + 1) % 5 === pe) rel = { label: '내가 상대를 생(生)', text: '내 오행이 상대를 북돋아 주는 관계입니다. 운동원이 후보자를 받쳐 팀이 커지는 구조이나, 내 체력 소모를 살펴야 합니다.' };
    else if ((me + 2) % 5 === pe) rel = { label: '내가 상대를 극(克)', text: '내가 상대를 다스리는 관계입니다. 실무에서 역할이 분명할 때 좋지만, 지나치게 조이지 않도록 말투를 부드럽게 하세요.' };
    else rel = { label: '상대가 나를 극(克)', text: '상대가 나를 다스리는 관계입니다. 긴장감이 생기기 쉬우니 기대를 명확히 맞추고 휴식의 리듬을 지키세요.' };
    var db = r.pillars.day.branch, pb = partnerR.pillars.day.branch;
    var br = inPairs(db, pb, BRANCH_HE) ? '일지 六合 — 일상의 호흡이 잘 맞는 궁합입니다.' :
      inGroup(db, pb, BRANCH_SANHE) ? '일지 三合 — 팀으로 움직일 때 시너지가 좋습니다.' :
      inPairs(db, pb, BRANCH_CHUNG) ? '일지 沖 — 의견 충돌이 생기기 쉬우니 결정 전에 한 번 더 확인하는 절차를 두세요.' :
      inPairs(db, pb, BRANCH_HYEONG) ? '일지 刑 — 세부 일정·역할에서 마찰이 생기기 쉬우니 글로 남겨 두세요.' : '일지 사이에 두드러진 합·충은 없으며, 서로의 속도를 맞추면 무난합니다.';
    return '<div class="kv"><b>상대</b><span>' + esc(pt.dmInfo.title) + ' (' + esc(partnerR.pillars.day.hanja) + '일주)</span></div>' +
      '<div class="kv"><b>오행 관계</b><span>' + esc(rel.label) + ' — ' + esc(rel.text) + '</span></div>' +
      '<div class="kv"><b>일지 궁합</b><span>' + esc(br) + '</span></div>' +
      '<p style="font-size:12px;color:var(--muted)">※ 궁합 풀이는 전통 명리학의 참고 관점이며 관계의 성패를 단정하지 않습니다.</p>';
  }
  JA.partnerBlock = partnerBlock;

  JA.buildPresidentialReport = function (r, roleKey, partnerR) {
    roleKey = roleKey || 'aspirant';
    var role = C.ROLES[roleKey] || C.ROLES.aspirant;
    var d = JA.derive(r), D = d.dmInfo, S = C.STRENGTH[r.strength.label], tgc = r.tenGodCounts;
    var out = [];
    function sec(title, html) { out.push({ title: title, html: html }); }
    function p(t) { return '<p>' + esc(t) + '</p>'; }
    var gwan = (tgc['정관'] || 0) + (tgc['편관'] || 0), in_ = (tgc['정인'] || 0) + (tgc['편인'] || 0), bi = (tgc['비견'] || 0) + (tgc['겁재'] || 0), jae = (tgc['편재'] || 0) + (tgc['정재'] || 0), sik = (tgc['식신'] || 0) + (tgc['상관'] || 0);

    sec('1. 역할 진단 — ' + role.icon + ' ' + role.name + ' (' + role.stage + ')',
      '<div class="kv"><b>역할 초점</b><span>' + esc(role.focus) + '</span></div>' +
      p(role.desc) + p(roleKey === 'activist' ? D.activist : D.presidential) + p(D.deep) + p('핵심 초점: ' + role.sections[0].body));

    sec('2. 대권·국가리더십 관점 — 관성·인성·정재 구조',
      tgSummaryList(r, ['정관', '편관', '정인', '편인', '정재', '편재']) +
      p('관성 ' + gwan + '개는 책임과 자리의 그릇, 인성 ' + in_ + '개는 명분과 후원, 재성 ' + jae + '개는 민생과 실용의 언어입니다. ' +
        (gwan >= 2 && in_ >= 1 ? '관·인이 함께 받쳐 주어 국가적 책임을 맡는 구조가 안정적입니다.' :
         gwan >= 2 ? '관성은 강하나 인성이 약해 명분·후원을 의식적으로 쌓아야 합니다.' :
         gwan === 1 ? '관성이 한 자리 있어 공식 절차와 제도를 통해 신뢰를 얻는 방식이 잘 맞습니다.' :
         '관성이 드러나지 않아 인성·식상·재성으로 명분과 실용을 함께 보여 주는 전략이 필요합니다.') + ' ' +
        (bi >= 2 ? '비겁 ' + bi + '개로 지지층을 결속하는 힘이 있습니다.' : '비겁이 적어 참모·지지 기반을 넓히는 데 힘쓰세요.')) +
      p(S.presidential || S.election));

    // 10년 흐름 2026~2035
    var rows = [];
    for (var y = 2026; y <= 2035; y++) {
      var f = JA.yearFortune(d.dm, y);
      var tag = ['정관', '정재', '정인', '식신'].indexOf(f.tgStem) >= 0 ? '<span class="badge badge-ok">순항·추진</span>' :
        ['편관', '상관', '겁재'].indexOf(f.tgStem) >= 0 ? '<span class="badge badge-warn">점검·비축</span>' : '<span class="badge">차분히</span>';
      rows.push('<tr' + (y === 2027 ? ' class="is-now"' : '') + '><td class="num">' + y + ' (만 ' + (y - d.birthYear) + '세)</td><td class="notranslate"><b>' + f.hanja + '</b></td><td>' + f.tgStem + ' · ' + f.tgBranch + '</td><td>' + tag + '</td></tr>');
    }
    sec('3. 장기 대운·세운 흐름 (2026~2035)',
      daeunHTML(r, 2027) + p(daeunText(r, 2027)) +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>연도</th><th>간지</th><th>십신(천간·지지)</th><th>흐름</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' +
      '<p style="font-size:12.5px;color:var(--muted)">※ 시기 흐름은 명리 규칙에 따른 참고 달력이며 당선·낙선을 예측하지 않습니다.</p>' + monthlyTable(r, roleKey === 'nominee' ? 'career' : 'general'));

    var roleBody = role.sections.map(function (s, i) { return '<h4>' + esc(s.h) + '</h4>' + p(s.body); }).join('');
    sec('4. 역할별 심층 풀이 — ' + role.name, roleBody + (roleKey === 'activist' ? p(D.activist) : (roleKey === 'nominee' ? p(D.election) : p(D.presidential))));

    sec('5. 오행 보완 처방', strongElemBlock(r) + luckyBlock(r) + p('역할을 오래 하려면 체력과 마음의 균형이 먼저입니다. 보완 오행의 색·방위·음식을 생활과 일정에 참고하세요.'));

    sec('6. 함께하는 출마자·후보자와의 오행 궁합', partnerBlock(r, partnerR));

    sec('7. 리스크 관리와 차분한 조언', '<ol>' +
      '<li>명분을 한 문장으로 정리하고, 모든 발언이 그 문장과 어긋나지 않게 점검하세요.</li>' +
      '<li>대운·세운의 “점검·비축” 구간에는 확장보다 내실·건강·신뢰를 챙기세요.</li>' +
      '<li>어려운 결정일수록 하루 묵혀 검토하고, 신뢰하는 조언자에게 먼저 보여 주세요.</li>' +
      '<li>2027년 월별 흐름 중 주의 달에는 큰 발표·계약 전에 일정을 한 번 더 확인하세요.</li>' +
      '<li>자신과 팀의 건강을 정기적으로 점검하세요. 충분한 수면과 걷기는 가장 값진 전략입니다.</li></ol>');

    sec('8. 법적·윤리적 고지', '<p>' + esc(C.ELECTION.legal) + '</p><p>' + esc(C.ELECTION.intro) + '</p>');
    return out;
  };

  /* ═════════ 주요 전환점 미리 알림 ═════════ */
  var SAMSHE_GROUPS = [
    { base: [0, 4, 8], sam: [2, 3, 4] },   // 申子辰 → 寅卯辰
    { base: [2, 6, 10], sam: [5, 6, 7] },  // 寅午戌 → 巳午未
    { base: [5, 9, 1], sam: [8, 9, 10] },  // 巳酉丑 → 申酉戌
    { base: [11, 3, 7], sam: [0, 1, 2] }   // 亥卯未 → 子丑寅
  ];
  var SAM_STAGE = ['들삼재', '눌삼재', '날삼재'];
  var SAM_WORD = {
    '들삼재': '새로운 3년 주기의 시작 — 몸과 마음의 리듬을 살피고, 계획을 차분히 세우기 좋은 전환기입니다.',
    '눌삼재': '가운데 해 — 일정·건강·인간관계를 한 번 더 점검하기 좋은 시기입니다.',
    '날삼재': '마무리 해 — 큰 결정은 하루 묵혀 검토하고, 마음의 여유를 챙기기 좋은 시기입니다.'
  };

  JA.transitions = function (r) {
    var d = JA.derive(r);
    var out = [];
    var yb = r.pillars.year.branch;
    var grp = SAMSHE_GROUPS.filter(function (g) { return g.base.indexOf(yb) >= 0; })[0];
    if (grp) {
      // 이 3년 블록이 속한 연도 찾기 (한 해 안에 3지지가 연속으로 온다)
      for (var y = 2020; y <= 2040; y++) {
        var b0 = E.yearCycle(y) % 12, b1 = E.yearCycle(y + 1) % 12, b2 = E.yearCycle(y + 2) % 12;
        if (b0 === grp.sam[0] && b1 === grp.sam[1] && b2 === grp.sam[2]) {
          for (var k = 0; k < 3; k++) {
            var yy = y + k;
            if (yy < 2026 || yy > 2035) continue;
            out.push({
              type: '삼재', stage: SAM_STAGE[k], year: yy, month: 2, day: 4,
              title: '삼재(' + SAM_STAGE[k] + ') — ' + yy + '년',
              summary: yy + '년 ' + SAM_STAGE[k] + ': ' + SAM_WORD[SAM_STAGE[k]],
              advice: '계약·건강·중요 결정을 한 번 더 점검하기 좋은 전환기로, 평소보다 여유를 두고 일정을 잡아 보세요.',
              kind: 'check'
            });
          }
        }
      }
    }
    // 대운 교체기
    for (var i = 0; i < r.daeun.list.length; i++) {
      var dx = r.daeun.list[i];
      var ty = r.solar.y + dx.startAge;
      if (ty < 2026 || ty > 2035) continue;
      var prev = i > 0 ? r.daeun.list[i - 1].ganji : '(첫 대운)';
      out.push({
        type: '대운', stage: '교체기', year: ty, month: r.solar.m, day: r.solar.d,
        title: '대운 교체기 — ' + ty + '년 (' + dx.ganji + ' 대운 시작)',
        summary: ty + '년은 ' + prev + ' 대운에서 ' + dx.ganji + '(' + dx.tenGod + ') 대운으로 바뀌는 전환기입니다. ' + dx.startAge + '세 무렵부터 새로운 10년의 흐름이 시작됩니다.',
        advice: '일·관계·생활의 방향을 새로 정리하고, 무리한 확장보다 기반을 다지는 계획을 세우기 좋은 시기입니다.',
        kind: 'check'
      });
    }
    // 2027 충·형 달
    var dayB = r.pillars.day.branch, yearB = r.pillars.year.branch;
    r.monthly.forEach(function (m) {
      var hits = [];
      if ((m.branch + 6) % 12 === dayB) hits.push('일지와 충(沖)');
      if ((m.branch + 6) % 12 === yearB) hits.push('년지와 충(沖)');
      if (inPairs(m.branch, dayB, BRANCH_HYEONG)) hits.push('일지와 형(刑)');
      if (inPairs(m.branch, yearB, BRANCH_HYEONG)) hits.push('년지와 형(刑)');
      if (hits.length) {
        out.push({
          type: '월운', stage: '점검 달', year: 2027, month: m.month, day: parseInt(m.start.slice(8, 10), 10) || 1,
          title: '2027년 ' + m.month + '월 (' + m.hanja + '월) — ' + hits.join(' · '),
          summary: '2027년 ' + m.month + '월은 ' + hits.join(', ') + '하는 달입니다. 큰일이 난다는 뜻이 아니라, 계약·건강·중요 결정을 한 번 더 점검하기 좋은 전환기입니다.',
          advice: '큰 계약·발표·이동은 일정을 조금 여유 있게 잡고, 컨디션과 서류를 한 번 더 확인해 보세요.',
          kind: 'check'
        });
      }
    });
    // 아홉수
    for (var y2 = 2026; y2 <= 2035; y2++) {
      var age = y2 - r.solar.y;
      if (age > 0 && age % 10 === 9) {
        out.push({
          type: '아홉수', stage: '만 ' + age + '세', year: y2, month: r.solar.m, day: r.solar.d,
          title: '아홉수 — ' + y2 + '년 (만 ' + age + '세)',
          summary: y2 + '년은 만 ' + age + '세 아홉수에 해당하는 해입니다. 큰 변화를 서두르기보다 몸과 마음의 리듬을 살피고, 중요한 결정은 차분히 검토하기 좋은 시기입니다.',
          advice: '새로운 시작과 큰 지출은 작은 단위로 나누어 진행하고, 정기 건강 점검을 달력에 넣어 두세요.',
          kind: 'info'
        });
      }
    }
    // 환갑·칠순
    [['환갑', 60], ['칠순', 70]].forEach(function (pair) {
      var ty = r.solar.y + pair[1];
      if (ty >= 2026 && ty <= 2040) {
        out.push({
          type: pair[0], stage: '만 ' + pair[1] + '세', year: ty, month: r.solar.m, day: r.solar.d,
          title: pair[0] + ' — ' + ty + '년 (만 ' + pair[1] + '세)',
          summary: ty + '년은 만 ' + pair[1] + '세 ' + pair[0] + '을 맞는 뜻깊은 해입니다. 60갑자가 한 바퀴 돌아 새 주기를 여는 생애 전환점입니다.',
          advice: '가족과 함께 기념하고, 앞으로의 10년 계획을 차분히 세워 보기에 좋은 시기입니다.',
          kind: 'info'
        });
      }
    });
    out.sort(function (a, b) { return (a.year - b.year) || (a.month - b.month) || (a.day - b.day); });
    return out;
  };

  JA.icsEvents = function (r) {
    var tr = JA.transitions(r).filter(function (t) { return t.year >= 2026 && t.year <= 2030; });
    var events = tr.map(function (t, i) {
      var mm = pad2(t.month || 1), dd = pad2(t.day || 1);
      var s = t.year + '-' + mm + '-' + dd + 'T00:00:00Z';
      return {
        uid: 'jiyul-' + r.solar.y + r.solar.m + r.solar.d + '-' + t.type + '-' + t.year + (t.month || '') + '@jiyul',
        start: s,
        title: '지율 · ' + t.title,
        desc: t.summary + '\n\n' + t.advice + '\n\n※ 전통 명리학 기반 참고 알림입니다. 의학·재무·법률 판단의 근거가 아닙니다.'
      };
    });
    // 기본: 2027 정미년 흐름 점검 (전환점이 적은 사주도 알림을 받을 수 있게)
    events.unshift({
      uid: 'jiyul-2027-' + r.solar.y + r.solar.m + r.solar.d + '@jiyul',
      start: '2027-02-04T00:00:00Z',
      title: '지율 · 2027 정미년(丁未年) 흐름 점검',
      desc: '2027년 세운은 ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '입니다. 계약·건강·중요 결정을 한 번 더 점검하기 좋은 전환기로, 월별 흐름을 차분히 살펴보세요.\n\n※ 전통 명리학 기반 참고 알림입니다.'
    });
    return events;
  };

  /* ═════════ 오늘의 일진 (daily.html) ═════════ */
  var TG_DAILY = {
    '비견': { kw: '자립 · 동료', advice: '내 힘으로 밀고 나가기 좋은 날입니다. 동료와 역할을 나누면 더 멀리 갑니다.', wealth: 0, work: 4, health: 2, relation: 2 },
    '겁재': { kw: '경쟁 · 지출주의', advice: '경쟁과 지출이 늘기 쉬운 날입니다. 큰돈을 움직이기보다 작은 지출을 지키는 데 집중하세요.', wealth: -12, work: -2, health: -2, relation: -4 },
    '식신': { kw: '표현 · 복록', advice: '먹거리·표현·건강에 복이 따르는 날입니다. 미뤄 둔 연락이나 창작을 시작하기 좋습니다.', wealth: 6, work: 6, health: 5, relation: 5 },
    '상관': { kw: '재능 · 언변', advice: '기획과 언변이 살아나는 날입니다. 말이 앞서기 쉬우니 윗사람과의 대화는 한 박자 눌러 주세요.', wealth: 2, work: 6, health: 0, relation: -3 },
    '편재': { kw: '기회 · 활동', advice: '기회가 밖으로 열리는 날입니다. 이동·영업·거래에 좋으나 과욕은 금물입니다.', wealth: 8, work: 6, health: 0, relation: 3 },
    '정재': { kw: '안정 수입', advice: '수입이 차곡차곡 쌓이는 날입니다. 정산·계약·저축에 유리한 흐름입니다.', wealth: 9, work: 5, health: 2, relation: 3 },
    '편관': { kw: '도전 · 책임', advice: '책임과 압박이 주어지는 날입니다. 스트레스 대응과 건강 관리를 챙기세요.', wealth: -4, work: 3, health: -8, relation: -2 },
    '정관': { kw: '명예 · 절차', advice: '조직·자격·명예에 힘이 실리는 날입니다. 서류·시험·승인에 길합니다.', wealth: 4, work: 9, health: 1, relation: 2 },
    '편인': { kw: '직관 · 배움', advice: '생각이 깊어지고 새로운 지식에 끌리는 날입니다. 잡생각과 미루는 버릇을 경계하세요.', wealth: -2, work: 3, health: -1, relation: 0 },
    '정인': { kw: '후원 · 자격', advice: '귀인과 후원·자격이 들어오는 날입니다. 공부·문서·배움에 좋습니다.', wealth: 2, work: 6, health: 3, relation: 5 }
  };
  var HOUR_NAMES = ['子時', '丑時', '寅時', '卯時', '辰時', '巳時', '午時', '未時', '申時', '酉時', '戌時', '亥時'];
  var HOUR_KOR = ['자시', '축시', '인시', '묘시', '진시', '사시', '오시', '미시', '신시', '유시', '술시', '해시'];
  var HOUR_RANGE = ['23:00–00:59', '01:00–02:59', '03:00–04:59', '05:00–06:59', '07:00–08:59', '09:00–10:59', '11:00–12:59', '13:00–14:59', '15:00–16:59', '17:00–18:59', '19:00–20:59', '21:00–22:59'];

  JA.daily = function (y, m, d, myR) {
    var today = E.compute({ year: y, month: m, day: d, timeKnown: true, hour: 12, minute: 0, gender: 'M' });
    var dayStem = today.pillars.day.stem, dayBranch = today.pillars.day.branch;
    var myDm = myR ? myR.dayMaster.stem : dayStem;
    var tgDay = E.tenGod(myDm, dayStem), tgBr = E.tenGod(myDm, E.BRANCH_MAIN[dayBranch]);
    var info = TG_DAILY[tgDay] || TG_DAILY['비견'];
    var score = 62;
    score += info.work > 0 ? 3 : -1;
    score += (['식신', '정재', '정관', '정인', '편재'].indexOf(tgDay) >= 0 ? 10 : ['겁재', '편관'].indexOf(tgDay) >= 0 ? -8 : 2);
    var interactions = [];
    var dayB = myR ? myR.pillars.day.branch : null, yearB = myR ? myR.pillars.year.branch : null;
    if (myR) {
      if (inPairs(dayBranch, dayB, BRANCH_HE)) { score += 9; interactions.push({ type: '합(六合)', target: '일지', text: '오늘 일진이 내 일지와 六合하여 사람·일의 흐름이 부드럽습니다.' }); }
      if (inGroup(dayBranch, dayB, BRANCH_SANHE)) { score += 6; interactions.push({ type: '합(三合)', target: '일지', text: '오늘 일진이 내 일지와 三合하여 협력과 성과에 좋은 흐름입니다.' }); }
      if (inPairs(dayBranch, yearB, BRANCH_HE)) { score += 5; interactions.push({ type: '합(六合)', target: '년지', text: '오늘 일진이 내 년지와 六合하여 주변의 도움이 따릅니다.' }); }
      if (inPairs(dayBranch, dayB, BRANCH_CHUNG)) { score -= 12; interactions.push({ type: '충(沖)', target: '일지', text: '오늘 일진이 내 일지와 沖합니다. 큰 결정·계약·이동은 한 번 더 점검하기 좋은 날입니다.', kind: 'check' }); }
      if (inPairs(dayBranch, yearB, BRANCH_CHUNG)) { score -= 8; interactions.push({ type: '충(沖)', target: '년지', text: '오늘 일진이 내 년지와 沖합니다. 일정을 여유 있게 잡고 서두르지 마세요.', kind: 'check' }); }
      if (inPairs(dayBranch, dayB, BRANCH_HYEONG)) { score -= 8; interactions.push({ type: '형(刑)', target: '일지', text: '오늘 일진이 내 일지와 刑합니다. 세부 일정·대화에서 마찰이 생기기 쉬우니 차분히 응하세요.', kind: 'check' }); }
      if (inPairs(dayBranch, yearB, BRANCH_HYEONG)) { score -= 5; interactions.push({ type: '형(刑)', target: '년지', text: '오늘 일진이 내 년지와 刑합니다. 감정이 올라올 때는 하루 묵혀 이야기하세요.', kind: 'check' }); }
      if (r_luckyHit(myR, today)) { score += 6; interactions.push({ type: '보완 오행', target: '오늘', text: '오늘 일진에 내 보완 오행(' + myR.lucky.elemKo + ')이 함께해 기운을 보태 줍니다.' }); }
    }
    score = clamp(score, 32, 97);
    var grade = score >= 85 ? '대길(大吉)' : score >= 72 ? '좋은 흐름' : score >= 58 ? '무난' : score >= 46 ? '차분히' : '점검의 날';
    var cond = {
      wealth: clamp(score + info.wealth, 25, 98),
      work: clamp(score + info.work * 1.6, 25, 98),
      health: clamp(score + info.health * 1.6, 25, 98),
      relation: clamp(score + info.relation * 1.6, 25, 98)
    };
    var luckyElemIdx = myR ? myR.lucky.element : E.STEM_ELEM[dayStem];
    var EL = C.ELEM[luckyElemIdx];
    // 좋은 시간대·주의 시간대 (12시진)
    var hours = [];
    for (var hb = 0; hb < 12; hb++) {
      var hs = E.STEM_ELEM ? ((dayStem % 5) * 2 + hb) % 10 : 0;
      var hTg = E.tenGod(myDm, hs);
      var hTgBr = E.tenGod(myDm, E.BRANCH_MAIN[hb]);
      var hs2 = TG_DAILY[hTg] ? (TG_DAILY[hTg].work + TG_DAILY[hTg].relation) : 0;
      if (myR) {
        if (inPairs(hb, myR.pillars.day.branch, BRANCH_HE)) hs2 += 5;
        if (inPairs(hb, myR.pillars.day.branch, BRANCH_CHUNG)) hs2 -= 9;
        if (inPairs(hb, myR.pillars.day.branch, BRANCH_HYEONG)) hs2 -= 5;
      }
      if (inPairs(hb, dayBranch, BRANCH_CHUNG)) hs2 -= 4;
      hours.push({ branch: hb, name: HOUR_NAMES[hb], kor: HOUR_KOR[hb], range: HOUR_RANGE[hb], tg: hTg, tgBr: hTgBr, val: hs2 });
    }
    var sorted = hours.slice().sort(function (a, b) { return b.val - a.val; });
    var goodHours = sorted.slice(0, 3).map(function (x) { return { name: x.name, kor: x.kor, range: x.range, tg: x.tg, reason: '천간 ' + x.tg + ' — ' + (TG_DAILY[x.tg] ? TG_DAILY[x.tg].kw : '') }; });
    var cautionHours = sorted.slice(-2).filter(function (x) { return x.val < 0; }).map(function (x) { return { name: x.name, kor: x.kor, range: x.range, tg: x.tg, reason: '천간 ' + x.tg + ' — ' + (TG_DAILY[x.tg] ? TG_DAILY[x.tg].kw : '') }; });
    if (!cautionHours.length) cautionHours = sorted.slice(-1).map(function (x) { return { name: x.name, kor: x.kor, range: x.range, tg: x.tg, reason: '상대적으로 흐름이 약한 시간 — 무리한 결정은 피하세요' }; });

    return {
      date: { y: y, m: m, d: d, label: JA.dateLabel(y, m, d), iso: y + '-' + pad2(m) + '-' + pad2(d) },
      yearPillar: today.pillars.year.hanja, monthPillar: today.pillars.month.hanja, dayPillar: today.pillars.day.hanja,
      dayStem: dayStem, dayBranch: dayBranch,
      tgDay: tgDay, tgBr: tgBr,
      score: score, grade: grade, keyword: info.kw, advice: info.advice,
      cond: cond, lucky: { hanja: EL.hanja, ko: EL.ko, color: EL.color, direction: EL.direction, numbers: EL.numbers, foods: EL.foods },
      goodHours: goodHours, cautionHours: cautionHours, interactions: interactions,
      myDm: myR ? E.STEMS[myDm] + ' 일간 · ' + myR.strength.label : null,
      relationText: '오늘 일진은 내 일간 기준 ' + tgDay + '·' + tgBr + '의 날입니다.'
    };
  };
  function r_luckyHit(myR, today) {
    var le = myR.lucky.element;
    return E.STEM_ELEM[today.pillars.day.stem] === le || E.BRANCH_ELEM[today.pillars.day.branch] === le ||
      E.STEM_ELEM[today.pillars.month.stem] === le || E.BRANCH_ELEM[today.pillars.month.branch] === le;
  }

  /* ═════════ 자유 질문 — 자동 명리 참고 답변 ═════════ */
  JA.detectCategory = function (q) {
    q = String(q || '');
    var rules = [
      ['presidential', /대통령|대권|국가\s*리더|총리|장관/],
      ['election', /선거|출마|당선|낙선|후보|공천|경선|당직|의원|시장|도지사|군수|구청장|관운/],
      ['business', /사업|창업|장사|가게|매출|점포|프랜차이즈|제품|상품|계약|동업|투자처|법인/],
      ['career', /취업|이직|승진|시험|자격|진급|면접|입사|직장|퇴사|퇴직|공무원|임용|채용/],
      ['health', /건강|병원|수술|아프|질병|당뇨|혈압|체중|다이어트|수면|불면|피로|운동/],
      ['wealth', /돈|재물|금전|투자|주식|코인|부동산|대출|빚|저축|연금|월급|소득|수입/],
      ['love', /연애|결혼|이혼|궁합|배우자|남자친구|여자친구|남친|여친|짝|인연|재회|소개팅|부부/],
      ['newyear', /2027|신년|새해|내년|올해\s*운세|정미/]
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][1].test(q)) return rules[i][0];
    return '';
  };

  JA.answerQuestion = function (question, r, category) {
    var cat = JA.detectCategory(question) || category || 'general';
    if (cat === 'election' || cat === 'presidential') cat = 'election';
    var d = JA.derive(r), D = d.dmInfo, S = C.STRENGTH[r.strength.label], tgc = r.tenGodCounts;
    var catName = { general: '총운', business: '사업·창업운', career: '출신·승진·시험·관운', health: '건강운', wealth: '재물운', love: '애정·궁합운', newyear: '2027 신년운세', election: '선거·관운·리더십' }[cat] || '총운';
    var lines = [];
    lines.push('질문하신 내용을 ' + catName + '의 관점에서 명리 참고 답변으로 정리했습니다.');
    lines.push('');
    lines.push('【사주 요약】 ' + D.title + ' · ' + r.strength.label + '(' + r.strength.ratio + '%) · 보완 오행 ' + r.lucky.elemHanja + '(' + r.lucky.elemKo + ')');
    lines.push('4주 8자: ' + ['year', 'month', 'day', 'hour'].filter(function (k) { return r.pillars[k]; }).map(function (k) { return r.pillars[k].hanja; }).join(' ') + ' (' + r.birthText + ')');
    lines.push('대운: ' + r.daeun.direction + ' · ' + r.daeun.ageText + ' 시작' + (d.daeun2027 ? ' · 현재 대운 ' + d.daeun2027.ganji + '(' + d.daeun2027.tenGod + ')' : ''));
    lines.push('2027 정미년 세운: ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch);
    lines.push('');
    if (cat === 'business') {
      lines.push('【사업·창업운 참고 해설】');
      lines.push(D.business);
      lines.push('재성(' + ((tgc['편재'] || 0) + (tgc['정재'] || 0)) + '개)과 식상(' + ((tgc['식신'] || 0) + (tgc['상관'] || 0)) + '개)이 사업 추진의 바탕입니다. ' + ((tgc['편재'] || 0) + (tgc['정재'] || 0)) >= 1 ? '재성이 있어 수익 모델을 만들 수 있는 구조입니다. 매출이 보이는 일에 집중하세요.' : '재성이 겉으로 드러나지 않아, 수익 구조를 먼저 설계하고 천천히 검증하는 방식이 안전합니다.');
      lines.push(S.business);
    } else if (cat === 'career') {
      lines.push('【출신·승진·시험·관운 참고 해설】');
      lines.push(D.career);
      lines.push('관성(' + ((tgc['정관'] || 0) + (tgc['편관'] || 0)) + '개), 인성(' + ((tgc['정인'] || 0) + (tgc['편인'] || 0)) + '개)이 승진·시험의 바탕입니다. ' + ((tgc['정관'] || 0) + (tgc['편관'] || 0)) >= 1 ? '관성이 있어 공식 절차·자격에서 힘이 실립니다.' : '관성이 적으니 자격·포트폴리오·추천으로 실력을 증명하세요.');
      lines.push(S.career);
    } else if (cat === 'health') {
      lines.push('【건강운 참고 해설】');
      lines.push(D.health);
      lines.push('가장 두터운 오행은 ' + C.ELEM[d.maxE].ko + ', 가장 적은 오행은 ' + C.ELEM[d.minE].ko + '입니다. ' + C.ELEM[d.minE].weak);
      lines.push('※ 건강운은 문화·참고 콘텐츠이며 의학적 진단·처방이 아닙니다. 본 서비스(임신기도·건강운·명리 상담 등)는 전통 문화·마음 위안 참고 콘텐츠이며, 의학적 진단·치료·난임 진료 또는 임신·건강을 보장·대체하지 않습니다. 건강 이상이나 난임은 반드시 전문 의료기관과 상담하세요.');
    } else if (cat === 'wealth') {
      lines.push('【재물운 참고 해설】');
      lines.push(D.wealth);
      lines.push('재성 ' + ((tgc['편재'] || 0) + (tgc['정재'] || 0)) + '개 — ' + ((tgc['편재'] || 0) + (tgc['정재'] || 0)) >= 1 ? '수입을 만들 수 있는 별이 있습니다. 수입의 일부를 자동 저축으로 묶어 두세요.' : '재성이 드러나지 않아 확정 수입과 적립 중심으로 관리하는 것이 안전합니다.');
      lines.push('※ 재물운은 재무·투자 자문이 아니며 투자 판단의 근거가 될 수 없습니다.');
    } else if (cat === 'love') {
      lines.push('【애정·궁합운 참고 해설】');
      lines.push(D.love);
      lines.push(r.gender === 'M' ? '남성 사주에서는 재성이 배우자·연인의 별입니다. 재성 ' + ((tgc['편재'] || 0) + (tgc['정재'] || 0)) + '개입니다.' : '여성 사주에서는 관성이 배우자·연인의 별입니다. 관성 ' + ((tgc['정관'] || 0) + (tgc['편관'] || 0)) + '개입니다.');
      lines.push(S.love);
    } else if (cat === 'newyear') {
      var Y = SC.Y2027 && SC.Y2027[d.dmChar];
      lines.push('【2027 정미년 신년운세 참고 해설】');
      if (Y) { lines.push(Y.summary); lines.push(Y.general); lines.push('재물: ' + Y.wealth); lines.push('직업·사업: ' + Y.career); lines.push('건강: ' + Y.health); lines.push('인연: ' + Y.love); }
      var mg = JA.moneyGuide(r);
      lines.push('【2027 돈 방향 · 재물 흐름】 재물이 모이는 방향: ' + mg.wealthHanja + '(' + mg.wealthKo + ') → ' + mg.wealthDir + ' / 돈이 좋은 달: ' + (mg.goodMonths.join(', ') || '-') + ' / 조심할 달: ' + (mg.badMonths.join(', ') || '-') + ' / 돈 버는 방식: ' + mg.styleLabel);
      lines.push(mg.legal);
    } else if (cat === 'election') {
      lines.push('【선거·관운·리더십 참고 해설】');
      lines.push(D.election);
      lines.push('관성 ' + ((tgc['정관'] || 0) + (tgc['편관'] || 0)) + '개 · 인성 ' + ((tgc['정인'] || 0) + (tgc['편인'] || 0)) + '개 · 비겁 ' + ((tgc['비견'] || 0) + (tgc['겁재'] || 0)) + '개. ' + S.election);
      lines.push('※ 당선·낙선을 예측하거나 특정 정당·후보를 지지·비방하지 않습니다. 더 깊은 분석은 선거·관운 심층 리포트(99,000원) 또는 대통령·국가리더십 특별관(5,000,000원)에서 이어집니다.');
    } else {
      lines.push('【총운 참고 해설】');
      lines.push(D.core);
      lines.push(D.deep);
      lines.push(S.general);
    }
    lines.push('');
    lines.push('【지금의 흐름】 ' + (d.daeun2027 ? '2027년은 ' + d.daeun2027.ganji + '(' + d.daeun2027.tenGod + ') 대운 구간이며, ' : '') + '2027 정미년 세운은 ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch + '입니다. ' + S.tip);
    lines.push('【보완 오행】 ' + r.lucky.elemHanja + '(' + r.lucky.elemKo + ') — ' + r.lucky.color + ', ' + r.lucky.direction + ' 방향, 숫자 ' + r.lucky.numbers + ', 음식: ' + r.lucky.foods);
    lines.push('');
    lines.push('※ 위 내용은 전통 명리학 규칙에 기반한 자동 참고 답변입니다. 의학·재무·법률·선거 판단의 근거가 아니며, 원장님 직접 면담은 1:1 영상·대면 VIP 면담(기본 200만 원~)으로 신청할 수 있습니다.');
    return lines.join('\n');
  };

  /* 텍스트 복사용 요약 */
  JA.buildText = function (r, category) {
    var d = JA.derive(r);
    var L = [];
    L.push('【지율 (知律) 사주 풀이】');
    L.push('이름: ' + (r.name || '-') + ' / ' + (r.gender === 'F' ? '여' : '남') + ' / ' + r.birthText);
    L.push('4주 8자: ' + ['year', 'month', 'day', 'hour'].filter(function (k) { return r.pillars[k]; }).map(function (k) { var p = r.pillars[k]; return (p.tenGodStem === '일간' ? '일간 ' : '') + p.hanja + '(' + p.tenGodStem + '/' + p.tenGodBranch + ')'; }).join(' '));
    L.push('오행: ' + E.ELEM_HANJA.map(function (h, i) { return h + ' ' + r.elements.counts[i] + '개(' + r.elements.pct[i] + '%)'; }).join(' / '));
    L.push('십신: ' + E.TEN_GODS.filter(function (g) { return r.tenGodCounts[g] > 0; }).map(function (g) { return g + ' ' + r.tenGodCounts[g]; }).join(' · '));
    L.push('신강·신약: ' + r.strength.label + ' (' + r.strength.ratio + '%) / 보완 오행: ' + r.lucky.elemHanja + '(' + r.lucky.elemKo + ')');
    L.push('대운: ' + r.daeun.direction + ' · ' + r.daeun.ageText + ' 시작 — ' + r.daeun.list.slice(0, 6).map(function (x) { return x.startAge + '세 ' + x.ganji + '(' + x.tenGod + ')'; }).join(' → '));
    L.push('2027 정미년 세운: ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch);
    L.push('한 줄 총평: ' + JA.oneLiner(r));
    if (category === 'election' || category === 'presidential') {
      L.push('');
      L.push('※ ' + C.ELECTION.legal);
    } else {
      L.push('');
      L.push('※ 본 서비스(지율)는 전통 명리학·만세력을 기반으로 한 문화·상담 참고 콘텐츠입니다. 의학적 진단·처방, 금융·투자 자문, 법률 판단, 선거 당락 보증을 제공하지 않으며 결과는 참고용으로만 활용해 주세요.');
    }
    return L.join('\n');
  };

  global.JIYUL_ANALYSIS = JA;
})(typeof globalThis !== 'undefined' ? globalThis : this);
