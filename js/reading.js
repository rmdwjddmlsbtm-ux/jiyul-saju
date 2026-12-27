/* 지율 — reading.html : 정밀 사주풀이 · 분야별(기본 6+생활 8종) · 선거관운 심층 · 전환점 알림 */
(function () {
  'use strict';
  var J = window.JIYUL, E = window.SajuEngine, C = window.JIYUL_CONTENT, JA = window.JIYUL_ANALYSIS;
  var PAY = window.PAYMENT_CONFIG, Store = window.JIYUL_STORE, Auth = window.JIYUL_AUTH;
  var $ = function (id) { return document.getElementById(id); };
  var esc = J.esc;

  var CAT_LABEL = {
    general: '총운·전체 풀이', business: '사업·창업운', career: '출신·승진·시험·관운', health: '건강운', wealth: '재물운',
    love: '애정·궁합운', newyear: '2027 정미년 신년운세', exam: '합격운·시험운', job: '취업·이직·승진운',
    money: '재물·투자·금전운', marriage: '연애·결혼·인연운', study: '학업·진로·적성운', move: '이사·부동산·매매운',
    contract: '계약·소송·구설·대인운', family: '자녀운·가족운·해외/여행운', election: '선거·관운·리더십 심층 분석'
  };

  var state = { mode: 'general', category: 'general', result: null, input: null, unlocked: false };

  /* ── 날짜 셀렉트 ── */
  function fillSelects() {
    var ys = $('yearSel'), ms = $('monthSel'), ds = $('daySel');
    var i;
    for (i = 2100; i >= 1900; i--) { var o = document.createElement('option'); o.value = i; o.textContent = i + '년'; ys.appendChild(o); }
    for (i = 1; i <= 12; i++) { var om = document.createElement('option'); om.value = i; om.textContent = i + '월'; ms.appendChild(om); }
    refreshDays();
  }
  function calendar() { return document.querySelector('input[name="calendar"]:checked').value; }
  function refreshDays() {
    var ds = $('daySel'), keep = ds.value;
    var y = parseInt($('yearSel').value, 10), m = parseInt($('monthSel').value, 10);
    var max;
    if (calendar() === 'lunar') {
      var L = window.SAJU_LUNAR_DATA, info = L.rows[y - L.startYear];
      var mask = info ? parseInt(info.slice(10, 13), 16) : 0;
      var leapMonth = info ? parseInt(info.slice(8, 10), 10) : 0;
      var leap = $('leapChk').checked;
      if (leap && leapMonth === m) max = info.slice(13, 14) === '1' ? 30 : 29;
      else max = ((mask >> (m - 1)) & 1) ? 30 : 29;
    } else {
      max = new Date(y, m, 0).getDate();
    }
    ds.innerHTML = '';
    for (var d = 1; d <= max; d++) { var o = document.createElement('option'); o.value = d; o.textContent = d + '일'; ds.appendChild(o); }
    if (keep && parseInt(keep, 10) <= max) ds.value = keep;
  }

  function syncCalendarUI() {
    var isLunar = calendar() === 'lunar';
    $('leapWrap').hidden = !isLunar;
    if (!isLunar) $('leapChk').checked = false;
    refreshDays();
  }

  function readForm() {
    var tUnknown = $('timeUnknownChk').checked;
    var tv = $('exactTime').value || '';
    var hh = 0, mm = 0;
    if (!tUnknown && tv) { var sp = tv.split(':'); hh = parseInt(sp[0], 10) || 0; mm = parseInt(sp[1], 10) || 0; }
    return {
      name: ($('nameInput').value || '').trim(),
      gender: (document.querySelector('input[name="gender"]:checked') || {}).value || 'M',
      calendar: calendar(),
      leap: calendar() === 'lunar' && $('leapChk').checked,
      year: parseInt($('yearSel').value, 10), month: parseInt($('monthSel').value, 10), day: parseInt($('daySel').value, 10),
      timeKnown: !tUnknown && !!tv,
      hour: hh, minute: mm, tstAdjust: $('tstChk').checked
    };
  }

  /* ── 2027 정미년 신년운세 배너·돈 방향 미리보기 표시 동기화 ── */
  function syncNewyearUI() {
    var isNY = state.mode !== 'election' && state.category === 'newyear';
    var b = $('newyearBanner');
    if (b) b.hidden = !isNY;
    if (!isNY) {
      var mp = $('moneyGuidePreview');
      if (mp) { mp.hidden = true; mp.innerHTML = ''; }
    }
  }

  function applyQuery() {
    var q = J.query();
    if (q.mode === 'election') state.mode = 'election';
    if (q.category && CAT_LABEL[q.category]) {
      if (q.category === 'election') state.mode = 'election';
      else state.category = q.category;
    }
    if (q.mode === 'newyear' && state.mode !== 'election') state.category = 'newyear';
    if (state.mode === 'election') state.category = 'election';
    $('modeBanner').hidden = state.mode !== 'election';
    syncNewyearUI();
    $('categorySel').value = state.category;
    $('categorySel').disabled = state.mode === 'election';
    $('categoryField').hidden = state.mode === 'election';

    if (q.n) $('nameInput').value = q.n;
    if (q.g === 'F') { document.querySelector('input[name="gender"][value="F"]').checked = true; }
    if (q.cal === 'lunar') { document.querySelector('input[name="calendar"][value="lunar"]').checked = true; }
    if (q.b && /^\d{4}-\d{1,2}-\d{1,2}$/.test(q.b)) {
      var p = q.b.split('-');
      $('yearSel').value = String(parseInt(p[0], 10));
      $('monthSel').value = String(parseInt(p[1], 10));
      refreshDays();
      $('daySel').value = String(parseInt(p[2], 10));
      if (q.leap === '1' && calendar() === 'lunar') { $('leapChk').checked = true; refreshDays(); $('daySel').value = String(parseInt(p[2], 10)); }
      if (q.t && /^\d{2}:\d{2}$/.test(q.t)) { $('exactTime').value = q.t; }
      if (q.tst === '1') $('tstChk').checked = true;
      return true;
    }
    return false;
  }

  /* ── 결과 렌더 ── */
  function pillarCard(label, p, isDay) {
    if (!p) {
      return '<div class="pillar"><div class="plbl">' + label + '</div><div class="pempty">시각 모름<br>3주 6자</div></div>';
    }
    var hid = (p.hidden || []).map(function (h) { return '<span class="el-' + h.elem + '">' + h.hanja + '</span> ' + h.tenGod; }).join(' · ');
    return '<div class="pillar' + (isDay ? ' is-day' : '') + '">' +
      '<div class="plbl">' + label + (isDay ? ' · 일간' : '') + '</div>' +
      '<div class="pgan notranslate">' + p.stemHanja + p.branchHanja + '</div>' +
      '<div class="ptg">' + (isDay ? '일간(나)' : p.tenGodStem) + ' · ' + p.tenGodBranch + '</div>' +
      '<div class="phid">' + hid + '</div></div>';
  }

  function elementsHTML(r) {
    var max = Math.max.apply(null, r.elements.counts) || 1;
    return r.elements.counts.map(function (c, i) {
      var pct = r.elements.pct[i];
      return '<div class="el-bar-row"><span class="el-' + i + '">' + E.ELEM_HANJA[i] + '(' + E.ELEM_KO[i] + ')</span>' +
        '<span class="el-bar"><i class="e' + i + '" style="width:' + Math.round(c / max * 100) + '%"></i></span>' +
        '<span>' + c + '개 · ' + pct + '%</span></div>';
    }).join('');
  }

  function scoreBoxHTML(r, cat, mode) {
    if (mode === 'election') return JA.scoreBars(r, ['election']);
    if (C.TOPICS && C.TOPICS[cat]) {
      var v = JA.topicScore(r, cat);
      var st = JA.stars(r);
      return '<div class="score-grid"><div class="score-item"><small>' + esc(C.TOPICS[cat].title) + ' 참고 점수</small><strong>' + v + '점</strong><div class="sbar"><i style="width:' + v + '%"></i></div></div>' +
        '<div class="score-item"><small>귀인·살</small><strong style="font-size:13px">' + esc(st.names.length ? st.names.join(', ') : '없음') + '</strong></div></div>' +
        '<p class="hint" style="font-size:11.5px;color:var(--muted)">※ 점수는 명리 규칙에 따른 참고 지표(0~100)로 미래를 예측·보증하지 않습니다.</p>';
    }
    if (cat === 'general') return JA.scoreBars(r, ['general', 'wealth', 'career', 'health', 'love']);
    return JA.scoreBars(r, [cat]);
  }

  function renderResult(r, saveInfo) {
    var cat = state.category, mode = state.mode;
    $('resBirth').textContent = (r.name ? r.name + ' · ' : '') + r.birthText + ' · ' + (mode === 'election' ? '선거·관운·리더십 심층' : CAT_LABEL[cat]);
    $('summaryLine').textContent = JA.oneLiner(r);
    $('pillars').innerHTML =
      pillarCard('년주 (年柱)', r.pillars.year, false) +
      pillarCard('월주 (月柱)', r.pillars.month, false) +
      pillarCard('일주 (日柱)', r.pillars.day, true) +
      pillarCard('시주 (時柱)', r.pillars.hour, false);
    $('previewEls').innerHTML = elementsHTML(r);
    $('previewTg').innerHTML = E.TEN_GODS.map(function (g) {
      var n = r.tenGodCounts[g] || 0;
      return '<li class="' + (n ? '' : 'zero') + '">' + g + ' <b>' + n + '</b></li>';
    }).join('');
    $('previewStats').innerHTML =
      '<div class="mini-stat"><small>' + J.t('rd.res.strength') + '</small><strong>' + r.strength.label + ' ' + r.strength.ratio + '%</strong></div>' +
      '<div class="mini-stat"><small>' + J.t('rd.res.lucky') + '</small><strong class="notranslate">' + r.lucky.elemHanja + '(' + r.lucky.elemKo + ')</strong></div>' +
      '<div class="mini-stat"><small>' + J.t('rd.res.daeun') + '</small><strong>' + r.daeun.direction + ' · ' + r.daeun.ageText + '</strong></div>' +
      '<div class="mini-stat"><small>일간</small><strong>' + r.dayMaster.hanja + '(' + r.dayMaster.ko + '·' + r.dayMaster.elemKo + ')</strong></div>';

    // election free preview
    var ep = $('electionPreview');
    if (mode === 'election') {
      ep.hidden = false;
      ep.innerHTML = '<b>' + J.t('rd.res.electionBox') + '</b>' + JA.electionPreview(r);
    } else { ep.hidden = true; ep.innerHTML = ''; }

    $('scoreBox').innerHTML = scoreBoxHTML(r, cat, mode);

    // 2027 신년운세 — 💰 돈 방향·재물 흐름 미리보기 (무료)
    var mp = $('moneyGuidePreview');
    if (mp) {
      if (mode !== 'election' && cat === 'newyear' && JA.moneyGuidePreviewHTML) {
        mp.innerHTML = JA.moneyGuidePreviewHTML(r);
        mp.hidden = false;
      } else { mp.hidden = true; mp.innerHTML = ''; }
    }

    // 상세 리포트
    var secs = mode === 'election' ? JA.buildElectionReport(r) : JA.buildReport(r, cat);
    $('detailContent').innerHTML = secs.map(function (s) { return '<h4>' + esc(s.title) + '</h4>' + s.html; }).join('');

    // 페이월
    var isElection = mode === 'election';
    $('paywallTitle').textContent = isElection ? J.t('rd.paywall.election.title') : J.t('rd.paywall.general.title');
    $('paywallPrice').textContent = isElection ? '99,000원' : '5,000원';
    $('paywallDesc').textContent = isElection ? J.t('rd.paywall.election.desc') : J.t('rd.paywall.general.desc');
    $('paywallBtn').textContent = isElection ? J.t('rd.paywall.election.btn') : J.t('rd.paywall.general.btn');
    $('paywallHonest').textContent = J.t('rd.paywall.honest');
    state.unlocked = false;
    $('detailWrap').classList.remove('is-unlocked');

    // 전환점
    renderTransitions(r, saveInfo);
    // 저장 버튼 상태
    $('saveSajuBtn').disabled = false;
    $('saveSajuBtn').textContent = J.t('rd.actions.save');
  }

  function renderTransitions(r, saveInfo) {
    var tr = JA.transitions(r);
    var list = $('transitionsList');
    if (!tr.length) {
      list.innerHTML = '<div class="empty">2026~2035년 사이에 두드러진 전환점이 없습니다. 차분히 일상의 리듬을 지키기 좋은 흐름입니다.</div>';
    } else {
      list.innerHTML = tr.slice(0, 12).map(function (t) {
        return '<div class="list-item"><div class="li-head"><h4>' + esc(t.title) + '</h4><span class="badge ' + (t.kind === 'check' ? 'badge-warn' : 'badge-gold') + '">' + esc(t.type) + '</span></div>' +
          '<div class="li-body">' + esc(t.summary) + '\n' + esc(t.advice) + '</div></div>';
      }).join('');
    }
    var st = $('alertStatus');
    if (saveInfo && saveInfo.alertOptIn) {
      st.textContent = '✅ 주요 전환점 알림 대상자로 저장되었습니다: ' + saveInfo.alertContact + ' — 정적 시범판에서는 자동 문자·메일을 보내지 않으며, 실서버 연동 시 이메일·카카오 알림톡으로 발송됩니다.';
    } else if (saveInfo) {
      st.textContent = '알림 받기를 선택하지 않으셨습니다. 아래 .ics 버튼으로 지금 바로 휴대폰 캘린더에 알림을 등록할 수 있습니다.';
    }
  }

  function readingRecord(r, input, saveInfo) {
    var p = r.pillars;
    return {
      name: input.name, gender: input.gender, calendar: input.calendar, leap: !!input.leap,
      birth: input.year + '-' + J.pad2(input.month) + '-' + J.pad2(input.day),
      time: input.timeKnown ? J.pad2(input.hour) + ':' + J.pad2(input.minute) : '', timeKnown: input.timeKnown,
      category: state.category, mode: state.mode,
      pillars: [p.year.hanja, p.month.hanja, p.day.hanja, p.hour ? p.hour.hanja : ''].join(' ').trim(),
      birthText: r.birthText, summary: JA.oneLiner(r),
      alertOptIn: !!(saveInfo && saveInfo.alertOptIn), alertContact: (saveInfo && saveInfo.alertContact) || '',
      input: input
    };
  }

  function submitForm(ev) {
    if (ev) ev.preventDefault();
    var msg = $('formMsg');
    if (!$('consentChk').checked) {
      msg.textContent = '조회·기록 저장을 위해 「[필수] 상담·풀이 기록 저장 및 개인정보 수집·이용 동의」에 체크해 주세요.';
      msg.className = 'form-msg is-err';
      try { $('consentChk').focus(); } catch (e) {}
      return;
    }
    var alertOptIn = $('alertOptInChk').checked;
    var alertContact = ($('alertContactInput').value || '').trim();
    if (alertOptIn && !alertContact) {
      msg.textContent = '주요 전환점 알림을 받으시려면 이메일 또는 연락처를 입력해 주세요. (알림 받기를 원치 않으시면 체크를 해제해 주세요)';
      msg.className = 'form-msg is-err';
      try { $('alertContactInput').focus(); } catch (e) {}
      return;
    }
    var input = readForm();
    if (!input.year || !input.month || !input.day) { msg.textContent = J.t('rd.form.errorRequired'); msg.className = 'form-msg is-err'; return; }
    var r = E.compute(input);
    if (!r || !r.ok) {
      var errMap = { lunar_range: '음력 데이터 범위(1900~2050)를 벗어났습니다.', no_leap_month: '해당 음력 연도·월에는 윤달이 없습니다.', invalid_day: '해당 월에 없는 날짜입니다.', invalid_date: '날짜를 다시 확인해 주세요.', solar_range: '양력 1900~2100년 범위에서 입력해 주세요.' };
      msg.textContent = errMap[r && r.error] || '날짜를 다시 확인해 주세요.';
      msg.className = 'form-msg is-err';
      return;
    }
    msg.textContent = ''; msg.className = 'form-msg';
    state.result = r; state.input = input;
    var saveInfo = { alertOptIn: alertOptIn, alertContact: alertContact };
    // 조회 기록 자동 저장 (동의 후)
    J.saveReading(readingRecord(r, input, saveInfo));
    state.lastSave = saveInfo;
    renderResult(r, saveInfo);
    $('result').hidden = false;
    renderRecent();
    try { $('result').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { $('result').scrollIntoView(); }
  }

  /* ── 결제(잠금) ── */
  function onPaywall() {
    if (state.unlocked) return;
    if (state.mode === 'election') {
      J.openPaymentModal({
        title: '지율 선거 · 관운 · 리더십 심층 리포트', price: PAY.electionPrice,
        desc: '관운의 그릇 · 인덕과 지지 기반 · 리더십 성향 · 2026~2030 시기 흐름 · 2027 전략적 주의 시기. 신용카드 · 가상계좌 · 계좌이체 · 무통장입금 지원 (당뚝마을 KICC 안전결제).',
        url: PAY.electionUrl,
        unlinked: '99,000원 선거·관운 심층 리포트의 온라인 결제 연결을 준비 중입니다. 원장님 확인 후 카드결제·가상계좌·무통장입금 안내를 드립니다. (고객센터 054-443-6655)',
        honest: PAY.honestNotice, claimType: 'election', claimLabel: '선거·관운 심층 리포트 99,000원',
        legal: window.JIYUL_CONTENT.ELECTION.legal
      });
    } else {
      J.openPaymentModal({
        title: '지율 정밀 사주 리포트 — ' + CAT_LABEL[state.category], price: PAY.reportPrice,
        desc: '분야별 심층 풀이 · 대운·세운·2027 월별 흐름 · 실천 조언. 신용카드 · 가상계좌 · 계좌이체 · 무통장입금 지원 (당뚝마을 KICC 안전결제).',
        url: PAY.reportUrl,
        honest: PAY.honestNotice + ' 결제가 끝나면 주문번호(또는 입금자명)를 남겨 주세요.',
        claimType: 'report', claimLabel: '정밀 사주 리포트 5,000원'
      });
    }
  }

  function checkPaymentReturn() {
    var q = J.query();
    if (!PAY.verified || typeof PAY.verify !== 'function') return; // 미검증 상태: 절대 자동 해제하지 않음
    if (q[PAY.reportParam] && state.mode !== 'election') {
      PAY.verify(q[PAY.reportOrderParam]).then(function (ok) { if (ok) { state.unlocked = true; $('detailWrap').classList.add('is-unlocked'); } });
    }
  }

  /* ── VIP 면담 드래프트 ── */
  function gotoCivil(method) {
    if (!state.result) return;
    var r = state.result, d = JA.derive(r);
    var p = r.pillars;
    var draft = {
      source: 'reading', method: method === 'inperson' ? 'inperson' : 'video',
      name: state.input.name || '', gender: state.input.gender, birth: state.input.year + '-' + J.pad2(state.input.month) + '-' + J.pad2(state.input.day),
      calendar: state.input.calendar, leap: !!state.input.leap, timeKnown: state.input.timeKnown,
      field: state.mode === 'election' ? CAT_LABEL.election : CAT_LABEL[state.category],
      category: state.category, mode: state.mode,
      memo: ($('vipMemo').value || '').trim(),
      saju: {
        pillars: [p.year.hanja, p.month.hanja, p.day.hanja, p.hour ? p.hour.hanja : ''].join(' ').trim(),
        pillarsTenGod: ['year', 'month', 'day', 'hour'].filter(function (k) { return p[k]; }).map(function (k) { return p[k].hanja + '(' + (p[k].tenGodStem === '일간' ? '일간' : p[k].tenGodStem) + '/' + p[k].tenGodBranch + ')'; }).join(' '),
        birthText: r.birthText,
        elements: E.ELEM_HANJA.map(function (h, i) { return h + ' ' + r.elements.counts[i]; }).join(' ') + ' (' + E.ELEM_KO.map(function (k, i) { return k + ' ' + r.elements.pct[i] + '%'; }).join(' ') + ')',
        tenGods: E.TEN_GODS.filter(function (g) { return r.tenGodCounts[g] > 0; }).map(function (g) { return g + ' ' + r.tenGodCounts[g]; }).join(' · '),
        strength: r.strength.label + ' (' + r.strength.ratio + '%)',
        lucky: r.lucky.elemHanja + '(' + r.lucky.elemKo + ') · ' + r.lucky.color + ' · ' + r.lucky.direction,
        daeun: r.daeun.direction + ' · ' + r.daeun.ageText + ' 시작' + (d.daeun2027 ? ' · 2027 현재 대운 ' + d.daeun2027.ganji + '(' + d.daeun2027.tenGod + ')' : ''),
        sewoon2027: r.sewoon.ganji + ' — ' + r.sewoon.tenGodStem + ' · ' + r.sewoon.tenGodBranch,
        summary: JA.oneLiner(r)
      },
      input: state.input, createdAt: new Date().toISOString()
    };
    Store.set(Store.keys.draft, draft);
    location.href = 'consultation.html?mode=' + (method === 'inperson' ? 'inperson' : 'video');
  }

  /* ── 저장·복사·인쇄 ── */
  function onSaveSaju() {
    if (!state.result) return;
    if (!Auth.current()) {
      J.toast('회원 로그인 후 내 사주 보관함에 저장할 수 있습니다.');
      setTimeout(function () { location.href = J.pageWithNext('member.html', location.pathname.replace(/^.*\//, '') + location.search + location.hash); }, 600);
      return;
    }
    var rec = readingRecord(state.result, state.input, state.lastSave);
    J.addUserSaju({
      name: rec.name, gender: rec.gender, calendar: rec.calendar, leap: rec.leap, birth: rec.birth, time: rec.time, timeKnown: rec.timeKnown,
      category: rec.category, mode: rec.mode, pillars: rec.pillars, birthText: rec.birthText, summary: rec.summary, input: rec.input
    });
    $('saveSajuBtn').disabled = true;
    $('saveSajuBtn').textContent = '✓ ' + J.t('rd.actions.saved');
    J.toast(J.t('rd.actions.saved'));
  }

  function renderRecent() {
    var box = $('recentReadings');
    if (!box) return;
    var list = J.listReadings().slice().reverse().slice(0, 4);
    if (!list.length) { box.innerHTML = '<div class="empty">아직 저장된 조회 기록이 없습니다.</div>'; return; }
    box.innerHTML = list.map(function (x) {
      return '<div class="list-item"><div class="li-head"><h4>' + esc(x.name || '이름 없음') + ' · ' + esc(x.birthText) + '</h4><span class="badge badge-gold">' + esc(CAT_LABEL[x.category] || x.category) + '</span></div>' +
        '<div class="li-meta notranslate">' + esc(x.pillars) + ' · ' + J.fmtDateTime(x.createdAt) + (x.alertOptIn ? ' · 🔔 전환점 알림 동의' : '') + '</div></div>';
    }).join('');
  }

  /* ── 초기화 ── */
  J.ready(function () {
    J.initLang();
    J.renderAuthSlot();
    J.initPwa();
    fillSelects();
    var q = applyQuery();
    $('yearSel').value = '1990'; $('monthSel').value = '1'; refreshDays(); $('daySel').value = '1';
    if (q) { /* applyQuery가 채운 값 유지 */ } else { $('yearSel').value = '1990'; $('monthSel').value = '1'; refreshDays(); $('daySel').value = '1'; }

    document.querySelectorAll('input[name="calendar"]').forEach(function (r) { r.addEventListener('change', syncCalendarUI); });
    $('leapChk').addEventListener('change', refreshDays);
    $('yearSel').addEventListener('change', refreshDays);
    $('monthSel').addEventListener('change', refreshDays);
    $('timeUnknownChk').addEventListener('change', function () { $('exactTime').disabled = $('timeUnknownChk').checked; });
    $('categorySel').addEventListener('change', function () {
      state.category = $('categorySel').value;
      if (state.category === 'election') { state.mode = 'election'; $('modeBanner').hidden = false; $('categoryField').hidden = true; }
      else { state.mode = 'general'; $('modeBanner').hidden = true; }
      syncNewyearUI();
    });
    $('sajuForm').addEventListener('submit', submitForm);
    $('resetBtn').addEventListener('click', function () {
      $('result').hidden = true; state.result = null; state.input = null;
      $('formMsg').textContent = ''; $('formMsg').className = 'form-msg';
      if (window.history && history.replaceState) history.replaceState(null, '', location.pathname + (state.mode === 'election' ? '?mode=election' : (state.category === 'newyear' ? '?category=newyear' : '')));
      $('formCard').scrollIntoView({ behavior: 'smooth' });
    });
    $('paywallBtn').addEventListener('click', onPaywall);
    $('vipVideoBtn').addEventListener('click', function () { gotoCivil('video'); });
    $('vipInpersonBtn').addEventListener('click', function () { gotoCivil('inperson'); });
    $('saveSajuBtn').addEventListener('click', onSaveSaju);
    $('copyTextBtn').addEventListener('click', function () {
      if (!state.result) return;
      J.copy(JA.buildText(state.result, state.category)).then(function (ok) { J.toast(ok ? J.t('common.copied') : '복사에 실패했습니다.'); });
    });
    $('printBtn').addEventListener('click', function () { J.printPage(); });
    $('againBtn').addEventListener('click', function () { $('formCard').scrollIntoView({ behavior: 'smooth' }); });
    $('icsBtn').addEventListener('click', function () {
      if (!state.result) return;
      var evs = JA.icsEvents(state.result);
      if (!evs.length) { J.toast('알림으로 등록할 전환점이 없습니다.'); return; }
      J.downloadICS('jiyul-전환점알림-' + state.input.year + '.ics', evs);
      J.toast('캘린더 파일(.ics)을 내려받았습니다. 휴대폰에서 열어 알림을 등록하세요.');
    });
    $('clearReadingsBtn').addEventListener('click', function () {
      if (!window.confirm('이 브라우저에 저장된 최근 조회 기록과 전환점 알림 동의를 모두 삭제할까요?')) return;
      J.clearReadings();
      renderRecent();
      J.toast('조회 기록을 초기화했습니다.');
    });
    renderRecent();
    checkPaymentReturn();
    // URL에 생년월일이 있으면 바로 조회 (개인정보 동의는 사용자 체크 후)
  });
})();
