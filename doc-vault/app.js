/* 행복행정사 문서고 · app.js
 * 모든 데이터는 이 브라우저의 localStorage에만 저장됩니다. 외부 서버로 보내는 코드가 없습니다.
 */
(function () {
  'use strict';

  var STAGES = window.DOCV_STAGES || [];
  var TEMPLATES = window.DOCV_TEMPLATES || [];
  var TPL = {}, STAGE = {};
  TEMPLATES.forEach(function (t) { TPL[t.id] = t; });
  STAGES.forEach(function (s) { STAGE[s.id] = s; });

  var APP_ID = 'haengbok-doc-vault';
  var LS_KEY = 'haengbok-doc-vault-v1';
  var MAX_HISTORY = 15;
  var SNAPSHOT_INTERVAL = 3 * 60 * 1000;
  var SAVE_DELAY = 500;

  /* 기본 사무소 정보: 공개된 사무소 정보만 넣어 두었습니다. 설정에서 언제든 바꿀 수 있고, 비워도 됩니다. */
  var DEFAULT_SETTINGS = {
    officeName: '행복행정사사무소',
    adminName: '권혁철',
    licenseNo: '',
    address: '대전광역시 중구 목중로 12, 3층',
    phone: '010-4845-3510',
    email: ''
  };

  /* ───────────────────────── 작은 도우미 ───────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  var escAttr = esc;
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function padNo(n) { return n < 10 ? '0' + n : '' + n; }
  function uid() {
    return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fmtFull(ts) { var d = new Date(ts); return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function fmtDash(ts) { var d = new Date(ts); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fmtDot(ts) { var d = new Date(ts); return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }
  function fmtHM(ts) { var d = new Date(ts); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fmtDateTime(ts) { var d = new Date(ts); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + fmtHM(ts); }
  function relTime(ts) {
    var diff = Date.now() - ts;
    if (diff < 45000) return '방금 전';
    if (diff < 3600000) return Math.max(1, Math.round(diff / 60000)) + '분 전';
    var d = new Date(ts), n = new Date();
    var sameDay = d.toDateString() === n.toDateString();
    if (sameDay) return Math.round(diff / 3600000) + '시간 전';
    var y = new Date(n.getTime() - 86400000);
    if (d.toDateString() === y.toDateString()) return '어제 ' + fmtHM(ts);
    if (d.getFullYear() === n.getFullYear()) return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    return fmtDot(ts);
  }

  /* ───────────────────────── 아이콘 ───────────────────────── */
  var ICONS = {
    menu: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><line x1="16" y1="16" x2="20.5" y2="20.5"/>',
    x: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
    chevron: '<polyline points="6 9 12 15 18 9"/>',
    star: '<polygon points="12 3.4 14.7 8.8 20.7 9.7 16.4 13.9 17.4 19.9 12 17.1 6.6 19.9 7.6 13.9 3.3 9.7 9.3 8.8"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 6 5 12 11 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="7.4" x2="12" y2="7.6"/>',
    more: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
    download: '<path d="M12 4v11"/><polyline points="7 10 12 15 17 10"/><path d="M5 19h14"/>',
    trash: '<path d="M5 7h14"/><path d="M10 7V4.8h4V7"/><path d="M7 7l1 12.2h8L17 7"/>',
    copy: '<rect x="9" y="9" width="10" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l2.4-2.4a4.5 4.5 0 0 0-6.4-6.4L11 6.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-2.4 2.4a4.5 4.5 0 0 0 6.4 6.4L13 17.4"/>',
    folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
    undo: '<path d="M4 9a8 8 0 1 1 2 8.5"/><polyline points="4 4 4 9 9 9"/>',
    file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    printer: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="1.5"/><path d="M7 14h10v6H7z"/>',
    check: '<polyline points="5 12.5 10 17.5 19 7"/>',
    upload: '<path d="M12 16V5"/><polyline points="7 10 12 5 17 10"/><path d="M5 19h14"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H19v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M4 17.5A1.5 1.5 0 0 1 5.5 16H19"/>'
  };
  function ic(name, size) {
    var s = size || 16;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ───────────────────────── 상태 ───────────────────────── */
  var storageOK = true;
  function defaultState() {
    return {
      version: 1,
      settings: clone(DEFAULT_SETTINGS),
      cases: [],
      docs: [],
      favTemplates: [],
      ui: { collapsed: {}, inspector: null }
    };
  }
  function normalizeDoc(d) {
    d = d || {};
    return {
      id: d.id || uid(),
      templateId: TPL[d.templateId] ? d.templateId : (TEMPLATES[0] && TEMPLATES[0].id),
      title: String(d.title || '제목 없는 문서'),
      caseId: d.caseId || null,
      fav: !!d.fav,
      createdAt: +d.createdAt || Date.now(),
      updatedAt: +d.updatedAt || +d.createdAt || Date.now(),
      useOffice: !!d.useOffice,
      html: typeof d.html === 'string' ? sanitizeEditable(d.html) : '',
      history: Array.isArray(d.history) ? d.history.filter(function (h) { return h && typeof h.html === 'string'; }).map(function (h) { return { ts: +h.ts || Date.now(), title: String(h.title || ''), html: sanitizeEditable(h.html), label: String(h.label || '') }; }) : [],
      linked: Array.isArray(d.linked) ? d.linked.filter(function (x) { return typeof x === 'string'; }) : [],
      lastSnapshotAt: +d.lastSnapshotAt || 0
    };
  }
  function loadState() {
    var raw = null;
    try { raw = window.localStorage.getItem(LS_KEY); } catch (e) { storageOK = false; }
    if (!raw) return defaultState();
    var s;
    try { s = JSON.parse(raw); } catch (e) { return defaultState(); }
    if (!s || typeof s !== 'object') return defaultState();
    var d = defaultState();
    d.settings = Object.assign({}, DEFAULT_SETTINGS, s.settings || {});
    d.cases = Array.isArray(s.cases) ? s.cases.filter(function (c) { return c && c.id && c.name; }).map(function (c) { return { id: String(c.id), name: String(c.name), createdAt: +c.createdAt || Date.now() }; }) : [];
    d.docs = Array.isArray(s.docs) ? s.docs.map(normalizeDoc) : [];
    d.favTemplates = Array.isArray(s.favTemplates) ? s.favTemplates.filter(function (id) { return !!TPL[id]; }) : [];
    d.ui = Object.assign(d.ui, s.ui || {});
    if (!d.ui.collapsed || typeof d.ui.collapsed !== 'object') d.ui.collapsed = {};
    return d;
  }

  var state = loadState();
  var ui = {
    route: 'home',
    templateId: null,
    docId: null,
    tab: 'list',
    editMode: 'paper',
    search: '',
    caseFilter: null,
    inspector: (state.ui.inspector === null || state.ui.inspector === undefined) ? (window.innerWidth >= 1180) : !!state.ui.inspector,
    sidebarOpen: false
  };

  var saveTimer = null;
  var snapTimer = null;
  var warnShown = false;

  /* ───────────────────────── 저장 ───────────────────────── */
  function persistPayload() {
    return {
      app: APP_ID, version: 1, savedAt: Date.now(),
      settings: state.settings,
      cases: state.cases,
      docs: state.docs,
      favTemplates: state.favTemplates,
      ui: { collapsed: state.ui.collapsed, inspector: ui.inspector }
    };
  }
  function persist() {
    if (!storageOK) {
      if (!warnShown) { warnShown = true; toast('이 브라우저에서는 자동 저장을 쓸 수 없습니다. 백업(JSON)으로 내보내 두세요.', 'warn'); }
      return false;
    }
    for (var attempt = 0; attempt < 40; attempt++) {
      try {
        window.localStorage.setItem(LS_KEY, JSON.stringify(persistPayload()));
        return true;
      } catch (e) {
        // 저장 공간이 부족하면 가장 오래된 이력부터 정리하고 다시 시도
        var freed = trimOldestHistory();
        if (!freed) {
          toast('브라우저 저장 공간이 가득 찼습니다. 백업(JSON)을 내려받고 오래된 문서를 지워 주세요.', 'warn');
          return false;
        }
      }
    }
    return false;
  }
  function trimOldestHistory() {
    var target = null, maxLen = 1;
    state.docs.forEach(function (d) { if (d.history && d.history.length > maxLen) { maxLen = d.history.length; target = d; } });
    if (!target) return false;
    target.history.shift();
    return true;
  }

  /* ───────────────────────── 문서 도우미 ───────────────────────── */
  function getDoc(id) { for (var i = 0; i < state.docs.length; i++) if (state.docs[i].id === id) return state.docs[i]; return null; }
  function activeDoc() { return ui.route === 'doc' && ui.docId ? getDoc(ui.docId) : null; }
  function caseName(id) { for (var i = 0; i < state.cases.length; i++) if (state.cases[i].id === id) return state.cases[i].name; return null; }
  function docsOfCase(id) { return state.docs.filter(function (d) { return d.caseId === id; }); }
  function byUpdatedDesc(a, b) { return b.updatedAt - a.updatedAt; }

  function nodeText(node) {
    var out = '';
    if (!node) return out;
    for (var i = 0; i < node.childNodes.length; i++) {
      var n = node.childNodes[i];
      if (n.nodeType === 3) out += n.nodeValue;
      else if (n.nodeType === 1) {
        if (n.tagName === 'BR') out += '\n';
        else {
          out += nodeText(n);
          if (/^(P|DIV|TD|TH|TR|H[1-6]|LI|TABLE)$/.test(n.tagName)) out += ' ';
        }
      }
    }
    return out;
  }
  function htmlToText(html) {
    var d = document.createElement('div');
    d.innerHTML = html || '';
    return nodeText(d).replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  function htmlToFlat(html) { return htmlToText(html).replace(/\s+/g, ' ').trim(); }
  function excerpt(doc) {
    var t = htmlToFlat(doc.html || '');
    return t.length > 86 ? t.slice(0, 86) + '…' : t;
  }
  function charCount(html) { return htmlToFlat(html).replace(/\s/g, '').length; }

  function sanitizeEditable(html) {
    return String(html || '')
      .replace(/<(script|style|iframe|object|embed|link|meta|title)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<(script|style|iframe|object|embed|link|meta|title)\b[^>]*\/?>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"');
  }

  function applyTokens(html) {
    var now = Date.now();
    return String(html || '')
      .replace(/\{\{today\}\}/g, fmtFull(now))
      .replace(/\{\{date\}\}/g, fmtDash(now));
  }
  function fillOffice(html, settings, onlyEmpty) {
    var d = document.createElement('div');
    d.innerHTML = html;
    Array.prototype.forEach.call(d.querySelectorAll('[data-office]'), function (el) {
      var key = el.getAttribute('data-office');
      var val = String(settings[key] == null ? '' : settings[key]).trim();
      if (!val) return;
      if (onlyEmpty && el.textContent.trim()) return;
      el.textContent = val;
    });
    return d.innerHTML;
  }
  function clearOffice(html, settings) {
    var d = document.createElement('div');
    d.innerHTML = html;
    Array.prototype.forEach.call(d.querySelectorAll('[data-office]'), function (el) {
      var key = el.getAttribute('data-office');
      var val = String(settings[key] == null ? '' : settings[key]).trim();
      if (val && el.textContent.trim() === val) el.innerHTML = '';
    });
    return d.innerHTML;
  }
  function settingsComplete() {
    var s = state.settings;
    return !!(String(s.officeName || '').trim() || String(s.adminName || '').trim());
  }
  function defaultDocTitle(tpl) {
    var base = tpl.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return base + ' ' + fmtDash(Date.now());
  }

  /* ───────────────────────── 해시 라우팅 ───────────────────────── */
  function parseHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    if (parts[0] === 't' && TPL[parts[1]]) {
      return { route: 'template', templateId: parts[1], tab: (parts[2] === 'new' || parts[2] === 'preview') ? parts[2] : 'list' };
    }
    if (parts[0] === 'd' && getDoc(parts[1])) return { route: 'doc', docId: parts[1] };
    return { route: 'home' };
  }
  function go(hash) {
    if (location.hash === hash) applyRoute();
    else location.hash = hash;
  }
  function applyRoute() {
    flushPending();
    var r = parseHash();
    ui.route = r.route;
    ui.docId = r.route === 'doc' ? r.docId : null;
    if (r.route === 'template') { ui.templateId = r.templateId; ui.tab = r.tab; }
    else if (r.route === 'doc') { var d = getDoc(r.docId); ui.templateId = d ? d.templateId : null; ui.editMode = 'paper'; }
    else { ui.templateId = null; }
    ui.sidebarOpen = false;
    formState = null;
    closeMenu();
    renderAll();
    var c = $('content'); if (c) c.scrollTop = 0;
  }

  /* ───────────────────────── 렌더: 공통 ───────────────────────── */
  function applyLayout() {
    var app = $('app');
    app.classList.toggle('inspector-open', !!(ui.inspector && ui.route === 'doc' && activeDoc()));
    app.classList.toggle('sidebar-open', !!ui.sidebarOpen);
  }
  function renderAll() {
    applyLayout();
    renderTopbar();
    renderContent();
    renderSideDynamic();
    renderInspector();
    syncSearchInput();
  }
  function syncSearchInput() {
    var inp = $('search-input');
    if (inp && inp.value !== ui.search) inp.value = ui.search;
    var clear = $('clear-search');
    if (clear) clear.hidden = !ui.search;
  }

  /* ───────────────────────── 렌더: 사이드바 ───────────────────────── */
  var searchTimer = null;
  function renderSideDynamic() {
    var host = $('side-dynamic');
    if (!host) return;
    var q = ui.search.trim();
    if (q) { host.innerHTML = searchResultsHTML(q); return; }
    host.innerHTML = casesHTML() + favHTML() + treeHTML();
  }

  function casesHTML() {
    var h = '<div class="side-sec"><div class="side-sec-head"><span class="side-sec-title">사건 폴더</span><button class="side-add" data-action="new-case">' + ic('plus', 12) + ' 새 사건</button></div>';
    h += '<button class="case-item' + (ui.caseFilter === null ? ' on' : '') + '" data-action="set-case-filter" data-id=""><span class="nm">전체 문서</span><span class="cnt">' + state.docs.length + '</span></button>';
    state.cases.forEach(function (c) {
      h += '<div class="case-item' + (ui.caseFilter === c.id ? ' on' : '') + '" data-action="set-case-filter" data-id="' + escAttr(c.id) + '" role="button" tabindex="0">' +
        '<span class="nm">' + esc(c.name) + '</span><span class="cnt">' + docsOfCase(c.id).length + '</span>' +
        '<span class="case-actions">' +
        '<button class="icon-mini" data-action="rename-case" data-id="' + escAttr(c.id) + '" title="이름 바꾸기" aria-label="사건 폴더 이름 바꾸기">' + ic('edit', 13) + '</button>' +
        '<button class="icon-mini" data-action="delete-case" data-id="' + escAttr(c.id) + '" title="사건 폴더 지우기" aria-label="사건 폴더 지우기">' + ic('x', 13) + '</button>' +
        '</span></div>';
    });
    if (!state.cases.length) h += '<p class="side-empty">+ 새 사건으로 사건별 폴더를 만들면 문서를 묶어 볼 수 있습니다.</p>';
    h += '</div>';
    return h;
  }

  function favHTML() {
    var favDocs = state.docs.filter(function (d) { return d.fav; }).sort(byUpdatedDesc);
    var favTpls = state.favTemplates.map(function (id) { return TPL[id]; }).filter(Boolean);
    var h = '<div class="side-sec"><div class="side-sec-head"><span class="side-sec-title">즐겨찾기</span><span class="cnt" style="font-size:11px;color:var(--faint)">' + (favDocs.length + favTpls.length) + '</span></div>';
    if (!favDocs.length && !favTpls.length) {
      h += '<p class="side-empty">양식이나 문서의 별을 누르면 여기 모입니다.</p>';
    } else {
      favDocs.forEach(function (d) {
        h += '<div class="fav-item' + (ui.route === 'doc' && ui.docId === d.id ? ' on' : '') + '">' +
          '<button class="fav-item" style="padding:0;height:32px;flex:1;min-width:0" data-action="open-doc" data-id="' + escAttr(d.id) + '"><span class="nm">' + esc(d.title) + '</span><span class="badge">문서</span></button>' +
          '</div>';
      });
      favTpls.forEach(function (t) {
        h += '<button class="fav-item" data-action="select-template" data-id="' + escAttr(t.id) + '"><span class="nm">' + esc(t.name) + '</span><span class="badge">양식</span></button>';
      });
    }
    h += '</div>';
    return h;
  }

  function treeHTML() {
    var h = '<div class="side-sec"><div class="side-sec-head"><span class="side-sec-title">업무 단계별 양식</span><span style="font-size:11px;color:var(--faint)">' + TEMPLATES.length + '종</span></div>';
    STAGES.forEach(function (st) {
      var list = TEMPLATES.filter(function (t) { return t.stage === st.id; });
      var collapsed = !!state.ui.collapsed[st.id];
      h += '<div class="tree-stage' + (collapsed ? ' collapsed' : '') + '">' +
        '<button class="stage-head" data-action="toggle-stage" data-id="' + escAttr(st.id) + '" aria-expanded="' + (!collapsed) + '">' + ic('chevron', 13) + '<span>' + esc(st.name) + '</span><span class="cnt">' + list.length + '</span></button>';
      if (!collapsed) {
        list.forEach(function (t) {
          var on = ui.templateId === t.id;
          var fav = state.favTemplates.indexOf(t.id) >= 0;
          h += '<div class="tpl-row' + (on ? ' on' : '') + '">' +
            '<button class="tpl-item" data-action="select-template" data-id="' + escAttr(t.id) + '"><span class="no">' + padNo(t.no) + '</span><span class="nm">' + esc(t.name) + '</span></button>' +
            '<button class="star' + (fav ? ' on' : '') + '" data-action="toggle-fav-template" data-id="' + escAttr(t.id) + '" aria-label="즐겨찾기" aria-pressed="' + fav + '" title="즐겨찾기">' + ic('star', 15) + '</button>' +
            '</div>';
        });
      }
      h += '</div>';
    });
    h += '</div>';
    return h;
  }

  function searchResultsHTML(q) {
    var lq = q.toLowerCase();
    var tpls = TEMPLATES.filter(function (t) {
      var hay = [t.name, t.short, t.summary, STAGE[t.stage] ? STAGE[t.stage].name : '', (t.keywords || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(lq) >= 0;
    });
    var docs = state.docs.filter(function (d) {
      var hay = (d.title + ' ' + htmlToFlat(d.html)).toLowerCase();
      return hay.indexOf(lq) >= 0;
    }).sort(byUpdatedDesc).slice(0, 30);
    var h = '';
    if (!tpls.length && !docs.length) {
      h += '<div class="side-sec"><p class="side-empty">「' + esc(q) + '」에 맞는 양식이나 문서가 없습니다.</p></div>';
      return h;
    }
    if (docs.length) {
      h += '<div class="search-group-label">내 문서 ' + docs.length + '</div>';
      docs.forEach(function (d) {
        h += '<button class="sres-item" data-action="open-doc" data-id="' + escAttr(d.id) + '">' + ic('file', 14) + '<span class="nm">' + esc(d.title) + '</span><span class="sub">' + relTime(d.updatedAt) + '</span></button>';
      });
    }
    if (tpls.length) {
      h += '<div class="search-group-label">양식 ' + tpls.length + '</div>';
      tpls.forEach(function (t) {
        h += '<button class="sres-item" data-action="select-template" data-id="' + escAttr(t.id) + '">' + ic('book', 14) + '<span class="nm">' + esc(t.name) + '</span><span class="sub">' + esc(STAGE[t.stage] ? STAGE[t.stage].name : '') + '</span></button>';
      });
    }
    return h;
  }

  /* ───────────────────────── 렌더: 상단바 ───────────────────────── */
  function saveStatusText() {
    if (saveTimer) return '저장 중…';
    return '저장됨 ' + fmtHM(Date.now());
  }
  function setSaveStatus(stateName) {
    var el = $('save-status');
    if (!el) return;
    if (stateName === 'saving') { el.textContent = '저장 중…'; el.classList.add('saving'); }
    else { el.textContent = '저장됨 ' + fmtHM(Date.now()); el.classList.remove('saving'); }
  }
  function renderTopbar() {
    closeMenu();
    var host = $('topbar');
    var doc = activeDoc();
    if (ui.route === 'doc' && doc) {
      host.innerHTML =
        '<div class="topbar-left">' +
          '<button class="btn icon quiet" data-action="close-doc" title="양식 화면으로" aria-label="뒤로">' + ic('back', 18) + '</button>' +
          '<input id="title-input" class="title-input" value="' + escAttr(doc.title) + '" aria-label="문서 이름" spellcheck="false" autocomplete="off">' +
          '<span class="save-status' + (saveTimer ? ' saving' : '') + '" id="save-status">' + esc(saveStatusText()) + '</span>' +
        '</div>' +
        '<div class="topbar-right">' +
          '<div class="seg" role="group" aria-label="편집 방식">' +
            '<button data-action="set-edit-mode" data-mode="paper" class="' + (ui.editMode === 'paper' ? 'on' : '') + '">지면 편집</button>' +
            '<button data-action="set-edit-mode" data-mode="form" class="' + (ui.editMode === 'form' ? 'on' : '') + '">입력칸 보기</button>' +
          '</div>' +
          '<button class="btn sm" data-action="export-pdf" title="인쇄 대화상자에서 PDF로 저장">' + ic('printer', 14) + ' PDF</button>' +
          '<button class="btn sm" data-action="export-docx" title="Word 문서(.docx)로 내려받기">' + ic('download', 14) + ' Word</button>' +
          '<button class="btn sm" data-action="export-md" title="Markdown(.md)으로 내려받기">' + ic('download', 14) + ' MD</button>' +
          '<div class="menu-wrap"><button class="btn icon sm quiet" data-action="toggle-more" aria-label="더보기" title="더보기">' + ic('more', 16) + '</button></div>' +
          '<button class="btn icon' + (ui.inspector ? ' accent-soft' : '') + '" data-action="toggle-inspector" aria-label="문서 정보" title="문서 정보" aria-pressed="' + !!ui.inspector + '">' + ic('info', 16) + '</button>' +
        '</div>';
      var ti = $('title-input');
      if (ti) ti.addEventListener('input', onTopTitleInput);
    } else if (ui.route === 'template' && TPL[ui.templateId]) {
      var t = TPL[ui.templateId], st = STAGE[t.stage];
      host.innerHTML =
        '<div class="topbar-left">' +
          '<button class="btn icon quiet only-mobile" data-action="toggle-sidebar" aria-label="목록 열기">' + ic('menu', 18) + '</button>' +
          '<div class="crumb-line"><span class="crumb-part">양식</span><span class="crumb-sep">›</span><span class="crumb-part">' + esc(st ? st.name : '') + '</span><span class="crumb-sep">›</span><span class="crumb-strong">' + esc(t.name) + '</span></div>' +
        '</div><div class="topbar-right"></div>';
    } else {
      host.innerHTML =
        '<div class="topbar-left">' +
          '<button class="btn icon quiet only-mobile" data-action="toggle-sidebar" aria-label="목록 열기">' + ic('menu', 18) + '</button>' +
          '<div class="crumb-line"><span class="crumb-strong">행복행정사 문서고</span></div>' +
        '</div><div class="topbar-right"></div>';
    }
  }

  /* ───────────────────────── 렌더: 본문 ───────────────────────── */
  function renderContent() {
    var host = $('content');
    if (!host) return;
    host.className = 'content' + (ui.route === 'doc' ? ' doc' : '');
    hideToolbar();
    if (ui.route === 'template' && TPL[ui.templateId]) host.innerHTML = templateHTML();
    else if (ui.route === 'doc' && activeDoc()) host.innerHTML = docHTML();
    else host.innerHTML = homeHTML();
  }

  function caseFilterChipHTML() {
    if (!ui.caseFilter) return '';
    var name = caseName(ui.caseFilter) || '사건 폴더';
    return '<span class="filter-chip">' + ic('folder', 13) + ' ' + esc(name) + ' 문서만 보는 중 <button data-action="set-case-filter" data-id="" aria-label="사건 폴더 필터 해제">' + ic('x', 12) + '</button></span>';
  }

  function docListHTML(docs) {
    var h = '<div class="doc-list">';
    docs.forEach(function (d) {
      var tpl = TPL[d.templateId];
      var cname = d.caseId ? caseName(d.caseId) : null;
      h += '<div class="doc-item">' +
        '<button class="doc-main" data-action="open-doc" data-id="' + escAttr(d.id) + '">' +
          '<div class="doc-t"><span class="nm">' + esc(d.title) + '</span>' + (cname ? '<span class="badge accent">' + esc(cname) + '</span>' : '') + '</div>' +
          '<div class="doc-m"><span>' + esc(tpl ? padNo(tpl.no) + ' ' + tpl.name : '양식') + '</span><span>' + relTime(d.updatedAt) + ' 수정</span></div>' +
          '<div class="doc-x">' + esc(excerpt(d)) + '</div>' +
        '</button>' +
        '<div class="doc-act">' +
          '<button class="star' + (d.fav ? ' on' : '') + '" data-action="toggle-fav-doc" data-id="' + escAttr(d.id) + '" aria-label="즐겨찾기" aria-pressed="' + !!d.fav + '" title="즐겨찾기">' + ic('star', 15) + '</button>' +
          '<button class="btn icon sm quiet" data-action="delete-doc" data-id="' + escAttr(d.id) + '" aria-label="문서 지우기" title="문서 지우기">' + ic('trash', 15) + '</button>' +
        '</div>' +
      '</div>';
    });
    h += '</div>';
    return h;
  }

  function homeHTML() {
    var docs = state.docs.filter(function (d) { return !ui.caseFilter || d.caseId === ui.caseFilter; }).sort(byUpdatedDesc);
    var recent = docs.slice(0, 6);
    var favCount = state.docs.filter(function (d) { return d.fav; }).length + state.favTemplates.length;
    var h = '<div class="page">' +
      '<div class="hero"><h1>행복행정사 문서고</h1>' +
      '<p>행정사 실무 양식 20종을 골라 A4 지면에 바로 쓰고, PDF·Word·Markdown으로 내보내는 혼자 쓰는 문서 작업실입니다. 쓴 글은 이 브라우저에만 저장됩니다.</p></div>' +
      '<div class="stats">' +
        '<div class="stat"><b>' + TEMPLATES.length + '종</b><span>실무 양식</span><span class="stat-note">' + STAGES.length + '개 업무 단계</span></div>' +
        '<div class="stat"><b>' + state.docs.length + '건</b><span>내 문서</span><span class="stat-note">이 브라우저에 저장</span></div>' +
        '<div class="stat"><b>' + favCount + '</b><span>즐겨찾기</span><span class="stat-note">양식과 문서</span></div>' +
      '</div>' +
      (ui.caseFilter ? '<div style="margin-top:12px">' + caseFilterChipHTML() + '</div>' : '') +
      '<div class="sec-title"><h2>최근 문서</h2>' + (recent.length ? '<span class="side-note">최근에 고친 순서</span>' : '') + '</div>';
    if (recent.length) h += docListHTML(recent);
    else h += '<div class="empty"><b>아직 만든 문서가 없습니다</b>양식 목록에서 양식을 고르거나, 아래 업무 단계에서 시작해 보세요. (휴대폰은 왼쪽 위 ☰ 메뉴에 양식이 있습니다)<br><button class="btn primary" style="margin-top:12px" data-action="select-template" data-id="counsel-record">' + ic('plus', 15) + ' 상담 기록지로 시작하기</button></div>';
    h += '<div class="sec-title"><h2>업무 단계로 찾기</h2><span class="side-note">누르면 그 단계의 첫 양식이 열립니다</span></div><div class="stage-grid">';
    STAGES.forEach(function (st) {
      var list = TEMPLATES.filter(function (t) { return t.stage === st.id; });
      h += '<button class="stage-card" data-action="open-stage" data-id="' + escAttr(st.id) + '"><b>' + esc(st.name) + '</b><span>' + esc(st.desc) + '</span><em>양식 ' + list.length + '종</em></button>';
    });
    h += '</div></div>';
    return h;
  }

  function templateHTML() {
    var t = TPL[ui.templateId], st = STAGE[t.stage];
    var docs = state.docs.filter(function (d) { return d.templateId === t.id && (!ui.caseFilter || d.caseId === ui.caseFilter); }).sort(byUpdatedDesc);
    var fav = state.favTemplates.indexOf(t.id) >= 0;
    var h = '<div class="page"><div class="view-head">' +
      '<div class="crumb">' + esc(st ? st.name : '') + '</div>' +
      '<h1><span class="no">' + padNo(t.no) + '</span>' + esc(t.name) +
        '<button class="star' + (fav ? ' on' : '') + '" data-action="toggle-fav-template" data-id="' + escAttr(t.id) + '" aria-label="즐겨찾기" aria-pressed="' + fav + '" title="즐겨찾기" style="width:30px;height:30px">' + ic('star', 19) + '</button>' +
      '</h1>' +
      '<p class="lede">' + esc(t.summary) + '</p>' + caseFilterChipHTML() +
      '</div>' +
      '<div class="tabs" role="tablist">' +
        '<button class="tab' + (ui.tab === 'list' ? ' on' : '') + '" data-action="set-tab" data-tab="list">내 문서 목록 <span class="cnt">' + docs.length + '</span></button>' +
        '<button class="tab' + (ui.tab === 'new' ? ' on' : '') + '" data-action="set-tab" data-tab="new">새로 만들기</button>' +
        '<button class="tab' + (ui.tab === 'preview' ? ' on' : '') + '" data-action="set-tab" data-tab="preview">양식 미리보기</button>' +
      '</div>';
    if (ui.tab === 'new') h += newTabHTML(t);
    else if (ui.tab === 'preview') h += previewTabHTML(t);
    else h += listTabHTML(t, docs);
    h += '</div>';
    return h;
  }
  function guideHTML(t) {
    return '<div class="card"><div class="guide-title">작성 안내</div><ul class="guide-list">' + (t.guide || []).map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>';
  }
  function listTabHTML(t, docs) {
    var h = '';
    if (docs.length) {
      h += docListHTML(docs) + '<div style="margin-top:12px;display:flex;justify-content:flex-end"><button class="btn" data-action="set-tab" data-tab="new">' + ic('plus', 15) + ' 이 양식으로 새 문서 만들기</button></div>';
    } else {
      h += '<div class="empty"><b>아직 이 양식으로 만든 문서가 없습니다</b>빈 양식에서 시작해 지면에 바로 쓰거나, 먼저 양식 모양을 볼 수 있습니다.<br>' +
        '<button class="btn primary" style="margin-top:12px" data-action="set-tab" data-tab="new">' + ic('plus', 15) + ' 새로 만들기</button> ' +
        '<button class="btn" style="margin-top:12px" data-action="set-tab" data-tab="preview">' + ic('eye', 15) + ' 양식 미리보기</button></div>';
    }
    h += '<div style="margin-top:14px">' + guideHTML(t) + '</div>';
    return h;
  }
  function caseOptions(selected, withNew) {
    var h = '<option value="">사건 폴더 없음</option>';
    state.cases.forEach(function (c) {
      h += '<option value="' + escAttr(c.id) + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    });
    if (withNew) h += '<option value="__new">＋ 새 사건 폴더 만들기…</option>';
    return h;
  }
  function newTabHTML(t) {
    var complete = settingsComplete();
    var h = '<div class="card"><div class="form-grid">' +
      '<div class="field full"><label for="new-title">문서 이름</label>' +
        '<input id="new-title" class="input" value="' + escAttr(defaultDocTitle(t)) + '" placeholder="예: 상담 기록지 - 홍길동" spellcheck="false" autocomplete="off">' +
        '<span class="hint">목록에 보일 이름입니다. 나중에 바꿀 수 있습니다.</span></div>' +
      '<div class="field"><label for="new-case">사건 폴더</label><select id="new-case" class="select">' + caseOptions(null, true) + '</select>' +
        '<span class="hint">사건별로 묶어 두면 목록과 연결 문서에서 편하게 찾습니다.</span></div>' +
      '<div class="field"><label>사무소 정보</label>' +
        '<label class="check-row"><input type="checkbox" id="new-office"' + (complete ? ' checked' : ' disabled') + '> 기본 사무소 정보를 지면에 넣기</label>' +
        '<span class="hint">' + (complete ? '서명과 끝부분의 사무소명·주소·전화가 자동으로 채워집니다.' : '사무소 정보가 비어 있습니다. 왼쪽 아래 「사무소 정보」에서 먼저 입력하세요.') + '</span></div>' +
      '</div>' +
      '<div class="card-actions">' +
        '<button class="btn" data-action="set-tab" data-tab="preview">' + ic('eye', 15) + ' 양식 먼저 보기</button>' +
        '<button class="btn primary" data-action="create-doc">' + ic('plus', 15) + ' 이 양식으로 새 문서 만들기</button>' +
      '</div></div>' + guideHTML(t);
    return h;
  }
  function previewTabHTML(t) {
    return '<div class="preview-note"><span>실제 문서와 같은 지면입니다. 회색 안내 글씨는 빈칸에만 보이고, 인쇄·내보내기에는 나오지 않습니다.</span>' +
      '<button class="btn primary" data-action="set-tab" data-tab="new">' + ic('plus', 15) + ' 이 양식으로 새 문서 만들기</button></div>' +
      '<div class="preview-wrap"><div class="paper preview doc-body">' + applyTokens(t.html) + '</div></div>';
  }

  /* ───────────────────────── 문서 편집 화면 ───────────────────────── */
  var formState = null;

  function docHTML() {
    var doc = activeDoc();
    if (!doc) return '';
    if (ui.editMode === 'form') return formViewHTML(doc);
    return '<div class="doc-view"><div id="paper" class="paper doc-body editable" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="문서 지면">' + doc.html + '</div></div>';
  }

  function fieldText(el) {
    return nodeText(el).replace(/\u00a0/g, ' ').replace(/\n+$/, '');
  }
  function setFieldText(el, text) {
    var t = String(text == null ? '' : text);
    if (t === '') el.innerHTML = '';
    else el.innerHTML = esc(t).replace(/\n/g, '<br>');
  }
  function buildFormModel(html) {
    var dom = document.createElement('div');
    dom.innerHTML = html;
    var fields = [];
    var groups = [];
    var cur = { title: '', items: [] };
    groups.push(cur);
    Array.prototype.forEach.call(dom.querySelectorAll('h2.sec, [data-ph]'), function (node) {
      if (node.tagName === 'H2') {
        if (cur.items.length || cur.title) { cur = { title: node.textContent.trim(), items: [] }; groups.push(cur); }
        else cur.title = node.textContent.trim();
        return;
      }
      var el = node;
      if (el.closest && el.closest('.cb')) return;
      var label = el.getAttribute('data-label') || el.getAttribute('data-ph') || '내용';
      var multiline = (el.tagName === 'P' || el.tagName === 'DIV');
      var idx = fields.length;
      fields.push({ el: el, label: label, multiline: multiline });
      cur.items.push(idx);
    });
    groups = groups.filter(function (g) { return g.items.length; });
    return { dom: dom, fields: fields, groups: groups };
  }
  function formViewHTML(doc) {
    formState = buildFormModel(doc.html);
    var tpl = TPL[doc.templateId];
    var h = '<div class="form-view">' +
      '<div class="form-view-head"><div><h1>입력칸으로 채우기</h1><p>' + esc(tpl ? tpl.name : '문서') + '의 빈칸을 차례로 채우면 지면에 그대로 반영됩니다. 긴 문단은 여러 줄로 적어도 됩니다.</p></div>' +
      '<button class="btn" data-action="set-edit-mode" data-mode="paper">' + ic('edit', 14) + ' 지면에서 마저 쓰기</button></div>' +
      '<div class="form-group"><h3>문서 이름</h3><div class="form-field"><label for="f-title">목록에 보이는 이름</label><input id="f-title" value="' + escAttr(doc.title) + '" spellcheck="false" autocomplete="off"></div></div>';
    if (!formState.fields.length) {
      h += '<div class="empty"><b>미리 정해진 입력칸이 없는 양식입니다</b>「지면에서 마저 쓰기」로 바꾼 뒤 지면을 눌러 자유롭게 쓰세요.</div>';
    }
    formState.groups.forEach(function (g) {
      h += '<div class="form-group"><h3>' + esc(g.title || '기본 정보') + '</h3>';
      g.items.forEach(function (idx) {
        var f = formState.fields[idx];
        var val = fieldText(f.el);
        var fid = 'ff-' + idx;
        if (f.multiline) {
          var rows = Math.min(5, Math.max(2, Math.ceil((val.length + 34) / 40)));
          h += '<div class="form-field"><label for="' + fid + '">' + esc(f.label) + '</label><textarea id="' + fid + '" data-form-idx="' + idx + '" rows="' + rows + '"></textarea></div>';
        } else {
          h += '<div class="form-field"><label for="' + fid + '">' + esc(f.label) + '</label><input id="' + fid + '" data-form-idx="' + idx + '" value="' + escAttr(val) + '" spellcheck="false" autocomplete="off"></div>';
        }
      });
      h += '</div>';
    });
    h += '<div class="form-foot"><button class="btn" data-action="set-edit-mode" data-mode="paper">' + ic('edit', 14) + ' 지면에서 마저 쓰기</button></div></div>';
    return h;
  }

  /* ───────────────────────── 자동 저장 ───────────────────────── */
  function afterEdit() {
    var doc = activeDoc(); if (!doc) return;
    var paper = $('paper');
    if (paper) doc.html = sanitizeEditable(paper.innerHTML);
    else if (formState) doc.html = sanitizeEditable(formState.dom.innerHTML);
    scheduleSave();
  }
  function scheduleSave() {
    setSaveStatus('saving');
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveNow(); }, SAVE_DELAY);
  }
  function captureActive() {
    var doc = activeDoc(); if (!doc) return;
    if (ui.route === 'doc') {
      if (ui.editMode === 'paper') { var p = $('paper'); if (p) doc.html = sanitizeEditable(p.innerHTML); }
      else if (ui.editMode === 'form' && formState) { doc.html = sanitizeEditable(formState.dom.innerHTML); }
      if (!String(doc.title || '').trim()) doc.title = '제목 없는 문서';
    }
  }
  function saveNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    captureActive();
    var doc = activeDoc();
    if (doc) doc.updatedAt = Date.now();
    persist();
    setSaveStatus('saved');
  }
  function flushPending() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; saveNow(); }
  }
  function onTopTitleInput(e) {
    var doc = activeDoc(); if (!doc) return;
    doc.title = e.target.value;
    var it = $('insp-title'); if (it) it.value = e.target.value;
    scheduleSave();
  }
  function onInspTitleInput(e) {
    var doc = activeDoc(); if (!doc) return;
    doc.title = e.target.value;
    var ti = $('title-input'); if (ti) ti.value = e.target.value;
    scheduleSave();
  }

  function setEditMode(mode) {
    var doc = activeDoc(); if (!doc || mode === ui.editMode) return;
    if (ui.editMode === 'paper') { var p = $('paper'); if (p) doc.html = sanitizeEditable(p.innerHTML); }
    else if (ui.editMode === 'form' && formState) { doc.html = sanitizeEditable(formState.dom.innerHTML); }
    ui.editMode = mode;
    formState = null;
    renderTopbar();
    renderContent();
    var c = $('content'); if (c) c.scrollTop = 0;
    persist();
  }

  /* ───────────────────────── 선택 서식 툴바 ───────────────────────── */
  var SIZES = [9, 10, 10.5, 11, 12, 13, 13.6, 14, 15, 16, 18, 20, 22, 24, 26, 28, 32];
  var toolbarRaf = 0;
  function hideToolbar() { var tb = $('sel-toolbar'); if (tb) tb.classList.remove('show'); }
  function initToolbar() {
    var tb = $('sel-toolbar');
    if (!tb) return;
    tb.innerHTML = '<button class="tb-fmt" data-tb="bold" title="굵게" aria-label="굵게"><span class="tb-b">B</span></button>' +
      '<button class="tb-fmt" data-tb="italic" title="기울임" aria-label="기울임"><span class="tb-i">I</span></button>' +
      '<button class="tb-fmt" data-tb="underline" title="밑줄" aria-label="밑줄"><span class="tb-u">U</span></button>' +
      '<span class="sep tb-fmt-sep"></span>' +
      '<button class="tb-fmt" data-tb="size-down" title="글자 작게" aria-label="글자 작게">A−</button>' +
      '<button class="tb-fmt" data-tb="size-up" title="글자 크게" aria-label="글자 크게">A+</button>' +
      '<span class="sep tb-row-sep" hidden></span>' +
      '<button data-tb="row-add" class="tb-row" title="이 행 아래에 행 추가" aria-label="행 추가" hidden>＋</button>' +
      '<button data-tb="row-del" class="tb-row" title="이 행 삭제" aria-label="행 삭제" hidden>−</button>';
    tb.addEventListener('mousedown', function (e) { e.preventDefault(); });
    tb.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tb]'); if (!b) return;
      e.preventDefault();
      runToolbarCommand(b.getAttribute('data-tb'));
    });
  }
  function runToolbarCommand(cmd) {
    if (cmd === 'bold') { document.execCommand('bold'); afterEdit(); }
    else if (cmd === 'italic') { document.execCommand('italic'); afterEdit(); }
    else if (cmd === 'underline') { document.execCommand('underline'); afterEdit(); }
    else if (cmd === 'size-up') changeFontSize(1);
    else if (cmd === 'size-down') changeFontSize(-1);
    else if (cmd === 'row-add') addTableRow();
    else if (cmd === 'row-del') deleteTableRow();
    window.setTimeout(updateToolbar, 0);
  }
  function changeFontSize(dir) {
    var sel = window.getSelection(); if (!sel || !sel.rangeCount) return;
    var range = sel.getRangeAt(0);
    if (range.collapsed) { toast('글자 크기를 바꿀 부분을 먼저 선택하세요.'); return; }
    var node = range.commonAncestorContainer;
    if (node && node.nodeType === 3) node = node.parentNode;
    var cur = parseFloat(window.getComputedStyle(node).fontSize) || 13.6;
    var next = null;
    if (dir > 0) { for (var i = 0; i < SIZES.length; i++) if (SIZES[i] > cur + 0.05) { next = SIZES[i]; break; } }
    else { for (var j = SIZES.length - 1; j >= 0; j--) if (SIZES[j] < cur - 0.05) { next = SIZES[j]; break; } }
    if (!next || next === cur) return;
    var span = document.createElement('span');
    span.style.fontSize = next + 'px';
    try {
      span.appendChild(range.extractContents());
      range.insertNode(span);
    } catch (e) { return; }
    sel.removeAllRanges();
    var r2 = document.createRange(); r2.selectNodeContents(span); sel.addRange(r2);
    afterEdit();
  }
  function currentCell() {
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    var node = sel.getRangeAt(0).commonAncestorContainer;
    if (node && node.nodeType === 3) node = node.parentNode;
    if (!node || !node.closest) return null;
    var paper = $('paper');
    if (!paper || !paper.contains(node)) return null;
    return node.closest('td, th');
  }
  function addTableRow() {
    var cell = currentCell(); if (!cell) return;
    var row = cell.closest('tr');
    var table = row.closest('table');
    var newRow = document.createElement('tr');
    if (row.parentNode.tagName === 'THEAD') {
      var n = row.cells.length;
      for (var i = 0; i < n; i++) newRow.appendChild(document.createElement('td'));
      var tb = table.tBodies[0];
      if (tb) tb.insertBefore(newRow, tb.firstChild); else table.appendChild(newRow);
    } else {
      newRow = row.cloneNode(true);
      Array.prototype.forEach.call(newRow.cells, function (c) { c.innerHTML = ''; });
      row.parentNode.insertBefore(newRow, row.nextSibling);
    }
    var first = newRow.cells[0];
    if (first) {
      var sel = window.getSelection();
      var r = document.createRange(); r.selectNodeContents(first); r.collapse(true);
      sel.removeAllRanges(); sel.addRange(r);
      if (first.scrollIntoView) first.scrollIntoView({ block: 'nearest' });
    }
    afterEdit();
    window.setTimeout(updateToolbar, 0);
  }
  function deleteTableRow() {
    var cell = currentCell(); if (!cell) return;
    var row = cell.closest('tr');
    if (row.parentNode.tagName === 'THEAD') { toast('머리글 행은 지울 수 없습니다.'); return; }
    var table = row.closest('table');
    var dataRows = table.querySelectorAll('tbody > tr').length;
    if (dataRows <= 1) { toast('행이 하나 남아 더 지울 수 없습니다.'); return; }
    row.parentNode.removeChild(row);
    afterEdit();
    window.setTimeout(updateToolbar, 0);
  }
  function updateToolbar() {
    var tb = $('sel-toolbar');
    if (!tb) return;
    if (ui.route !== 'doc' || ui.editMode !== 'paper') { tb.classList.remove('show'); return; }
    var paper = $('paper');
    if (!paper) { tb.classList.remove('show'); return; }
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) { tb.classList.remove('show'); return; }
    var range = sel.getRangeAt(0);
    var node = range.commonAncestorContainer;
    if (node && node.nodeType === 3) node = node.parentNode;
    if (!node || !paper.contains(node) || node === paper) { tb.classList.remove('show'); return; }
    var inCell = node.closest ? node.closest('td, th') : null;
    if (range.collapsed && !inCell) { tb.classList.remove('show'); return; }
    var hasSel = !range.collapsed;
    Array.prototype.forEach.call(tb.querySelectorAll('.tb-fmt'), function (b) { b.hidden = !hasSel; });
    var fmtSep = tb.querySelector('.tb-fmt-sep');
    if (fmtSep) fmtSep.hidden = !hasSel;
    var rowBtns = tb.querySelectorAll('.tb-row');
    var rowSep = tb.querySelector('.tb-row-sep');
    Array.prototype.forEach.call(rowBtns, function (b) { b.hidden = !inCell; });
    if (rowSep) rowSep.hidden = !inCell || !hasSel;
    if (inCell) {
      var inHead = !!node.closest('thead');
      var row = node.closest('tr');
      var delBtn = tb.querySelector('[data-tb="row-del"]');
      if (delBtn) delBtn.disabled = inHead || (row && row.parentNode.querySelectorAll('tr').length <= 1);
    }
    var vw = window.innerWidth, vh = window.innerHeight;
    if (range.collapsed && inCell) {
      // 표 안에 커서만 있을 때는 행 버튼만 표 오른쪽 바깥에 띄운다
      var tableEl = inCell.closest('table');
      var trEl = inCell.closest('tr');
      if (!tableEl || !trEl) { tb.classList.remove('show'); return; }
      var trR = trEl.getBoundingClientRect();
      var tbR = tableEl.getBoundingClientRect();
      if (!trR || !trR.height) { tb.classList.remove('show'); return; }
      tb.classList.add('show');
      var tw2 = tb.offsetWidth, th2 = tb.offsetHeight;
      var l2 = tbR.right + 8;
      var t2 = trR.top + Math.min(trR.height / 2, 22) - th2 / 2;
      if (l2 + tw2 > vw - 4) {
        l2 = Math.max(6, Math.min(vw - tw2 - 6, trR.left + trR.width / 2 - tw2 / 2));
        t2 = trR.top - th2 - 6;
        if (t2 < 6) t2 = Math.min(vh - th2 - 6, trR.bottom + 6);
      } else {
        if (t2 < 6) t2 = 6;
        if (t2 + th2 > vh - 6) t2 = vh - th2 - 6;
      }
      tb.style.left = Math.round(l2) + 'px';
      tb.style.top = Math.round(t2) + 'px';
      return;
    }
    var rect = range.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) { tb.classList.remove('show'); return; }
    tb.classList.add('show');
    var tw = tb.offsetWidth, th = tb.offsetHeight;
    var left = rect.left + rect.width / 2 - tw / 2;
    left = Math.max(8, Math.min(vw - tw - 8, left));
    var top = rect.top - th - 8;
    if (top < 8) top = Math.min(vh - th - 8, rect.bottom + 8);
    tb.style.left = Math.round(left) + 'px';
    tb.style.top = Math.round(top) + 'px';
  }

  /* ───────────────────────── 문서 정보 패널 ───────────────────────── */
  function renderInspector() {
    var host = $('inspector');
    if (!host) return;
    var doc = activeDoc();
    if (ui.route !== 'doc' || !doc) { host.innerHTML = ''; host.hidden = true; return; }
    host.hidden = false;
    var tpl = TPL[doc.templateId];
    var chars = charCount(doc.html);
    var h = '<div class="insp-head"><h2>문서 정보</h2><button class="btn icon sm quiet" data-action="toggle-inspector" aria-label="문서 정보 닫기" title="닫기">' + ic('x', 16) + '</button></div>' +
      '<div class="insp-scroll">' +
        '<div class="insp-sec">' +
          '<input id="insp-title" class="input insp-title-input" value="' + escAttr(doc.title) + '" aria-label="문서 이름" spellcheck="false" autocomplete="off">' +
          '<div class="kv"><span>양식</span><b>' + esc(tpl ? padNo(tpl.no) + ' ' + tpl.name : '') + '</b></div>' +
          '<div class="kv"><span>고친 때</span><b>' + fmtDateTime(doc.updatedAt) + '</b></div>' +
          '<div class="kv"><span>만든 때</span><b>' + fmtDateTime(doc.createdAt) + '</b></div>' +
          '<div class="kv"><span>분량</span><b>' + chars.toLocaleString('ko-KR') + '자 (공백 제외)</b></div>' +
          '<div class="insp-row"><select id="insp-case" class="select" style="height:34px;font-size:12.5px;flex:1;min-width:0" aria-label="사건 폴더">' + caseOptions(doc.caseId, true) + '</select></div>' +
          '<div class="insp-row">' +
            '<button class="btn sm' + (doc.useOffice ? ' accent-soft' : '') + '" data-action="toggle-office">' + (doc.useOffice ? '사무소 정보 빼기' : '사무소 정보 넣기') + '</button>' +
            '<button class="btn sm" data-action="toggle-fav-doc" data-id="' + escAttr(doc.id) + '">' + ic('star', 13) + ' ' + (doc.fav ? '즐겨찾기 됨' : '즐겨찾기') + '</button>' +
          '</div>' +
          '<p class="insp-note">' + (doc.useOffice ? '서명과 끝부분에 기본 사무소 정보가 들어가 있습니다. 다른 명의로 낼 문서면 「사무소 정보 빼기」를 누르세요.' : '사무소 정보를 뺀 상태입니다. 「사무소 정보 넣기」를 누르면 빈 사무소 칸이 기본 정보로 채워집니다.') + '</p>' +
        '</div>' +
        '<div class="insp-sec"><h3><span>자동 저장 이력</span><button class="btn sm quiet" data-action="snapshot-now" title="지금 내용을 이력에 남깁니다">' + ic('clock', 13) + ' 지금 남기기</button></h3>' + historyHTML(doc) + '</div>' +
        '<div class="insp-sec"><h3><span>관련 문서 연결</span></h3>' + linksHTML(doc) + '</div>' +
      '</div>';
    host.innerHTML = h;
    var it = $('insp-title'); if (it) it.addEventListener('input', onInspTitleInput);
    var cs = $('insp-case'); if (cs) cs.addEventListener('change', onInspCaseChange);
  }

  function historyHTML(doc) {
    if (!doc.history || !doc.history.length) return '<p class="insp-empty">아직 이력이 없습니다. 입력이 멈춘 뒤 3분마다 자동으로 남고, 최대 ' + MAX_HISTORY + '개까지 보관합니다.</p>';
    var h = '';
    for (var i = doc.history.length - 1; i >= 0; i--) {
      var s = doc.history[i];
      var isCur = s.html === doc.html;
      h += '<div class="hist-item"><div class="hist-main"><span class="hist-time">' + fmtDateTime(s.ts) + '</span>' +
        '<span class="hist-meta">' + (s.label ? esc(s.label) + ' · ' : '') + charCount(s.html).toLocaleString('ko-KR') + '자' + (isCur ? ' · 지금 내용' : '') + '</span></div>' +
        '<div class="hist-act">' +
          '<button class="btn icon sm quiet" data-action="snapshot-preview" data-idx="' + i + '" title="미리보기" aria-label="이력 미리보기">' + ic('eye', 14) + '</button>' +
          (isCur ? '' : '<button class="btn icon sm quiet" data-action="snapshot-restore" data-idx="' + i + '" title="이 시점으로 되돌리기" aria-label="이 시점으로 되돌리기">' + ic('undo', 14) + '</button>') +
        '</div></div>';
    }
    return h;
  }

  function linksHTML(doc) {
    var linked = (doc.linked || []).map(getDoc).filter(Boolean);
    var h = '';
    if (linked.length) {
      linked.forEach(function (d) {
        h += '<div class="link-item"><button class="lk-open" data-action="open-doc" data-id="' + escAttr(d.id) + '">' + ic('file', 14) + '<span class="nm">' + esc(d.title) + '</span></button>' +
          '<button class="btn icon sm quiet" data-action="unlink-doc" data-id="' + escAttr(d.id) + '" title="연결 해제" aria-label="연결 해제">' + ic('x', 14) + '</button></div>';
      });
    } else {
      h += '<p class="insp-empty">연결된 문서가 없습니다. 같은 사건 폴더의 문서나 함께 볼 문서를 연결해 두세요.</p>';
    }
    var candidates = state.docs.filter(function (d) { return d.id !== doc.id && doc.linked.indexOf(d.id) < 0; });
    var same = candidates.filter(function (d) { return doc.caseId && d.caseId === doc.caseId; });
    var rest = candidates.filter(function (d) { return same.indexOf(d) < 0; });
    var ordered = same.concat(rest);
    if (ordered.length) {
      h += '<div class="link-add"><select id="link-select" class="select" aria-label="연결할 문서">' +
        ordered.map(function (d) { return '<option value="' + escAttr(d.id) + '">' + esc((doc.caseId && d.caseId === doc.caseId ? '[같은 사건] ' : '') + d.title) + '</option>'; }).join('') +
        '</select><button class="btn sm" data-action="link-doc">' + ic('link', 13) + ' 연결</button></div>';
    }
    return h;
  }
  function onInspCaseChange(e) {
    var doc = activeDoc(); if (!doc) return;
    if (e.target.value === '__new') {
      e.target.value = doc.caseId || '';
      promptDialog('새 사건 폴더', '사건 폴더 이름', '', '만들기').then(function (name) {
        if (!name) return;
        var c = createCase(name);
        doc.caseId = c.id; doc.updatedAt = Date.now();
        persist(); renderSideDynamic(); renderInspector();
        toast('사건 폴더 「' + c.name + '」에 넣었습니다.');
      });
      return;
    }
    doc.caseId = e.target.value || null;
    doc.updatedAt = Date.now();
    persist(); renderSideDynamic();
  }

  /* ───────────────────────── 자동 저장 이력 ───────────────────────── */
  function pushSnapshot(doc, label, force) {
    if (!doc) return false;
    var last = doc.history[doc.history.length - 1];
    if (!force && last && last.html === doc.html && last.title === doc.title) return false;
    doc.history.push({ ts: Date.now(), title: doc.title, html: doc.html, label: label || '' });
    while (doc.history.length > MAX_HISTORY) doc.history.shift();
    doc.lastSnapshotAt = Date.now();
    return true;
  }
  function tickSnapshot() {
    if (ui.route !== 'doc') return;
    var doc = activeDoc(); if (!doc) return;
    if (Date.now() - (doc.lastSnapshotAt || 0) < SNAPSHOT_INTERVAL) return;
    captureActive();
    var ok = pushSnapshot(doc, '자동 저장', false);
    if (ok) { persist(); if (ui.inspector) renderInspector(); }
    else doc.lastSnapshotAt = Date.now();
  }
  function snapshotNow(silent) {
    var doc = activeDoc(); if (!doc) return false;
    captureActive();
    var ok = pushSnapshot(doc, '직접 남김', true);
    doc.updatedAt = Date.now();
    persist(); renderInspector();
    if (!silent) toast('지금 내용을 이력에 남겼습니다.');
    return ok;
  }
  function previewSnapshot(idx) {
    var doc = activeDoc(); if (!doc) return;
    var s = doc.history[idx]; if (!s) return;
    openModal({
      title: fmtDateTime(s.ts) + ' 저장본',
      wide: true,
      body: '<p class="modal-note" style="margin-bottom:10px">' + (s.label ? esc(s.label) + ' · ' : '') + '제목: ' + esc(s.title) + ' · ' + charCount(s.html).toLocaleString('ko-KR') + '자</p>' +
        '<div class="snap-preview"><div class="doc-body">' + sanitizeEditable(s.html) + '</div></div>',
      actions: [{ label: '닫기', value: 'close' }, { label: '이 시점으로 되돌리기', value: 'restore', kind: 'primary' }]
    }).then(function (res) { if (res && res.action === 'restore') confirmRestore(idx); });
  }
  function confirmRestore(idx) {
    var doc = activeDoc(); if (!doc) return;
    var s = doc.history[idx]; if (!s) return;
    confirmDialog('이 시점으로 되돌릴까요?', fmtDateTime(s.ts) + ' 저장본' + (s.label ? '(' + s.label + ')' : '') + '으로 문서를 되돌립니다. 지금 내용은 이력에 남아 다시 되돌릴 수 있습니다.', '되돌리기').then(function (yes) {
      if (!yes) return;
      captureActive();
      pushSnapshot(doc, '되돌리기 전', true);
      doc.html = s.html;
      doc.title = s.title || doc.title;
      doc.updatedAt = Date.now();
      ui.editMode = 'paper'; formState = null;
      persist();
      renderTopbar(); renderContent(); renderInspector(); renderSideDynamic();
      toast('그 시점으로 되돌렸습니다.');
    });
  }

  /* ───────────────────────── 문서 만들기·복제·삭제 ───────────────────────── */
  function createDocFromTemplate(tpl, opts) {
    opts = opts || {};
    var now = Date.now();
    var html = applyTokens(tpl.html);
    if (opts.useOffice) html = fillOffice(html, state.settings, false);
    var title = opts.title || defaultDocTitle(tpl);
    var doc = normalizeDoc({
      id: uid(), templateId: tpl.id, title: title, caseId: opts.caseId || null, fav: false,
      createdAt: now, updatedAt: now, useOffice: !!opts.useOffice, html: html, linked: [],
      history: [{ ts: now, title: title, html: html, label: '처음 만든 양식' }], lastSnapshotAt: now
    });
    state.docs.unshift(doc);
    persist();
    return doc;
  }
  function onCreateDocClick() {
    var t = TPL[ui.templateId]; if (!t) return;
    var titleEl = $('new-title');
    var title = titleEl ? titleEl.value.trim() : '';
    if (!title) title = defaultDocTitle(t);
    var caseEl = $('new-case');
    var caseId = (caseEl && caseEl.value && caseEl.value !== '__new') ? caseEl.value : null;
    var offEl = $('new-office');
    var useOffice = !!(offEl && offEl.checked && !offEl.disabled);
    var doc = createDocFromTemplate(t, { title: title, caseId: caseId, useOffice: useOffice });
    toast('문서를 만들었습니다. 지면을 눌러 바로 쓰세요.');
    go('#/d/' + doc.id);
  }
  function duplicateDoc(id) {
    var src = getDoc(id); if (!src) return null;
    var now = Date.now();
    var title = src.title + ' (복사본)';
    var copy = normalizeDoc({ id: uid(), templateId: src.templateId, title: title, caseId: src.caseId, fav: false, createdAt: now, updatedAt: now, useOffice: src.useOffice, html: src.html, linked: [], history: [{ ts: now, title: title, html: src.html, label: '복제본' }], lastSnapshotAt: now });
    state.docs.unshift(copy);
    persist();
    return copy;
  }
  function deleteDocFlow(id) {
    var doc = getDoc(id); if (!doc) return;
    confirmDialog('문서를 지울까요?', '「' + doc.title + '」 문서와 이력 ' + doc.history.length + '개가 이 브라우저에서 지워집니다. 되돌릴 수 없습니다.', '문서 지우기', true).then(function (yes) {
      if (!yes) return;
      var tplId = doc.templateId;
      if (ui.route === 'doc' && ui.docId === id) { saveTimer = null; }
      state.docs = state.docs.filter(function (d) { return d.id !== id; });
      state.docs.forEach(function (d) { d.linked = (d.linked || []).filter(function (x) { return x !== id; }); });
      persist();
      if (ui.route === 'doc' && ui.docId === id) { ui.docId = null; ui.route = 'template'; ui.templateId = tplId; ui.tab = 'list'; ui.editMode = 'paper'; formState = null; go('#/t/' + tplId); }
      else { renderAll(); }
      toast('문서를 지웠습니다.');
    });
  }
  function toggleOffice() {
    var doc = activeDoc(); if (!doc) return;
    captureActive();
    if (doc.useOffice) {
      doc.html = clearOffice(doc.html, state.settings);
      doc.useOffice = false;
      toast('사무소 정보를 빼었습니다. 해당 칸은 빈칸으로 남습니다.');
    } else {
      doc.html = fillOffice(doc.html, state.settings, true);
      doc.useOffice = true;
      toast('빈 사무소 칸을 기본 정보로 채웠습니다.');
    }
    doc.updatedAt = Date.now();
    persist();
    renderContent();
    renderInspector();
  }

  /* ───────────────────────── 즐겨찾기 ───────────────────────── */
  function syncStarButtons(action, id, on) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-action="' + action + '"][data-id="' + id + '"]'), function (b) {
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function toggleFavTemplate(id) {
    if (!TPL[id]) return;
    var i = state.favTemplates.indexOf(id);
    var on;
    if (i >= 0) { state.favTemplates.splice(i, 1); on = false; } else { state.favTemplates.push(id); on = true; }
    persist();
    syncStarButtons('toggle-fav-template', id, on);
    renderSideDynamic();
  }
  function toggleFavDoc(id) {
    var doc = getDoc(id); if (!doc) return;
    doc.fav = !doc.fav;
    persist();
    syncStarButtons('toggle-fav-doc', id, doc.fav);
    renderSideDynamic();
    if (ui.route === 'doc' && activeDoc()) renderInspector();
  }

  /* ───────────────────────── 사건 폴더 ───────────────────────── */
  function createCase(name) {
    var c = { id: uid(), name: String(name).trim().slice(0, 60), createdAt: Date.now() };
    state.cases.push(c);
    persist();
    return c;
  }
  function caseByName(name) {
    var n = String(name).trim().toLowerCase();
    for (var i = 0; i < state.cases.length; i++) if (state.cases[i].name.trim().toLowerCase() === n) return state.cases[i];
    return null;
  }
  function afterCaseCreated(c) {
    var sel = $('new-case');
    if (sel) {
      var opt = document.createElement('option'); opt.value = c.id; opt.textContent = c.name;
      var newOpt = sel.querySelector('option[value="__new"]');
      sel.insertBefore(opt, newOpt || null);
      sel.value = c.id;
    }
    var isel = $('insp-case');
    if (isel) {
      var nopt = isel.querySelector('option[value="__new"]');
      var o2 = document.createElement('option'); o2.value = c.id; o2.textContent = c.name;
      isel.insertBefore(o2, nopt || null);
      isel.value = c.id;
      var doc = activeDoc(); if (doc) { doc.caseId = c.id; persist(); }
    }
  }
  function deleteCaseFlow(id) {
    var c = null;
    state.cases.forEach(function (x) { if (x.id === id) c = x; });
    if (!c) return;
    var n = docsOfCase(id).length;
    confirmDialog('사건 폴더를 지울까요?', '「' + c.name + '」 폴더를 지웁니다.' + (n ? ' 이 폴더에 든 문서 ' + n + '건은 지워지지 않고 「사건 폴더 없음」으로 바뀝니다.' : ''), '폴더 지우기', true).then(function (yes) {
      if (!yes) return;
      state.cases = state.cases.filter(function (x) { return x.id !== id; });
      state.docs.forEach(function (d) { if (d.caseId === id) d.caseId = null; });
      if (ui.caseFilter === id) ui.caseFilter = null;
      persist();
      renderSideDynamic();
      if (!(ui.route === 'template' && ui.tab === 'new')) renderContent();
      renderInspector();
      toast('사건 폴더를 지웠습니다.');
    });
  }
  function linkDocs(aId, bId) {
    var a = getDoc(aId), b = getDoc(bId);
    if (!a || !b || a.id === b.id) return;
    if (a.linked.indexOf(b.id) < 0) a.linked.push(b.id);
    if (b.linked.indexOf(a.id) < 0) b.linked.push(a.id);
    persist();
  }
  function unlinkDocs(aId, bId) {
    var a = getDoc(aId), b = getDoc(bId);
    if (!a) return;
    a.linked = (a.linked || []).filter(function (x) { return x !== bId; });
    if (b) b.linked = (b.linked || []).filter(function (x) { return x !== aId; });
    persist();
  }

  /* ───────────────────────── 알림 · 모달 ───────────────────────── */
  function toast(msg, kind) {
    var root = $('toast-root'); if (!root) return;
    while (root.children.length >= 3) root.removeChild(root.firstChild);
    var d = document.createElement('div');
    d.className = 'toast' + (kind === 'warn' ? ' warn' : '');
    d.textContent = msg;
    root.appendChild(d);
    window.setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, kind === 'warn' ? 4200 : 2600);
  }

  var modalState = null;
  function openModal(opts) {
    return new Promise(function (resolve) {
      if (modalState) closeModal(null);
      var root = $('modal-root');
      var back = document.createElement('div');
      back.className = 'modal-backdrop';
      var actionsHTML = (opts.actions || []).map(function (a) {
        var cls = a.kind === 'primary' ? ' primary' : a.kind === 'danger' ? ' danger solid' : '';
        return '<button class="btn' + cls + '" data-modal-action="' + escAttr(a.value) + '">' + esc(a.label) + '</button>';
      }).join('');
      back.innerHTML = '<div class="modal' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + escAttr(opts.title) + '">' +
        '<div class="modal-head"><h2>' + esc(opts.title) + '</h2><button class="btn icon sm quiet" data-modal-close aria-label="닫기">' + ic('x', 16) + '</button></div>' +
        '<div class="modal-body">' + (opts.body || '') + '</div>' +
        (actionsHTML ? '<div class="modal-foot">' + actionsHTML + '</div>' : '') +
        '</div>';
      root.appendChild(back);
      modalState = { el: back, resolve: resolve };
      back.addEventListener('click', function (e) {
        if (e.target === back || (e.target.closest && e.target.closest('[data-modal-close]'))) { closeModal(null); return; }
        var b = e.target.closest ? e.target.closest('[data-modal-action]') : null;
        if (b) closeModal({ action: b.getAttribute('data-modal-action'), data: collectModalData(back) });
      });
      if (opts.onMount) opts.onMount(back, closeModal);
      var af = back.querySelector('[autofocus], input:not([type=file]):not([type=checkbox]):not([type=hidden]), select, textarea');
      if (af) window.setTimeout(function () { try { af.focus(); if (af.tagName === 'INPUT' && af.type !== 'checkbox' && af.select && af.value) af.select(); } catch (e) {} }, 40);
    });
  }
  function closeModal(result) {
    if (!modalState) return;
    var m = modalState;
    modalState = null;
    if (m.el && m.el.parentNode) m.el.parentNode.removeChild(m.el);
    m.resolve(result);
  }
  function collectModalData(back) {
    var d = {};
    Array.prototype.forEach.call(back.querySelectorAll('input[name], select[name], textarea[name]'), function (i) {
      d[i.name] = i.type === 'checkbox' ? i.checked : i.value;
    });
    return d;
  }
  function confirmDialog(title, message, okLabel, danger) {
    return openModal({
      title: title,
      body: '<p>' + esc(message) + '</p>',
      actions: [{ label: '취소', value: 'cancel' }, { label: okLabel || '확인', value: 'ok', kind: danger ? 'danger' : 'primary' }]
    }).then(function (res) { return !!(res && res.action === 'ok'); });
  }
  function promptDialog(title, label, value, okLabel) {
    return openModal({
      title: title,
      body: '<div class="field"><label for="prompt-input">' + esc(label) + '</label><input id="prompt-input" class="input" name="promptValue" value="' + escAttr(value || '') + '" maxlength="60" placeholder="이름을 입력하세요" autocomplete="off"></div>',
      actions: [{ label: '취소', value: 'cancel' }, { label: okLabel || '확인', value: 'ok', kind: 'primary' }],
      onMount: function (back, close) {
        var inp = back.querySelector('#prompt-input');
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); close({ action: 'ok', data: { promptValue: inp.value } }); }
        });
      }
    }).then(function (res) {
      if (!res || res.action !== 'ok') return null;
      var v = String((res.data && res.data.promptValue) || '').trim();
      return v || null;
    });
  }

  /* ───────────────────────── 기본 사무소 정보 ───────────────────────── */
  function openSettings() {
    var s = state.settings;
    var fields = [
      ['officeName', '사무소명', '예: 행복행정사사무소', false],
      ['adminName', '대표 행정사', '성명', false],
      ['licenseNo', '행정사 등록번호 (선택)', '등록번호', false],
      ['phone', '전화', '전화번호', false],
      ['address', '주소', '사무소 주소', true],
      ['email', '이메일 (선택)', '이메일', true]
    ];
    var body = '<p class="modal-note">새 문서를 만들 때 서명과 끝부분의 사무소 칸에 자동으로 들어갑니다. 이 브라우저에만 저장되고 외부로 보내지 않습니다.</p>' +
      '<div class="form-grid" style="margin-top:12px">' +
      fields.map(function (f) { return '<div class="field' + (f[3] ? ' full' : '') + '"><label>' + esc(f[1]) + '</label><input class="input" name="' + f[0] + '" value="' + escAttr(s[f[0]] || '') + '" placeholder="' + escAttr(f[2]) + '" autocomplete="off"></div>'; }).join('') +
      '</div><p class="modal-note" style="margin-top:10px">비워 두면 그 칸은 지면에서 빈칸으로 남습니다.</p>';
    openModal({ title: '기본 사무소 정보', body: body, actions: [{ label: '취소', value: 'cancel' }, { label: '저장', value: 'ok', kind: 'primary' }] }).then(function (res) {
      if (!res || res.action !== 'ok') return;
      var d = res.data || {};
      Object.keys(DEFAULT_SETTINGS).forEach(function (k) { if (typeof d[k] === 'string') state.settings[k] = d[k].trim(); });
      persist();
      toast('사무소 정보를 저장했습니다.');
    });
  }

  /* ───────────────────────── 백업과 복원 ───────────────────────── */
  function backupPayload() {
    return { app: APP_ID, version: 1, exportedAt: Date.now(), settings: state.settings, cases: state.cases, docs: state.docs, favTemplates: state.favTemplates };
  }
  function totalHistoryCount() { return state.docs.reduce(function (a, d) { return a + (d.history ? d.history.length : 0); }, 0); }
  function fmtBytes(n) { if (n < 1024) return n + ' B'; if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'; return (n / 1048576).toFixed(2) + ' MB'; }
  function downloadBackup() {
    var blob = new Blob([JSON.stringify(backupPayload(), null, 1)], { type: 'application/json' });
    downloadBlob(blob, '행복행정사-문서고-백업-' + fmtDash(Date.now()) + '.json');
    toast('백업 파일을 내려받았습니다.');
  }
  function readFileText(file) {
    if (file.text) return file.text();
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result || '')); }; fr.onerror = function () { rej(fr.error); }; fr.readAsText(file); });
  }
  function importBackup(payload, overwrite) {
    try {
      if (!payload || payload.app !== APP_ID || !Array.isArray(payload.docs)) return { error: '백업 파일 형식이 맞지 않습니다.' };
      if (overwrite) {
        state.settings = Object.assign({}, DEFAULT_SETTINGS, payload.settings || {});
        state.cases = Array.isArray(payload.cases) ? payload.cases.filter(function (c) { return c && c.id && c.name; }) : [];
        state.docs = payload.docs.map(normalizeDoc);
        state.favTemplates = Array.isArray(payload.favTemplates) ? payload.favTemplates.filter(function (id) { return !!TPL[id]; }) : [];
        saveTimer = null;
        ui.route = 'home'; ui.docId = null; ui.templateId = null; ui.caseFilter = null; ui.editMode = 'paper'; formState = null;
        try { history.replaceState(null, '', '#/'); } catch (e) { location.hash = '#/'; }
        persist();
        return { added: state.docs.length, updated: 0, overwritten: true };
      }
      var added = 0, updated = 0;
      var seen = {};
      state.cases.forEach(function (c) { seen[c.id] = true; });
      (payload.cases || []).forEach(function (c) {
        if (c && c.id && c.name && !seen[c.id]) { state.cases.push({ id: String(c.id), name: String(c.name), createdAt: +c.createdAt || Date.now() }); seen[c.id] = true; }
      });
      (payload.docs || []).forEach(function (raw) {
        var inc = normalizeDoc(raw);
        var cur = getDoc(inc.id);
        if (!cur) { state.docs.push(inc); added++; }
        else if (inc.updatedAt > cur.updatedAt) { var idx = state.docs.indexOf(cur); state.docs[idx] = inc; updated++; }
      });
      (payload.favTemplates || []).forEach(function (id) { if (TPL[id] && state.favTemplates.indexOf(id) < 0) state.favTemplates.push(id); });
      var ps = payload.settings || {};
      Object.keys(DEFAULT_SETTINGS).forEach(function (k) { if (!String(state.settings[k] || '').trim() && String(ps[k] || '').trim()) state.settings[k] = ps[k]; });
      persist();
      return { added: added, updated: updated };
    } catch (e) {
      return { error: '복원 중 문제가 생겼습니다.' };
    }
  }
  function openBackup() {
    var size = 0;
    try { size = new Blob([JSON.stringify(backupPayload())]).size; } catch (e) {}
    openModal({
      title: '백업과 복원',
      body: '<div class="modal-section"><h3>내보내기</h3>' +
        '<p class="modal-kv">문서 ' + state.docs.length + '건 · 이력 ' + totalHistoryCount() + '개 · 사건 폴더 ' + state.cases.length + '개 · 약 ' + fmtBytes(size) + '</p>' +
        '<p class="modal-note">전체 문서와 이력, 사무소 정보, 사건 폴더가 JSON 파일 하나에 담깁니다. 비밀번호로 잠기지 않으니 안전한 곳에 보관하세요.</p>' +
        '<button class="btn primary" data-bk-export>' + ic('download', 15) + ' JSON 파일로 내보내기</button></div>' +
        '<div class="modal-section"><h3>복원</h3>' +
        '<p class="modal-note">백업 파일을 고른 뒤 합치기(권장) 또는 덮어쓰기를 선택합니다.</p>' +
        '<input type="file" id="bk-file" accept="application/json,.json" hidden>' +
        '<button class="btn" data-bk-pick>' + ic('upload', 15) + ' 백업 파일 고르기</button>' +
        '<p class="modal-kv" id="bk-file-info" style="margin-top:8px"></p>' +
        '<div id="bk-restore-actions" style="display:none;gap:8px;flex-wrap:wrap;margin-top:10px">' +
          '<button class="btn primary" data-bk-merge>합치기 복원</button>' +
          '<button class="btn danger" data-bk-overwrite>덮어쓰기 복원</button>' +
        '</div></div>',
      actions: [{ label: '닫기', value: 'close' }],
      onMount: function (back, close) {
        var parsed = null;
        var info = back.querySelector('#bk-file-info');
        var acts = back.querySelector('#bk-restore-actions');
        back.querySelector('[data-bk-export]').onclick = function () { downloadBackup(); close({ action: 'exported' }); };
        var fileInput = back.querySelector('#bk-file');
        back.querySelector('[data-bk-pick]').onclick = function () { fileInput.click(); };
        fileInput.onchange = function () {
          var file = fileInput.files && fileInput.files[0];
          if (!file) return;
          readFileText(file).then(function (text) {
            var obj = null;
            try { obj = JSON.parse(text); } catch (e) { obj = null; }
            if (!obj || obj.app !== APP_ID || !Array.isArray(obj.docs)) {
              parsed = null; info.textContent = '이 파일은 행복행정사 문서고 백업 파일이 아닙니다.'; acts.style.display = 'none'; return;
            }
            parsed = obj;
            info.textContent = '「' + file.name + '」 · 문서 ' + obj.docs.length + '건 · 사건 폴더 ' + (obj.cases ? obj.cases.length : 0) + '개 · ' + fmtDot(obj.exportedAt || Date.now()) + ' 백업';
            acts.style.display = 'flex';
          }).catch(function () { info.textContent = '파일을 읽지 못했습니다.'; });
        };
        back.querySelector('[data-bk-merge]').onclick = function () { if (!parsed) return; var r = importBackup(parsed, false); close({ action: 'imported', result: r }); };
        back.querySelector('[data-bk-overwrite]').onclick = function () { if (!parsed) return; var r = importBackup(parsed, true); close({ action: 'imported', result: r }); };
      }
    }).then(function (res) {
      if (!res || res.action !== 'imported') return;
      var r = res.result || {};
      if (r.error) { toast(r.error, 'warn'); return; }
      renderAll();
      toast('복원했습니다. 문서 ' + r.added + '건 추가' + (r.updated ? ', ' + r.updated + '건 갱신' : '') + '.');
    });
  }

  /* ───────────────────────── 더보기 메뉴 ───────────────────────── */
  var menuEl = null;
  function closeMenu() {
    if (menuEl && menuEl.parentNode) menuEl.parentNode.removeChild(menuEl);
    menuEl = null;
  }
  function toggleMenu() {
    if (menuEl) { closeMenu(); return; }
    var wrap = document.querySelector('.menu-wrap'); if (!wrap) return;
    menuEl = document.createElement('div');
    menuEl.className = 'menu';
    menuEl.id = 'more-menu';
    menuEl.innerHTML = '<button data-action="copy-hwpx">' + ic('copy', 15) + ' 한글(HWPX) 변환 요청 복사</button>' +
      '<button data-action="duplicate-doc">' + ic('copy', 15) + ' 문서 복제</button>' +
      '<div class="menu-sep"></div>' +
      '<button class="danger" data-action="delete-doc">' + ic('trash', 15) + ' 문서 지우기</button>';
    wrap.appendChild(menuEl);
  }

  /* ───────────────────────── 동작 처리 ───────────────────────── */
  function handleAction(action, el, e) {
    switch (action) {
      case 'nav-home': go('#/'); break;
      case 'select-template': go('#/t/' + el.getAttribute('data-id')); break;
      case 'open-stage': {
        var sid = el.getAttribute('data-id');
        var first = TEMPLATES.filter(function (t) { return t.stage === sid; })[0];
        if (first) go('#/t/' + first.id);
        break;
      }
      case 'set-tab': {
        var tab = el.getAttribute('data-tab');
        go('#/t/' + ui.templateId + (tab === 'list' ? '' : '/' + tab));
        break;
      }
      case 'create-doc': onCreateDocClick(); break;
      case 'open-doc': go('#/d/' + el.getAttribute('data-id')); break;
      case 'close-doc': {
        var d0 = activeDoc();
        flushPending();
        go('#/t/' + (d0 ? d0.templateId : ui.templateId));
        break;
      }
      case 'delete-doc': {
        var did = el.getAttribute('data-id') || (activeDoc() && activeDoc().id);
        if (did) deleteDocFlow(did);
        break;
      }
      case 'duplicate-doc': {
        var cur = activeDoc(); if (!cur) break;
        var cp = duplicateDoc(cur.id);
        if (cp) { toast('문서를 복제했습니다.'); go('#/d/' + cp.id); }
        break;
      }
      case 'toggle-fav-template': toggleFavTemplate(el.getAttribute('data-id')); break;
      case 'toggle-fav-doc': toggleFavDoc(el.getAttribute('data-id')); break;
      case 'toggle-stage': {
        var stId = el.getAttribute('data-id');
        state.ui.collapsed[stId] = !state.ui.collapsed[stId];
        persist(); renderSideDynamic();
        break;
      }
      case 'toggle-sidebar':
        ui.sidebarOpen = !ui.sidebarOpen;
        if (ui.sidebarOpen && window.innerWidth < 1180) ui.inspector = false;
        hideToolbar();
        applyLayout();
        break;
      case 'close-drawers':
        ui.sidebarOpen = false;
        if (window.innerWidth < 1180) ui.inspector = false;
        hideToolbar();
        applyLayout(); renderInspector();
        break;
      case 'toggle-inspector':
        ui.inspector = !ui.inspector;
        if (ui.inspector && window.innerWidth < 860) ui.sidebarOpen = false;
        hideToolbar();
        state.ui.inspector = ui.inspector;
        applyLayout(); renderInspector(); persist();
        break;
      case 'set-edit-mode': setEditMode(el.getAttribute('data-mode')); break;
      case 'export-pdf': exportPdf(); break;
      case 'export-docx': exportDocx(); break;
      case 'export-md': exportMd(); break;
      case 'toggle-more': toggleMenu(); break;
      case 'copy-hwpx': copyHwpx(); break;
      case 'snapshot-now': snapshotNow(false); break;
      case 'snapshot-preview': previewSnapshot(+el.getAttribute('data-idx')); break;
      case 'snapshot-restore': confirmRestore(+el.getAttribute('data-idx')); break;
      case 'toggle-office': toggleOffice(); break;
      case 'link-doc': {
        var ldoc = activeDoc(); var sel = $('link-select');
        if (ldoc && sel && sel.value) { linkDocs(ldoc.id, sel.value); renderInspector(); toast('문서를 연결했습니다.'); }
        break;
      }
      case 'unlink-doc': {
        var udoc = activeDoc();
        if (udoc) { unlinkDocs(udoc.id, el.getAttribute('data-id')); renderInspector(); }
        break;
      }
      case 'set-case-filter': {
        ui.caseFilter = el.getAttribute('data-id') || null;
        renderSideDynamic();
        if (ui.route !== 'doc' && !(ui.route === 'template' && ui.tab === 'new')) {
          renderContent();
          var c0 = $('content'); if (c0) c0.scrollTop = 0;
        }
        break;
      }
      case 'clear-search':
        ui.search = '';
        var si = $('search-input'); if (si) { si.value = ''; si.focus(); }
        var clr = $('clear-search'); if (clr) clr.hidden = true;
        renderSideDynamic();
        break;
      case 'new-case':
        promptDialog('새 사건 폴더', '사건 폴더 이름', '', '만들기').then(function (name) {
          if (!name) return;
          if (caseByName(name)) { toast('같은 이름의 사건 폴더가 이미 있습니다.'); return; }
          var c = createCase(name);
          renderSideDynamic();
          afterCaseCreated(c);
          toast('사건 폴더 「' + c.name + '」을 만들었습니다.');
        });
        break;
      case 'rename-case': {
        var cid = el.getAttribute('data-id');
        var cc = null; state.cases.forEach(function (x) { if (x.id === cid) cc = x; });
        if (!cc) break;
        promptDialog('사건 폴더 이름 바꾸기', '새 이름', cc.name, '저장').then(function (name) {
          if (!name) return;
          cc.name = name; persist(); renderSideDynamic();
          if (!(ui.route === 'template' && ui.tab === 'new')) renderContent();
          renderInspector();
        });
        break;
      }
      case 'delete-case': deleteCaseFlow(el.getAttribute('data-id')); break;
      case 'open-settings': openSettings(); break;
      case 'open-backup': openBackup(); break;
      default: break;
    }
  }

  function onClick(e) {
    var target = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!target) { if (menuEl) closeMenu(); return; }
    var action = target.getAttribute('data-action');
    if (action !== 'toggle-more' && menuEl) closeMenu();
    handleAction(action, target, e);
  }

  function onInput(e) {
    var t = e.target; if (!t) return;
    if (t.id === 'search-input') {
      ui.search = t.value;
      var cl = $('clear-search'); if (cl) cl.hidden = !ui.search;
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { renderSideDynamic(); }, 90);
      return;
    }
    if (t.id === 'paper' || (t.closest && t.closest('#paper'))) { afterEdit(); return; }
    if (t.id === 'f-title') {
      var doc = activeDoc();
      if (doc) { doc.title = t.value; var ti = $('title-input'); if (ti) ti.value = t.value; scheduleSave(); }
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-form-idx')) {
      var doc2 = activeDoc(); if (!doc2 || !formState) return;
      var idx = +t.getAttribute('data-form-idx');
      var f = formState.fields[idx]; if (!f) return;
      setFieldText(f.el, t.value);
      doc2.html = sanitizeEditable(formState.dom.innerHTML);
      scheduleSave();
      return;
    }
  }

  function onChange(e) {
    var t = e.target; if (!t) return;
    if (t.id === 'new-case' && t.value === '__new') {
      t.value = '';
      promptDialog('새 사건 폴더', '사건 폴더 이름', '', '만들기').then(function (name) {
        if (!name) return;
        if (caseByName(name)) { toast('같은 이름의 사건 폴더가 이미 있습니다.'); return; }
        var c = createCase(name);
        renderSideDynamic();
        afterCaseCreated(c);
      });
    }
  }

  function onKeyDown(e) {
    var mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === 's' || e.key === 'S')) {
      if (ui.route === 'doc' && activeDoc()) { e.preventDefault(); saveNow(); toast('저장했습니다.'); }
      return;
    }
    if (e.key === 'Escape') {
      if (modalState) { closeModal(null); return; }
      if (menuEl) { closeMenu(); return; }
      if (ui.sidebarOpen) { ui.sidebarOpen = false; applyLayout(); return; }
      if (window.innerWidth < 1180 && ui.inspector && ui.route === 'doc') { ui.inspector = false; applyLayout(); renderInspector(); return; }
    }
  }

  function bindGlobalEvents() {
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('selectionchange', function () {
      if (toolbarRaf) cancelAnimationFrame(toolbarRaf);
      toolbarRaf = requestAnimationFrame(updateToolbar);
    });
    var content = $('content');
    content.addEventListener('scroll', function () { hideToolbar(); }, { passive: true });
    content.addEventListener('mousedown', function (e) {
      var cb = e.target.closest ? e.target.closest('.cb') : null;
      if (cb && cb.closest('#paper')) {
        e.preventDefault();
        cb.textContent = cb.textContent.trim() === '☐' ? '☑' : '☐';
        afterEdit();
      }
    });
    window.addEventListener('beforeprint', function () {
      var d = activeDoc();
      if (d) { captureActive(); buildPrintPages(d); }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) flushPending(); });
    window.addEventListener('beforeunload', function () { flushPending(); });
    window.addEventListener('resize', function () { updateToolbar(); });
    initToolbar();
  }

  /* ───────────────────────── 내보내기: 공통 ───────────────────────── */
  function safeFileName(name) {
    return String(name || '문서').replace(/[\\/:*?"<>|\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || '문서';
  }
  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} if (a.parentNode) a.parentNode.removeChild(a); }, 2000);
  }
  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
    }
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(fallback);
    return fallback();
  }

  /* 내보내기·인쇄용: 빈 입력칸의 안내 글씨를 지우고 data-ph를 뗀다 */
  function sanitizeForOutput(html) {
    var d = document.createElement('div');
    d.innerHTML = sanitizeEditable(html);
    Array.prototype.forEach.call(d.querySelectorAll('[data-ph]'), function (el) {
      var txt = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
      var hasMedia = !!el.querySelector('img, table');
      var stripped = el.innerHTML.replace(/<br\s*\/?>/gi, '').replace(/&nbsp;/gi, '').trim();
      if ((!txt && !hasMedia) || stripped === '') el.innerHTML = '';
      el.removeAttribute('data-ph');
    });
    Array.prototype.forEach.call(d.querySelectorAll('[contenteditable]'), function (el) { el.removeAttribute('contenteditable'); });
    return d.innerHTML;
  }

  /* ───────────────────────── 내보내기: PDF (인쇄) ───────────────────────── */
  var _pxmm = 0;
  function pxPerMm() {
    if (_pxmm) return _pxmm;
    var host = $('measure-host');
    var d = document.createElement('div');
    d.style.cssText = 'position:absolute;height:100mm;width:1px';
    host.appendChild(d);
    _pxmm = d.getBoundingClientRect().height / 100;
    host.removeChild(d);
    return _pxmm;
  }
  function buildPrintPages(doc) {
    var printRoot = $('print-root');
    var host = $('measure-host');
    if (!printRoot || !host || !doc) return 0;
    printRoot.innerHTML = '';
    host.innerHTML = '<div class="print-source doc-body" id="print-source"></div>';
    var source = host.querySelector('#print-source');
    source.innerHTML = sanitizeForOutput(doc.html);
    var mm = pxPerMm();
    var H = (297 - 18 - 20) * mm - 1.5;
    var items = Array.prototype.slice.call(source.children).map(function (node) {
      var cs = window.getComputedStyle(node);
      var r = node.getBoundingClientRect();
      return { node: node, h: r.height, mt: parseFloat(cs.marginTop) || 0, mb: parseFloat(cs.marginBottom) || 0, tag: node.tagName, isHeading: /^H[1-3]$/.test(node.tagName), isTable: node.tagName === 'TABLE' };
    });
    var pages = [];
    var curEl = null, y = 0, prevMb = 0;
    function startPage() {
      curEl = document.createElement('div');
      curEl.className = 'page-inner doc-body';
      pages.push(curEl);
      y = 0; prevMb = 0;
    }
    startPage();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it.isTable) {
        var gap = (y === 0) ? 0 : Math.max(prevMb, it.mt);
        var needNext = 0;
        if (it.isHeading && items[i + 1]) needNext = Math.max(it.mb, items[i + 1].mt) + Math.min(items[i + 1].h, H * 0.45);
        if (y > 0 && y + gap + it.h + needNext > H) { startPage(); gap = 0; }
        it.node.style.marginTop = gap + 'px';
        it.node.style.marginBottom = '0px';
        curEl.appendChild(it.node);
        y += gap + it.h;
        prevMb = it.mb;
        continue;
      }
      var gapT = (y === 0) ? 0 : Math.max(prevMb, it.mt);
      if (y + gapT + it.h <= H) {
        it.node.style.marginTop = gapT + 'px'; it.node.style.marginBottom = '0px';
        curEl.appendChild(it.node);
        y += gapT + it.h; prevMb = it.mb;
        continue;
      }
      if (it.h <= H && y > 0) {
        startPage(); gapT = 0;
        it.node.style.marginTop = '0px'; it.node.style.marginBottom = '0px';
        curEl.appendChild(it.node);
        y += it.h; prevMb = it.mb;
        continue;
      }
      // 표를 행 단위로 나눠 페이지에 나눔
      var origTable = it.node;
      var headEl = origTable.querySelector(':scope > thead');
      var headH = headEl ? headEl.getBoundingClientRect().height : 0;
      var allRows = Array.prototype.slice.call(origTable.rows);
      var headCount = headEl ? headEl.rows.length : 0;
      var dataRows = allRows.slice(headCount);
      if (!dataRows.length) {
        it.node.style.marginTop = gapT + 'px'; it.node.style.marginBottom = '0px';
        curEl.appendChild(it.node); y += gapT + it.h; prevMb = it.mb;
        continue;
      }
      var rowH = dataRows.map(function (r) { return r.getBoundingClientRect().height; });
      var ri = 0, firstPiece = true;
      while (ri < dataRows.length) {
        var g = firstPiece ? gapT : 0;
        if (y > 0 && y + g + headH + rowH[ri] > H) { startPage(); g = 0; }
        var piece = origTable.cloneNode(false);
        var cg = origTable.querySelector(':scope > colgroup');
        if (cg) piece.appendChild(cg.cloneNode(true));
        if (headEl) piece.appendChild(headEl.cloneNode(true));
        var tb = document.createElement('tbody');
        var used = y + g + headH;
        var placed = 0;
        while (ri < dataRows.length && used + rowH[ri] <= H) {
          tb.appendChild(dataRows[ri]); used += rowH[ri]; ri++; placed++;
        }
        if (placed === 0) { tb.appendChild(dataRows[ri]); used += rowH[ri]; ri++; }
        piece.appendChild(tb);
        piece.style.marginTop = g + 'px'; piece.style.marginBottom = '0px';
        curEl.appendChild(piece);
        y = used; prevMb = it.mb; firstPiece = false;
        if (ri < dataRows.length) startPage();
      }
    }
    var total = pages.length;
    printRoot.innerHTML = '';
    pages.forEach(function (inner, idx) {
      var wrap = document.createElement('div');
      wrap.className = 'print-page';
      wrap.appendChild(inner);
      var num = document.createElement('div');
      num.className = 'page-num';
      num.textContent = (idx + 1) + ' / ' + total;
      wrap.appendChild(num);
      printRoot.appendChild(wrap);
    });
    host.innerHTML = '';
    return total;
  }
  function exportPdf() {
    var doc = activeDoc(); if (!doc) return;
    captureActive();
    buildPrintPages(doc);
    toast('인쇄 대화상자에서 대상을 「PDF로 저장」으로 고르세요.');
    window.setTimeout(function () { window.print(); }, 60);
  }

  /* ───────────────────────── 내보내기: Word (.docx) ───────────────────────── */
  var DOCX_TOTAL_TW = 9978;
  var DX_BASE = { bold: false, italic: false, underline: false, size: 20, color: null };
  function xmlEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function dxrPr(c) {
    var s = '<w:rPr><w:rFonts w:ascii="Malgun Gothic" w:hAnsi="Malgun Gothic" w:eastAsia="맑은 고딕" w:cs="Malgun Gothic" w:hint="eastAsia"/>';
    if (c.bold) s += '<w:b/><w:bCs/>';
    if (c.italic) s += '<w:i/><w:iCs/>';
    if (c.color) s += '<w:color w:val="' + c.color + '"/>';
    if (c.size) s += '<w:sz w:val="' + c.size + '"/><w:szCs w:val="' + c.size + '"/>';
    if (c.underline) s += '<w:u w:val="single"/>';
    return s + '</w:rPr>';
  }
  function dxRun(text, c) {
    if (!text) return '';
    var t = String(text).replace(/\t/g, '    ');
    return '<w:r>' + dxrPr(c) + '<w:t xml:space="preserve">' + xmlEsc(t) + '</w:t></w:r>';
  }
  function dxBr(c) { return '<w:r>' + dxrPr(c) + '<w:br/></w:r>'; }
  function dxInline(node, ctx) {
    var out = '';
    var base = ctx || DX_BASE;
    Array.prototype.forEach.call(node.childNodes, function (n) {
      if (n.nodeType === 3) { out += dxRun(n.nodeValue, base); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();
      if (tag === 'br') { out += dxBr(base); return; }
      var c = { bold: base.bold, italic: base.italic, underline: base.underline, size: base.size, color: base.color };
      if (tag === 'b' || tag === 'strong') c.bold = true;
      if (tag === 'i' || tag === 'em') c.italic = true;
      if (tag === 'u') c.underline = true;
      if (n.classList && n.classList.contains('muted')) c.color = '86837A';
      var st = n.getAttribute('style') || '';
      var m = st.match(/font-size\s*:\s*([\d.]+)px/i);
      if (m) c.size = Math.round(parseFloat(m[1]) * 1.5);
      var m2 = st.match(/font-size\s*:\s*([\d.]+)pt/i);
      if (m2) c.size = Math.round(parseFloat(m2[1]) * 2);
      if (/font-weight\s*:\s*(bold|[6-9]00)/i.test(st)) c.bold = true;
      if (/font-style\s*:\s*italic/i.test(st)) c.italic = true;
      if (/text-decoration[^;]*underline/i.test(st)) c.underline = true;
      var mc = st.match(/(?:^|;)\s*color\s*:\s*#([0-9a-fA-F]{6})/);
      if (mc) c.color = mc[1].toUpperCase();
      out += dxInline(n, c);
    });
    return out;
  }
  function dxPara(inner, o) {
    o = o || {};
    var p = '<w:p><w:pPr>';
    if (o.keepNext) p += '<w:keepNext/>';
    if (o.borderBottom) p += '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="2" w:color="C9C5BC"/></w:pBdr>';
    p += '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after || 0) + '" w:line="' + (o.line || 300) + '" w:lineRule="auto"/>';
    if (o.align) p += '<w:jc w:val="' + o.align + '"/>';
    p += '</w:pPr>' + inner + '</w:p>';
    return p;
  }
  function dxCellXml(cell, isTh, alignOverride, spaced) {
    var ctx = { bold: !!isTh, size: 18, italic: false, underline: false, color: null };
    var blocks = Array.prototype.filter.call(cell.children, function (c) { return c.tagName === 'P' || c.tagName === 'DIV'; });
    var out = '';
    if (!blocks.length) {
      out += dxPara(dxInline(cell, ctx), { before: spaced ? 60 : 0, after: spaced ? 60 : 0, line: 270, align: alignOverride || (isTh ? 'center' : null) });
    } else {
      blocks.forEach(function (b) {
        var al = alignOverride || (isTh ? 'center' : (b.classList.contains('center') ? 'center' : (b.classList.contains('r') ? 'right' : null)));
        out += dxPara(dxInline(b, ctx), { before: spaced ? 40 : 0, after: 20, line: 270, align: al });
      });
    }
    return out;
  }
  function dxTable(tbl) {
    var colgroup = tbl.querySelector(':scope > colgroup');
    var pcts = [];
    if (colgroup) {
      Array.prototype.forEach.call(colgroup.children, function (c) {
        var m = (c.getAttribute('style') || '').match(/width\s*:\s*([\d.]+)%/);
        pcts.push(m ? parseFloat(m[1]) : null);
      });
    }
    var rows = Array.prototype.slice.call(tbl.rows);
    if (!rows.length) return '';
    var ncols = 0;
    rows.forEach(function (r) {
      var n = 0;
      Array.prototype.forEach.call(r.cells, function (c) { n += (c.colSpan || 1); });
      if (n > ncols) ncols = n;
    });
    if (pcts.length !== ncols || !ncols) {
      pcts = []; for (var k = 0; k < ncols; k++) pcts.push(100 / ncols);
    } else {
      var known = 0, nulls = 0;
      pcts.forEach(function (v) { if (v == null) nulls++; else known += v; });
      if (nulls) { var each = Math.max(5, (100 - known) / nulls); pcts = pcts.map(function (v) { return v == null ? each : v; }); }
    }
    var sum = pcts.reduce(function (a, b) { return a + b; }, 0) || 100;
    var widths = pcts.map(function (v) { return Math.round(DOCX_TOTAL_TW * v / sum); });
    var diff = DOCX_TOTAL_TW - widths.reduce(function (a, b) { return a + b; }, 0);
    if (widths.length) widths[widths.length - 1] += diff;
    var borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (k) { return '<w:' + k + ' w:val="single" w:sz="4" w:space="0" w:color="BFBBB2"/>'; }).join('');
    var xml = '<w:tbl><w:tblPr><w:tblW w:w="' + DOCX_TOTAL_TW + '" w:type="dxa"/><w:tblBorders>' + borders + '</w:tblBorders>' +
      '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="55" w:type="dxa"/><w:left w:w="85" w:type="dxa"/><w:bottom w:w="55" w:type="dxa"/><w:right w:w="85" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      '<w:tblGrid>' + widths.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>';
    var isMeta = tbl.classList.contains('meta');
    var isSign = tbl.classList.contains('sign');
    rows.forEach(function (r) {
      var inHead = r.parentNode && r.parentNode.tagName === 'THEAD';
      xml += '<w:tr><w:trPr><w:cantSplit/>' + (inHead ? '<w:tblHeader/>' : '') + '</w:trPr>';
      var ci = 0;
      Array.prototype.forEach.call(r.cells, function (cell) {
        var span = cell.colSpan || 1;
        var w = 0;
        for (var s = 0; s < span; s++) w += (widths[ci + s] || 0);
        ci += span;
        var isTh = cell.tagName === 'TH';
        var shade = isTh ? '<w:shd w:val="clear" w:color="auto" w:fill="' + (isMeta ? 'F5F3ED' : 'F2F0EA') + '"/>' : '';
        var tcPr = '<w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : '') + shade + '<w:vAlign w:val="' + (isTh ? 'center' : 'top') + '"/></w:tcPr>';
        var align = null;
        if (cell.classList.contains('r')) align = 'right';
        else if (cell.classList.contains('c')) align = 'center';
        else if (isTh) align = 'center';
        else if (isSign) align = 'center';
        xml += '<w:tc>' + tcPr + dxCellXml(cell, isTh, align, isSign) + '</w:tc>';
      });
      xml += '</w:tr>';
    });
    xml += '</w:tbl>';
    xml += '<w:p><w:pPr><w:spacing w:before="0" w:after="60" w:line="240" w:lineRule="auto"/><w:rPr><w:sz w:val="8"/><w:szCs w:val="8"/></w:rPr></w:pPr></w:p>';
    return xml;
  }
  function dxBlock(el) {
    var tag = el.tagName.toLowerCase();
    var cls = el.className || '';
    if (tag === 'h1') return dxPara(dxInline(el, { bold: true, size: 36, italic: false, underline: false, color: null }), { align: 'center', after: 60, line: 280, keepNext: true });
    if (tag === 'h2') return dxPara(dxInline(el, { bold: true, size: 24, italic: false, underline: false, color: null }), { before: 220, after: 80, line: 300, keepNext: true, borderBottom: true });
    if (tag === 'h3') return dxPara(dxInline(el, { bold: true, size: 22, italic: false, underline: false, color: null }), { before: 140, after: 50, line: 300, keepNext: true });
    if (tag === 'table') return dxTable(el);
    if (tag === 'hr') return dxPara('', { after: 60, borderBottom: true });
    if (tag === 'div') {
      var inner = '';
      Array.prototype.forEach.call(el.childNodes, function (n) {
        if (n.nodeType === 1) {
          var t = n.tagName.toLowerCase();
          if (t === 'p' || t === 'div') inner += dxBlock(n);
          else inner += dxInline(n, DX_BASE);
        } else if (n.nodeType === 3 && n.nodeValue.trim()) inner += dxRun(n.nodeValue.trim(), DX_BASE);
      });
      if (inner) return inner;
      return dxPara(dxInline(el, DX_BASE), { after: 80 });
    }
    if (tag === 'p') {
      if (cls.indexOf('doc-sub') >= 0) return dxPara(dxInline(el, { bold: false, size: 17, italic: false, underline: false, color: '7E7B72' }), { align: 'center', after: 200, line: 280 });
      if (cls.indexOf('doc-foot') >= 0) return dxPara(dxInline(el, { bold: false, size: 15, italic: false, underline: false, color: '8C887E' }), { before: 280, after: 40, line: 260, align: 'center' });
      if (cls.indexOf('center') >= 0) return dxPara(dxInline(el, DX_BASE), { align: 'center', after: 60, line: 300 });
      if (cls.indexOf('chk') >= 0) return dxPara(dxInline(el, DX_BASE), { after: 30, line: 300 });
      if (cls.indexOf('line') >= 0 || el.hasAttribute('data-ph')) return dxPara(dxInline(el, DX_BASE), { after: 60, line: 300 });
      return dxPara(dxInline(el, DX_BASE), { after: 90, line: 300 });
    }
    if (tag === 'ul' || tag === 'ol') {
      var liOut = '';
      var prefix = tag === 'ol' ? '1. ' : '• ';
      Array.prototype.forEach.call(el.children, function (li) {
        liOut += dxPara(dxRun(prefix, DX_BASE) + dxInline(li, DX_BASE), { after: 30, line: 300 });
      });
      return liOut;
    }
    return dxPara(dxInline(el, DX_BASE), { after: 60 });
  }
  var CRC_TABLE = null;
  function crc32(data) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Uint32Array(256);
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TABLE[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 255] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function makeZip(files) {
    var parts = [];
    var central = [];
    var offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
    var dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
    function p16(arr, v) { arr.push(v & 255, (v >> 8) & 255); }
    function p32(arr, v) { arr.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255); }
    files.forEach(function (f) {
      var nameBytes = new TextEncoder().encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var local = [];
      p32(local, 0x04034b50); p16(local, 20); p16(local, 0); p16(local, 0);
      p16(local, dosTime); p16(local, dosDate);
      p32(local, crc); p32(local, data.length); p32(local, data.length);
      p16(local, nameBytes.length); p16(local, 0);
      for (var i = 0; i < nameBytes.length; i++) local.push(nameBytes[i]);
      parts.push(new Uint8Array(local), data);
      var cd = [];
      p32(cd, 0x02014b50); p16(cd, 20); p16(cd, 20); p16(cd, 0); p16(cd, 0);
      p16(cd, dosTime); p16(cd, dosDate); p32(cd, crc); p32(cd, data.length); p32(cd, data.length);
      p16(cd, nameBytes.length); p16(cd, 0); p16(cd, 0); p16(cd, 0); p16(cd, 0);
      p32(cd, 0); p32(cd, offset);
      for (var j = 0; j < nameBytes.length; j++) cd.push(nameBytes[j]);
      central.push(new Uint8Array(cd));
      offset += local.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = [];
    p32(end, 0x06054b50); p16(end, 0); p16(end, 0); p16(end, files.length); p16(end, files.length);
    p32(end, cdSize); p32(end, offset); p16(end, 0);
    var all = parts.concat(central, [new Uint8Array(end)]);
    var total = all.reduce(function (a, b) { return a + b.length; }, 0);
    var result = new Uint8Array(total);
    var pos = 0;
    all.forEach(function (p) { result.set(p, pos); pos += p.length; });
    return result;
  }
  function buildDocxBlob(html, title) {
    var d = document.createElement('div');
    d.innerHTML = sanitizeForOutput(html);
    var body = '';
    Array.prototype.forEach.call(d.children, function (el) { body += dxBlock(el); });
    if (!body) body = dxPara('', {});
    var docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>' + body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1021" w:right="964" w:bottom="1134" w:left="964" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Malgun Gothic" w:hAnsi="Malgun Gothic" w:eastAsia="맑은 고딕" w:cs="Malgun Gothic" w:hint="eastAsia"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="ko-KR" w:eastAsia="ko-KR"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      '</w:styles>';
    var nowIso = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    var coreXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + xmlEsc(title || '문서') + '</dc:title><dc:creator>행복행정사 문서고</dc:creator><cp:lastModifiedBy>행복행정사 문서고</cp:lastModifiedBy>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + nowIso + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + nowIso + '</dcterms:modified>' +
      '</cp:coreProperties>';
    var contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '</Types>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '</Relationships>';
    var docRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>';
    var enc = new TextEncoder();
    var files = [
      { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
      { name: '_rels/.rels', data: enc.encode(rels) },
      { name: 'docProps/core.xml', data: enc.encode(coreXml) },
      { name: 'word/document.xml', data: enc.encode(docXml) },
      { name: 'word/styles.xml', data: enc.encode(stylesXml) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) }
    ];
    var zip = makeZip(files);
    return new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  function exportDocx() {
    var doc = activeDoc(); if (!doc) return;
    captureActive();
    try {
      var blob = buildDocxBlob(doc.html, doc.title);
      downloadBlob(blob, safeFileName(doc.title) + '.docx');
      toast('Word 문서(.docx)를 내려받았습니다.');
    } catch (e) {
      toast('Word 파일을 만들지 못했습니다: ' + (e && e.message ? e.message : e), 'warn');
    }
  }

  /* ───────────────────────── 내보내기: Markdown ───────────────────────── */
  function mdInline(node) {
    var out = '';
    Array.prototype.forEach.call(node.childNodes, function (n) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/\u00a0/g, ' '); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();
      if (tag === 'br') { out += '  \n'; return; }
      var inner = mdInline(n);
      if (tag === 'b' || tag === 'strong') { out += inner.trim() ? '**' + inner.trim() + '**' : inner; return; }
      if (tag === 'i' || tag === 'em') { out += inner.trim() ? '*' + inner.trim() + '*' : inner; return; }
      if (tag === 'u') { out += inner.trim() ? '<u>' + inner.trim() + '</u>' : inner; return; }
      var st = n.getAttribute('style') || '';
      if (/font-weight\s*:\s*(bold|[6-9]00)/i.test(st) && inner.trim()) { out += '**' + inner.trim() + '**'; return; }
      if (/font-style\s*:\s*italic/i.test(st) && inner.trim()) { out += '*' + inner.trim() + '*'; return; }
      out += inner;
    });
    return out;
  }
  function mdCell(c) {
    return mdInline(c).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, '<br>').trim() || ' ';
  }
  function mdTable(tbl) {
    var rows = Array.prototype.slice.call(tbl.rows).map(function (r) {
      return Array.prototype.slice.call(r.cells).map(mdCell);
    });
    if (!rows.length) return '';
    var ncols = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    rows = rows.map(function (r) { while (r.length < ncols) r.push(' '); return r; });
    var lines = [];
    lines.push('| ' + rows[0].join(' | ') + ' |');
    lines.push('| ' + rows[0].map(function () { return '---'; }).join(' | ') + ' |');
    for (var i = 1; i < rows.length; i++) lines.push('| ' + rows[i].join(' | ') + ' |');
    return lines.join('\n');
  }
  function htmlToMarkdown(html) {
    var d = document.createElement('div');
    d.innerHTML = sanitizeForOutput(html);
    var out = [];
    Array.prototype.forEach.call(d.children, function (node) {
      var tag = node.tagName.toLowerCase();
      var cls = node.className || '';
      if (tag === 'h1') out.push('# ' + mdInline(node).replace(/\s+/g, ' ').trim());
      else if (tag === 'h2') out.push('## ' + mdInline(node).replace(/\s+/g, ' ').trim());
      else if (tag === 'h3') out.push('### ' + mdInline(node).replace(/\s+/g, ' ').trim());
      else if (tag === 'table') out.push(mdTable(node));
      else if (tag === 'hr') out.push('---');
      else if (tag === 'div') {
        Array.prototype.forEach.call(node.children, function (ch) { var t = mdInline(ch).trim(); if (t) out.push(t); });
      } else if (tag === 'p') {
        var t = mdInline(node).replace(/[ \t]+\n/g, '\n').trim();
        if (cls.indexOf('doc-sub') >= 0) out.push('*' + t + '*');
        else if (cls.indexOf('doc-foot') >= 0) out.push('---\n\n' + t);
        else out.push(t);
      } else {
        var t2 = mdInline(node).trim();
        if (t2) out.push(t2);
      }
    });
    return out.join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }
  function exportMd() {
    var doc = activeDoc(); if (!doc) return;
    captureActive();
    var md = '<!-- 행복행정사 문서고 · ' + doc.title + ' · ' + fmtDateTime(Date.now()) + ' -->\n\n' + htmlToMarkdown(doc.html);
    downloadBlob(new Blob([md], { type: 'text/markdown;charset=utf-8' }), safeFileName(doc.title) + '.md');
    toast('Markdown(.md) 파일을 내려받았습니다.');
  }

  /* ───────────────────────── 한글(HWPX) 변환 요청 복사 ───────────────────────── */
  function docPlainText(html) {
    var d = document.createElement('div');
    d.innerHTML = sanitizeForOutput(html);
    var lines = [];
    Array.prototype.forEach.call(d.children, function (n) {
      var tag = n.tagName.toLowerCase();
      if (tag === 'table') {
        Array.prototype.forEach.call(n.rows, function (r) {
          var cells = Array.prototype.slice.call(r.cells).map(function (c) { return nodeText(c).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); });
          lines.push(cells.join('   '));
        });
        lines.push('');
      } else {
        var t = nodeText(n).replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
        if (t) { lines.push(t); lines.push(''); } else lines.push('');
      }
    });
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function copyHwpx() {
    var doc = activeDoc(); if (!doc) return;
    captureActive();
    var tpl = TPL[doc.templateId];
    var text = '[한글(HWPX) 변환 요청]\n「행복행정사 문서고」에서 만든 아래 문서를 한글 파일(.hwpx)로 변환해 주세요.\n\n· 문서 이름: ' + doc.title + '\n· 양식: ' + (tpl ? tpl.name : '') + '\n· 고친 때: ' + fmtFull(doc.updatedAt) + '\n\n--- 문서 내용 ---\n' + docPlainText(doc.html);
    copyText(text).then(function () {
      toast('한글 변환 요청 문구를 복사했습니다. 채팅에 붙여넣으면 이 내용 그대로 HWPX로 받을 수 있습니다.');
    }).catch(function () {
      toast('복사하지 못했습니다. 브라우저의 클립보드 권한을 확인하세요.', 'warn');
    });
  }

  /* ───────────────────────── 테스트용 손잡이 ───────────────────────── */
  window.__DOCVAULT__ = {
    state: function () { return state; },
    ui: ui,
    saveNow: saveNow,
    tick: tickSnapshot,
    snapshotNow: function () { return snapshotNow(true); },
    buildPrintPages: function () { var d = activeDoc(); return d ? buildPrintPages(d) : 0; },
    markdown: function () { var d = activeDoc(); return d ? htmlToMarkdown(d.html) : ''; }
  };

  /* ───────────────────────── 시작 ───────────────────────── */
  function init() {
    window.addEventListener('hashchange', applyRoute);
    if (!location.hash) { try { history.replaceState(null, '', '#/'); } catch (e) { location.hash = '#/'; } }
    bindGlobalEvents();
    applyRoute();
    snapTimer = window.setInterval(tickSnapshot, 30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
