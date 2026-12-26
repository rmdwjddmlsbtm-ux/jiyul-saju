/* 지율 — daily.html : 매일 오늘의 사주 알림 (일진 계산·합충·기운 점수·좋은 시간대·매일 알림) */
(function () {
  'use strict';
  var J = window.JIYUL, E = window.SajuEngine, JA = window.JIYUL_ANALYSIS, Store = window.JIYUL_STORE;
  var $ = function (id) { return document.getElementById(id); };
  var PROFILE_KEY = 'jiyul_my_saju_profile_v1';
  var NOTIFY_KEY = 'jiyul_daily_notify_v1';
  var DAILY_TARGETS_KEY = 'jiyul_daily_alert_targets_v1';
  var state = { myR: null, dayOffset: 0, current: null };

  function fillSelects() {
    var ys = $('dYearSel'), ms = $('dMonthSel');
    for (var i = 2035; i >= 1900; i--) { var o = document.createElement('option'); o.value = i; o.textContent = i + '년'; ys.appendChild(o); }
    for (var m = 1; m <= 12; m++) { var om = document.createElement('option'); om.value = m; om.textContent = m + '월'; ms.appendChild(om); }
    ys.value = '1970'; ms.value = '1'; refreshDays(); $('dDaySel').value = '1';
  }
  function calendar() { return document.querySelector('input[name="dcalendar"]:checked').value; }
  function refreshDays() {
    var ds = $('dDaySel'), keep = ds.value;
    var y = parseInt($('dYearSel').value, 10), m = parseInt($('dMonthSel').value, 10), max;
    if (calendar() === 'lunar') {
      var L = window.SAJU_LUNAR_DATA, row = L.rows[y - L.startYear];
      var mask = row ? parseInt(row.slice(10, 13), 16) : 0, leapMonth = row ? parseInt(row.slice(8, 10), 10) : 0;
      if ($('dLeapChk').checked && leapMonth === m) max = row.slice(13, 14) === '1' ? 30 : 29;
      else max = ((mask >> (m - 1)) & 1) ? 30 : 29;
    } else max = new Date(y, m, 0).getDate();
    ds.innerHTML = '';
    for (var d = 1; d <= max; d++) { var o = document.createElement('option'); o.value = d; o.textContent = d + '일'; ds.appendChild(o); }
    if (keep && parseInt(keep, 10) <= max) ds.value = keep;
  }
  function readForm() {
    var unk = $('dTimeUnknownChk').checked, tv = $('dExactTime').value || '';
    var sp = tv ? tv.split(':') : ['0', '0'];
    return {
      name: ($('dName').value || '').trim(),
      gender: (document.querySelector('input[name="dgender"]:checked') || {}).value || 'M',
      calendar: calendar(), leap: calendar() === 'lunar' && $('dLeapChk').checked,
      year: parseInt($('dYearSel').value, 10), month: parseInt($('dMonthSel').value, 10), day: parseInt($('dDaySel').value, 10),
      timeKnown: !unk && !!tv, hour: parseInt(sp[0], 10) || 0, minute: parseInt(sp[1], 10) || 0, tstAdjust: $('dTstChk').checked
    };
  }
  function writeProfile(input, consent) {
    Store.set(PROFILE_KEY, { input: input, consent: !!consent, savedAt: new Date().toISOString() });
  }
  function loadProfile() {
    var p = Store.get(PROFILE_KEY, null);
    if (!p || !p.input) return null;
    var i = p.input;
    $('dName').value = i.name || '';
    if (i.gender === 'F') document.querySelector('input[name="dgender"][value="F"]').checked = true;
    if (i.calendar === 'lunar') { document.querySelector('input[name="dcalendar"][value="lunar"]').checked = true; $('dLeapWrap').hidden = false; }
    $('dYearSel').value = String(i.year); $('dMonthSel').value = String(i.month); refreshDays(); $('dDaySel').value = String(i.day);
    if (i.calendar === 'lunar' && i.leap) { $('dLeapChk').checked = true; refreshDays(); $('dDaySel').value = String(i.day); }
    if (i.timeKnown) { $('dExactTime').value = J.pad2(i.hour) + ':' + J.pad2(i.minute); } else { $('dTimeUnknownChk').checked = true; }
    $('dTstChk').checked = !!i.tstAdjust;
    $('dConsentChk').checked = !!p.consent;
    return i;
  }

  function kstDate(offsetDays) {
    var n = JA.kstNow();
    var dt = new Date(Date.UTC(n.y, n.m - 1, n.d + (offsetDays || 0)));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }

  function barRow(label, v, cls) {
    return '<div class="el-bar-row"><span>' + label + '</span><span class="el-bar"><i class="' + cls + '" style="width:' + v + '%"></i></span><span>' + v + '점</span></div>';
  }

  function renderDay(offset) {
    if (!state.myR) return;
    state.dayOffset = offset;
    J.qsa('#dayTabs button').forEach(function (b) { b.classList.toggle('is-active', String(offset) === b.getAttribute('data-day')); });
    var dt = kstDate(offset), d = JA.daily(dt.y, dt.m, dt.d, state.myR);
    state.current = d;
    $('dDateLabel').textContent = d.date.label + (offset === 0 ? ' — 오늘' : offset === -1 ? ' — 어제' : ' — 내일');
    $('dMyDm').textContent = d.myDm ? ('내 사주: ' + state.myR.birthText + ' · ' + d.myDm) : '';
    $('dScoreNum').textContent = d.score;
    var col = d.score >= 72 ? 'linear-gradient(135deg,#e3c77c,#C8A24A)' : d.score >= 58 ? 'linear-gradient(135deg,#8fb3d9,#2f5f9e)' : 'linear-gradient(135deg,#d8a08e,#a3261f)';
    $('dScoreCircle').style.background = col;
    $('dAdvice').textContent = '오늘의 키워드: ' + d.keyword + ' — ' + d.advice;
    $('dGradeLine').textContent = '오늘의 기운 등급: ' + d.grade + ' · ' + d.relationText;
    $('dYearP').textContent = d.yearPillar; $('dMonthP').textContent = d.monthPillar; $('dDayP').textContent = d.dayPillar;
    $('dTg').textContent = d.tgDay + ' · ' + d.tgBr;

    var rel = '<b>오늘 일진 × 내 사주</b><br>' + J.esc(d.relationText + ' ' + d.advice);
    if (d.interactions.length) {
      rel += '<ul style="margin:8px 0 0;padding-left:18px">' + d.interactions.map(function (it) { return '<li><b>' + J.esc(it.type) + '</b> (' + J.esc(it.target) + ') — ' + J.esc(it.text) + '</li>'; }).join('') + '</ul>';
    } else {
      rel += '<br><span style="color:var(--muted);font-size:12.5px">오늘 일진과 내 일지·년지 사이에 두드러진 합·충·형은 없습니다.</span>';
    }
    $('dRelation').innerHTML = rel;

    $('dCond').innerHTML = barRow('💰 재물', d.cond.wealth, 'e1') + barRow('💼 업무', d.cond.work, 'e0') + barRow('🌿 건강', d.cond.health, 'e2') + barRow('🤝 인간관계', d.cond.relation, 'e4');

    var L = d.lucky;
    $('dLucky').innerHTML = '<div class="kv"><b>행운 컬러</b><span>' + J.esc(L.color) + '</span></div>' +
      '<div class="kv"><b>행운 방위</b><span>' + J.esc(L.direction) + '</span></div>' +
      '<div class="kv"><b>행운 숫자</b><span>' + J.esc(L.numbers) + '</span></div>' +
      '<div class="kv"><b>행운 음식</b><span>' + J.esc(L.foods) + '</span></div>' +
      '<div class="kv"><b>보완 오행</b><span>' + J.esc(L.hanja + '(' + L.ko + ')') + '</span></div>';

    $('dHours').innerHTML = '<b>좋은 시간대</b><ul style="margin:4px 0 8px;padding-left:18px">' +
      d.goodHours.map(function (h) { return '<li><b>' + h.name + ' (' + h.kor + ') ' + h.range + '</b> — ' + J.esc(h.reason) + '</li>'; }).join('') + '</ul>' +
      '<b>주의할 시간대</b><ul style="margin:4px 0 0;padding-left:18px">' +
      d.cautionHours.map(function (h) { return '<li><b>' + h.name + ' (' + h.kor + ') ' + h.range + '</b> — ' + J.esc(h.reason) + '</li>'; }).join('') + '</ul>';
    $('dailyResult').hidden = false;
  }

  function dailyText() {
    var d = state.current; if (!d) return '';
    var L = [];
    L.push('☀️ 지율 오늘의 사주 — ' + d.date.label);
    L.push('기운 점수: ' + d.score + '점 (' + d.grade + ') · 키워드: ' + d.keyword);
    L.push('오늘 일진: ' + d.yearPillar + '년 ' + d.monthPillar + '월 ' + d.dayPillar + '일 (' + d.tgDay + '·' + d.tgBr + ')');
    L.push('한 줄 조언: ' + d.advice);
    L.push('컨디션 — 재물 ' + d.cond.wealth + ' · 업무 ' + d.cond.work + ' · 건강 ' + d.cond.health + ' · 인간관계 ' + d.cond.relation);
    L.push('행운: ' + d.lucky.color + ' / ' + d.lucky.direction + ' / 숫자 ' + d.lucky.numbers + ' / ' + d.lucky.foods);
    L.push('좋은 시간대: ' + d.goodHours.map(function (h) { return h.name + ' ' + h.range; }).join(', '));
    L.push('주의할 시간대: ' + d.cautionHours.map(function (h) { return h.name + ' ' + h.range; }).join(', '));
    L.push('※ 전통 명리학 기반 참고 콘텐츠입니다. 의학·투자·법률 판단의 근거가 아닙니다.');
    return L.join('\n');
  }

  function submitDaily(ev) {
    if (ev) ev.preventDefault();
    var msg = $('dailyMsg');
    if (!$('dConsentChk').checked) { msg.textContent = '조회·기록 저장을 위해 「[필수] 상담·풀이 기록 저장 및 개인정보 수집·이용 동의」에 체크해 주세요.'; msg.className = 'form-msg is-err'; return; }
    var optIn = $('dAlertChk').checked, contact = ($('dAlertContact').value || '').trim();
    if (optIn && !contact) { msg.textContent = '매일 사주 알림을 받으시려면 이메일 또는 연락처를 입력해 주세요. (원치 않으시면 체크 해제)'; msg.className = 'form-msg is-err'; return; }
    var input = readForm();
    var r = E.compute(input);
    if (!r || !r.ok) { msg.textContent = '생년월일을 다시 확인해 주세요.'; msg.className = 'form-msg is-err'; return; }
    msg.textContent = ''; msg.className = 'form-msg';
    state.myR = r;
    writeProfile(input, true);
    var today = kstDate(0);
    J.saveReading({
      name: input.name, gender: input.gender, calendar: input.calendar, leap: !!input.leap,
      birth: input.year + '-' + J.pad2(input.month) + '-' + J.pad2(input.day),
      time: input.timeKnown ? J.pad2(input.hour) + ':' + J.pad2(input.minute) : '', timeKnown: input.timeKnown,
      category: 'daily', mode: 'daily',
      pillars: [r.pillars.year.hanja, r.pillars.month.hanja, r.pillars.day.hanja, r.pillars.hour ? r.pillars.hour.hanja : ''].join(' ').trim(),
      birthText: r.birthText, summary: '오늘의 사주(일진) 알림 · ' + JA.oneLiner(r),
      alertOptIn: optIn, alertContact: contact, input: input,
      role: '', dailyAlert: optIn
    });
    if (optIn) {
      var list = Store.get(DAILY_TARGETS_KEY, []);
      list.push({ id: J.uid('DA'), name: input.name || '', contact: contact, birthText: r.birthText, pillars: [r.pillars.year.hanja, r.pillars.month.hanja, r.pillars.day.hanja].join(' '), consent: true, createdAt: new Date().toISOString() });
      Store.set(DAILY_TARGETS_KEY, list);
      J.toast('매일 사주 알림 신청자로 저장되었습니다.');
    }
    renderDay(0);
    try { $('dailyResult').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  /* ── 브라우저 알림 ── */
  var notifyTimer = null;
  function notifyPrefs() { return Store.get(NOTIFY_KEY, { enabled: false, time: window.JIYUL_DAILY_ALERT_CONFIG ? window.JIYUL_DAILY_ALERT_CONFIG.defaultTime : '07:30' }); }
  function todayKey() { var n = JA.kstNow(); return n.y + '-' + J.pad2(n.m) + '-' + J.pad2(n.d); }
  function showNotification(title, body) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return false;
      new Notification(title, { body: body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'jiyul-daily' });
      return true;
    } catch (e) { return false; }
  }
  function buildBody() {
    if (!state.myR) return '내 사주를 입력하면 오늘의 일진과 기운 점수를 알려 드립니다.';
    var dt = kstDate(0), d = JA.daily(dt.y, dt.m, dt.d, state.myR);
    return d.score + '점 ' + d.grade + ' · ' + d.keyword + ' — ' + d.advice;
  }
  function scheduleNotify() {
    clearTimeout(notifyTimer);
    var p = notifyPrefs(); if (!p.enabled) return;
    var t = (p.time || '07:30').split(':'); var hh = parseInt(t[0], 10), mm = parseInt(t[1], 10);
    var n = JA.kstNow();
    var nowMin = n.hh * 60 + n.mm, target = hh * 60 + mm;
    var waitMin = target - nowMin;
    // 오늘 알림 시각을 지났고 아직 오늘 알림을 보내지 않았으면 지금 보낸다
    if (waitMin <= 0) {
      if (Store.get(NOTIFY_KEY + '_last', '') !== todayKey()) {
        if (showNotification('☀️ 지율 오늘의 사주', buildBody())) Store.set(NOTIFY_KEY + '_last', todayKey());
      }
      waitMin += 1440;
    }
    notifyTimer = setTimeout(function () {
      if (showNotification('☀️ 지율 오늘의 사주', buildBody())) Store.set(NOTIFY_KEY + '_last', todayKey());
      scheduleNotify();
    }, waitMin * 60000);
  }
  function updateNotifyStatus() {
    var p = notifyPrefs(), st = $('notifyStatus');
    if (!('Notification' in window)) { st.textContent = '이 브라우저는 알림 기능을 지원하지 않습니다. 아래 .ics 캘린더 알림을 이용해 주세요.'; return; }
    if (p.enabled && Notification.permission === 'granted') {
      st.textContent = '✅ 매일 ' + p.time + ' 알림이 설정되어 있습니다. (이 페이지가 열려 있을 때 동작 — 페이지를 닫아도 받으려면 아래 .ics를 휴대폰 캘린더에 등록하세요)';
      $('notifyTime').value = p.time;
    } else if (Notification.permission === 'denied') {
      st.textContent = '브라우저에서 알림 권한이 거부되었습니다. 주소창의 사이트 설정에서 알림을 허용하거나 .ics 캘린더 알림을 이용해 주세요.';
    } else {
      st.textContent = '아직 알림이 설정되지 않았습니다. 「매일 아침 알림 설정」을 누르면 권한을 묻습니다.';
    }
  }
  function enableNotify() {
    if (!('Notification' in window)) { J.toast('이 브라우저는 알림을 지원하지 않습니다.'); return; }
    var time = $('notifyTime').value || '07:30';
    Notification.requestPermission().then(function (perm) {
      if (perm === 'granted') {
        Store.set(NOTIFY_KEY, { enabled: true, time: time });
        showNotification('☀️ 지율 오늘의 사주', '매일 ' + time + ' 알림이 설정되었습니다. 오늘의 기운: ' + buildBody());
        Store.set(NOTIFY_KEY + '_last', todayKey());
        scheduleNotify(); updateNotifyStatus();
        J.toast('매일 ' + time + ' 알림이 설정되었습니다.');
      } else {
        updateNotifyStatus();
        J.toast('알림 권한이 허용되지 않았습니다. .ics 캘린더 알림을 이용해 주세요.');
      }
    });
  }

  function downloadDailyICS() {
    var p = notifyPrefs(), time = ($('notifyTime').value || p.time || '07:30');
    var sp = time.split(':'); var hh = J.pad2(parseInt(sp[0], 10) || 7), mm = J.pad2(parseInt(sp[1], 10) || 30);
    var dt = kstDate(1); // 내일부터 시작
    var ds = dt.y + J.pad2(dt.m) + J.pad2(dt.d);
    var endH = J.pad2((parseInt(sp[0], 10) || 7) + 1);
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//JIYUL//Daily Saju Alert//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:지율 매일 아침 오늘의 사주', 'X-WR-TIMEZONE:Asia/Seoul',
      'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'TZNAME:KST', 'END:STANDARD', 'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'UID:jiyul-daily-' + Date.now() + '@jiyul',
      'DTSTAMP:' + stamp,
      'DTSTART;TZID=Asia/Seoul:' + ds + 'T' + hh + mm + '00',
      'DTEND;TZID=Asia/Seoul:' + ds + 'T' + endH + mm + '00',
      'RRULE:FREQ=DAILY',
      'SUMMARY:☀️ 지율 오늘의 사주 — 오늘의 기운 확인',
      'DESCRIPTION:오늘의 일진과 기운 점수·좋은 시간대를 확인하세요. https://rmdwjddmlsbtm-ux.github.io/jiyul-saju/daily.html\\n※ 전통 명리학 기반 참고 콘텐츠',
      'BEGIN:VALARM', 'TRIGGER:-PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:☀️ 지율 오늘의 사주', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ];
    J.downloadICSraw('jiyul-매일오늘의사주-' + hh + mm + '.ics', lines.join('\r\n'));
    J.toast('매일 반복 알림 파일(.ics)을 내려받았습니다. 휴대폰에서 열어 캘린더에 등록하세요.');
  }

  J.ready(function () {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
    fillSelects();
    var n = JA.kstNow();
    $('todayLabel').textContent = '오늘 ' + JA.dateLabel(n.y, n.m, n.d) + ' · Korea Standard Time (KST) 기준';

    document.querySelectorAll('input[name="dcalendar"]').forEach(function (x) { x.addEventListener('change', function () { var l = calendar() === 'lunar'; $('dLeapWrap').hidden = !l; if (!l) $('dLeapChk').checked = false; refreshDays(); }); });
    $('dLeapChk').addEventListener('change', refreshDays);
    $('dYearSel').addEventListener('change', refreshDays);
    $('dMonthSel').addEventListener('change', refreshDays);
    $('dTimeUnknownChk').addEventListener('change', function () { $('dExactTime').disabled = $('dTimeUnknownChk').checked; });
    $('dailyForm').addEventListener('submit', submitDaily);
    $('dailyClearBtn').addEventListener('click', function () {
      if (!window.confirm('이 브라우저에 저장된 내 사주 입력·매일 알림 설정·조회 기록·일일 알림 신청을 모두 삭제할까요?')) return;
      Store.remove(PROFILE_KEY); Store.remove(NOTIFY_KEY); Store.remove(NOTIFY_KEY + '_last');
      // 이 브라우저에서 내 일일 알림 신청 제거
      var list = Store.get(DAILY_TARGETS_KEY, []); Store.set(DAILY_TARGETS_KEY, list);
      J.clearReadings();
      state.myR = null; $('dailyResult').hidden = true;
      $('dConsentChk').checked = false; $('dAlertChk').checked = false; $('dAlertContact').value = '';
      updateNotifyStatus(); J.toast('저장된 내 사주와 기록을 초기화했습니다.');
    });
    J.qsa('#dayTabs button').forEach(function (b) { b.addEventListener('click', function () { if (state.myR) renderDay(parseInt(b.getAttribute('data-day'), 10)); }); });
    $('dCopyBtn').addEventListener('click', function () { J.copy(dailyText()).then(function (ok) { J.toast(ok ? J.t('common.copied') : '복사에 실패했습니다.'); }); });
    $('dPrintBtn').addEventListener('click', function () { J.printPage(); });
    $('enableNotifyBtn').addEventListener('click', enableNotify);
    $('testNotifyBtn').addEventListener('click', function () {
      if (!('Notification' in window)) { J.toast('이 브라우저는 알림을 지원하지 않습니다.'); return; }
      Notification.requestPermission().then(function (p) {
        if (p === 'granted') { showNotification('☀️ 지율 오늘의 사주 (테스트)', buildBody()); } else J.toast('알림 권한이 허용되지 않았습니다.');
      });
    });
    $('icsDailyBtn').addEventListener('click', downloadDailyICS);

    // 저장된 프로필이 있으면 바로 오늘의 사주를 보여준다
    var saved = loadProfile();
    if (saved) {
      var r = E.compute(saved);
      if (r && r.ok) { state.myR = r; renderDay(0); }
    }
    updateNotifyStatus();
    scheduleNotify();
  });
})();
