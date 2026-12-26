/* 지율 — presidential.html : 대통령·국가리더십 특별관 (5,000,000원 · 출마자/후보자/운동원 3역할 · 팀 궁합) */
(function () {
  'use strict';
  var J = window.JIYUL, E = window.SajuEngine, C = window.JIYUL_CONTENT, JA = window.JIYUL_ANALYSIS;
  var PAY = window.PAYMENT_CONFIG, Store = window.JIYUL_STORE;
  var $ = function (id) { return document.getElementById(id); };
  var esc = J.esc;
  var state = { result: null, input: null, partnerR: null, input2: null, role: 'aspirant' };

  function fillSelects() {
    var ys = $('pYearSel'), ms = $('pMonthSel');
    for (var i = 2035; i >= 1900; i--) { var o = document.createElement('option'); o.value = i; o.textContent = i + '년'; ys.appendChild(o); }
    for (var m = 1; m <= 12; m++) { var om = document.createElement('option'); om.value = m; om.textContent = m + '월'; ms.appendChild(om); }
    ys.value = '1970'; ms.value = '1'; refreshDays(); $('pDaySel').value = '1';
  }
  function calendar() { return document.querySelector('input[name="pcalendar"]:checked').value; }
  function refreshDays() {
    var ds = $('pDaySel'), keep = ds.value;
    var y = parseInt($('pYearSel').value, 10), m = parseInt($('pMonthSel').value, 10), max;
    if (calendar() === 'lunar') {
      var L = window.SAJU_LUNAR_DATA, row = L.rows[y - L.startYear];
      var mask = row ? parseInt(row.slice(10, 13), 16) : 0, leapMonth = row ? parseInt(row.slice(8, 10), 10) : 0;
      if ($('pLeapChk').checked && leapMonth === m) max = row.slice(13, 14) === '1' ? 30 : 29;
      else max = ((mask >> (m - 1)) & 1) ? 30 : 29;
    } else max = new Date(y, m, 0).getDate();
    ds.innerHTML = '';
    for (var d = 1; d <= max; d++) { var o = document.createElement('option'); o.value = d; o.textContent = d + '일'; ds.appendChild(o); }
    if (keep && parseInt(keep, 10) <= max) ds.value = keep;
  }
  function role() { return (document.querySelector('input[name="role"]:checked') || {}).value || 'aspirant'; }
  function readMain() {
    var unk = $('pTimeUnknownChk').checked, tv = $('pExactTime').value || '';
    var sp = tv ? tv.split(':') : ['0', '0'];
    return {
      name: ($('pNameInput').value || '').trim(),
      gender: (document.querySelector('input[name="pgender"]:checked') || {}).value || 'M',
      calendar: calendar(), leap: calendar() === 'lunar' && $('pLeapChk').checked,
      year: parseInt($('pYearSel').value, 10), month: parseInt($('pMonthSel').value, 10), day: parseInt($('pDaySel').value, 10),
      timeKnown: !unk && !!tv, hour: parseInt(sp[0], 10) || 0, minute: parseInt(sp[1], 10) || 0, tstAdjust: $('pTstChk').checked
    };
  }
  function readPartner() {
    if (!$('partnerOn').checked) return null;
    var v = $('ptBirthInput').value;
    if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return { error: '상대 생년월일을 입력해 주세요.' };
    var p = v.split('-'), tv = $('ptTimeInput').value || '';
    var sp = tv ? tv.split(':') : ['0', '0'];
    return {
      name: ($('ptNameInput').value || '').trim(),
      gender: (document.querySelector('input[name="ptgender"]:checked') || {}).value || 'M',
      calendar: 'solar', leap: false, year: parseInt(p[0], 10), month: parseInt(p[1], 10), day: parseInt(p[2], 10),
      timeKnown: !!tv, hour: parseInt(sp[0], 10) || 0, minute: parseInt(sp[1], 10) || 0, tstAdjust: false
    };
  }

  function pillarCard(label, p, isDay) {
    if (!p) return '<div class="pillar"><div class="plbl">' + label + '</div><div class="pempty">시각 모름<br>3주 6자</div></div>';
    var hid = (p.hidden || []).map(function (h) { return '<span class="el-' + h.elem + '">' + h.hanja + '</span> ' + h.tenGod; }).join(' · ');
    return '<div class="pillar' + (isDay ? ' is-day' : '') + '"><div class="plbl">' + label + (isDay ? ' · 일간' : '') + '</div>' +
      '<div class="pgan notranslate">' + p.stemHanja + p.branchHanja + '</div>' +
      '<div class="ptg">' + (isDay ? '일간(나)' : p.tenGodStem) + ' · ' + p.tenGodBranch + '</div>' +
      '<div class="phid">' + hid + '</div></div>';
  }
  function elementsHTML(r) {
    var max = Math.max.apply(null, r.elements.counts) || 1;
    return r.elements.counts.map(function (c, i) {
      return '<div class="el-bar-row"><span class="el-' + i + '">' + E.ELEM_HANJA[i] + '(' + E.ELEM_KO[i] + ')</span><span class="el-bar"><i class="e' + i + '" style="width:' + Math.round(c / max * 100) + '%"></i></span><span>' + c + '개 · ' + r.elements.pct[i] + '%</span></div>';
    }).join('');
  }

  function render() {
    var r = state.result, rl = C.ROLES[state.role] || C.ROLES.aspirant;
    $('presRoleTitle').textContent = rl.icon + ' ' + rl.name + ' — ' + rl.stage;
    $('presBirth').textContent = (r.name ? r.name + ' · ' : '') + r.birthText + ' · ' + rl.name;
    $('presSummary').textContent = JA.oneLiner(r) + (state.partnerR ? ' · 상대: ' + state.partnerR.pillars.day.hanja + '일주(' + E.STEMS[state.partnerR.dayMaster.stem] + ')' : '');
    $('presPillars').innerHTML = pillarCard('년주', r.pillars.year) + pillarCard('월주', r.pillars.month) + pillarCard('일주', r.pillars.day, true) + pillarCard('시주', r.pillars.hour);
    $('presEls').innerHTML = elementsHTML(r);
    $('presTg').innerHTML = E.TEN_GODS.map(function (g) { var n = r.tenGodCounts[g] || 0; return '<li class="' + (n ? '' : 'zero') + '">' + g + ' <b>' + n + '</b></li>'; }).join('');
    $('presStats').innerHTML =
      '<div class="mini-stat"><small>신강·신약</small><strong>' + r.strength.label + ' ' + r.strength.ratio + '%</strong></div>' +
      '<div class="mini-stat"><small>보완 오행</small><strong>' + r.lucky.elemHanja + '(' + r.lucky.elemKo + ')</strong></div>' +
      '<div class="mini-stat"><small>대운</small><strong>' + r.daeun.direction + ' · ' + r.daeun.ageText + '</strong></div>' +
      '<div class="mini-stat"><small>2027 세운</small><strong>' + r.sewoon.ganji + '</strong></div>';
    $('presPreview').innerHTML = JA.presidentialPreview(r, state.role);
    $('presScore').innerHTML = JA.scoreBars(r, ['presidential', 'election', 'career']);
    var secs = JA.buildPresidentialReport(r, state.role, state.partnerR);
    $('presDetailContent').innerHTML = secs.map(function (s) { return '<h4>' + esc(s.title) + '</h4>' + s.html; }).join('');
    $('presDetailWrap').classList.remove('is-unlocked');
    $('presResult').hidden = false;
    renderRecent();
  }

  function submitForm(ev) {
    if (ev) ev.preventDefault();
    var msg = $('presMsg');
    if (!$('presConsentChk').checked) { msg.textContent = '조회·기록 저장을 위해 「[필수] 상담·풀이 기록 저장 및 개인정보 수집·이용 동의」에 체크해 주세요.'; msg.className = 'form-msg is-err'; return; }
    var optIn = $('presAlertChk').checked, contact = ($('presAlertContact').value || '').trim();
    if (optIn && !contact) { msg.textContent = '주요 전환점 알림을 받으시려면 이메일 또는 연락처를 입력해 주세요. (원치 않으시면 체크 해제)'; msg.className = 'form-msg is-err'; return; }
    var input = readMain(); state.role = role();
    var r = E.compute(input);
    if (!r || !r.ok) { msg.textContent = '생년월일을 다시 확인해 주세요.'; msg.className = 'form-msg is-err'; return; }
    var pin = readPartner(), pr = null;
    if (pin) {
      if (pin.error) { msg.textContent = pin.error; msg.className = 'form-msg is-err'; return; }
      var r2 = E.compute(pin);
      if (!r2 || !r2.ok) { msg.textContent = '상대 생년월일을 다시 확인해 주세요.'; msg.className = 'form-msg is-err'; return; }
      pr = r2; state.input2 = pin;
    } else { state.input2 = null; }
    msg.textContent = ''; msg.className = 'form-msg';
    state.result = r; state.input = input; state.partnerR = pr;
    var p = r.pillars;
    J.saveReading({
      name: input.name, gender: input.gender, calendar: input.calendar, leap: !!input.leap,
      birth: input.year + '-' + J.pad2(input.month) + '-' + J.pad2(input.day),
      time: input.timeKnown ? J.pad2(input.hour) + ':' + J.pad2(input.minute) : '', timeKnown: input.timeKnown,
      category: 'presidential', mode: 'presidential', role: state.role,
      pillars: [p.year.hanja, p.month.hanja, p.day.hanja, p.hour ? p.hour.hanja : ''].join(' ').trim(),
      birthText: r.birthText, summary: JA.oneLiner(r) + ' / 역할: ' + (C.ROLES[state.role] || {}).name,
      alertOptIn: optIn, alertContact: contact, input: input
    });
    render();
    try { $('presResult').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { $('presResult').scrollIntoView(); }
  }

  function onPay() {
    J.openPaymentModal({
      title: '지율 대통령 · 국가리더십 특별관', price: PAY.presidentialPrice,
      desc: '출마자 · 후보자 · 운동원 역할별 심층 풀이 · 장기 대운(10년)·세운·월운 · 오행 보완 · 팀 궁합. 고액 결제는 카드사 한도·PG 심사를 고려해 신용카드 · 가상계좌 · 계좌이체 · 무통장입금을 병행 안내합니다.',
      url: PAY.presidentialUrl,
      unlinked: '500만 원 고액 온라인 결제는 PG사 1회 결제 한도 및 추가 심사가 필요합니다. 카드결제 상담 · 가상계좌/무통장 확인 · 신규 PG 승인 후 즉시 가동합니다. (고객센터 054-443-6655)',
      honest: '결제 확인 전에는 리포트가 열리지 않습니다. 환불 규정: 리포트 개시 전 전액 환불, 개시 후에는 제공된 단계에 따라 공제·환불 불가. (가짜 결제 성공 처리 없음)',
      claimType: 'presidential', claimLabel: '대통령·국가리더십 특별관 5,000,000원',
      legal: C.ELECTION.legal
    });
  }

  function gotoCivil(method) {
    if (!state.result) return;
    var r = state.result, d = JA.derive(r), p = r.pillars, rl = C.ROLES[state.role] || C.ROLES.aspirant;
    var draft = {
      source: 'presidential', method: method === 'inperson' ? 'inperson' : 'video',
      name: state.input.name || '', gender: state.input.gender,
      birth: state.input.year + '-' + J.pad2(state.input.month) + '-' + J.pad2(state.input.day),
      calendar: state.input.calendar, leap: !!state.input.leap, timeKnown: state.input.timeKnown,
      field: '대통령·국가리더십 특별관 — ' + rl.name + ' (' + rl.stage + ')',
      category: 'presidential', mode: 'presidential', role: state.role,
      memo: ($('presMemo').value || '').trim(),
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
        summary: JA.oneLiner(r) + ' / 역할: ' + rl.name,
        partner: state.partnerR ? { name: state.input2.name, pillars: state.partnerR.pillars.day.hanja, birthText: state.partnerR.birthText } : null
      },
      input: state.input, createdAt: new Date().toISOString()
    };
    Store.set(Store.keys.draft, draft);
    location.href = 'consultation.html?mode=' + draft.method;
  }

  function renderRecent() {
    var box = $('presRecent'); if (!box) return;
    var list = J.listReadings().slice().reverse().slice(0, 4);
    box.innerHTML = list.length ? list.map(function (x) {
      return '<div class="list-item"><div class="li-head"><h4>' + esc(x.name || '이름 없음') + ' · ' + esc(x.birthText) + '</h4><span class="badge badge-gold">' + esc((C.ROLES[x.role] || {}).name || '대통령 특별관') + '</span></div><div class="li-meta notranslate">' + esc(x.pillars) + ' · ' + J.fmtDateTime(x.createdAt) + '</div></div>';
    }).join('') : '<div class="empty">아직 저장된 조회 기록이 없습니다.</div>';
  }

  J.ready(function () {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
    fillSelects();
    document.querySelectorAll('input[name="pcalendar"]').forEach(function (x) { x.addEventListener('change', function () { var l = calendar() === 'lunar'; $('pLeapWrap').hidden = !l; if (!l) $('pLeapChk').checked = false; refreshDays(); }); });
    $('pLeapChk').addEventListener('change', refreshDays);
    $('pYearSel').addEventListener('change', refreshDays);
    $('pMonthSel').addEventListener('change', refreshDays);
    $('pTimeUnknownChk').addEventListener('change', function () { $('pExactTime').disabled = $('pTimeUnknownChk').checked; });
    $('partnerOn').addEventListener('change', function () { $('partnerFields').hidden = !$('partnerOn').checked; });
    $('presForm').addEventListener('submit', submitForm);
    $('presResetBtn').addEventListener('click', function () { $('presResult').hidden = true; state.result = null; $('presFormCard').scrollIntoView({ behavior: 'smooth' }); });
    $('presPayBtn').addEventListener('click', onPay);
    $('presVipVideo').addEventListener('click', function () { gotoCivil('video'); });
    $('presVipInperson').addEventListener('click', function () { gotoCivil('inperson'); });
    $('presCopyBtn').addEventListener('click', function () { if (!state.result) return; J.copy(JA.buildText(state.result, 'election')).then(function (ok) { J.toast(ok ? J.t('common.copied') : '복사에 실패했습니다.'); }); });
    $('presPrintBtn').addEventListener('click', function () { J.printPage(); });
    $('presIcsBtn').addEventListener('click', function () { if (!state.result) return; J.downloadICS('jiyul-전환점알림-' + state.input.year + '.ics', JA.icsEvents(state.result)); J.toast('캘린더 파일(.ics)을 내려받았습니다.'); });
    $('presAgainBtn').addEventListener('click', function () { $('presFormCard').scrollIntoView({ behavior: 'smooth' }); });
    $('presClearReadings').addEventListener('click', function () { if (!window.confirm('이 브라우저에 저장된 최근 조회 기록과 전환점 알림 동의를 모두 삭제할까요?')) return; J.clearReadings(); renderRecent(); J.toast('조회 기록을 초기화했습니다.'); });
    renderRecent();
  });
})();
