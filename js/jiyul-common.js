/* 지율 (知律 · JIYUL) — 공통 스크립트
 *  · 6개 언어 내장 UI 사전 적용 + Google Translate 100여 개 언어 확장
 *  · 로그인/회원(localStorage 시범) · 조회 기록 저장 · 모달 · 토스트 · .ics 캘린더
 *  · 결제 확인 요청 · CSV 내보내기
 */
(function (global) {
  'use strict';

  var CFG = global.JIYUL_CONFIG || {};
  var PAY = global.PAYMENT_CONFIG || {};
  var I18N = global.JIYUL_I18N || { ko: {} };
  var LANGS = ['ko', 'en', 'ja', 'zh', 'vi', 'th'];
  var LS = (function () {
    try { var k = '__jiyul__'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; }
    catch (e) { return null; }
  })();

  var J = {
    lang: 'ko',
    cfg: CFG,
    pay: PAY,
    $: function (id) { return document.getElementById(id); },
    qs: function (sel, root) { return (root || document).querySelector(sel); },
    qsa: function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); },
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    pad2: function (n) { return (n < 10 ? '0' : '') + n; },
    fmtWon: function (n) { return Number(n).toLocaleString('ko-KR') + '원'; },
    fmtDateTime: function (iso) {
      if (!iso) return '';
      var d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      return d.getFullYear() + '-' + J.pad2(d.getMonth() + 1) + '-' + J.pad2(d.getDate()) + ' ' + J.pad2(d.getHours()) + ':' + J.pad2(d.getMinutes());
    },
    uid: function (prefix) {
      return (prefix || 'JY') + '-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    },
    query: function () {
      var o = {};
      try { new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; }); } catch (e) {}
      return o;
    },
    t: function (key) {
      var d = I18N[J.lang] || I18N.ko || {};
      if (d[key] != null) return d[key];
      return (I18N.ko || {})[key] != null ? I18N.ko[key] : key;
    },
    toast: function (msg) {
      var el = document.getElementById('jiyulToast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'jiyulToast'; el.className = 'toast'; el.setAttribute('role', 'status');
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.classList.add('is-show');
      clearTimeout(J._toastT);
      J._toastT = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
    },
    copy: function (text) {
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta); ta.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        return ok;
      }
      if (navigator.clipboard && navigator.clipboard.writeText && global.isSecureContext) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
      }
      return Promise.resolve(fallback());
    }
  };

  /* ───────────── 언어 ───────────── */
  J.applyLang = function (lang) {
    if (LANGS.indexOf(lang) < 0 && lang !== 'ko') lang = 'ko';
    J.lang = lang;
    var d = I18N[lang] || I18N.ko;
    document.documentElement.lang = lang;
    J.qsa('[data-i18n]').forEach(function (n) {
      var k = n.getAttribute('data-i18n');
      if (d[k] != null) n.textContent = d[k];
    });
    J.qsa('[data-i18n-placeholder]').forEach(function (n) {
      var k = n.getAttribute('data-i18n-placeholder');
      if (d[k] != null) n.setAttribute('placeholder', d[k]);
    });
    J.qsa('[data-i18n-aria]').forEach(function (n) {
      var k = n.getAttribute('data-i18n-aria');
      if (d[k] != null) n.setAttribute('aria-label', d[k]);
    });
    var sel = document.getElementById('langSelect');
    if (sel) sel.value = J._extraLang || lang;
    if (LS) { try { LS.setItem('jiyul_lang_v1', lang); } catch (e) {} }
  };

  J._setGoogleTranslate = function (code) {
    // 코드가 ''이면 해제. googtrans 쿠키를 설정하고 새로고침한다.
    var exp = code ? 'max-age=31536000' : 'max-age=0';
    var host = location.hostname;
    var paths = ['/', location.pathname];
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    try { document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; domain=.' + host + '; path=/'; } catch (e) {}
    if (code) {
      paths.forEach(function (p) {
        document.cookie = 'googtrans=/ko/' + code + '; ' + exp + '; path=' + p;
      });
      try { document.cookie = 'googtrans=/ko/' + code + '; ' + exp + '; domain=.' + host + '; path=/'; } catch (e2) {}
    }
    if (LS) {
      try { if (code) LS.setItem('jiyul_glang', code); else LS.removeItem('jiyul_glang'); } catch (e3) {}
    }
  };

  J._loadGoogleTranslate = function () {
    var el = document.getElementById('google_translate_element');
    if (!el) {
      el = document.createElement('div');
      el.id = 'google_translate_element'; el.style.display = 'none';
      document.body.appendChild(el);
    }
    global.__jiyulGtInit = function () {
      try {
        new global.google.translate.TranslateElement({
          pageLanguage: 'ko', autoDisplay: false,
          includedLanguages: (global.JIYUL_EXTRA_LANGS || []).map(function (x) { return x[0]; }).join(',')
        }, 'google_translate_element');
      } catch (e) {}
    };
    var s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=__jiyulGtInit';
    s.async = true;
    s.onerror = function () {
      var b = document.getElementById('langBanner');
      if (b) { b.textContent = 'Google 번역을 불러오지 못했습니다. 상단의 6개 기본 언어(한국어·English·日本語·中文·Tiếng Việt·ภาษาไทย)를 이용해 주세요.'; b.hidden = false; }
    };
    document.head.appendChild(s);
  };

  J.initLang = function () {
    var sel = document.getElementById('langSelect');
    var grp = document.getElementById('langExtraGroup');
    if (grp && global.JIYUL_EXTRA_LANGS && !grp.children.length) {
      (global.JIYUL_EXTRA_LANGS || []).forEach(function (x) {
        var o = document.createElement('option');
        o.value = x[0]; o.textContent = x[1];
        grp.appendChild(o);
      });
    }
    var extra = null;
    if (LS) { try { extra = LS.getItem('jiyul_glang'); } catch (e) {} }
    J._extraLang = extra || null;
    if (sel) {
      // 옵션은 HTML에 정적으로 들어 있음(ko/en/ja/zh/vi/th + optgroup)
      if (extra) sel.value = extra;
      sel.addEventListener('change', function () {
        var v = sel.value;
        if (LANGS.indexOf(v) >= 0) {
          if (J._extraLang) { J._extraLang = null; J._setGoogleTranslate(''); location.reload(); return; }
          J.applyLang(v);
        } else {
          J._extraLang = v;
          J.applyLang('ko'); // 내장 사전은 한국어로 되돌리고 Google 번역이 덮어쓴다
          J._setGoogleTranslate(v);
          location.reload();
        }
      });
    }
    if (extra) {
      J.applyLang('ko');
      J._loadGoogleTranslate();
    } else {
      var saved = 'ko';
      if (LS) { try { saved = LS.getItem('jiyul_lang_v1') || 'ko'; } catch (e2) {} }
      if (LANGS.indexOf(saved) < 0) saved = 'ko';
      J.applyLang(saved);
    }
  };

  /* ───────────── localStorage 저장소 ───────────── */
  var Store = {
    ok: !!LS,
    get: function (key, fallback) {
      if (!LS) return fallback;
      try { var v = LS.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set: function (key, val) {
      if (!LS) return false;
      try { LS.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
    },
    remove: function (key) { if (LS) { try { LS.removeItem(key); } catch (e) {} } },
    keys: {
      users: 'jiyul_users_v1', session: 'jiyul_session_v1',
      saju: 'jiyul_saju_v1', questions: 'jiyul_questions_v1',
      talismans: 'jiyul_talismans_v1', consultations: 'jiyul_consultations_v1',
      claims: 'jiyul_payclaims_v1', draft: 'jiyul_consult_draft_v1',
      readings: 'jiyul_recent_readings_v1', alerts: 'jiyul_alert_targets_v1'
    }
  };

  /* ───────────── 회원 인증 (AUTH_CONFIG 인터페이스) ─────────────
   *  현재 provider = 'localStorage' (정적 GitHub Pages 시범판).
   *  실서버 전환 시: AUTH_CONFIG.provider 를 'supabase' | 'firebase' 로 바꾸고
   *  아래 JSAuth 의 signup/login/logout/current 4개 함수만 서버 API로 교체하면
   *  모든 페이지(회원·질문·보관함·면담)가 그대로 동작합니다. */
  var AUTH_CONFIG = {
    provider: (CFG.auth && CFG.auth.provider) || 'localStorage',
    sessionKey: Store.keys.session,
    usersKey: Store.keys.users,
    localStorageOnlyNotice: '현재 시범(localStorage) 회원제입니다. 회원 정보는 이 브라우저에만 저장되며, 실서버 DB(Supabase/Firebase) 전환 시 서버에 안전하게 저장됩니다.'
  };
  global.AUTH_CONFIG = AUTH_CONFIG;

  function simpleHash(str) {
    // crypto.subtle 불가 환경(비HTTPS 등)의 대체 해시 — 보안용이 아닌 저장용
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return ('0000000' + (h2 >>> 0).toString(16)).slice(-8) + ('0000000' + (h1 >>> 0).toString(16)).slice(-8);
  }
  function hashPw(pw, salt) {
    var raw = salt + ':' + pw;
    if (global.crypto && global.crypto.subtle && global.TextEncoder) {
      try {
        return global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        }).catch(function () { return simpleHash(raw); });
      } catch (e) {}
    }
    return Promise.resolve(simpleHash(raw));
  }
  function normEmail(e) { return String(e || '').trim().toLowerCase(); }

  var JSAuth = {
    users: function () { return Store.get(Store.keys.users, []); },
    saveUsers: function (u) { return Store.set(Store.keys.users, u); },
    current: function () {
      var sess = Store.get(Store.keys.session, null);
      if (!sess || !sess.email) return null;
      var u = JSAuth.users().filter(function (x) { return x.email === sess.email; })[0];
      return u || null;
    },
    signup: function (data) {
      var email = normEmail(data.email);
      if (!email || email.indexOf('@') < 1) return Promise.reject(new Error('이메일을 확인해 주세요.'));
      if (!data.name || !String(data.name).trim()) return Promise.reject(new Error('이름을 입력해 주세요.'));
      if (!data.password || String(data.password).length < 4) return Promise.reject(new Error('비밀번호는 4자 이상이어야 합니다.'));
      var users = JSAuth.users();
      if (users.some(function (u) { return u.email === email; })) return Promise.reject(new Error('이미 가입된 이메일입니다. 로그인해 주세요.'));
      var salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
      return hashPw(data.password, salt).then(function (hash) {
        var user = {
          id: J.uid('U'), name: String(data.name).trim(), email: email,
          phone: String(data.phone || '').trim(), salt: salt, pwHash: hash,
          agree: !!data.agree, createdAt: new Date().toISOString()
        };
        users.push(user); JSAuth.saveUsers(users);
        Store.set(Store.keys.session, { email: email, at: new Date().toISOString() });
        return user;
      });
    },
    login: function (email, password) {
      email = normEmail(email);
      var u = JSAuth.users().filter(function (x) { return x.email === email; })[0];
      if (!u) return Promise.reject(new Error('가입된 이메일이 없습니다. 회원가입해 주세요.'));
      return hashPw(password, u.salt).then(function (hash) {
        if (hash !== u.pwHash) throw new Error('비밀번호가 일치하지 않습니다.');
        Store.set(Store.keys.session, { email: email, at: new Date().toISOString() });
        return u;
      });
    },
    logout: function () { Store.remove(Store.keys.session); }
  };
  global.JIYUL_STORE = Store;
  global.JIYUL_AUTH = JSAuth;

  /* 헤더 로그인 영역 */
  J.renderAuthSlot = function () {
    var slot = document.getElementById('authSlot');
    if (!slot) return;
    var u = JSAuth.current();
    if (u) {
      slot.innerHTML = '<a href="member.html" title="' + J.esc(u.name) + '">👤 <strong>' + J.esc(u.name) + '</strong></a>' +
        '<button type="button" id="headLogoutBtn">' + J.esc(J.t('common.logout')) + '</button>';
      var b = document.getElementById('headLogoutBtn');
      if (b) b.addEventListener('click', function () { JSAuth.logout(); location.reload(); });
    } else {
      slot.innerHTML = '<a href="member.html">' + J.esc(J.t('common.login')) + ' / ' + J.esc(J.t('common.signup')) + '</a>';
    }
  };

  /* ───────────── 다음 페이지 안전 이동 ───────────── */
  J.safeNext = function (next, fallback) {
    if (fallback === undefined || fallback === null) fallback = 'index.html';
    if (!next) return fallback;
    try { next = decodeURIComponent(next); } catch (e) {}
    if (/^https?:|^\/\/|^javascript:/i.test(next)) {
      // 같은 사이트 주소만 허용
      try {
        var u = new URL(next, location.href);
        if (u.origin !== location.origin) return fallback;
        return u.pathname.replace(/^.*\//, '') + u.search + u.hash;
      } catch (e2) { return fallback; }
    }
    if (/^[a-z0-9_\-\uAC00-\uD7A3]+\.html(\?[^#]*)?(#.*)?$/i.test(next)) return next;
    return fallback;
  };
  J.pageWithNext = function (page, next) {
    return page + '?next=' + encodeURIComponent(next || (location.pathname.replace(/^.*\//, '') + location.search + location.hash));
  };

  /* ───────────── 조회 기록(recent readings) ───────────── */
  J.saveReading = function (rec) {
    var list = Store.get(Store.keys.readings, []);
    var u = JSAuth.current();
    var item = {
      id: J.uid('RD'), createdAt: new Date().toISOString(),
      name: rec.name || '', gender: rec.gender || '', calendar: rec.calendar || 'solar', leap: !!rec.leap,
      birth: rec.birth || '', time: rec.time || '', timeKnown: rec.timeKnown !== false,
      category: rec.category || 'general', mode: rec.mode || 'general', role: rec.role || '',
      pillars: rec.pillars || '', birthText: rec.birthText || '', summary: rec.summary || '',
      email: u ? u.email : '', alertOptIn: !!rec.alertOptIn, alertContact: rec.alertContact || '',
      input: rec.input || null
    };
    list.push(item);
    if (list.length > 500) list = list.slice(list.length - 500);
    Store.set(Store.keys.readings, list);
    if (item.alertOptIn && item.alertContact) {
      var al = Store.get(Store.keys.alerts, []);
      al.push({ id: item.id, name: item.name, contact: item.alertContact, email: item.email, birthText: item.birthText, pillars: item.pillars, category: item.category, createdAt: item.createdAt, consent: true });
      Store.set(Store.keys.alerts, al);
    }
    return item;
  };
  J.listReadings = function () { return Store.get(Store.keys.readings, []); };
  J.clearReadings = function () { Store.remove(Store.keys.readings); Store.remove(Store.keys.alerts); };

  /* 회원별 내 사주 보관함 */
  J.listUserSaju = function () {
    var u = JSAuth.current(); if (!u) return [];
    var all = Store.get(Store.keys.saju, {});
    return all[u.email] || [];
  };
  J.addUserSaju = function (rec) {
    var u = JSAuth.current(); if (!u) return null;
    var all = Store.get(Store.keys.saju, {});
    var list = all[u.email] || [];
    var item = Object.assign({ id: J.uid('SJ'), savedAt: new Date().toISOString() }, rec);
    list.push(item); all[u.email] = list;
    Store.set(Store.keys.saju, all);
    return item;
  };
  J.removeUserSaju = function (id) {
    var u = JSAuth.current(); if (!u) return;
    var all = Store.get(Store.keys.saju, {});
    all[u.email] = (all[u.email] || []).filter(function (x) { return x.id !== id; });
    Store.set(Store.keys.saju, all);
  };

  /* 결제 확인 요청 */
  J.addPayClaim = function (claim) {
    var list = Store.get(Store.keys.claims, []);
    var u = JSAuth.current();
    var item = Object.assign({ id: J.uid('PC'), createdAt: new Date().toISOString(), email: u ? u.email : '', status: '원장님 확인 대기' }, claim);
    list.push(item); Store.set(Store.keys.claims, list);
    return item;
  };

  /* CSV 다운로드 */
  J.downloadCSV = function (filename, rows) {
    var esc = function (v) {
      var s = String(v == null ? '' : v).replace(/\r?\n/g, ' ');
      if (/[",]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(esc).join(','); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* ───────────── 모달 ───────────── */
  J.openModal = function (html) {
    var m = document.getElementById('jiyulModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'jiyulModal'; m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      m.innerHTML = '<div class="modal-backdrop" data-modal-close></div><div class="modal-panel" id="jiyulModalPanel"></div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (ev) {
        if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-modal-close') != null) J.closeModal();
      });
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') J.closeModal(); });
    }
    var panel = document.getElementById('jiyulModalPanel');
    panel.innerHTML = '<button type="button" class="modal-x" data-modal-close aria-label="닫기">×</button>' + html;
    m.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  };
  J.closeModal = function () {
    var m = document.getElementById('jiyulModal');
    if (m) m.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  /* 결제 안내 모달 (가짜 결제 성공 처리 금지 — 항상 정직 안내)
   *  · 2026-12-27: 전자상거래법 청약철회 사전 고지·동의 체크(사전 체크 해제) 전에는 결제 페이지가 열리지 않음. */
  J.openPaymentModal = function (opts) {
    // opts: {title, price, desc, url, canPay, honest, claimType, claimLabel}
    var priceTxt = typeof opts.price === 'number' ? J.fmtWon(opts.price) : opts.price;
    var u = JSAuth.current();
    var payConsentHtml = '<div class="modal-consent">' +
      '<label for="payConsentChk"><input type="checkbox" id="payConsentChk"><span><b>' + J.esc(J.t('common.payConsent')) + '</b> <a href="refund.html" target="_blank" rel="noopener" style="font-weight:800;text-decoration:underline">환불·청약철회</a> · <a href="terms.html" target="_blank" rel="noopener" style="font-weight:800;text-decoration:underline">이용약관</a></span></label>' +
      '<p style="margin:6px 0 0;font-size:11.5px;color:var(--muted)">디지털 콘텐츠는 열람·다운로드 개시 후 청약철회가 제한됩니다(전자상거래법 제17조 제2항). 결제 전에 본 안내를 확인·동의해 주세요.</p>' +
      '</div>';
    var html = '' +
      '<h3>' + J.esc(opts.title) + '</h3>' +
      '<div class="modal-price">' + J.esc(priceTxt) + '</div>' +
      '<p>' + J.esc(opts.desc || '') + '</p>' +
      (opts.url
        ? payConsentHtml +
          '<p style="margin-top:12px"><a class="btn btn-gold btn-block is-disabled" id="payOpenLink" data-href="' + J.esc(opts.url) + '" aria-disabled="true" target="_blank" rel="noopener">결제 페이지 열기</a></p>' +
          '<p class="hint" style="font-size:12px;color:var(--muted)">위 [필수] 안내에 동의(체크)해야 결제 페이지가 열립니다. 새 창으로 열린 결제 페이지에서 결제를 마쳐 주세요. 결제 완료 후 이 화면으로 돌아와 주문번호를 남겨 주세요.</p>'
        : payConsentHtml + '<div class="warn-box" style="margin-top:12px">' + J.esc(opts.unlinked || '온라인 결제 연결 준비 중입니다. 원장님 확인 후 결제·입금 안내를 드립니다.') + '</div>') +
      '<div class="note-box" style="margin-top:10px">' + J.esc(opts.honest || PAY.honestNotice || '') + '</div>' +
      (opts.legal ? '<p class="hint" style="font-size:11.5px;color:var(--muted)">' + J.esc(opts.legal) + '</p>' : '') +
      '<hr style="border:0;border-top:1px dashed var(--line-2);margin:14px 0">' +
      '<h4 style="margin:0 0 6px;font-size:14px;color:var(--navy)">결제 확인 요청 (주문번호·입금자명)</h4>' +
      (u
        ? '<div class="field"><label for="claimOrderNo">주문번호 / 입금자명</label><input type="text" id="claimOrderNo" placeholder="예) 20261227-123456 또는 홍길동"></div>' +
          '<div class="field" style="margin-top:8px"><label for="claimMemo">메모 (선택)</label><input type="text" id="claimMemo" placeholder="예) 5,000원 리포트 결제 완료"></div>' +
          '<button type="button" class="btn btn-navy btn-block" id="claimSubmitBtn" style="margin-top:10px">결제 확인 요청 보내기</button>' +
          '<p class="form-msg" id="claimMsg"></p>'
        : '<p style="font-size:13px">결제 확인 요청은 <a href="' + J.esc(J.pageWithNext('member.html', currentFileHash())) + '" style="font-weight:800;color:var(--navy-3)">회원 로그인</a> 후 남길 수 있습니다.</p>') +
      '';
    J.openModal(html);
    var pc = document.getElementById('payConsentChk');
    var pl = document.getElementById('payOpenLink');
    function syncPayLink() {
      if (!pc || !pl) return;
      if (pc.checked) {
        pl.setAttribute('href', pl.getAttribute('data-href') || '');
        pl.classList.remove('is-disabled'); pl.removeAttribute('aria-disabled');
      } else {
        pl.removeAttribute('href');
        pl.classList.add('is-disabled'); pl.setAttribute('aria-disabled', 'true');
      }
    }
    if (pc) pc.addEventListener('change', syncPayLink);
    if (pl) pl.addEventListener('click', function (ev) { if (pc && !pc.checked) { ev.preventDefault(); } });
    var btn = document.getElementById('claimSubmitBtn');
    if (btn) {
      btn.addEventListener('click', function () {
        var orderNo = (document.getElementById('claimOrderNo').value || '').trim();
        var memo = (document.getElementById('claimMemo').value || '').trim();
        var msg = document.getElementById('claimMsg');
        if (pc && !pc.checked) { msg.textContent = '결제 전 안내 확인(필수)에 체크해 주세요.'; msg.className = 'form-msg is-err'; return; }
        if (!orderNo) { msg.textContent = '주문번호 또는 입금자명을 입력해 주세요.'; msg.className = 'form-msg is-err'; return; }
        J.addPayClaim({ type: opts.claimType || 'general', typeLabel: opts.claimLabel || opts.title, orderNo: orderNo, memo: memo, price: opts.price });
        msg.textContent = '결제 확인 요청이 접수되었습니다. 원장님 확인 후 열람·안내해 드립니다.';
        msg.className = 'form-msg is-ok';
        btn.disabled = true;
      });
    }
  };
  function currentFileHash() {
    return location.pathname.replace(/^.*\//, '') + location.search + location.hash;
  }

  /* ───────────── .ics 캘린더 ───────────── */
  J.downloadICS = function (filename, events) {
    function fmt(d) { return d.getUTCFullYear() + J.pad2(d.getUTCMonth() + 1) + J.pad2(d.getUTCDate()); }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//JIYUL//Saju Transition Alert//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:지율 주요 전환점 미리 알림'];
    events.forEach(function (ev, i) {
      var s = new Date(ev.start), e = new Date(ev.end || ev.start);
      if (!ev.end) e = new Date(s.getTime() + 86400000);
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + (ev.uid || ('jiyul-' + Date.now() + '-' + i)) + '@jiyul');
      lines.push('DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'));
      lines.push('DTSTART;VALUE=DATE:' + fmt(s));
      lines.push('DTEND;VALUE=DATE:' + fmt(e));
      lines.push('SUMMARY:' + String(ev.title).replace(/[\r\n]/g, ' '));
      if (ev.desc) lines.push('DESCRIPTION:' + String(ev.desc).replace(/\r?\n/g, '\\n').replace(/,/g, '\\,'));
      lines.push('BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:' + String(ev.title).replace(/[\r\n]/g, ' '), 'END:VALARM');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  J.downloadICSraw = function (filename, icsText) {
    var blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* PWA 서비스워커 */
  J.initPwa = function () {
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      global.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
    var deferred = null;
    global.addEventListener('beforeinstallprompt', function (ev) {
      ev.preventDefault(); deferred = ev;
      if (document.getElementById('pwaInstallBtn')) return;
      var btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'pwaInstallBtn'; btn.className = 'pwa-install-btn';
      btn.textContent = '📱 앱으로 설치';
      btn.addEventListener('click', function () {
        if (!deferred) return;
        deferred.prompt();
        deferred.userChoice.then(function () { deferred = null; btn.remove(); });
      });
      document.body.appendChild(btn);
    });
  };


  /* 인쇄: 스크롤 위치에 따라 고정 낙관 위치가 밀리는 브라우저 인쇄 특성 방지 — 항상 맨 위로 올린 뒤 인쇄 */
  J.stampNow = function (d) {
    d = d || new Date();
    return d.getFullYear() + '-' + J.pad2(d.getMonth() + 1) + '-' + J.pad2(d.getDate()) + ' ' + J.pad2(d.getHours()) + ':' + J.pad2(d.getMinutes());
  };
  J.fillPrintDate = function () {
    var el = document.getElementById('printDate');
    if (el) el.textContent = J.stampNow() + ' 출력';
  };
  J.printPage = function () {
    try { window.scrollTo(0, 0); } catch (e) {}
    J.fillPrintDate();
    setTimeout(function () { window.print(); }, 60);
  };
  try { window.addEventListener('beforeprint', function () { window.scrollTo(0, 0); J.fillPrintDate(); }); } catch (e) {}
  try { window.addEventListener('load', J.fillPrintDate); } catch (e) {}

  J.ready = function (fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  };

  global.JIYUL = J;
})(typeof globalThis !== 'undefined' ? globalThis : this);
