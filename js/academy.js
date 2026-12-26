/* 지율 — academy.html : 지율 명리학 강의실 · 영상 아카데미 (data/lessons.json 기반 · 매일 강좌 추가 구조) */
(function () {
  'use strict';
  var J = window.JIYUL, Store = window.JIYUL_STORE;
  var $ = function (id) { return document.getElementById(id); };
  var PROG_KEY = 'jiyul_academy_progress_v1';
  var state = { data: null, level: 'beginner', current: null };

  function progress() { return Store.get(PROG_KEY, {}); }
  function saveProgress(p) { Store.set(PROG_KEY, p); }
  function esc(s) { return J.esc(s); }

  function renderProgress() {
    if (!state.data) return;
    var pr = progress(), lessons = state.data.lessons;
    var done = lessons.filter(function (l) { return pr[l.id] && pr[l.id].done; }).length;
    var pct = lessons.length ? Math.round(done / lessons.length * 100) : 0;
    $('acProgText').textContent = '완료 ' + done + ' / ' + lessons.length + '강 (' + pct + '%) · 새 강좌는 매일 추가됩니다.';
    $('acProgBar').style.width = pct + '%';
  }

  function renderTabs() {
    var box = $('acLevelTabs');
    box.innerHTML = '';
    state.data.levels.forEach(function (lv) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = lv.name + ' — ' + lv.desc;
      b.className = (state.level === lv.key) ? 'is-active' : '';
      b.addEventListener('click', function () { state.level = lv.key; renderTabs(); renderList(); });
      box.appendChild(b);
    });
  }

  function renderList() {
    var pr = progress();
    var list = state.data.lessons.filter(function (l) { return l.level === state.level; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var box = $('acList');
    if (!list.length) { box.innerHTML = '<div class="empty">이 단계의 강좌는 준비 중입니다.</div>'; return; }
    box.innerHTML = list.map(function (l) {
      var done = pr[l.id] && pr[l.id].done;
      var qz = pr[l.id] && pr[l.id].quiz ? ' · 퀴즈 ' + pr[l.id].quiz : '';
      return '<div class="card" style="display:flex;flex-direction:column;gap:6px">' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' + (l.new ? '<span class="badge badge-gold">🆕 최신</span>' : '') + (done ? '<span class="badge badge-ok">✅ 완료' + esc(qz) + '</span>' : '<span class="badge">미수강</span>') + '<span class="badge">' + esc(l.duration || '') + '</span></div>' +
        '<h3 style="font-size:17px;color:var(--navy);margin:2px 0 0">' + esc(l.title) + '</h3>' +
        '<p style="font-size:13px;color:var(--muted);margin:0;flex:1">' + esc(l.summary) + '</p>' +
        '<button type="button" class="btn btn-navy btn-sm" data-open="' + esc(l.id) + '">' + (l.video && l.video.url ? '▶ 영상 강좌 보기' : '📖 강좌 보기') + '</button></div>';
    }).join('');
    J.qsa('[data-open]', box).forEach(function (b) { b.addEventListener('click', function () { openLesson(b.getAttribute('data-open')); }); });
  }

  function videoSlot(l) {
    var v = l.video || {};
    if (v.url) {
      if (v.type === 'youtube' || /youtube\.com|youtu\.be/.test(v.url)) {
        var id = v.id || '';
        if (!id && /(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/.test(v.url)) id = v.url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/)[1];
        if (id) return '<div style="position:relative;padding-top:56.25%"><iframe src="https://www.youtube.com/embed/' + encodeURIComponent(id) + '" title="' + esc(l.title) + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen loading="lazy"></iframe></div>';
      }
      if (v.type === 'vimeo' || /vimeo\.com/.test(v.url)) {
        return '<div style="position:relative;padding-top:56.25%"><iframe src="' + esc(v.url) + '" title="' + esc(l.title) + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen loading="lazy"></iframe></div>';
      }
      return '<div style="padding:16px"><a class="btn btn-gold btn-sm" href="' + esc(v.url) + '" target="_blank" rel="noopener">▶ 영상 강좌 열기</a></div>';
    }
    return '<div style="padding:22px 18px;text-align:center;color:#dfe6f5">' +
      '<div style="font-size:34px">🎬</div>' +
      '<p style="margin:6px 0 4px;font-weight:800;color:#fff">이 강좌는 아직 촬영 전입니다</p>' +
      '<p style="margin:0;font-size:12.5px;color:#a9b6cd">가짜 영상 링크 대신, 아래 <b>핵심 노트 · 도표 · 퀴즈</b>로 먼저 공부하실 수 있습니다. 영상이 올라오면 이 자리에서 바로 재생됩니다.</p></div>';
  }

  function tableHTML(t) {
    if (!t) return '';
    return '<div class="table-wrap"><table class="tbl"><thead><tr>' + t.head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      t.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>' + (t.caption ? '<p class="hint" style="font-size:12px;color:var(--muted)">표 · ' + esc(t.caption) + '</p>' : '');
  }

  function openLesson(id) {
    var l = state.data.lessons.filter(function (x) { return x.id === id; })[0];
    if (!l) return;
    state.current = l;
    $('acTitle').textContent = l.title;
    var lv = state.data.levels.filter(function (x) { return x.key === l.level; })[0];
    $('acMeta').textContent = (lv ? lv.name : l.level) + ' · ' + (l.duration || '') + ' · 최근 업데이트 ' + (l.updatedAt || '');
    $('acSummary').textContent = l.summary;
    $('acVideo').innerHTML = videoSlot(l);
    $('acNotes').innerHTML = '<ol>' + (l.notes || []).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ol>';
    $('acTableWrap').innerHTML = tableHTML(l.table);

    // 퀴즈
    var qz = l.quiz || [];
    $('acQuiz').innerHTML = qz.length ? qz.map(function (q, qi) {
      return '<div class="list-item"><div class="li-body" style="font-weight:800;color:var(--navy);white-space:normal">Q' + (qi + 1) + '. ' + esc(q.q) + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">' +
        q.options.map(function (op, oi) {
          return '<label class="check-row" style="font-weight:600"><input type="radio" name="q' + qi + '" value="' + oi + '"><span>' + esc(op) + '</span></label>';
        }).join('') + '</div><p class="hint" id="qExp' + qi + '" hidden style="margin-top:6px"></p></div>';
    }).join('') + '<button type="submit" class="btn btn-navy btn-sm">퀴즈 채점하기</button>' : '<p class="hint">이 강좌에는 등록된 퀴즈가 없습니다.</p>';
    $('acQuizMsg').textContent = ''; $('acQuizMsg').className = 'form-msg';
    $('acQuiz').onsubmit = function (ev) {
      ev.preventDefault();
      var correct = 0;
      qz.forEach(function (q, qi) {
        var sel = document.querySelector('input[name="q' + qi + '"]:checked');
        var exp = $('qExp' + qi);
        var ok = sel && parseInt(sel.value, 10) === q.answer;
        if (ok) correct++;
        exp.hidden = false;
        exp.textContent = (ok ? '✅ 정답! ' : '❌ 다시 확인 — ') + (q.explain || '') + ' (정답: ' + q.options[q.answer] + ')';
        exp.style.color = ok ? 'var(--ok-ink)' : 'var(--err-ink)';
      });
      var msg = $('acQuizMsg');
      msg.textContent = '퀴즈 결과: ' + correct + ' / ' + qz.length + ' 정답' + (correct === qz.length ? ' — 모두 맞혔습니다! 🎉' : ' — 해설을 다시 읽어 보세요.');
      msg.className = 'form-msg ' + (correct === qz.length ? 'is-ok' : 'is-err');
      var p = progress(); var cur = p[l.id] || {}; cur.quiz = correct + '/' + qz.length; cur.at = new Date().toISOString(); p[l.id] = cur; saveProgress(p);
      renderProgress(); renderList();
    };

    var pr = progress(), done = pr[l.id] && pr[l.id].done;
    $('acCompleteBtn').textContent = done ? '✅ 수강 완료됨' : '✅ 수강 완료 체크';
    $('acCompleteBtn').disabled = !!done;
    $('acDoneNote').textContent = done ? '이 강좌를 수강 완료로 체크했습니다. (' + J.fmtDateTime(pr[l.id].at) + ')' : '노트와 퀴즈를 마친 뒤 수강 완료를 체크하세요.';
    $('acCompleteBtn').onclick = function () {
      var p = progress(); var cur = p[l.id] || {}; cur.done = true; cur.at = new Date().toISOString(); p[l.id] = cur; saveProgress(p);
      $('acCompleteBtn').textContent = '✅ 수강 완료됨'; $('acCompleteBtn').disabled = true;
      $('acDoneNote').textContent = '이 강좌를 수강 완료로 체크했습니다. (' + J.fmtDateTime(cur.at) + ')';
      renderProgress(); renderList(); J.toast('수강 완료로 체크했습니다.');
    };
    $('acDetail').hidden = false;
    try { $('acDetail').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { $('acDetail').scrollIntoView(); }
  }

  function boot() {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
    $('acCloseBtn').addEventListener('click', function () { $('acDetail').hidden = true; $('acList').scrollIntoView({ behavior: 'smooth' }); });
    $('acPrintBtn').addEventListener('click', function () { J.printPage(); });
    fetch('data/lessons.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) {
        state.data = data;
        if (!data.levels.some(function (l) { return l.key === state.level; })) state.level = data.levels[0].key;
        if (data.notice) { $('acNotice').hidden = false; $('acNotice').textContent = '📢 ' + data.notice + ' (최근 업데이트 ' + (data.updatedAt || '') + ')'; }
        renderProgress(); renderTabs(); renderList();
      })
      .catch(function (err) {
        $('acProgText').textContent = '강좌 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
        $('acList').innerHTML = '<div class="empty">강좌 목록(data/lessons.json)을 불러오지 못했습니다. (' + esc(String(err && err.message || err)) + ')</div>';
      });
  }
  J.ready(boot);
})();
