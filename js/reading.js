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
    state.sections = secs;
    state.catTitle = mode === 'election' ? CAT_LABEL.election : CAT_LABEL[cat];
    syncUnlockUI();
    preparePrintMeta();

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
      PAY.verify(q[PAY.reportOrderParam]).then(function (ok) { if (ok) { state.unlocked = true; syncUnlockUI(); } });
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

  /* ═════════════ 결과지 받기 — PDF(A4 인쇄) · 사진(PNG, Canvas 2D 직접 렌더) ═════════════
   *  · 결제 완료(열람 승인, state.unlocked) 전에는 버튼 비활성 + 클릭 시 결제 안내로 이동
   *  · 외부 라이브러리 없이 브라우저 내장 Canvas 2D API로 지율 디자인 카드/전체 리포트 PNG 생성
   *  · PDF: body.page-reading 전용 @media print 레이아웃 + window.print() → A4 PDF 저장
   */
  var C_SERIF = '"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo","Batang",Georgia,serif';
  var C_SANS = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  var CLR = {
    navy: '#0F1B2D', navy2: '#16263d', navy3: '#1f3450',
    gold: '#C8A24A', gold2: '#e3c77c', goldDeep: '#8e6c22',
    ivory: '#FAF6EE', paper: '#fffdf8', ink: '#1c2433', ink2: '#3a4457', muted: '#5f6878',
    line: '#e3dccb', line2: '#d2c7ae', red: '#B82924', redDeep: '#a3261f',
    green: '#2f7d5b'
  };
  var ELEM_HEX = ['#2f8f4e', '#c8452c', '#b8860b', '#8a8f98', '#1f3a5f'];

  var _mCtx = null;
  function mctx() { if (!_mCtx) _mCtx = document.createElement('canvas').getContext('2d'); return _mCtx; }
  function fontOf(size, weight, family) { return (weight || 500) + ' ' + size + 'px ' + (family || C_SANS); }
  function measure(text, size, weight, family) {
    var c = mctx(); c.font = fontOf(size, weight, family);
    return c.measureText(String(text == null ? '' : text)).width;
  }

  /* 측정 전용(ctx=null)으로도 동작하는 페인터 — 1차 측정 패스에서 높이를 구한다 */
  function Painter(ctx) { this.ctx = ctx; }
  Painter.prototype.roundPath = function (x, y, w, h, r) {
    var c = this.ctx; r = Math.min(r || 0, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  };
  Painter.prototype.rect = function (x, y, w, h, fill, stroke, lw, r) {
    var c = this.ctx; if (!c) return this;
    c.save();
    if (r) this.roundPath(x, y, w, h, r); else { c.beginPath(); c.rect(x, y, w, h); }
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
    c.restore(); return this;
  };
  Painter.prototype.line = function (x1, y1, x2, y2, color, lw, dash) {
    var c = this.ctx; if (!c) return this;
    c.save(); c.beginPath(); c.strokeStyle = color || CLR.line; c.lineWidth = lw || 1;
    if (dash) c.setLineDash(dash);
    c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); return this;
  };
  Painter.prototype.circle = function (cx, cy, r, fill, stroke, lw) {
    var c = this.ctx; if (!c) return this;
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
    c.restore(); return this;
  };
  Painter.prototype.text = function (s, x, y, o) {
    o = o || {}; var c = this.ctx; if (!c) return this;
    c.save();
    c.font = fontOf(o.size || 22, o.weight || 600, o.family || C_SANS);
    c.fillStyle = o.color || CLR.ink;
    c.textAlign = o.align || 'left';
    c.textBaseline = o.baseline || 'middle';
    if (o.maxWidth) c.fillText(String(s == null ? '' : s), x, y, o.maxWidth);
    else c.fillText(String(s == null ? '' : s), x, y);
    c.restore(); return this;
  };

  /* 줄바꿈(한국어 어절 우선, 긴 토큰은 글자 단위 분할) */
  function wrapText(text, maxW, size, weight, family) {
    var out = [];
    String(text == null ? '' : text).split('\n').forEach(function (para) {
      if (!para) { out.push(''); return; }
      var tokens = para.match(/\S+\s*/g) || [];
      var line = '';
      function pushLine() { out.push(line.replace(/\s+$/, '')); line = ''; }
      tokens.forEach(function (tk) {
        if (measure(line + tk, size, weight, family) <= maxW) { line = line + tk; return; }
        if (line) pushLine();
        var clean = tk.replace(/^\s+/, '');
        if (measure(clean, size, weight, family) <= maxW) { line = clean; return; }
        var seg = '';
        Array.from(clean).forEach(function (ch) {
          if (seg && measure(seg + ch, size, weight, family) > maxW) { out.push(seg); seg = ''; }
          seg += ch;
        });
        line = seg;
      });
      if (line) pushLine();
    });
    return out;
  }

  /* 굵기 섞인 인라인 조각(runs)을 줄바꿈 */
  function wrapRuns(runs, maxW, size, family) {
    var lines = [], cur = [], curW = 0;
    function wOf(t, bold) { return measure(t, size, bold ? 800 : 500, family); }
    runs.forEach(function (run) {
      String(run.text == null ? '' : run.text).split('\n').forEach(function (seg, si) {
        if (si > 0) { lines.push(cur); cur = []; curW = 0; }
        if (!seg) return;
        var tokens = seg.match(/\S+\s*/g) || [];
        tokens.forEach(function (tk) {
          var tw = wOf(tk, run.bold);
          if (curW + tw <= maxW) { cur.push({ text: tk, bold: run.bold }); curW += tw; return; }
          if (cur.length) { lines.push(cur); cur = []; curW = 0; }
          var clean = tk.replace(/^\s+/, '');
          if (wOf(clean, run.bold) <= maxW) { cur.push({ text: clean, bold: run.bold }); curW = wOf(clean, run.bold); return; }
          var s = '';
          Array.from(clean).forEach(function (ch) {
            var cw = wOf(ch, run.bold);
            if (s && curW + cw > maxW) { cur.push({ text: s, bold: run.bold }); lines.push(cur); cur = []; curW = 0; s = ''; }
            s += ch; curW += cw;
          });
          if (s) cur.push({ text: s, bold: run.bold });
        });
      });
    });
    if (cur.length) lines.push(cur);
    return lines;
  }

  function drawRuns(P, runs, x, yTop, lineH, size, color, colorBold, align, width) {
    if (!P.ctx || !runs.length) return;
    var c = P.ctx, totalW = 0;
    runs.forEach(function (r) { totalW += measure(r.text, size, r.bold ? 800 : 500, C_SANS); });
    var cx = x + (align === 'center' ? Math.max(0, (width - totalW) / 2) : align === 'right' ? Math.max(0, width - totalW) : 0);
    c.save(); c.textBaseline = 'middle'; c.textAlign = 'left';
    runs.forEach(function (r) {
      c.font = fontOf(size, r.bold ? 800 : 500, C_SANS);
      c.fillStyle = r.bold ? (colorBold || color) : color;
      c.fillText(r.text, cx, yTop + lineH / 2);
      cx += measure(r.text, size, r.bold ? 800 : 500, C_SANS);
    });
    c.restore();
  }

  /* 「王」 원형 낙관(인장) */
  function drawSeal(P, cx, cy, r, color) {
    color = color || CLR.red;
    P.circle(cx, cy, r, null, color, Math.max(2.5, r * 0.075));
    P.circle(cx, cy, r * 0.88, null, color, Math.max(1, r * 0.028));
    if (P.ctx) {
      var c = P.ctx; c.save(); c.setLineDash([Math.max(2, r * 0.06), Math.max(3, r * 0.09)]);
      c.beginPath(); c.arc(cx, cy, r * 0.63, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = Math.max(1, r * 0.03); c.stroke(); c.restore();
    }
    P.text('王', cx, cy + r * 0.05, { size: Math.round(r * 0.94), weight: 800, family: C_SERIF, color: color, align: 'center' });
    P.text('知律', cx, cy - r * 0.68, { size: Math.max(9, Math.round(r * 0.155)), weight: 800, family: C_SERIF, color: color, align: 'center' });
    P.text('JIYUL', cx, cy + r * 0.77, { size: Math.max(8, Math.round(r * 0.15)), weight: 800, family: C_SANS, color: color, align: 'center' });
  }

  function fmtStamp(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + J.pad2(d.getMonth() + 1) + '-' + J.pad2(d.getDate()) + ' ' + J.pad2(d.getHours()) + ':' + J.pad2(d.getMinutes());
  }

  /* ── 상단 브랜드 밴드 (네이비 + 골드 프레임 + 王 인장) ── */
  function drawBrandHeader(P, W, catTitle, stamp, H) {
    if (H) {
      var c = P.ctx;
      var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16263d'); g.addColorStop(0.4, '#0F1B2D'); g.addColorStop(1, '#0b1525');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      P.rect(20, 20, W - 40, H - 40, null, 'rgba(200,162,74,0.92)', 3);
      P.rect(30, 30, W - 60, H - 60, null, 'rgba(200,162,74,0.32)', 1.2);
    }
    drawSeal(P, 104, 96, 46, CLR.gold2);
    P.text('지율 JIYUL 知律', 168, 78, { size: 42, weight: 800, family: C_SERIF, color: '#ffffff' });
    P.text('정밀 만세력 사주풀이 결과지', 168, 118, { size: 19, weight: 600, color: '#c8d3e6' });
    P.text(catTitle || '사주풀이', W - 64, 78, { size: 25, weight: 800, family: C_SERIF, color: CLR.gold2, align: 'right' });
    P.text('발급 ' + stamp + ' · jiyul.dangttuk.kr', W - 64, 116, { size: 17, weight: 600, color: '#a9b6cd', align: 'right' });
  }

  function sectionLabel(P, text, x, y, size) {
    size = size || 24;
    P.rect(x, y + 2, 7, size + 8, CLR.gold, null, 0, 3);
    P.text(text, x + 20, y + (size + 8) / 2 + 2, { size: size, weight: 800, family: C_SERIF, color: CLR.navy });
    return y + size + 24;
  }

  function drawPillars(P, r, x, y, w) {
    var gap = 14, bw = (w - gap * 3) / 4, bh = 176;
    var defs = [['년주 (年柱)', r.pillars.year, false], ['월주 (月柱)', r.pillars.month, false], ['일주 (日柱)', r.pillars.day, true], ['시주 (時柱)', r.pillars.hour, false]];
    defs.forEach(function (d, i) {
      var bx = x + i * (bw + gap), p = d[1];
      P.rect(bx, y, bw, bh, d[2] ? '#fffaf0' : '#ffffff', d[2] ? CLR.gold : CLR.line2, d[2] ? 2.4 : 1.6, 16);
      P.text(d[0], bx + bw / 2, y + 28, { size: 18, weight: 800, color: CLR.muted, align: 'center' });
      if (!p) {
        P.text('시각 모름', bx + bw / 2, y + 80, { size: 22, weight: 700, color: CLR.muted, align: 'center' });
        P.text('3주 6자', bx + bw / 2, y + 112, { size: 18, weight: 600, color: CLR.muted, align: 'center' });
        return;
      }
      P.text(p.hanja, bx + bw / 2, y + 84, { size: 58, weight: 800, family: C_SERIF, color: CLR.navy, align: 'center' });
      P.text((d[2] ? '일간(나)' : p.tenGodStem) + ' · ' + p.tenGodBranch, bx + bw / 2, y + 128, { size: 18, weight: 800, color: CLR.goldDeep, align: 'center', maxWidth: bw - 12 });
      var hid = (p.hidden || []).map(function (h) { return h.hanja + ' ' + h.tenGod; }).join(' · ');
      if (hid) P.text(hid, bx + bw / 2, y + 154, { size: 13.5, weight: 600, color: CLR.muted, align: 'center', maxWidth: bw - 14 });
    });
    return y + bh + 10;
  }

  function drawElemRows(P, r, x, y, w) {
    var max = Math.max.apply(null, r.elements.counts) || 1;
    var rowH = 44, labelW = 150, valW = 130, barW = w - labelW - valW - 20;
    for (var i = 0; i < 5; i++) {
      var yy = y + i * rowH;
      P.text(E.ELEM_HANJA[i] + '(' + E.ELEM_KO[i] + ')', x + labelW - 12, yy + rowH / 2, { size: 21, weight: 800, color: ELEM_HEX[i], align: 'right' });
      P.rect(x + labelW, yy + rowH / 2 - 9, barW, 18, '#eee6d3', null, 0, 9);
      if (r.elements.counts[i] > 0) P.rect(x + labelW, yy + rowH / 2 - 9, Math.max(6, Math.round(barW * r.elements.counts[i] / max)), 18, ELEM_HEX[i], null, 0, 9);
      P.text(r.elements.counts[i] + '개 · ' + r.elements.pct[i] + '%', x + labelW + barW + 14, yy + rowH / 2, { size: 19, weight: 700, color: CLR.ink2 });
    }
    return y + 5 * rowH;
  }

  function scoreItems(r, cat, mode) {
    var S = JA.scores(r), out = [];
    if (mode === 'election') {
      out.push({ label: '선거·관운·리더십', v: S.election });
      out.push({ label: '총운', v: S.general });
      out.push({ label: '재물운', v: S.wealth });
      out.push({ label: '직업·사업운', v: S.career });
      return out;
    }
    if (cat && cat !== 'general') {
      var v = (C.TOPICS && C.TOPICS[cat] && JA.topicScore) ? JA.topicScore(r, cat) : S[cat];
      if (v == null) v = S.general;
      out.push({ label: (JA.scoreLabels[cat] || CAT_LABEL[cat] || cat) + ' 참고 점수', v: v });
      out.push({ label: '총운', v: S.general });
      out.push({ label: '재물운', v: S.wealth });
      out.push({ label: '직업·사업운', v: S.career });
      return out;
    }
    out.push({ label: '총운', v: S.general });
    out.push({ label: '재물운', v: S.wealth });
    out.push({ label: '직업·사업운', v: S.career });
    out.push({ label: '건강운', v: S.health });
    out.push({ label: '애정·인연운', v: S.love });
    return out;
  }

  function drawScoreRows(P, r, cat, mode, x, y, w) {
    var items = scoreItems(r, cat, mode);
    var rowH = 44, labelW = 290, valW = 100, barW = w - labelW - valW - 20;
    items.forEach(function (it, i) {
      var yy = y + i * rowH, v = Math.max(0, Math.min(100, it.v || 0));
      P.text(it.label, x + labelW - 14, yy + rowH / 2, { size: 20, weight: 700, color: CLR.ink, align: 'right', maxWidth: labelW - 22 });
      P.rect(x + labelW, yy + rowH / 2 - 9, barW, 18, '#eee6d3', null, 0, 9);
      if (v > 0) P.rect(x + labelW, yy + rowH / 2 - 9, Math.max(6, Math.round(barW * v / 100)), 18, CLR.gold, null, 0, 9);
      P.text(v + '점', x + labelW + barW + 14, yy + rowH / 2, { size: 20, weight: 800, color: CLR.goldDeep });
    });
    return y + items.length * rowH;
  }

  function drawKvList(P, pairs, x, y, w, o) {
    o = o || {}; var size = o.size || 21, lineH = Math.round(size * 1.55), labelW = o.labelW || Math.min(240, Math.round(w * 0.30));
    var yy = y;
    pairs.forEach(function (pr) {
      var lines = wrapText(pr[1] == null ? '' : pr[1], w - labelW - 12, size, pr[2] ? 800 : 600, C_SANS);
      if (!lines.length) lines = [''];
      P.text(pr[0], x, yy + lineH / 2, { size: size - 1, weight: 800, color: CLR.goldDeep, maxWidth: labelW - 8 });
      lines.forEach(function (ln) { P.text(ln, x + labelW + 12, yy + lineH / 2, { size: size, weight: pr[2] ? 800 : 600, color: pr[2] ? CLR.navy : CLR.ink }); yy += lineH; });
      yy += 4;
    });
    return yy;
  }

  function drawMoneyGuide(P, r, x, y, w) {
    var g = null; try { g = JA.moneyGuide ? JA.moneyGuide(r) : null; } catch (e) { g = null; }
    if (!g) return y;
    var pad = 20, pairs = [
      ['재물이 모이는 방향', g.wealthHanja + '(' + g.wealthKo + ') → ' + g.wealthDir + '  ·  보완 방향 ' + g.luckyDir + '(' + g.luckyElemKo + ')', true],
      ['돈이 들어오기 좋은 달', g.goodMonths.length ? g.goodMonths.join(', ') : '—', false],
      ['지출·투자 조심할 달', g.badMonths.length ? g.badMonths.join(', ') : '—', false],
      ['나에게 맞는 돈 버는 방식', g.styleLabel, false]
    ];
    var PM = new Painter(null);
    var innerH = drawKvList(PM, pairs, 0, 0, w - pad * 2, { size: 21 });
    var bh = innerH + pad * 2 - 8;
    P.rect(x, y, w, bh, '#fff8e8', CLR.gold, 2, 16);
    drawKvList(P, pairs, x + pad, y + pad, w - pad * 2, { size: 21 });
    return y + bh + 14;
  }

  function tenGodLine(r) {
    return E.TEN_GODS.filter(function (g) { return (r.tenGodCounts[g] || 0) > 0; }).map(function (g) { return g + ' ' + r.tenGodCounts[g]; }).join(' · ') || '—';
  }

  /* ── 공통 개요(이름·총평·사주원국표·오행·점수·십신·돈 방향) ── */
  function drawOverview(P, r, info, ix, y, iw) {
    P.text(r.name ? (r.name + ' 님') : '사주 풀이 결과', ix, y + 30, { size: 42, weight: 800, family: C_SERIF, color: CLR.navy, maxWidth: iw - 140 });
    P.text(r.gender === 'F' ? '여(女)' : '남(男)', ix + iw, y + 30, { size: 22, weight: 800, color: CLR.goldDeep, align: 'right' });
    y += 58;
    P.text(r.birthText, ix, y + 16, { size: 22, weight: 600, color: CLR.ink2, maxWidth: iw });
    y += 44;

    var sumText = JA.oneLiner(r);
    var sumLines = wrapText(sumText, iw - 36, 25, 800, C_SANS);
    var sumH = sumLines.length * 40 + 28;
    P.rect(ix, y, iw, sumH, '#f7f1e2', CLR.line, 1.5, 14);
    sumLines.forEach(function (ln, i) { P.text(ln, ix + 18, y + 14 + i * 40 + 20, { size: 25, weight: 800, color: CLR.navy3 }); });
    y += sumH + 26;

    y = sectionLabel(P, '4주 8자 (四柱八字)', ix, y);
    y = drawPillars(P, r, ix, y, iw) + 18;

    y = sectionLabel(P, '오행 분포', ix, y);
    y = drawElemRows(P, r, ix, y, iw) + 16;

    y = sectionLabel(P, '참고 점수 (0~100)', ix, y);
    y = drawScoreRows(P, r, info.cat, info.mode, ix, y, iw) + 8;

    P.text('※ 점수는 명리 규칙에 따른 참고 지표로 미래를 예측·보증하지 않습니다.', ix, y + 10, { size: 16, weight: 600, color: CLR.muted, maxWidth: iw });
    y += 34;
    P.text('십신: ' + tenGodLine(r), ix, y + 14, { size: 20, weight: 700, color: CLR.ink2, maxWidth: iw });
    P.text('신강·신약: ' + r.strength.label + ' (' + r.strength.ratio + '%)  ·  보완 오행: ' + r.lucky.elemHanja + '(' + r.lucky.elemKo + ')  ·  2027 정미년 세운: ' + r.sewoon.tenGodStem + '·' + r.sewoon.tenGodBranch, ix, y + 46, { size: 19, weight: 700, color: CLR.ink2, maxWidth: iw });
    y += 78;

    if (info.includeMoney) {
      y = sectionLabel(P, '💰 2027 정미년 돈 방향 · 재물 흐름', ix, y);
      y = drawMoneyGuide(P, r, ix, y, iw) + 6;
    }
    return y;
  }

  /* ── 공통 꼬리말: 법적 고지 + 붉은 王 낙관 ── */
  function drawCardFooter(P, ix, y, iw, stamp) {
    P.line(ix, y + 6, ix + iw, y + 6, CLR.line2, 1.5);
    y += 24;
    var legalLines = wrapText('※ ' + J.t('ls.text'), iw, 16.5, 600, C_SANS);
    legalLines.forEach(function (ln, i) { P.text(ln, ix, y + 12 + i * 26, { size: 16.5, weight: 600, color: CLR.muted }); });
    y += legalLines.length * 26 + 16;
    drawSeal(P, ix + 44, y + 44, 42, CLR.red);
    P.text('知律 · 지율 (JIYUL) 정품 낙관', ix + 104, y + 32, { size: 22, weight: 800, family: C_SERIF, color: CLR.redDeep });
    P.text('발급 ' + stamp + ' · jiyul.dangttuk.kr · © 2026 JIYUL 知律', ix + 104, y + 62, { size: 17, weight: 600, color: CLR.muted });
    y += 96;
    return y + 30;
  }

  /* ── ① 요약 결과지 카드 PNG (1080px 폭) ── */
  function drawSummaryCard(P, r, info, H) {
    var W = 1080, cardX = 28, cardY = 176, pad = 40;
    var ix = cardX + pad, iw = W - (cardX + pad) * 2;
    if (H) {
      drawBrandHeader(P, W, info.catTitle, info.stamp, H);
      P.rect(cardX, cardY, W - cardX * 2, H - cardY - 26, CLR.ivory, CLR.gold, 2, 26);
      if (P.ctx) { var c = P.ctx; c.save(); c.globalAlpha = 0.05; drawSeal(new Painter(c), W / 2, cardY + (H - cardY - 30) / 2, 300, CLR.navy); c.restore(); }
    }
    var y = drawOverview(P, r, { cat: info.cat, mode: info.mode, includeMoney: true }, ix, cardY + pad, iw);
    return drawCardFooter(P, ix, y, iw, info.stamp);
  }

  /* ── HTML → Canvas 흐름 렌더러 (상세 리포트 본문) ── */
  function nodeClass(el) {
    var cn = el.className;
    if (typeof cn !== 'string') cn = (el.getAttribute && el.getAttribute('class')) || '';
    return ' ' + cn + ' ';
  }
  function htmlContainer(html) { var d = document.createElement('div'); d.innerHTML = html || ''; return d; }

  function inlineRuns(node, bold, out) {
    out = out || []; bold = !!bold;
    var kids = node.childNodes || [];
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i];
      if (n.nodeType === 3) {
        var t = (n.nodeValue || '').replace(/\s+/g, ' ');
        if (t) out.push({ text: t, bold: bold });
      } else if (n.nodeType === 1) {
        var tag = (n.tagName || '').toLowerCase();
        if (tag === 'br') { out.push({ text: '\n', bold: bold }); continue; }
        if (tag === 'li') { out.push({ text: '\n• ', bold: bold }); inlineRuns(n, bold, out); out.push({ text: '\n', bold: bold }); continue; }
        var b2 = bold || tag === 'b' || tag === 'strong';
        inlineRuns(n, b2, out);
      }
    }
    return out;
  }

  function flowRuns(P, runs, x, y, w, o) {
    o = o || {}; var size = o.size || 23, lineH = o.lineH || Math.round(size * 1.6);
    var lines = wrapRuns(runs, w, size, C_SANS);
    lines.forEach(function (ln) { drawRuns(P, ln, x, y, lineH, size, CLR.ink, CLR.navy); y += lineH; });
    return y + (o.gap == null ? 8 : o.gap);
  }

  function flowChildren(P, parent, x, y, w, o) {
    var kids = parent.childNodes || [];
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i];
      if (n.nodeType === 3) {
        if (!n.nodeValue || !n.nodeValue.replace(/\s+/g, '')) continue;
        y = flowRuns(P, [{ text: n.nodeValue.replace(/\s+/g, ' '), bold: false }], x, y, w, o);
      } else if (n.nodeType === 1) {
        y = flowEl(P, n, x, y, w, o);
      }
    }
    return y;
  }

  function drawKV(P, el, x, y, w, o) {
    var size = o.kvSize || Math.max(18, (o.size || 23) - 2);
    var lineH = Math.round(size * 1.56);
    var labelW = Math.min(200, Math.round(w * 0.24));
    var bEl = null, kids = el.children;
    for (var i = 0; i < kids.length; i++) { var t = (kids[i].tagName || '').toLowerCase(); if (t === 'b' || t === 'strong') { bEl = kids[i]; break; } }
    var label = bEl ? bEl.textContent.replace(/\s+/g, ' ').trim() : '';
    var clone = el.cloneNode(true);
    for (var k = 0; k < clone.children.length; k++) {
      var tk = (clone.children[k].tagName || '').toLowerCase();
      if (tk === 'b' || tk === 'strong') { clone.children[k].parentNode.removeChild(clone.children[k]); break; }
    }
    var runs = inlineRuns(clone, false, []);
    if (runs.length) runs[0].text = runs[0].text.replace(/^\s+/, '');
    var vx = x + (label ? labelW + 12 : 0), vw = w - (label ? labelW + 12 : 0);
    var lines = wrapRuns(runs, vw, size, C_SANS);
    var yy = y;
    if (label) P.text(label, x, yy + lineH / 2, { size: size - 0.5, weight: 800, color: CLR.goldDeep, maxWidth: labelW - 6 });
    lines.forEach(function (ln) { drawRuns(P, ln, vx, yy, lineH, size, CLR.ink, CLR.navy); yy += lineH; });
    if (!lines.length) yy += lineH;
    return yy + 5;
  }

  function drawScoreGrid(P, el, x, y, w, o) {
    var items = Array.prototype.slice.call(el.querySelectorAll('.score-item'));
    if (!items.length) return flowChildren(P, el, x, y, w, o);
    var rowH = 44, labelW = Math.min(270, Math.round(w * 0.30)), valW = 90, barW = w - labelW - valW - 24;
    items.forEach(function (it) {
      var sm = it.querySelector('small'), st = it.querySelector('strong');
      var label = sm ? sm.textContent.replace(/\s+/g, ' ').trim() : '';
      var valTxt = st ? st.textContent.replace(/\s+/g, ' ').trim() : '';
      var m = valTxt.match(/(\d+)/), v = m ? parseInt(m[1], 10) : 0;
      P.text(label, x + labelW - 12, y + rowH / 2, { size: 20, weight: 700, color: CLR.ink, align: 'right', maxWidth: labelW - 18 });
      P.rect(x + labelW, y + rowH / 2 - 8, barW, 16, '#eee6d3', null, 0, 8);
      if (v > 0) P.rect(x + labelW, y + rowH / 2 - 8, Math.max(6, Math.round(barW * Math.min(100, v) / 100)), 16, CLR.gold, null, 0, 8);
      P.text(valTxt || (v + '점'), x + labelW + barW + 12, y + rowH / 2, { size: 20, weight: 800, color: CLR.goldDeep, maxWidth: valW });
      y += rowH;
    });
    return y + 8;
  }

  function drawChipFlow(P, el, x, y, w, o) {
    var parts = Array.prototype.slice.call(el.children).map(function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    if (!parts.length) return y;
    return flowRuns(P, [{ text: parts.join('  ·  '), bold: false }], x, y, w, o);
  }

  function drawBox(P, el, x, y, w, o, st) {
    var pad = 18;
    var PM = new Painter(null);
    var innerH = flowChildren(PM, el, 0, 0, w - pad * 2, o);
    var bh = innerH + pad * 2 - 8;
    P.rect(x, y, w, bh, st.fill, st.border, 1.6, 14);
    if (st.left) P.rect(x, y + 10, 6, bh - 20, st.left, null, 0, 3);
    flowChildren(P, el, x + pad, y + pad, w - pad * 2, o);
    return y + bh + 12;
  }

  function drawTable(P, table, x, y, w, o) {
    var trs = Array.prototype.slice.call(table.querySelectorAll('tr'));
    if (!trs.length) return y;
    var rows = trs.map(function (tr) {
      return Array.prototype.slice.call(tr.children).map(function (c) {
        return { text: (c.textContent || '').replace(/\s+/g, ' ').trim(), head: (c.tagName || '').toLowerCase() === 'th' };
      });
    });
    var ncol = rows[0].length || 1;
    var ratios = ncol === 5 ? [0.21, 0.11, 0.26, 0.24, 0.18] : rows[0].map(function () { return 1 / ncol; });
    var colW = ratios.map(function (r) { return w * r; });
    var size = Math.max(15, (o.size || 23) - 6), lineH = Math.round(size * 1.45), padX = 8, padY = 7;
    var yy = y;
    rows.forEach(function (row, ri) {
      var cellLines = row.map(function (c, ci) { return wrapText(c.text || ' ', colW[ci] - padX * 2, size, c.head ? 800 : 500, C_SANS); });
      var maxLn = 1; cellLines.forEach(function (l) { if (l.length > maxLn) maxLn = l.length; });
      var rh = maxLn * lineH + padY * 2;
      var bg = row[0].head ? '#f1ead8' : (ri % 2 === 1 ? '#fffdf8' : '#fbf8f1');
      P.rect(x, yy, w, rh, bg, null, 0, 0);
      var cx = x;
      cellLines.forEach(function (lines, ci) {
        lines.forEach(function (ln, li) {
          P.text(ln, cx + padX, yy + padY + li * lineH + lineH / 2, { size: size, weight: row[ci].head ? 800 : 600, color: row[ci].head ? CLR.navy : CLR.ink });
        });
        cx += colW[ci];
      });
      P.line(x, yy + rh, x + w, yy + rh, CLR.line, 1);
      yy += rh;
    });
    P.line(x, y, x + w, y, CLR.line2, 1.5);
    return yy;
  }

  function flowEl(P, el, x, y, w, o) {
    o = o || {};
    var size = o.size || 23, lineH = o.lineH || Math.round(size * 1.6);
    var tag = (el.tagName || '').toLowerCase();
    var cls = nodeClass(el);

    if (tag === 'br') return y;
    if (tag === 'hr') { P.line(x, y + 8, x + w, y + 8, CLR.line2, 1.5); return y + 22; }
    if (tag === 'table') return drawTable(P, el, x, y, w, o) + 10;

    if (cls.indexOf(' table-wrap ') >= 0) {
      var tb = el.querySelector('table');
      return (tb ? drawTable(P, tb, x, y, w, o) : y) + 10;
    }
    if (/^h[1-6]$/.test(tag)) {
      var hs = Math.max(26, size + 6);
      P.text((el.textContent || '').replace(/\s+/g, ' ').trim(), x, y + hs / 2 + 6, { size: hs, weight: 800, family: C_SERIF, color: CLR.navy, maxWidth: w });
      return y + hs + 16;
    }
    if (tag === 'p') return flowRuns(P, inlineRuns(el, false, []), x, y, w, o);

    if (tag === 'ul' || tag === 'ol') {
      var idx = 0;
      Array.prototype.slice.call(el.children).forEach(function (li) {
        if ((li.tagName || '').toLowerCase() !== 'li') return;
        idx++;
        P.text(tag === 'ol' ? (idx + '.') : '•', x + 8, y + lineH / 2, { size: size, weight: 800, color: CLR.goldDeep, align: 'center' });
        var oo = { size: size, lineH: lineH, gap: 4 };
        y = flowRuns(P, inlineRuns(li, false, []), x + 34, y, w - 34, oo);
      });
      return y + 6;
    }
    if (tag === 'div' || tag === 'section' || tag === 'article' || tag === 'blockquote' || tag === 'span') {
      if (cls.indexOf(' kv ') >= 0) return drawKV(P, el, x, y, w, o);
      if (cls.indexOf(' score-grid ') >= 0) return drawScoreGrid(P, el, x, y, w, o);
      if (cls.indexOf(' daeun-flow ') >= 0) return drawChipFlow(P, el, x, y, w, o);
      if (cls.indexOf(' money-guide-card ') >= 0) return drawBox(P, el, x, y, w, o, { fill: '#fff8e8', border: CLR.gold, left: CLR.gold });
      if (cls.indexOf(' safety-box ') >= 0 || cls.indexOf(' note-box ') >= 0) return drawBox(P, el, x, y, w, o, { fill: '#fff8e6', border: '#d9b85a', left: CLR.gold });
      if (tag === 'span') {
        var tx0 = (el.textContent || '').replace(/\s+/g, ' ').trim();
        return tx0 ? flowRuns(P, [{ text: tx0, bold: false }], x, y, w, o) : y;
      }
      return flowChildren(P, el, x, y, w, o);
    }
    if (el.children && el.children.length) return flowChildren(P, el, x, y, w, o);
    var tx = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return tx ? flowRuns(P, [{ text: tx, bold: (tag === 'b' || tag === 'strong') }], x, y, w, o) : y;
  }

  /* ── ② 전체 상세 리포트 PNG (1080px 폭 · 긴 세로 이미지) ── */
  function drawFullReport(P, r, info, H) {
    var W = 1080, cardX = 28, cardY = 176, pad = 40;
    var ix = cardX + pad, iw = W - (cardX + pad) * 2;
    if (H) {
      drawBrandHeader(P, W, info.catTitle, info.stamp, H);
      P.rect(cardX, cardY, W - cardX * 2, H - cardY - 26, CLR.ivory, CLR.gold, 2, 26);
      if (P.ctx) { var c = P.ctx; c.save(); c.globalAlpha = 0.045; drawSeal(new Painter(c), W / 2, cardY + (H - cardY - 30) / 2, 340, CLR.navy); c.restore(); }
    }
    var y = drawOverview(P, r, { cat: info.cat, mode: info.mode, includeMoney: info.cat !== 'newyear' }, ix, cardY + pad, iw);
    y += 6;
    y = sectionLabel(P, '상세 리포트 — ' + info.catTitle, ix, y, 27);
    var o = { size: 23, lineH: 36 };
    (info.sections || []).forEach(function (s) {
      P.text(s.title, ix, y + 22, { size: 30, weight: 800, family: C_SERIF, color: CLR.navy, maxWidth: iw });
      y += 48;
      P.line(ix, y, ix + iw, y, 'rgba(200,162,74,0.6)', 1.5);
      y += 14;
      y = flowChildren(P, htmlContainer(s.html), ix, y, iw, o) + 12;
    });
    return drawCardFooter(P, ix, y, iw, info.stamp);
  }

  /* ── 캔버스 생성(측정 패스 → 실사이즈 캔버스) ── */
  function makeCanvas(drawFn, r, info) {
    var probe = new Painter(null);
    var hEst = Math.ceil(drawFn(probe, r, info, null));
    var H = Math.max(600, Math.min(30000, hEst));
    var cv = document.createElement('canvas'); cv.width = 1080; cv.height = H;
    var ctx = cv.getContext('2d');
    drawFn(new Painter(ctx), r, info, H);
    return cv;
  }
  function exportInfo() {
    return {
      cat: state.category, mode: state.mode,
      catTitle: state.catTitle || (state.mode === 'election' ? CAT_LABEL.election : CAT_LABEL[state.category]),
      stamp: fmtStamp(new Date()), sections: state.sections || []
    };
  }
  function buildSummaryCanvas() { return makeCanvas(drawSummaryCard, state.result, exportInfo()); }
  function buildFullCanvas() { return makeCanvas(drawFullReport, state.result, exportInfo()); }

  /* ── 저장·인쇄 동작 ── */
  function syncUnlockUI() {
    var on = !!(state.result && state.unlocked);
    var dw = $('detailWrap'); if (dw) dw.classList.toggle('is-unlocked', on);
    ['dlPdfBtn', 'dlSummaryBtn', 'dlFullBtn'].forEach(function (id) {
      var b = $(id); if (!b) return;
      b.disabled = !on;
      b.classList.toggle('is-locked', !on);
      if (on) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
    });
    var note = $('dlLockNote'), box = $('downloadBox');
    if (note) { note.textContent = J.t(on ? 'rd.dl.unlocked' : 'rd.dl.locked'); note.className = 'dl-lock' + (on ? ' is-on' : ''); }
    if (box) box.classList.toggle('is-locked', !on);
  }

  function preparePrintMeta() {
    if (!state.result) return;
    var stamp = fmtStamp(new Date());
    var title = (state.mode === 'election' ? CAT_LABEL.election : CAT_LABEL[state.category]) + ' 결과지';
    var birth = (state.result.name ? state.result.name + ' · ' : '') + state.result.birthText;
    var e;
    e = $('printTitle'); if (e) e.textContent = title;
    e = $('printBirth'); if (e) e.textContent = birth;
    e = $('printHeadDate'); if (e) e.textContent = '발급 ' + stamp;
    e = $('printFootDate'); if (e) e.textContent = stamp;
    e = $('printDate'); if (e) e.textContent = stamp + ' 출력';
  }

  function requireUnlocked() {
    if (state.result && state.unlocked) return true;
    J.toast(J.t('rd.dl.lockedToast'));
    var pw = $('paywall');
    if (pw) { try { pw.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e2) { try { pw.scrollIntoView(); } catch (e3) {} } }
    return false;
  }

  function saveBlobFile(blob, filename) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) {} }, 1500);
  }

  function pngFileName(kind) {
    var nm = (state.input && state.input.name) ? String(state.input.name).replace(/[^\w가-힣]+/g, '') : '지율';
    var d = new Date();
    var ymd = d.getFullYear() + J.pad2(d.getMonth() + 1) + J.pad2(d.getDate());
    return '지율_' + (kind === 'summary' ? '요약결과지' : '상세리포트') + '_' + nm + '_' + ymd + '.png';
  }

  function onPdfBtn() {
    if (!requireUnlocked()) return;
    preparePrintMeta();
    var prevTitle = document.title;
    var d = new Date(), ymd = d.getFullYear() + J.pad2(d.getMonth() + 1) + J.pad2(d.getDate());
    var nm = (state.input && state.input.name) ? String(state.input.name).replace(/[^\w가-힣]+/g, '') : '사주';
    try {
      document.title = '지율_결과지_' + nm + '_' + ymd;
      var restore = function () { document.title = prevTitle; window.removeEventListener('afterprint', restore); };
      window.addEventListener('afterprint', restore);
    } catch (e) {}
    J.printPage();
  }

  function onPngBtn(kind) {
    if (!requireUnlocked()) return;
    var btn = kind === 'summary' ? $('dlSummaryBtn') : $('dlFullBtn');
    var key = kind === 'summary' ? 'rd.dl.summary' : 'rd.dl.full';
    if (btn) { btn.textContent = J.t('rd.dl.building'); }
    J.toast(J.t('rd.dl.building'));
    setTimeout(function () {
      function finish() { if (btn) { btn.textContent = J.t(key); btn.disabled = !state.unlocked; } }
      try {
        var cv = kind === 'summary' ? buildSummaryCanvas() : buildFullCanvas();
        var name = pngFileName(kind);
        var fallback = function () {
          try {
            var a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = name;
            document.body.appendChild(a); a.click(); a.remove();
            J.toast('사진(PNG) 파일을 내려받았습니다.');
          } catch (e2) { J.toast('이미지 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.'); }
          finish();
        };
        if (cv.toBlob) {
          cv.toBlob(function (blob) {
            if (blob) { saveBlobFile(blob, name); J.toast('사진(PNG) 파일을 내려받았습니다.'); finish(); }
            else fallback();
          }, 'image/png');
        } else fallback();
      } catch (e) {
        finish();
        J.toast('이미지 생성 중 오류가 발생했습니다. 다시 시도해 주세요.');
      }
    }, 60);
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
    $('dlPdfBtn').addEventListener('click', onPdfBtn);
    $('dlSummaryBtn').addEventListener('click', function () { onPngBtn('summary'); });
    $('dlFullBtn').addEventListener('click', function () { onPngBtn('full'); });
    try { window.addEventListener('beforeprint', preparePrintMeta); } catch (e) {}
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
    syncUnlockUI();
    // URL에 생년월일이 있으면 바로 조회 (개인정보 동의는 사용자 체크 후)
  });

  // 검수·디버그용 핸들(결제 우회 기능 없음 — 열람 승인은 서버 검증 PAY.verify에서만)
  window.JIYUL_READING = {
    _state: state, refreshDownloadUI: syncUnlockUI, preparePrintMeta: preparePrintMeta,
    buildSummaryCanvas: buildSummaryCanvas, buildFullCanvas: buildFullCanvas,
    onPdfBtn: onPdfBtn, onPngBtn: onPngBtn
  };
})();
