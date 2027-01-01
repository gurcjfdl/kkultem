/* 행복행정사 문서고 · tools-files.js — v3 실무 도구함 (받은 파일 바로 열기 · 개인정보 가리기 · 신분증 스캔본)
 * tools.js 뒤, app.js 앞에서 불러옵니다. 파일은 이 브라우저 안에서만 처리합니다.
 */
(function () {
  'use strict';
  var T = window.DOCV_TOOLS;
  if (!T) return;
  var esc = T._esc, escAttr = T._escAttr, ic = T._ic, toast = T._toast, qs = T._qs, qsa = T._qsa;
  var pad2 = T._pad2, fmtBytes = T._fmtBytes, todayDash = T._todayDash, uid = T._uid, trim = T._trim;
  var F = T.files;
  function A() { return window.DOCV_API; }
  function downloadBytes(bytes, name, type) { A().downloadBlob(new Blob([bytes], { type: type || 'application/octet-stream' }), name); }

  /* ═════════════════════════ 3. 개인정보 가리기 (자동 마스킹) ═════════════════════════ */

  var SENS_PATTERNS = [
    { type: '주민등록번호', re: /\b\d{6}\s?[-–]\s?[1-8]\d{6}\b/g },
    { type: '주민등록번호', re: /\b\d{6}[1-8]\d{6}\b/g },
    { type: '사업자등록번호', re: /\b\d{3}-\d{2}-\d{5}\b/g },
    { type: '휴대폰', re: /\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b/g },
    { type: '전화번호', re: /\b0\d{1,2}[-.\s]\d{3,4}[-.\s]\d{4}\b/g },
    { type: '계좌번호', re: /\b\d{2,6}(?:-\d{2,6}){1,3}\b/g },
    { type: '계좌번호', re: /\b\d{11,14}\b/g },
    { type: '이메일', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g }
  ];
  function dotsOf(s) { return String(s).replace(/\d/g, '●'); }
  function maskKeepTail(raw) {
    var out = raw.split(''), pos = [];
    for (var i = 0; i < raw.length; i++) if (/\d/.test(raw[i])) pos.push(i);
    pos.forEach(function (p, k) { if (k < pos.length - 4) out[p] = '*'; });
    return out.join('');
  }
  function maskEmail(raw, style) {
    if (style === 'star') return '***@***';
    var at = raw.indexOf('@');
    if (at < 0) return '***';
    return raw.slice(0, 2) + '***@' + raw.slice(at + 1);
  }
  function maskMatch(type, raw, style) {
    style = style || 'dot';
    if (style === 'star') { if (type === '이메일') return '***@***'; return raw.replace(/\d/g, '*'); }
    if (style === 'tail') { if (type === '이메일') return maskEmail(raw, 'dot'); return maskKeepTail(raw); }
    if (type === '이메일') return maskEmail(raw, 'dot');
    if (type === '주민등록번호') {
      var m = /^(\d{6})(\D*)(\d{7})$/.exec(raw); if (m) return m[1] + m[2] + '●●●●●●●';
      var m1 = /^(\d{6})(\D*)(\d{1})(\d{6})$/.exec(raw); if (m1) return m1[1] + m1[2] + '●●●●●●●';
    }
    if (type === '사업자등록번호') { var m2 = /^(\d{3})(\D*)(\d{2})(\D*)(\d{5})$/.exec(raw); if (m2) return m2[1] + m2[2] + '●●' + m2[4] + '●●●●●'; }
    if (type === '휴대폰' || type === '전화번호') {
      var mm = /^(0\d{1,2})(\D*)(\d{3,4})(\D*)(\d{4})$/.exec(raw);
      if (mm) return mm[1] + mm[2] + dotsOf(mm[3]) + mm[4] + dotsOf(mm[5]);
      var mm2 = /^(01\d)(\d{3,4})(\d{4})$/.exec(raw); if (mm2) return mm2[1] + dotsOf(mm2[2]) + dotsOf(mm2[3]);
    }
    if (type === '계좌번호') {
      var seen = false;
      return raw.split(/(\D+)/).map(function (p) { if (/^\d+$/.test(p)) { if (!seen) { seen = true; return p; } return dotsOf(p); } return p; }).join('');
    }
    return dotsOf(raw);
  }
  T.maskMatch = maskMatch;
  function dateLikeAccount(raw) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
    if (!m) return false;
    var y = +m[1]; return y >= 1900 && y <= 2100 && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31;
  }
  function overlapsAny(list, s, e) { for (var i = 0; i < list.length; i++) if (s < list[i].end && e > list[i].start) return true; return false; }
  function detectSensitive(text, style) {
    text = String(text || '');
    var accepted = [], pi, p, m;
    for (pi = 0; pi < SENS_PATTERNS.length; pi++) {
      p = SENS_PATTERNS[pi];
      p.re.lastIndex = 0;
      var guard = 0;
      while ((m = p.re.exec(text)) && guard++ < 5000) {
        if (!m[0].length) { p.re.lastIndex++; continue; }
        var s = m.index, e = s + m[0].length, raw = m[0];
        if (p.type === '계좌번호' && dateLikeAccount(raw)) continue;
        if (p.type === '계좌번호' && /-/.test(raw)) { var dg = raw.replace(/\D/g, ''); if (dg.length < 8) continue; }
        if (overlapsAny(accepted, s, e)) continue;
        accepted.push({ type: p.type, raw: raw, start: s, end: e });
      }
    }
    accepted.sort(function (a, b) { return a.start - b.start; });
    accepted.forEach(function (a) { a.masked = maskMatch(a.type, a.raw, style || 'dot'); });
    return accepted;
  }
  T.detectSensitive = detectSensitive;
  function applyMasks(text, list) {
    var out = String(text);
    list.slice().sort(function (a, b) { return b.start - a.start; }).forEach(function (m) { out = out.slice(0, m.start) + m.masked + out.slice(m.end); });
    return out;
  }
  T.applyMasks = applyMasks;

  var pvTab = 'text';
  var pv = { text: '', snapshot: null, matches: [], style: 'dot', docId: '', docTitle: '' };
  var pvPdf = { file: null, bytes: null, doc: null, pageNo: 1, total: 0, rects: {}, busy: false };

  T.registerTool({
    id: 'privacy', ord: 3, name: '개인정보 가리기 (자동 마스킹)', icon: 'shield', tag: '주민번호·전화·계좌·이메일 자동 탐지 · PDF 검은 박스',
    desc: '주민등록번호·전화번호·계좌번호·이메일·사업자번호를 자동으로 찾아 ● 또는 * 로 가린 복사본을 만듭니다. PDF는 페이지 위에 검은 박스를 직접 그려 글자까지 지운 그림 PDF로 저장합니다.',
    mount: mountPrivacyTool
  });

  function mountPrivacyTool(body) {
    body.innerHTML = '<div class="tabs tx-pdf-tabs" role="tablist">' +
      '<button class="tab' + (pvTab === 'text' ? ' on' : '') + '" data-pv-tab="text" role="tab" aria-selected="' + (pvTab === 'text') + '">텍스트·내 문서 가리기</button>' +
      '<button class="tab' + (pvTab === 'pdf' ? ' on' : '') + '" data-pv-tab="pdf" role="tab" aria-selected="' + (pvTab === 'pdf') + '">PDF 영역 가리기</button>' +
      '</div><div id="tx-pv-body"></div>';
    qsa(body, '[data-pv-tab]').forEach(function (b) { b.addEventListener('click', function () { pvTab = b.getAttribute('data-pv-tab'); mountPrivacyTool(body); }); });
    var host = qs(body, '#tx-pv-body');
    if (pvTab === 'text') mountPrivacyText(host); else mountPrivacyPdf(host);
  }

  function mountPrivacyText(host) {
    var docs = A().state().docs.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    host.innerHTML = '<div class="card">' +
      '<div class="tx-row"><label class="tx-inline">내 문서 <select id="tx-pv-doc" class="select" style="height:32px;font-size:12.5px;width:auto;max-width:250px"><option value="">— 문서 고르기 —</option>' + docs.map(function (d) { return '<option value="' + escAttr(d.id) + '"' + (d.id === pv.docId ? ' selected' : '') + '>' + esc(d.title) + '</option>'; }).join('') + '</select></label>' +
      '<button class="btn sm" id="tx-pv-fromdoc">' + ic('file', 13) + ' 문서 글자 가져오기</button><span class="tx-sub" id="tx-pv-src">' + (pv.docTitle ? '「' + esc(pv.docTitle) + '」에서 가져온 내용' : '내용을 붙여넣거나 내 문서를 고르세요') + '</span></div>' +
      '<label class="tx-field">내용<textarea id="tx-pv-text" class="textarea" rows="8" spellcheck="false" placeholder="예: 홍길동(901215-1234567, 010-1234-5678, hong@example.com), 계좌 110-123-456789">' + esc(pv.text) + '</textarea></label>' +
      '<div class="tx-row top"><label class="tx-inline">가리는 방식 <select id="tx-pv-style" class="select" style="height:32px;font-size:12.5px;width:auto">' +
        '<option value="dot"' + (pv.style === 'dot' ? ' selected' : '') + '>앞자리 남기고 ● (901215-●●●●●●●)</option>' +
        '<option value="star"' + (pv.style === 'star' ? ' selected' : '') + '>전부 * 로 (******-*******)</option>' +
        '<option value="tail"' + (pv.style === 'tail' ? ' selected' : '') + '>뒤 4자리만 남기고 * (******-●●●4567)</option></select></label>' +
        '<button class="btn primary" id="tx-pv-detect">' + ic('search', 14) + ' 자동 탐지</button>' +
        '<button class="btn" id="tx-pv-mask">' + ic('shield', 14) + ' 가린 복사본 생성</button></div>' +
      '<div id="tx-pv-found"></div><div id="tx-pv-result"></div>' +
    '</div>';
    var $b = function (id) { return qs(host, '#' + id); };
    var textEl = $b('tx-pv-text'), styleEl = $b('tx-pv-style');
    textEl.addEventListener('input', function () { pv.text = textEl.value; });
    styleEl.addEventListener('change', function () {
      pv.style = styleEl.value;
      if (pv.matches.length && pv.snapshot === textEl.value) { pv.matches = detectSensitive(pv.text, pv.style); renderFound(); }
    });
    $b('tx-pv-fromdoc').addEventListener('click', function () {
      var d = A().getDoc($b('tx-pv-doc').value);
      if (!d) { toast('내 문서를 먼저 고르세요.', 'warn'); return; }
      pv.docId = d.id; pv.docTitle = d.title; pv.text = A().htmlToText(d.html);
      textEl.value = pv.text; pv.matches = []; pv.snapshot = null;
      $b('tx-pv-src').textContent = '「' + d.title + '」에서 가져온 내용 (' + pv.text.length.toLocaleString('ko-KR') + '자)';
      $b('tx-pv-found').innerHTML = ''; $b('tx-pv-result').innerHTML = '';
    });
    $b('tx-pv-doc').addEventListener('change', function () { pv.docId = $b('tx-pv-doc').value; if (pv.docId) $b('tx-pv-fromdoc').click(); });
    function renderFound() {
      var foundEl = $b('tx-pv-found');
      if (!pv.matches.length) { foundEl.innerHTML = '<div class="tx-empty">찾은 개인정보가 없습니다.</div>'; return; }
      var byType = {}; pv.matches.forEach(function (m) { byType[m.type] = (byType[m.type] || 0) + 1; });
      foundEl.innerHTML = '<div class="tx-result"><div class="tx-row" style="justify-content:space-between"><span>개인정보 <b>' + pv.matches.length + '</b>건 찾음 — ' + Object.keys(byType).map(function (k) { return k + ' ' + byType[k]; }).join(' · ') + '</span><span class="tx-row"><button class="link-mini" id="tx-pv-all">전체 선택</button><button class="link-mini" id="tx-pv-none">전체 해제</button></span></div><div class="tx-list" style="margin-top:6px">' +
        pv.matches.map(function (m, i) {
          return '<label class="tx-check-chk"><input type="checkbox" checked data-pv-i="' + i + '"><span><span class="tx-tag">' + esc(m.type) + '</span> <code>' + esc(m.raw) + '</code> → <code>' + esc(m.masked) + '</code></span></label>';
        }).join('') + '</div></div>';
      qs(foundEl, '#tx-pv-all').addEventListener('click', function () { qsa(foundEl, '[data-pv-i]').forEach(function (c) { c.checked = true; }); });
      qs(foundEl, '#tx-pv-none').addEventListener('click', function () { qsa(foundEl, '[data-pv-i]').forEach(function (c) { c.checked = false; }); });
    }
    function doDetect() {
      pv.text = textEl.value; pv.style = styleEl.value;
      pv.matches = detectSensitive(pv.text, pv.style); pv.snapshot = pv.text;
      $b('tx-pv-result').innerHTML = '';
      renderFound();
      toast(pv.matches.length ? '개인정보 ' + pv.matches.length + '건을 찾았습니다.' : '찾은 개인정보가 없습니다.');
    }
    $b('tx-pv-detect').addEventListener('click', doDetect);
    $b('tx-pv-mask').addEventListener('click', function () {
      pv.text = textEl.value; pv.style = styleEl.value;
      if (!pv.matches.length || pv.snapshot !== pv.text) { pv.matches = detectSensitive(pv.text, pv.style); pv.snapshot = pv.text; renderFound(); }
      var checked = {};
      qsa($b('tx-pv-found'), '[data-pv-i]').forEach(function (c) { if (c.checked) checked[+c.getAttribute('data-pv-i')] = 1; });
      var sel = pv.matches.filter(function (m, i) { return checked[i]; });
      if (!sel.length) { toast('가릴 항목을 먼저 찾아 체크해 주세요.', 'warn'); return; }
      var masked = applyMasks(pv.text, sel);
      var srcDoc = pv.docId ? A().getDoc(pv.docId) : null;
      var out = $b('tx-pv-result');
      out.innerHTML = '<div class="tx-result"><div class="tx-row" style="justify-content:space-between"><span>가린 복사본 · <b>' + sel.length + '</b>건 가림</span><span class="tx-row"><button class="btn sm primary" id="tx-pv-copy">' + ic('copy', 13) + ' 복사</button><button class="btn sm" id="tx-pv-txt">' + ic('download', 13) + ' TXT</button>' + (srcDoc ? '<button class="btn sm" id="tx-pv-newdoc">' + ic('file', 13) + ' 가린 사본을 새 문서로 저장</button>' : '') + '</span></div>' +
        '<label class="tx-field">가린 결과<textarea id="tx-pv-out" class="textarea" rows="8" readonly spellcheck="false">' + esc(masked) + '</textarea></label>' +
        (srcDoc ? '<p class="tx-note">「가린 사본을 새 문서로 저장」은 위에서 체크한 유형(' + uniqueTypes(sel).join(', ') + ')을 문서 전체에 똑같이 적용한 새 문서를 만듭니다. 원본 문서는 그대로 남습니다.</p>' : '') + '</div>';
      qs(out, '#tx-pv-copy').addEventListener('click', function () { A().copyText(masked).then(function () { toast('가린 복사본을 복사했습니다.'); }, function () { toast('복사하지 못했습니다.', 'warn'); }); });
      qs(out, '#tx-pv-txt').addEventListener('click', function () { A().downloadBlob(new Blob(['\ufeff' + masked], { type: 'text/plain;charset=utf-8' }), '가린복사본_' + todayDash() + '.txt'); toast('TXT로 내려받았습니다.'); });
      var nd = qs(out, '#tx-pv-newdoc');
      if (nd) nd.addEventListener('click', function () { makeMaskedDocCopy(srcDoc, uniqueTypes(sel)); });
    });
    function uniqueTypes(list) { var s = {}; list.forEach(function (m) { s[m.type] = 1; }); return Object.keys(s); }
    if (pv.matches.length && pv.snapshot === pv.text) renderFound();
  }

  function makeMaskedDocCopy(doc, types) {
    A().flushPending();
    var set = {}; types.forEach(function (t) { set[t] = 1; });
    var d = document.createElement('div'); d.innerHTML = doc.html;
    var w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, null), n, nodes = [];
    while ((n = w.nextNode())) nodes.push(n);
    var changed = 0;
    nodes.forEach(function (nd) {
      var v = nd.nodeValue; if (!/\d|@/.test(v)) return;
      var ms = detectSensitive(v, pv.style).filter(function (m) { return set[m.type]; });
      if (!ms.length) return;
      nd.nodeValue = applyMasks(v, ms); changed += ms.length;
    });
    if (!changed) { toast('이 유형에 해당하는 내용이 문서에 없습니다.', 'warn'); return; }
    var now = Date.now();
    var title = doc.title + ' (가림본)';
    var html = A().sanitizeEditable(d.innerHTML);
    var copy = { id: uid('d'), templateId: doc.templateId, title: title, caseId: doc.caseId, fav: false, createdAt: now, updatedAt: now, useOffice: doc.useOffice, html: html, linked: [], printStamp: doc.printStamp ? A().clone(doc.printStamp) : null, history: [{ ts: now, title: title, html: html, label: '개인정보 가림본' }], lastSnapshotAt: now };
    A().state().docs.unshift(copy);
    A().persist();
    toast('가린 사본을 새 문서로 저장했습니다 (' + changed + '건 가림). 원본은 그대로 있습니다.');
    A().go('#/d/' + copy.id);
  }

  /* ── PDF 영역 가리기 ── */
  function mountPrivacyPdf(host) {
    host.innerHTML = '<div class="card">' +
      '<div class="tx-row"><input type="file" id="tx-pv-file" accept=".pdf,application/pdf" class="tx-hidden-file"><button class="btn primary" id="tx-pv-pick">' + ic('upload', 14) + ' PDF 파일 고르기</button><span class="tx-sub" id="tx-pv-pname">' + (pvPdf.file ? esc(pvPdf.file.name) + ' · ' + pvPdf.total + '쪽' : '고른 PDF 없음') + '</span></div>' +
      '<div id="tx-pv-pdfarea" style="margin-top:10px"></div>' +
    '</div>';
    var area = qs(host, '#tx-pv-pdfarea'), fileIn = qs(host, '#tx-pv-file');
    qs(host, '#tx-pv-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      pvPdf = { file: f, bytes: null, doc: null, pageNo: 1, total: 0, rects: {}, busy: false };
      area.innerHTML = '<div class="tx-progress">PDF를 여는 중…</div>';
      F.readFileBytes(f).then(function (buf) { pvPdf.bytes = buf; return T.loadLib('pdfjs').then(function (pdfjsLib) { return pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; }); })
        .then(function (pdf) { pvPdf.doc = pdf; pvPdf.total = pdf.numPages; qs(host, '#tx-pv-pname').textContent = f.name + ' · ' + pdf.numPages + '쪽'; renderPvPdfStage(); })
        .catch(function (err) { area.innerHTML = T.libMsg('pdfjs', err); });
    });
    if (pvPdf.doc) renderPvPdfStage();
    else if (pvPdf.file) qs(host, '#tx-pv-pname').textContent = pvPdf.file.name + ' · ' + pvPdf.total + '쪽';
  }

  function renderPvPdfStage() {
    var area = qs(document, '#tx-pv-pdfarea'); if (!area) return;
    area.innerHTML = '<div class="tx-row" style="justify-content:space-between">' +
      '<div class="tx-row"><button class="btn sm" id="tx-pv-prev"' + (pvPdf.pageNo <= 1 ? ' disabled' : '') + '>‹ 이전</button><span class="tx-sub" id="tx-pv-pn">' + pvPdf.pageNo + ' / ' + pvPdf.total + '</span><button class="btn sm" id="tx-pv-next"' + (pvPdf.pageNo >= pvPdf.total ? ' disabled' : '') + '>다음 ›</button></div>' +
      '<div class="tx-row"><button class="btn sm" id="tx-pv-clearpage">이 쪽 비우기</button><button class="btn sm" id="tx-pv-clearall">전체 비우기</button><button class="btn sm primary" id="tx-pv-save">' + ic('download', 13) + ' 가린 PDF 저장</button></div></div>' +
      '<p class="tx-note">사진 위를 마우스(또는 손가락)로 끌어 검은 박스로 덮을 곳을 그리세요. 저장하면 페이지 전체가 그림으로 바뀐 새 PDF가 만들어져, 가린 글자는 복사·검색·복원이 되지 않습니다.</p>' +
      '<div id="tx-pv-stagewrap" style="margin-top:8px;overflow-x:auto"><div class="tx-stage" id="tx-pv-stage"><canvas id="tx-pv-canvas"></canvas></div></div>' +
      '<div class="tx-progress" id="tx-pv-progress" hidden></div>';
    var stage = qs(area, '#tx-pv-stage'), canvas = qs(area, '#tx-pv-canvas');
    qs(area, '#tx-pv-prev').addEventListener('click', function () { if (pvPdf.pageNo > 1) { pvPdf.pageNo--; renderPvPdfStage(); } });
    qs(area, '#tx-pv-next').addEventListener('click', function () { if (pvPdf.pageNo < pvPdf.total) { pvPdf.pageNo++; renderPvPdfStage(); } });
    qs(area, '#tx-pv-clearpage').addEventListener('click', function () { delete pvPdf.rects[pvPdf.pageNo]; drawPvBoxes(); });
    qs(area, '#tx-pv-clearall').addEventListener('click', function () { pvPdf.rects = {}; drawPvBoxes(); });
    qs(area, '#tx-pv-save').addEventListener('click', savePrivatePdf);
    drawPvBoxes();
    var myPage = pvPdf.pageNo;
    var cssW = Math.max(240, Math.min(720, (area.clientWidth || 700) - 2));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    pvPdf.doc.getPage(myPage).then(function (page) {
      if (pvPdf.pageNo !== myPage) return;
      var vp1 = page.getViewport({ scale: 1 });
      var cssH = Math.round(cssW * vp1.height / vp1.width);
      var dpr2 = Math.min(2, window.devicePixelRatio || 1);
      var scale = (cssW * dpr2) / vp1.width;
      var vp = page.getViewport({ scale: scale });
      canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      stage.style.width = cssW + 'px'; stage.style.height = cssH + 'px';
      return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    }).then(function () { drawPvBoxes(); });
    /* 그리기 */
    var drag = null;
    function rel(e) { var r = stage.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; }
    stage.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      var p = rel(e); drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, el: document.createElement('div') };
      drag.el.className = 'tx-drag-box'; placeDrag(); stage.appendChild(drag.el);
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag) return;
      e.preventDefault(); var p = rel(e); drag.x1 = p.x; drag.y1 = p.y; placeDrag();
    });
    function placeDrag() {
      if (!drag || !drag.el) return;
      var x = Math.min(drag.x0, drag.x1), y = Math.min(drag.y0, drag.y1), w = Math.abs(drag.x1 - drag.x0), h = Math.abs(drag.y1 - drag.y0);
      drag.el.style.left = (x * 100) + '%'; drag.el.style.top = (y * 100) + '%'; drag.el.style.width = (w * 100) + '%'; drag.el.style.height = (h * 100) + '%';
    }
    function endDrag(e) {
      if (!drag) return;
      var p = e && e.clientX != null ? rel(e) : null;
      var x1 = p ? p.x : drag.x1, y1 = p ? p.y : drag.y1;
      var x = Math.min(drag.x0, x1), y = Math.min(drag.y0, y1), w = Math.abs(x1 - drag.x0), h = Math.abs(y1 - drag.y0);
      if (drag.el && drag.el.parentNode) drag.el.parentNode.removeChild(drag.el);
      drag = null;
      if (w >= 0.012 && h >= 0.012) {
        (pvPdf.rects[myPage] = pvPdf.rects[myPage] || []).push({ x: x, y: y, w: w, h: h });
      }
      drawPvBoxes();
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  }

  function drawPvBoxes() {
    var stage = qs(document, '#tx-pv-stage'); if (!stage) return;
    qsa(stage, '.tx-redact-box').forEach(function (b) { b.parentNode.removeChild(b); });
    var list = pvPdf.rects[pvPdf.pageNo] || [];
    list.forEach(function (r) {
      var d = document.createElement('div'); d.className = 'tx-redact-box';
      d.style.left = (r.x * 100) + '%'; d.style.top = (r.y * 100) + '%'; d.style.width = (r.w * 100) + '%'; d.style.height = (r.h * 100) + '%';
      stage.appendChild(d);
    });
  }

  function savePrivatePdf() {
    if (!pvPdf.doc || pvPdf.busy) return;
    var totalRects = Object.keys(pvPdf.rects).reduce(function (a, k) { return a + pvPdf.rects[k].length; }, 0);
    if (!totalRects) { toast('먼저 가릴 영역을 검은 박스로 그려 주세요.', 'warn'); return; }
    pvPdf.busy = true;
    var prog = qs(document, '#tx-pv-progress'); if (prog) { prog.hidden = false; prog.textContent = '가린 PDF를 만드는 중…'; }
    T.loadLib('pdflib').then(async function (PDFLib) {
      var out = await PDFLib.PDFDocument.create();
      var S = 2;
      for (var i = 1; i <= pvPdf.total; i++) {
        if (prog) prog.textContent = '가린 PDF를 만드는 중… ' + i + ' / ' + pvPdf.total + '쪽';
        var page = await pvPdf.doc.getPage(i);
        var vp1 = page.getViewport({ scale: 1 });
        var vp = page.getViewport({ scale: S });
        var cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
        var ctx = cv.getContext('2d');
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        var rs = pvPdf.rects[i] || [];
        ctx.fillStyle = '#000';
        rs.forEach(function (r) { ctx.fillRect(Math.floor(r.x * cv.width), Math.floor(r.y * cv.height), Math.ceil(r.w * cv.width), Math.ceil(r.h * cv.height)); });
        var jpgBytes = F.dataUrlToBytes(cv.toDataURL('image/jpeg', 0.92));
        var img = await out.embedJpg(jpgBytes);
        var pg = out.addPage([vp1.width, vp1.height]);
        pg.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
      }
      var bytes = await out.save();
      var name = '가린문서_' + todayDash() + '.pdf';
      downloadBytes(bytes, name, 'application/pdf');
      if (prog) prog.textContent = '완료: ' + pvPdf.total + '쪽 · 검은 박스 ' + totalRects + '곳 · ' + fmtBytes(bytes.length) + ' (그림 전용 PDF — 글자 복사·검색 불가)';
      toast('가린 PDF를 내려받았습니다 (' + totalRects + '곳 가림).');
      pvPdf.busy = false;
    }).catch(function (err) {
      pvPdf.busy = false;
      if (prog) prog.innerHTML = '';
      toast('가린 PDF를 만들지 못했습니다: ' + (err && err.message ? err.message : '오류'), 'warn');
    });
  }

  /* ═════════════════════════ 4. 신분증 스캔본 만들기 ═════════════════════════ */
  var CARD_W_MM = 85.6, CARD_H_MM = 54;
  var idS = { front: null, back: null, frontName: '', backName: '', rotF: 0, rotB: 0, bright: 0, contrast: 0, gray: true };
  var CARD_PX_W = 648, CARD_PX_H = 408; /* 85.6×54mm 비율, 약 192dpi */

  T.registerTool({
    id: 'idcard', ord: 4, name: '신분증 스캔본 만들기', icon: 'printer', tag: '앞·뒷면 → A4 한 장 흑백 스캔 PDF',
    desc: '신분증 앞면·뒷면 사진을 올려 밝기·대비·흑백을 맞추고, 실제 카드 비율 그대로 A4 한 장 위·아래에 놓인 스캔본 PDF를 만듭니다. 이 브라우저 안에서만 처리합니다.',
    mount: mountIdTool
  });

  function idCardCanvas(img, rot) {
    var c = document.createElement('canvas'); c.width = CARD_PX_W; c.height = CARD_PX_H;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, CARD_PX_W, CARD_PX_H);
    if (!img) return c;
    var r = ((rot % 360) + 360) % 360;
    var rw = (r === 90 || r === 270) ? img.naturalHeight : img.naturalWidth;
    var rh = (r === 90 || r === 270) ? img.naturalWidth : img.naturalHeight;
    var sc = Math.max(CARD_PX_W / rw, CARD_PX_H / rh);
    ctx.save();
    ctx.translate(CARD_PX_W / 2, CARD_PX_H / 2);
    ctx.rotate(r * Math.PI / 180);
    ctx.drawImage(img, -img.naturalWidth * sc / 2, -img.naturalHeight * sc / 2, img.naturalWidth * sc, img.naturalHeight * sc);
    ctx.restore();
    var im = ctx.getImageData(0, 0, CARD_PX_W, CARD_PX_H), d = im.data;
    var br = idS.bright * 2.55, ct = idS.contrast * 2.55;
    var f = (259 * (ct + 255)) / (255 * (259 - ct));
    for (var i = 0; i < d.length; i += 4) {
      var R = d[i], G = d[i + 1], B = d[i + 2];
      if (idS.gray) { var lum = 0.299 * R + 0.587 * G + 0.114 * B; R = G = B = lum; }
      R = f * (R - 128) + 128 + br; G = f * (G - 128) + 128 + br; B = f * (B - 128) + 128 + br;
      d[i] = R < 0 ? 0 : R > 255 ? 255 : R; d[i + 1] = G < 0 ? 0 : G > 255 ? 255 : G; d[i + 2] = B < 0 ? 0 : B > 255 ? 255 : B;
    }
    ctx.putImageData(im, 0, 0);
    return c;
  }

  function mountIdTool(body) {
    body.innerHTML = '<div class="tx-grid-2">' +
      '<section class="card">' +
        '<h3 class="tx-h">사진 넣기</h3>' +
        '<div class="tx-row"><input type="file" id="tx-id-ff" accept="image/*" class="tx-hidden-file"><button class="btn" id="tx-id-fp">' + ic('upload', 14) + ' 앞면 사진</button><span class="tx-sub" id="tx-id-fn">' + (idS.frontName ? esc(idS.frontName) : '고른 사진 없음') + '</span></div>' +
        '<div class="tx-row top"><input type="file" id="tx-id-bf" accept="image/*" class="tx-hidden-file"><button class="btn" id="tx-id-bp">' + ic('upload', 14) + ' 뒷면 사진 (선택)</button><span class="tx-sub" id="tx-id-bn">' + (idS.backName ? esc(idS.backName) : '고른 사진 없음') + '</span></div>' +
        '<div class="tx-row top"><button class="btn sm" id="tx-id-rf">앞면 ⟲ 90°</button><button class="btn sm" id="tx-id-rb">뒷면 ⟲ 90°</button></div>' +
        '<label class="tx-field">밝기 <span id="tx-id-bv">' + (idS.bright > 0 ? '+' : '') + idS.bright + '</span><input type="range" id="tx-id-bright" min="-50" max="50" value="' + idS.bright + '"></label>' +
        '<label class="tx-field">대비 <span id="tx-id-cv">' + (idS.contrast > 0 ? '+' : '') + idS.contrast + '</span><input type="range" id="tx-id-contrast" min="-50" max="50" value="' + idS.contrast + '"></label>' +
        '<div class="tx-row top"><label class="tx-inline"><input type="checkbox" id="tx-id-gray"' + (idS.gray ? ' checked' : '') + '> 흑백 (스캔 느낌)</label></div>' +
        '<div class="tx-row top"><button class="btn primary" id="tx-id-pdf"' + ((idS.front || idS.back) ? '' : ' disabled') + '>' + ic('download', 14) + ' 흑백 스캔본 PDF 다운로드 (A4)</button></div>' +
        '<p class="tx-note">실제 신분증 카드 비율(85.6 × 54mm) 그대로 A4 한 장의 위·아래에 놓습니다. 사진이 카드보다 길거나 짧으면 카드 틀에 맞춰 가운데로 잘라 담습니다.</p>' +
      '</section>' +
      '<section class="card">' +
        '<h3 class="tx-h">A4 미리보기 <span class="tx-tag">210 × 297mm</span></h3>' +
        '<div class="tx-canvas-box" style="padding:8px;background:#fff"><canvas id="tx-id-a4" class="tx-canvas" width="560" height="792"></canvas></div>' +
      '</section>' +
    '</div>';
    var $b = function (id) { return qs(body, '#' + id); };
    function draw() {
      var a4 = $b('tx-id-a4'), ctx = a4.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, a4.width, a4.height);
      var k = a4.width / 210, cw = CARD_W_MM * k, ch = CARD_H_MM * k, x = (a4.width - cw) / 2;
      if (idS.front) ctx.drawImage(idCardCanvas(idS.front, idS.rotF), x, 60 * k, cw, ch);
      if (idS.back) ctx.drawImage(idCardCanvas(idS.back, idS.rotB), x, 130 * k, cw, ch);
      if (!idS.front && !idS.back) {
        ctx.fillStyle = '#A29E94'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('앞면 사진을 고르면 여기에 A4 배치가 보입니다', a4.width / 2, a4.height / 2);
      }
      $b('tx-id-pdf').disabled = !(idS.front || idS.back);
    }
    var ff = $b('tx-id-ff'), bf = $b('tx-id-bf');
    $b('tx-id-fp').addEventListener('click', function () { ff.click(); });
    $b('tx-id-bp').addEventListener('click', function () { bf.click(); });
    ff.addEventListener('change', function () { var f = ff.files && ff.files[0]; if (!f) return; F.loadImageFile(f).then(function (img) { idS.front = img; idS.frontName = f.name; $b('tx-id-fn').textContent = f.name; draw(); }).catch(function () { toast('이미지를 열지 못했습니다.', 'warn'); }); });
    bf.addEventListener('change', function () { var f = bf.files && bf.files[0]; if (!f) return; F.loadImageFile(f).then(function (img) { idS.back = img; idS.backName = f.name; $b('tx-id-bn').textContent = f.name; draw(); }).catch(function () { toast('이미지를 열지 못했습니다.', 'warn'); }); });
    $b('tx-id-rf').addEventListener('click', function () { idS.rotF = (idS.rotF + 90) % 360; draw(); });
    $b('tx-id-rb').addEventListener('click', function () { idS.rotB = (idS.rotB + 90) % 360; draw(); });
    $b('tx-id-bright').addEventListener('input', function () { idS.bright = +this.value; $b('tx-id-bv').textContent = (idS.bright > 0 ? '+' : '') + idS.bright; draw(); });
    $b('tx-id-contrast').addEventListener('input', function () { idS.contrast = +this.value; $b('tx-id-cv').textContent = (idS.contrast > 0 ? '+' : '') + idS.contrast; draw(); });
    $b('tx-id-gray').addEventListener('change', function () { idS.gray = this.checked; draw(); });
    $b('tx-id-pdf').addEventListener('click', function () {
      if (!idS.front && !idS.back) { toast('먼저 신분증 사진을 고르세요.', 'warn'); return; }
      var btn = $b('tx-id-pdf'); btn.disabled = true;
      T.loadLib('pdflib').then(async function (PDFLib) {
        var PT = 72 / 25.4;
        var doc = await PDFLib.PDFDocument.create();
        var page = doc.addPage([210 * PT, 297 * PT]);
        var w = CARD_W_MM * PT, h = CARD_H_MM * PT, x = (210 - CARD_W_MM) / 2 * PT;
        if (idS.front) {
          var cvF = idCardCanvas(idS.front, idS.rotF);
          var imgF = await doc.embedJpg(F.dataUrlToBytes(cvF.toDataURL('image/jpeg', 0.88)));
          page.drawImage(imgF, { x: x, y: (297 - 60 - CARD_H_MM) * PT, width: w, height: h });
        }
        if (idS.back) {
          var cvB = idCardCanvas(idS.back, idS.rotB);
          var imgB = await doc.embedJpg(F.dataUrlToBytes(cvB.toDataURL('image/jpeg', 0.88)));
          page.drawImage(imgB, { x: x, y: (297 - 130 - CARD_H_MM) * PT, width: w, height: h });
        }
        var bytes = await doc.save();
        downloadBytes(bytes, '신분증_스캔본_' + todayDash() + '.pdf', 'application/pdf');
        toast('신분증 스캔본 PDF를 내려받았습니다 (A4 1장).');
        btn.disabled = false;
      }).catch(function (err) { btn.disabled = false; toast('PDF를 만들지 못했습니다: ' + (err && err.message ? err.message : '오류'), 'warn'); });
    });
    draw();
  }

  /* ═════════════════════════ 7-3. 받은 파일 바로 열기 (광고 없음) ═════════════════════════ */

  T.registerTool({
    id: 'viewer', ord: 9, name: '받은 파일 바로 열기', icon: 'eye', tag: '.hwpx .docx .xlsx .csv .eml .pdf 미리보기',
    desc: '광고나 설치 없이 한글(.hwpx)·워드(.docx)·엑셀(.xlsx)·CSV·메일(.eml)·PDF를 브라우저에서 바로 열어 글자와 표를 확인합니다. 연 본문·표는 A4로 인쇄해 PDF로 저장하거나 내 문서로 불러와 이어서 고칠 수 있습니다.',
    mount: mountViewerTool
  });

  /* 지금 연 파일 → PDF로 저장(인쇄) · 내 문서로 불러오기 */
  var vwCur = null;   /* { name, kind, build: function() → { title, html } | null } */
  var vwEls = null;   /* { acts, kind } */
  function vwSync() {
    if (!vwEls || !vwEls.acts) return;
    var ok = !!(vwCur && typeof vwCur.build === 'function');
    vwEls.acts.hidden = !ok;
    if (ok && vwEls.kind) vwEls.kind.textContent = vwCur.kind || '';
  }
  function viewerSetCur(f, kind, build) {
    vwCur = { name: f.name, kind: kind || '파일', build: build || null };
    vwSync();
  }
  function viewerClear() { vwCur = null; vwSync(); }

  function blocksToDocHtml(blocks) {
    var h = '';
    blocks.forEach(function (b) {
      if (b.type === 'p') {
        var t = b.text.replace(/\u00a0/g, ' ').replace(/\s+$/, '');
        if (!t.trim()) return;
        h += '<p>' + t.split(/\n/).map(function (s) { return esc(s); }).join('<br>') + '</p>';
      } else if (b.type === 'table' && b.rows && b.rows.length) {
        h += '<table>';
        b.rows.forEach(function (r, ri) {
          var tag = ri === 0 ? 'th' : 'td';
          var cells = r.map(function (c) { return '<' + tag + '>' + esc(c).replace(/\n/g, '<br>') + '</' + tag + '>'; }).join('');
          if (ri === 0) h += '<thead><tr>' + cells + '</tr></thead><tbody>';
          else h += '<tr>' + cells + '</tr>';
        });
        h += '</tbody></table>';
      }
    });
    return h || '<p></p>';
  }

  function aoaToDocHtml(aoa, maxRows, maxCols) {
    var rows = (aoa || []).slice(0, maxRows || 500), cols = 0;
    rows.forEach(function (r) { if (r && r.length > cols) cols = r.length; });
    cols = Math.min(cols, maxCols || 60);
    if (!rows.length || !cols) return '<p></p>';
    rows = rows.filter(function (r) {
      for (var i = 0; i < cols; i++) if (r && r[i] != null && String(r[i]).trim() !== '') return true;
      return false;
    });
    if (!rows.length) return '<p></p>';
    var h = '<table>';
    rows.forEach(function (r, ri) {
      var tag = ri === 0 ? 'th' : 'td', cells = '';
      for (var ci = 0; ci < cols; ci++) {
        var v = r && r[ci] != null ? String(r[ci]) : '';
        cells += '<' + tag + '>' + esc(v).replace(/\n/g, '<br>') + '</' + tag + '>';
      }
      if (ri === 0) h += '<thead><tr>' + cells + '</tr></thead><tbody>';
      else h += '<tr>' + cells + '</tr>';
    });
    return h + '</tbody></table>';
  }

  function textToDocHtml(txt) {
    var t = String(txt || '').replace(/\r\n?/g, '\n');
    var blocks = t.split(/\n{2,}/), h = '';
    blocks.forEach(function (b) {
      var lines = b.split('\n').map(function (s) { return s.replace(/\s+$/, ''); });
      while (lines.length && !lines[0].trim()) lines.shift();
      while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
      if (!lines.length) return;
      h += '<p>' + lines.map(function (s) { return esc(s); }).join('<br>') + '</p>';
    });
    return h || '<p></p>';
  }

  var VW_PRINT_CSS = '@page{size:A4;margin:18mm 17mm 20mm}' +
    'html,body{margin:0;padding:0;background:#fff;color:#1c1c1c}' +
    'body{font-family:"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif;font-size:10.5pt;line-height:1.7}' +
    'p{margin:0 0 2.2mm;word-break:break-word}' +
    'table{border-collapse:collapse;width:100%;margin:2mm 0 4mm;font-size:9.6pt;line-height:1.55}' +
    'th,td{border:1px solid #999;padding:1.6mm 2mm;vertical-align:top;text-align:left;overflow-wrap:anywhere}' +
    'thead th{background:#f1f0ec;font-weight:700;text-align:center}' +
    'tr{break-inside:avoid;page-break-inside:avoid}' +
    'h1.doc-title{font-size:20pt;text-align:center;margin:0 0 4mm}' +
    'h2.sec{font-size:12.5pt;border-bottom:1px solid #bbb;padding-bottom:2mm;margin:6mm 0 2mm}' +
    'h3.sub{font-size:11.5pt;margin:4mm 0 1.5mm}' +
    'img{max-width:100%}';

  function viewerBuild() {
    if (!vwCur || typeof vwCur.build !== 'function') return null;
    try { return vwCur.build(); } catch (e) { return null; }
  }

  function viewerPrint() {
    var out = viewerBuild(); if (!out) return;
    var title = out.title || F.baseName(vwCur.name) || '받은 파일';
    T._lastPrint = { title: title, html: out.html };
    var old = document.getElementById('tx-vw-printframe');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var ifr = document.createElement('iframe');
    ifr.id = 'tx-vw-printframe';
    ifr.setAttribute('aria-hidden', 'true'); ifr.setAttribute('title', '인쇄 미리보기');
    ifr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none';
    document.body.appendChild(ifr);
    var wdoc = ifr.contentWindow.document;
    wdoc.open();
    wdoc.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + VW_PRINT_CSS + '</style></head><body>' + out.html + '</body></html>');
    wdoc.close();
    var fired = false;
    function fire() {
      if (fired) return; fired = true;
      try { ifr.contentWindow.focus(); ifr.contentWindow.print(); }
      catch (e) { toast('인쇄 창을 열지 못했습니다. 브라우저 인쇄(Ctrl+P)를 이용해 주세요.', 'warn'); }
      window.setTimeout(function () { if (ifr.parentNode) ifr.parentNode.removeChild(ifr); }, 60000);
    }
    window.setTimeout(fire, 150);
    toast('인쇄 창에서 대상을 「PDF로 저장」으로 고르세요.');
  }

  function viewerImportDoc() {
    var out = viewerBuild(); if (!out) return;
    var html = A().sanitizeEditable(out.html);
    if (!html || !A().htmlToText(html)) { toast('불러올 본문이 없습니다.', 'warn'); return; }
    var title = String(out.title || F.baseName(vwCur.name) || '받은 파일').slice(0, 80);
    var now = Date.now();
    var doc = {
      id: uid('d'), templateId: null, title: title, caseId: null, fav: false, createdAt: now, updatedAt: now,
      useOffice: false, html: html, linked: [], printStamp: null,
      history: [{ ts: now, title: title, html: html, label: '받은 파일에서 불러옴' }], lastSnapshotAt: now
    };
    if (A().normalizeDoc) doc = A().normalizeDoc(doc);
    var docs = A().state().docs;
    docs.unshift(doc);
    if (A().persist() === false) {
      var i = docs.indexOf(doc); if (i >= 0) docs.splice(i, 1);
      toast('브라우저 저장 공간이 부족해 내 문서로 불러오지 못했습니다.', 'warn');
      return;
    }
    toast('「' + title + '」을(를) 내 문서에 만들었습니다. 이제 편집기에서 고치고 도장을 찍으세요.');
    A().go('#/d/' + doc.id);
  }

  function localOf(el) { return el.localName || String(el.nodeName || '').split(':').pop(); }
  function kidsBy(node, name) { var out = []; if (!node) return out; for (var i = 0; i < node.childNodes.length; i++) { var c = node.childNodes[i]; if (c.nodeType === 1 && localOf(c) === name) out.push(c); } return out; }
  function descendants(node, name, out) { out = out || []; if (!node) return out; for (var i = 0; i < node.childNodes.length; i++) { var c = node.childNodes[i]; if (c.nodeType === 1) { if (localOf(c) === name) out.push(c); descendants(c, name, out); } } return out; }
  function parseXml(text) {
    var doc = new DOMParser().parseFromString(text, 'application/xml');
    var err = doc.getElementsByTagName('parsererror');
    if (err && err.length) throw new Error('문서 XML을 읽지 못했습니다.');
    return doc;
  }
  function wText(el) {
    var out = '';
    (function walk(n) {
      for (var i = 0; i < n.childNodes.length; i++) {
        var c = n.childNodes[i]; if (c.nodeType !== 1) continue;
        var ln = localOf(c);
        if (ln === 't') out += c.textContent;
        else if (ln === 'tab') out += '\t';
        else if (ln === 'br' || ln === 'cr') out += '\n';
        else if (ln === 'tbl') { /* 셀 안의 중첩 표는 건너뜀 */ }
        else walk(c);
      }
    })(el);
    return out;
  }
  function parseWTable(tbl) {
    var rows = [];
    kidsBy(tbl, 'tr').forEach(function (tr) {
      var cells = [];
      kidsBy(tr, 'tc').forEach(function (tc) {
        var ps = descendants(tc, 'p').map(function (p) { return wText(p).replace(/\s+$/, ''); }).filter(function (s) { return s.trim() !== ''; });
        cells.push(ps.join('\n'));
      });
      if (cells.length) rows.push(cells);
    });
    return rows;
  }
  function parseDocxXml(xml) {
    var doc = parseXml(xml);
    var body = descendants(doc.documentElement, 'body')[0] || doc.documentElement;
    var blocks = [];
    Array.prototype.forEach.call(body.childNodes, function (ch) {
      if (ch.nodeType !== 1) return;
      var ln = localOf(ch);
      if (ln === 'p') { var t = wText(ch); if (t.trim()) blocks.push({ type: 'p', text: t }); }
      else if (ln === 'tbl') { blocks.push({ type: 'table', rows: parseWTable(ch) }); }
    });
    return blocks;
  }
  function hpRunText(n) {
    var out = '';
    (function walk(x) {
      for (var i = 0; i < x.childNodes.length; i++) {
        var c = x.childNodes[i]; if (c.nodeType !== 1) continue;
        var ln = localOf(c);
        if (ln === 't') out += c.textContent;
        else if (ln === 'tab') out += '\t';
        else if (ln === 'br' || ln === 'lineBreak') out += '\n';
        else if (ln === 'tbl') continue;
        else walk(c);
      }
    })(n);
    return out;
  }
  function parseHpTable(tbl) {
    var trs = kidsBy(tbl, 'tr');
    if (!trs.length) trs = descendants(tbl, 'tr').filter(function (tr) { return !tr.parentNode || localOf(tr.parentNode) === 'tbl'; });
    var rows = [];
    trs.forEach(function (tr) {
      var cells = [];
      kidsBy(tr, 'tc').forEach(function (tc) {
        var ps = descendants(tc, 'p').map(function (p) { return hpRunText(p).replace(/\s+$/, ''); }).filter(function (s) { return s.trim() !== ''; });
        cells.push(ps.length ? ps.join('\n') : hpRunText(tc).trim());
      });
      if (cells.length) rows.push(cells);
    });
    return rows;
  }
  function parseHwpxXml(xml) {
    var doc = parseXml(xml);
    var root = doc.documentElement;
    var blocks = [];
    function handleP(p) {
      var tbls = descendants(p, 'tbl');
      if (tbls.length) {
        var outer = hpRunText(p);
        if (outer.trim()) blocks.push({ type: 'p', text: outer });
        tbls.forEach(function (tb) { blocks.push({ type: 'table', rows: parseHpTable(tb) }); });
        return;
      }
      var t = hpRunText(p);
      if (t.trim()) blocks.push({ type: 'p', text: t });
    }
    function scan(parent) {
      Array.prototype.forEach.call(parent.childNodes, function (ch) {
        if (ch.nodeType !== 1) return;
        var ln = localOf(ch);
        if (ln === 'p') handleP(ch);
        else if (ln === 'tbl') blocks.push({ type: 'table', rows: parseHpTable(ch) });
        else if (ln === 'sec' || ln === 'subList') scan(ch);
      });
    }
    scan(root);
    return blocks;
  }
  function blocksToHtml(blocks) {
    var h = '';
    blocks.forEach(function (b) {
      if (b.type === 'p') {
        var t = b.text.replace(/\u00a0/g, ' ').trim();
        if (!t) return;
        var lines = t.split(/\n/).map(function (s) { return esc(s); }).join('<br>');
        h += '<p>' + lines + '</p>';
      } else if (b.type === 'table' && b.rows && b.rows.length) {
        h += '<div style="overflow-x:auto;margin:8px 0 12px"><table class="tx-prev-table">' + b.rows.map(function (r, ri) {
          return '<tr' + (ri === 0 ? ' class="hdr"' : '') + '>' + r.map(function (c) { return '<td>' + esc(c).replace(/\n/g, '<br>') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</table></div>';
      }
    });
    return h || '<p class="tx-sub">문서에서 글자를 찾지 못했습니다.</p>';
  }

  function mountViewerTool(body) {
    vwCur = null; vwEls = null;
    body.innerHTML = '<div class="card">' +
      '<div class="tx-row"><input type="file" id="tx-vw-file" accept=".hwpx,.docx,.xlsx,.xls,.csv,.eml,.pdf,.txt,.md" class="tx-hidden-file"><button class="btn primary" id="tx-vw-pick">' + ic('upload', 14) + ' 파일 고르기</button>' +
      '<span class="tx-sub">.hwpx · .docx · .xlsx/.xls · .csv · .eml · .pdf · .txt · .md — 광고·설치 없이 이 브라우저 안에서만 엽니다</span></div>' +
      '<div id="tx-vw-info"></div></div>' +
      '<div class="card tx-vw-acts" id="tx-vw-acts" hidden>' +
        '<div class="tx-row" style="justify-content:space-between">' +
          '<div class="tx-row">' +
            '<button class="btn primary" id="tx-vw-print">' + ic('printer', 14) + ' PDF로 저장(인쇄)</button>' +
            '<button class="btn" id="tx-vw-import">' + ic('file', 14) + ' 내 문서로 불러오기</button>' +
          '</div>' +
          '<span class="tx-tag" id="tx-vw-kind"></span>' +
        '</div>' +
        '<p class="tx-note">본문·표 위주 빠른 변환용이며, 복잡한 한글 서식은 한컴오피스 저장을 권장합니다.</p>' +
      '</div>' +
      '<div id="tx-vw-preview" style="margin-top:12px"></div>';
    var fileIn = qs(body, '#tx-vw-file'), info = qs(body, '#tx-vw-info'), prev = qs(body, '#tx-vw-preview');
    vwEls = { acts: qs(body, '#tx-vw-acts'), kind: qs(body, '#tx-vw-kind') };
    qs(body, '#tx-vw-pick').addEventListener('click', function () { fileIn.click(); });
    qs(body, '#tx-vw-print').addEventListener('click', viewerPrint);
    qs(body, '#tx-vw-import').addEventListener('click', viewerImportDoc);
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      openInViewer(f, info, prev);
    });
  }

  function viewerHead(f, kind) {
    return '<div class="tx-row" style="justify-content:space-between"><div class="tx-row"><b style="font-size:13.5px">' + esc(f.name) + '</b><span class="tx-tag">' + esc(kind) + '</span><span class="tx-sub">' + fmtBytes(f.size) + '</span></div></div>';
  }

  function openInViewer(f, info, prev) {
    var ext = F.extOf(f.name);
    viewerClear();
    info.innerHTML = '<p class="tx-note" style="margin-top:8px">「' + esc(f.name) + '」 (' + fmtBytes(f.size) + ') — 여는 중…</p>';
    prev.innerHTML = '';
    if (ext === 'hwpx') return viewHwpx(f, info, prev);
    if (ext === 'docx') return viewDocx(f, info, prev);
    if (ext === 'xlsx' || ext === 'xls') return viewXlsx(f, info, prev, false);
    if (ext === 'csv') return viewXlsx(f, info, prev, true);
    if (ext === 'eml') return viewEml(f, info, prev);
    if (ext === 'pdf') return viewPdf(f, info, prev);
    if (ext === 'txt' || ext === 'md') return viewTextFile(f, info, prev);
    info.innerHTML = '<div class="tx-libwarn">지원하지 않는 파일 형식입니다. .hwpx .docx .xlsx .csv .eml .pdf .txt .md 파일을 골라 주세요.</div>';
  }

  function viewHwpx(f, info, prev) {
    F.readFileBytes(f).then(function (buf) { return T.loadLib('jszip').then(function (JSZip) { return JSZip.loadAsync(buf); }); }).then(async function (zip) {
      var names = [];
      zip.forEach(function (path) { if (/^Contents\/section\d*\.xml$/i.test(path)) names.push(path); });
      names.sort();
      var blocks = [];
      for (var i = 0; i < names.length; i++) {
        var xml = await zip.file(names[i]).async('string');
        blocks = blocks.concat(parseHwpxXml(xml));
      }
      if (!blocks.length) {
        var pv = zip.file('Preview/PrvText.txt');
        if (pv) { var t = await pv.async('string'); blocks = t.split(/\r?\n/).filter(function (s) { return s.trim(); }).map(function (s) { return { type: 'p', text: s }; }); }
      }
      viewerSetCur(f, '한글 HWPX', function () { return { title: F.baseName(f.name), html: blocksToDocHtml(blocks) }; });
      info.innerHTML = viewerHead(f, '한글 HWPX') + '<p class="tx-note">한글 파일(ZIP) 안의 본문(section0.xml)에서 글자와 표를 읽었습니다. 서식·그림은 미리보기에 나오지 않습니다.</p>';
      prev.innerHTML = '<div class="card"><div class="tx-docprev" id="tx-vw-doc">' + blocksToHtml(blocks) + '</div></div>';
    }).catch(function (err) { viewerClear(); info.innerHTML = ''; prev.innerHTML = '<div class="tx-libwarn">한글 파일을 열지 못했습니다. ' + esc(err && err.message ? err.message : '') + '</div>'; });
  }
  function viewDocx(f, info, prev) {
    F.readFileBytes(f).then(function (buf) { return T.loadLib('jszip').then(function (JSZip) { return JSZip.loadAsync(buf); }); }).then(async function (zip) {
      var entry = zip.file('word/document.xml');
      if (!entry) throw new Error('Word 문서 구조(word/document.xml)가 없습니다.');
      var xml = await entry.async('string');
      var blocks = parseDocxXml(xml);
      viewerSetCur(f, '워드 DOCX', function () { return { title: F.baseName(f.name), html: blocksToDocHtml(blocks) }; });
      info.innerHTML = viewerHead(f, '워드 DOCX') + '<p class="tx-note">Word 본문(document.xml)에서 글자와 표를 읽었습니다. 서식·그림은 미리보기에 나오지 않습니다.</p>';
      prev.innerHTML = '<div class="card"><div class="tx-docprev" id="tx-vw-doc">' + blocksToHtml(blocks) + '</div></div>';
    }).catch(function (err) { viewerClear(); info.innerHTML = ''; prev.innerHTML = '<div class="tx-libwarn">Word 파일을 열지 못했습니다. ' + esc(err && err.message ? err.message : '') + '</div>'; });
  }

  function sheetPreviewAoa(aoa, maxRows, maxCols) {
    var slice = aoa.slice(0, maxRows), cols = 0;
    slice.forEach(function (r) { if (r && r.length > cols) cols = r.length; });
    cols = Math.min(cols, maxCols);
    if (!slice.length || !cols) return '<div class="tx-empty">빈 시트입니다.</div>';
    return '<div style="overflow-x:auto;max-height:520px"><table class="tx-prev-table">' + slice.map(function (r, ri) {
      var cells = '';
      for (var ci = 0; ci < cols; ci++) { var v = r && r[ci] != null ? String(r[ci]) : ''; cells += '<td>' + esc(v.length > 200 ? v.slice(0, 200) + '…' : v) + '</td>'; }
      return '<tr' + (ri === 0 ? ' class="hdr"' : '') + '>' + cells + '</tr>';
    }).join('') + '</table></div>';
  }

  function viewXlsx(f, info, prev, isCsv) {
    F.readFileBytes(f).then(function (buf) {
      return T.loadLib('xlsx').then(function (XLSX) {
        var wb, text = null;
        if (isCsv) { text = F.decodeTextAuto(buf); wb = XLSX.read(text, { type: 'string' }); }
        else wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        var names = wb.SheetNames.slice();
        info.innerHTML = viewerHead(f, isCsv ? 'CSV' : '엑셀') + '<p class="tx-note">' + (isCsv ? 'CSV 글자 인코딩을 자동으로 맞춰 읽었습니다' : '엑셀 파일의 첫 시트부터 차례로 보여 줍니다') + ' · 시트 ' + names.length + '개 · 미리보기는 앞 200행 × 40열까지입니다.</p>';
        var cur = 0;
        viewerSetCur(f, isCsv ? 'CSV' : '엑셀', function () {
          var ws = wb.Sheets[names[cur]];
          var aoa = ws ? XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: false }) : [];
          return { title: F.baseName(f.name), html: aoaToDocHtml(aoa, 500, 60) };
        });
        function sheetHtml(i) {
          var ws = wb.Sheets[names[i]];
          var aoa = ws ? XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: false }) : [];
          return sheetPreviewAoa(aoa, 200, 40);
        }
        function draw() {
          var h = '<div class="card"><div class="tx-row" style="justify-content:space-between"><div class="tx-row">' +
            names.map(function (n, i) { return '<button class="tab' + (i === cur ? ' on' : '') + '" style="border:1px solid ' + (i === cur ? 'var(--accent)' : 'var(--line)') + ';border-radius:7px;padding:4px 10px;background:' + (i === cur ? 'var(--accent-soft)' : '#fff') + '" data-vw-sheet="' + i + '">' + esc(n) + '</button>'; }).join('') +
            '</div><div class="tx-row"><button class="btn sm" data-vw-dl="orig">' + ic('download', 13) + ' 원본 그대로 저장</button><button class="btn sm" data-vw-dl="csv">CSV로 저장</button><button class="btn sm" data-vw-dl="xlsx">XLSX로 저장</button></div></div>' +
            '<div style="margin-top:10px" id="tx-vw-sheet">' + sheetHtml(cur) + '</div></div>';
          prev.innerHTML = h;
          qsa(prev, '[data-vw-sheet]').forEach(function (b) { b.addEventListener('click', function () { cur = +b.getAttribute('data-vw-sheet'); draw(); }); });
          qsa(prev, '[data-vw-dl]').forEach(function (b) {
            b.addEventListener('click', function () {
              var kind = b.getAttribute('data-vw-dl');
              var ws = wb.Sheets[names[cur]];
              var aoa = ws ? XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: false }) : [];
              var base = A().safeFileName(F.baseName(f.name));
              if (kind === 'orig') {
                if (isCsv) A().downloadBlob(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }), f.name);
                else A().downloadBlob(new Blob([buf], { type: 'application/octet-stream' }), f.name);
                toast('원본 파일을 그대로 내려받았습니다.');
              } else if (kind === 'csv') {
                A().downloadBlob(new Blob([T.toCsvText(aoa)], { type: 'text/csv;charset=utf-8' }), base + '_' + names[cur] + '.csv');
                toast('「' + names[cur] + '」 시트를 CSV로 내려받았습니다.');
              } else {
                var nb = XLSX.utils.book_new();
                var nws = XLSX.utils.aoa_to_sheet(aoa);
                XLSX.utils.book_append_sheet(nb, nws, names[cur].slice(0, 31));
                var out = XLSX.write(nb, { bookType: 'xlsx', type: 'array' });
                A().downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), base + '_' + names[cur] + '.xlsx');
                toast('「' + names[cur] + '」 시트를 엑셀(.xlsx)로 내려받았습니다.');
              }
            });
          });
        }
        draw();
      });
    }).catch(function (err) { viewerClear(); info.innerHTML = ''; prev.innerHTML = '<div class="tx-libwarn">표 파일을 열지 못했습니다. ' + esc(err && err.message ? err.message : '') + '</div>'; });
  }

  function viewTextFile(f, info, prev) {
    F.readFileBytes(f).then(function (buf) {
      var txt = F.decodeTextAuto(buf);
      viewerSetCur(f, '텍스트', function () { return { title: F.baseName(f.name), html: textToDocHtml(txt.slice(0, 200000)) }; });
      info.innerHTML = viewerHead(f, '텍스트') + '';
      prev.innerHTML = '<div class="card"><pre class="tx-pretext">' + esc(txt.slice(0, 60000)) + '</pre>' + (txt.length > 60000 ? '<p class="tx-note">앞 60,000자만 보여 줍니다.</p>' : '') + '</div>';
    }).catch(function () { viewerClear(); prev.innerHTML = '<div class="tx-libwarn">파일을 읽지 못했습니다.</div>'; });
  }

  function viewPdf(f, info, prev) {
    F.readFileBytes(f).then(function (buf) {
      return T.loadLib('pdfjs').then(function (pdfjsLib) { return pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; });
    }).then(function (pdf) {
      info.innerHTML = viewerHead(f, 'PDF') + '<p class="tx-note">총 ' + pdf.numPages + '쪽 · 쪽 넘기며 미리 볼 수 있습니다.</p>';
      var pageNo = 1;
      function draw() {
        prev.innerHTML = '<div class="card"><div class="tx-row" style="justify-content:space-between"><div class="tx-row"><button class="btn sm" id="tx-vw-prev"' + (pageNo <= 1 ? ' disabled' : '') + '>‹ 이전</button><span class="tx-sub">' + pageNo + ' / ' + pdf.numPages + '</span><button class="btn sm" id="tx-vw-next"' + (pageNo >= pdf.numPages ? ' disabled' : '') + '>다음 ›</button></div></div>' +
          '<div class="tx-canvas-box" style="margin-top:8px;background:#EEECE6;text-align:center"><canvas id="tx-vw-pdfcanvas" class="tx-canvas" style="margin:0 auto"></canvas></div></div>';
        qs(prev, '#tx-vw-prev').addEventListener('click', function () { if (pageNo > 1) { pageNo--; draw(); } });
        qs(prev, '#tx-vw-next').addEventListener('click', function () { if (pageNo < pdf.numPages) { pageNo++; draw(); } });
        var cv = qs(prev, '#tx-vw-pdfcanvas');
        pdf.getPage(pageNo).then(function (page) {
          var vp1 = page.getViewport({ scale: 1 });
          var cssW = Math.max(240, Math.min(760, (prev.clientWidth || 720) - 30));
          var dpr = Math.min(2, window.devicePixelRatio || 1);
          var vp = page.getViewport({ scale: (cssW * dpr) / vp1.width });
          cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
          cv.style.width = cssW + 'px'; cv.style.height = Math.round(cssW * vp1.height / vp1.width) + 'px';
          return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        });
      }
      draw();
    }).catch(function (err) { info.innerHTML = ''; prev.innerHTML = '<div class="tx-libwarn">PDF를 열지 못했습니다. ' + esc(err && err.message ? err.message : '') + '</div>'; });
  }

  /* ── .eml 메일 미리보기 ── */
  function latin1(bytes) { var s = '', chunk = 0x8000; for (var i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)); return s; }
  function bytesFromL1(str) { var a = new Uint8Array(str.length); for (var i = 0; i < str.length; i++) a[i] = str.charCodeAt(i) & 255; return a; }
  function decodeWithCharset(bytes, charset) {
    charset = String(charset || 'utf-8').trim().toLowerCase().replace(/["']/g, '');
    if (/^(euc-?kr|ks_c_5601.*|cp949|x-windows-949|windows-949|uhc)$/.test(charset)) { try { return new TextDecoder('euc-kr').decode(bytes); } catch (e) {} }
    if (/^(iso-8859-1|latin1|windows-1252)$/.test(charset)) return latin1(bytes);
    try { return new TextDecoder(charset).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); }
  }
  function decodeQWord(s) { return s.replace(/_/g, ' ').replace(/=([0-9A-Fa-f]{2})/g, function (a, h) { return String.fromCharCode(parseInt(h, 16)); }); }
  function decodeMimeWords(s) {
    return String(s || '').replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, function (all, cs, enc, data) {
      try {
        if (enc.toUpperCase() === 'B') { var bin = atob(data.replace(/\s+/g, '')); var a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return decodeWithCharset(a, cs); }
        var q = decodeQWord(data); return decodeWithCharset(bytesFromL1(q), cs);
      } catch (e) { return all; }
    });
  }
  function qpToBytes(s) {
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === '=') {
        if (s[i + 1] === '\r' && s[i + 2] === '\n') { i += 2; continue; }
        if (s[i + 1] === '\n') { i += 1; continue; }
        var h = s.substr(i + 1, 2);
        if (/^[0-9A-Fa-f]{2}$/.test(h)) { out.push(parseInt(h, 16)); i += 2; continue; }
      }
      out.push(s.charCodeAt(i) & 255);
    }
    return new Uint8Array(out);
  }
  function b64ToBytes(s) { var clean = String(s).replace(/[^A-Za-z0-9+/=]/g, ''); var bin = atob(clean); var a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  function parseHeaderBlock(head) {
    var lines = head.split(/\r?\n/), hs = [], cur = null;
    lines.forEach(function (l) {
      if (/^[ \t]/.test(l) && cur) { cur.v += ' ' + l.trim(); return; }
      var i = l.indexOf(':');
      if (i > 0) { cur = { k: l.slice(0, i).trim().toLowerCase(), v: l.slice(i + 1).trim() }; hs.push(cur); }
    });
    return hs;
  }
  function hVal(hs, k) { var r = hs.filter(function (h) { return h.k === k; }); return r.length ? r.map(function (x) { return x.v; }).join(' ') : ''; }
  function parseMimePart(raw) {
    var m = /\r?\n\r?\n/.exec(raw);
    var head = m ? raw.slice(0, m.index) : raw;
    var body = m ? raw.slice(m.index + m[0].length) : '';
    var hs = parseHeaderBlock(head);
    var ct = hVal(hs, 'content-type');
    var bMatch = /boundary\s*=\s*"?([^";]+)"?/i.exec(ct);
    if (/^multipart\//i.test(ct) && bMatch) {
      var bd = bMatch[1];
      var chunks = body.split('--' + bd), parts = [];
      chunks.forEach(function (p) {
        if (p.indexOf('\r\n') === 0) p = p.slice(2); else if (p.indexOf('\n') === 0) p = p.slice(1);
        if (!p.trim() || p.indexOf('--') === 0) return;
        parts = parts.concat(parseMimePart(p));
      });
      return parts;
    }
    var cte = hVal(hs, 'content-transfer-encoding').toLowerCase();
    var disp = hVal(hs, 'content-disposition');
    var filename = '';
    var fnStar = /filename\*\s*=\s*"?([^";]+)"?/i.exec(disp) || /filename\*\s*=\s*"?([^";]+)"?/i.exec(ct);
    if (fnStar) {
      var mm2 = /^([^']*)'[^']*'(.*)$/.exec(fnStar[1]);
      if (mm2) {
        try {
          var pct = mm2[2].replace(/%([0-9A-Fa-f]{2})/g, function (a, h) { return String.fromCharCode(parseInt(h, 16)); });
          filename = decodeWithCharset(bytesFromL1(pct), mm2[1] || 'utf-8');
        } catch (e) { filename = ''; }
      }
    }
    if (!filename) {
      var fnM = /filename\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(disp) || /filename\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(ct);
      filename = fnM ? decodeMimeWords(fnM[1] || fnM[2] || '') : '';
    }
    var csM = /charset\s*=\s*"?([^";\s]+)"?/i.exec(ct);
    return [{ headers: hs, contentType: ct.split(';')[0].trim().toLowerCase(), charset: csM ? csM[1] : 'utf-8', cte: cte, disp: disp.toLowerCase(), filename: filename, body: body }];
  }
  function partBytes(part) {
    if (part.cte === 'base64') return b64ToBytes(part.body);
    if (part.cte === 'quoted-printable') return qpToBytes(part.body);
    return bytesFromL1(part.body);
  }
  function partText(part) { return decodeWithCharset(partBytes(part), part.charset); }
  T.parseEml = function (arrayBuffer) {
    var raw = latin1(new Uint8Array(arrayBuffer));
    var topM = /\r?\n\r?\n/.exec(raw);
    var hs = parseHeaderBlock(topM ? raw.slice(0, topM.index) : raw);
    var parts = parseMimePart(raw);
    var out = { subject: decodeMimeWords(hVal(hs, 'subject')), from: decodeMimeWords(hVal(hs, 'from')), to: decodeMimeWords(hVal(hs, 'to')), cc: decodeMimeWords(hVal(hs, 'cc')), date: decodeMimeWords(hVal(hs, 'date')), html: '', text: '', attachments: [] };
    parts.forEach(function (p) {
      if (p.disp.indexOf('attachment') >= 0 || p.filename) { out.attachments.push({ name: p.filename || '(이름 없음)', size: partBytes(p).length }); return; }
      if (p.contentType === 'text/html' && !out.html) out.html = partText(p);
      else if (p.contentType === 'text/plain' && !out.text) out.text = partText(p);
    });
    if (!out.html && !out.text) {
      parts.forEach(function (p) { if (!out.text && p.contentType.indexOf('text/') === 0) out.text = partText(p); });
    }
    return out;
  };

  function viewEml(f, info, prev) {
    F.readFileBytes(f).then(function (buf) {
      var mail = T.parseEml(buf);
      info.innerHTML = viewerHead(f, '메일 EML');
      var rows = [['제목', mail.subject], ['보낸이', mail.from], ['받는이', mail.to], ['참조', mail.cc], ['날짜', mail.date]].filter(function (r) { return r[1]; });
      var h = '<div class="card"><table class="tx-mailhead">' + rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>';
      if (mail.html) h += '<div id="tx-vw-mailhost"></div>';
      else if (mail.text) h += '<pre class="tx-pretext">' + esc(mail.text) + '</pre>';
      else h += '<div class="tx-empty">메일 본문을 읽지 못했습니다.</div>';
      if (mail.attachments.length) h += '<p class="tx-note">첨부 ' + mail.attachments.length + '개: ' + mail.attachments.map(function (a) { return esc(a.name) + ' (' + fmtBytes(a.size) + ')'; }).join(', ') + ' — 첨부 파일 꺼내기는 이 미리보기에서 지원하지 않습니다.</p>';
      h += '</div>';
      prev.innerHTML = h;
      if (mail.html) {
        var hostEl = qs(prev, '#tx-vw-mailhost');
        var ifr = document.createElement('iframe');
        ifr.className = 'tx-mailframe'; ifr.setAttribute('sandbox', ''); ifr.setAttribute('title', '메일 본문');
        ifr.srcdoc = mail.html;
        hostEl.appendChild(ifr);
        if (mail.text) hostEl.insertAdjacentHTML('afterend', '<details class="tx-details"><summary>글자만 보기 (텍스트 본문)</summary><div class="tx-details-body"><pre class="tx-pretext">' + esc(mail.text) + '</pre></div></details>');
      }
    }).catch(function (err) { info.innerHTML = ''; prev.innerHTML = '<div class="tx-libwarn">메일을 열지 못했습니다. ' + esc(err && err.message ? err.message : '') + '</div>'; });
  }
/*__FILES_MORE__*/
})();
