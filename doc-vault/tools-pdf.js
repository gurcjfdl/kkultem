/* 행복행정사 문서고 · tools-pdf.js — v3 실무 도구함 (PDF 올인원 편집실)
 * 합치기 · 페이지 편집/나누기/회전/삭제 · 워터마크 · 쪽 번호 · 용량 줄이기 · 사진→PDF · PDF→사진 · 도장·서명 찍기
 * pdf-lib(편집) + pdf.js(보기) 를 필요할 때 CDN에서 불러오며, 모든 파일 처리는 이 브라우저 안에서만 합니다.
 */
(function () {
  'use strict';
  var T = window.DOCV_TOOLS;
  if (!T) return;
  var esc = T._esc, escAttr = T._escAttr, ic = T._ic, toast = T._toast, qs = T._qs, qsa = T._qsa;
  var fmtBytes = T._fmtBytes, todayDash = T._todayDash, uid = T._uid;
  var F = T.files;
  function A() { return window.DOCV_API; }
  function downloadBytes(bytes, name, type) { A().downloadBlob(new Blob([bytes], { type: type || 'application/octet-stream' }), name); }
  function baseName(n) { return F.baseName(n || '문서').slice(0, 60) || '문서'; }

  var P = {
    tab: 'merge',
    merge: { files: [] },
    pages: { name: '', bytes: null, doc: null, total: 0, order: [] },
    wm: { name: '', bytes: null, text: '사본', opacity: 25, angle: -30, mode: 'center', size: 54 },
    pn: { name: '', bytes: null, pos: 'center', fmt: 'slash', start: 1, size: 10 },
    comp: { name: '', bytes: null, dpi: 110, q: 70, result: null, info: '' },
    img2pdf: { files: [], margin: 10, orient: 'auto' },
    pdf2img: { name: '', bytes: null, doc: null, total: 0, scale: 2, pages: [] },
    stamp: { name: '', bytes: null, doc: null, total: 0, pageNo: 1, img: null, imgId: null, imgW: 0, imgH: 0, sizeMm: 16, placed: [], sel: -1, pageWpt: 0, pageHpt: 0, cssW: 0, cssH: 0 }
  };
  var PDF_TABS = [
    { id: 'merge', label: '합치기' },
    { id: 'pages', label: '페이지 편집 · 나누기' },
    { id: 'watermark', label: '워터마크' },
    { id: 'pagenum', label: '쪽 번호' },
    { id: 'compress', label: '용량 줄이기' },
    { id: 'img2pdf', label: '사진 → PDF' },
    { id: 'pdf2img', label: 'PDF → 사진' },
    { id: 'stamp', label: '도장 · 서명 찍기' }
  ];

  T.registerTool({
    id: 'pdf', ord: 2, name: 'PDF 올인원 편집실', icon: 'file', tag: '합치기 · 나누기 · 회전 · 워터마크 · 쪽 번호 · 용량 줄이기 · 사진↔PDF · 도장',
    desc: 'PDF를 합치고, 페이지를 지우거나 회전·순서 변경하고 고른 쪽만 뽑거나 ZIP으로 나눕니다. 워터마크·쪽 번호·용량 줄이기·사진↔PDF 변환·도장·서명 찍기까지 한 화면에서 처리합니다.',
    mount: mountPdfTool
  });
  T.openPdfTab = function (tab) { if (tab) P.tab = tab; A().go('#/tools/pdf'); };

  async function pdfLoadBytes(bytes) {
    var pdfjs = await T.loadLib('pdfjs');
    return pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  }
  async function pdfLibLoad(bytes) {
    var PDFLib = await T.loadLib('pdflib');
    var src = await PDFLib.PDFDocument.load(new Uint8Array(bytes.slice(0)), { ignoreEncryption: true });
    return { PDFLib: PDFLib, src: src };
  }
  function errText(err) {
    var m = err && err.message ? err.message : String(err || '알 수 없는 오류');
    if (/encrypt|password/i.test(m)) return '암호가 걸린 PDF는 열 수 없습니다. 암호를 푼 PDF로 다시 시도해 주세요.';
    return m;
  }

  function mountPdfTool(body) {
    body.innerHTML = '<div class="tabs tx-pdf-tabs" role="tablist" aria-label="PDF 도구">' +
      PDF_TABS.map(function (t) { return '<button class="tab' + (P.tab === t.id ? ' on' : '') + '" role="tab" aria-selected="' + (P.tab === t.id) + '" data-pdf-tab="' + t.id + '">' + t.label + '</button>'; }).join('') +
      '</div><div id="tx-pdf-body"></div>';
    qsa(body, '[data-pdf-tab]').forEach(function (b) { b.addEventListener('click', function () { P.tab = b.getAttribute('data-pdf-tab'); mountPdfTool(body); }); });
    var host = qs(body, '#tx-pdf-body');
    var fn = { merge: viewMerge, pages: viewPages, watermark: viewWatermark, pagenum: viewPagenum, compress: viewCompress, img2pdf: viewImg2Pdf, pdf2img: viewPdf2Img, stamp: viewStampPdf }[P.tab] || viewMerge;
    fn(host);
  }

  /* ═════════════════════════ 합치기 ═════════════════════════ */
  function viewMerge(host) {
    var m = P.merge;
    host.innerHTML = '<div class="card">' +
      '<p class="tx-p">PDF 파일을 여러 개 고르면 고른 순서대로 한 PDF로 합칩니다. 순서는 ↑ ↓ 버튼으로 바꿉니다.</p>' +
      '<div class="tx-row top"><input type="file" id="tx-mg-file" accept=".pdf,application/pdf" multiple class="tx-hidden-file"><button class="btn" id="tx-mg-pick">' + ic('upload', 14) + ' PDF 파일 고르기 (여러 개)</button>' +
      '<button class="btn primary" id="tx-mg-run"' + (m.files.length ? '' : ' disabled') + '>' + ic('download', 14) + ' 한 PDF로 합치기</button>' +
      '<button class="btn sm" id="tx-mg-clear"' + (m.files.length ? '' : ' disabled') + '>목록 비우기</button></div>' +
      '<div class="tx-list" id="tx-mg-list"></div><div id="tx-mg-out"></div></div>';
    var listEl = qs(host, '#tx-mg-list'), outEl = qs(host, '#tx-mg-out'), fileIn = qs(host, '#tx-mg-file');
    function render() {
      qs(host, '#tx-mg-run').disabled = !m.files.length;
      qs(host, '#tx-mg-clear').disabled = !m.files.length;
      if (!m.files.length) { listEl.innerHTML = '<div class="tx-empty">고른 PDF가 없습니다. 「PDF 파일 고르기」로 합칠 파일을 골라 주세요.</div>'; return; }
      listEl.innerHTML = m.files.map(function (f, i) {
        return '<div class="tx-file-row"><b class="tx-sub" style="width:18px;text-align:right;flex:none">' + (i + 1) + '</b><span class="nm">' + esc(f.name) + '</span><span class="sz">' + (f.pages != null ? f.pages + '쪽 · ' : '') + fmtBytes(f.bytes.byteLength) + '</span>' +
          '<button class="pg-btn" data-mg-up="' + i + '" title="위로"' + (i === 0 ? ' disabled' : '') + '>↑</button><button class="pg-btn" data-mg-down="' + i + '" title="아래로"' + (i === m.files.length - 1 ? ' disabled' : '') + '>↓</button><button class="pg-btn danger" data-mg-del="' + i + '" title="빼기">✕</button></div>';
      }).join('');
      qsa(listEl, '[data-mg-up]').forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-mg-up'); if (i > 0) { var t = m.files[i - 1]; m.files[i - 1] = m.files[i]; m.files[i] = t; render(); } }); });
      qsa(listEl, '[data-mg-down]').forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-mg-down'); if (i < m.files.length - 1) { var t = m.files[i + 1]; m.files[i + 1] = m.files[i]; m.files[i] = t; render(); } }); });
      qsa(listEl, '[data-mg-del]').forEach(function (b) { b.addEventListener('click', function () { m.files.splice(+b.getAttribute('data-mg-del'), 1); render(); }); });
    }
    qs(host, '#tx-mg-pick').addEventListener('click', function () { fileIn.click(); });
    qs(host, '#tx-mg-clear').addEventListener('click', function () { m.files = []; render(); outEl.innerHTML = ''; });
    fileIn.addEventListener('change', function () {
      var fs = Array.prototype.slice.call(fileIn.files || []); fileIn.value = '';
      if (!fs.length) return;
      Promise.all(fs.map(function (f) { return F.readFileBytes(f).then(function (buf) { return { name: f.name, bytes: buf, pages: null }; }); })).then(function (items) {
        items.forEach(function (it) { m.files.push(it); });
        render();
        /* 쪽 수는 천천히 세어 표시 */
        items.forEach(function (it) {
          pdfLoadBytes(it.bytes).then(function (pdf) { it.pages = pdf.numPages; render(); }).catch(function () { it.pages = '?'; render(); });
        });
      }).catch(function () { toast('파일을 읽지 못했습니다.', 'warn'); });
    });
    qs(host, '#tx-mg-run').addEventListener('click', async function () {
      if (!m.files.length) return;
      var btn = this; btn.disabled = true;
      try {
        if (m.files.length < 2) toast('한 개 PDF만 있어도 그대로 한 번 더 저장합니다.');
        outEl.innerHTML = '<div class="tx-progress">PDF를 합치는 중…</div>';
        var lib = await pdfLibLoad(m.files[0].bytes);
        var PDFLib = lib.PDFLib, out = await PDFLib.PDFDocument.create(), total = 0;
        for (var i = 0; i < m.files.length; i++) {
          var src;
          try { src = i === 0 ? lib.src : await PDFLib.PDFDocument.load(new Uint8Array(m.files[i].bytes.slice(0)), { ignoreEncryption: true }); }
          catch (e) { throw new Error('「' + m.files[i].name + '」 PDF를 열지 못했습니다(암호가 걸렸거나 손상됨).'); }
          var pages = await out.copyPages(src, src.getPageIndices());
          pages.forEach(function (pg) { out.addPage(pg); }); total += pages.length;
        }
        var bytes = await out.save();
        var name = '합친문서_' + todayDash() + '.pdf';
        downloadBytes(bytes, name, 'application/pdf');
        outEl.innerHTML = '<div class="tx-result">완료: PDF ' + m.files.length + '개 → <b>' + total + '쪽</b> · ' + fmtBytes(bytes.length) + ' · 「' + esc(name) + '」을 내려받았습니다.</div>';
        toast('PDF ' + m.files.length + '개를 합쳤습니다 (' + total + '쪽).');
      } catch (err) { outEl.innerHTML = '<div class="tx-libwarn">' + esc(errText(err)) + '</div>'; toast('PDF를 합치지 못했습니다.', 'warn'); }
      btn.disabled = !m.files.length;
    });
    render();
  }

  /* ═════════════════════════ 페이지 편집 · 나누기 · 회전 · 삭제 ═════════════════════════ */
  var pgThumbCache = {};
  function viewPages(host) {
    host.innerHTML = '<div class="card"><div class="tx-row"><input type="file" id="tx-pg-file" accept=".pdf,application/pdf" class="tx-hidden-file"><button class="btn" id="tx-pg-pick">' + ic('upload', 14) + ' PDF 파일 고르기</button>' +
      '<span class="tx-sub" id="tx-pg-name">' + (P.pages.name ? esc(P.pages.name) + ' · ' + P.pages.total + '쪽' : '고른 PDF 없음') + '</span></div><div id="tx-pg-area"></div></div>';
    var area = qs(host, '#tx-pg-area'), fileIn = qs(host, '#tx-pg-file');
    qs(host, '#tx-pg-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      area.innerHTML = '<div class="tx-progress">PDF를 여는 중…</div>';
      F.readFileBytes(f).then(function (buf) {
        return pdfLoadBytes(buf).then(function (pdf) {
          P.pages = { name: f.name, bytes: buf, doc: pdf, total: pdf.numPages, order: [] };
          for (var i = 0; i < pdf.numPages; i++) P.pages.order.push({ orig: i, rot: 0, sel: true });
          pgThumbCache = {};
          qs(host, '#tx-pg-name').textContent = f.name + ' · ' + pdf.numPages + '쪽';
          renderArea();
        });
      }).catch(function (err) { area.innerHTML = '<div class="tx-libwarn">PDF를 열지 못했습니다. ' + esc(errText(err)) + '</div>'; });
    });
    if (P.pages.doc) renderArea();

    function renderArea() {
      var pg = P.pages;
      if (!pg.doc) { area.innerHTML = ''; return; }
      area.innerHTML = '<div class="tx-row top">' +
          '<button class="btn primary" id="tx-pg-saveall">' + ic('download', 14) + ' 편집 결과 PDF 저장</button>' +
          '<button class="btn" id="tx-pg-savesel">' + ic('download', 14) + ' 고른 쪽만 저장</button>' +
          '<button class="btn" id="tx-pg-split1">1장씩 분리 저장(ZIP)</button>' +
          '<span class="tx-inline"><input type="number" id="tx-pg-n" min="2" max="500" value="2" style="width:54px;height:28px" aria-label="묶을 쪽 수">장씩 <button class="btn sm" id="tx-pg-splitn">N장씩 분리(ZIP)</button></span>' +
          '<button class="btn sm" id="tx-pg-reset">원래 순서·회전으로</button>' +
        '</div>' +
        '<div class="tx-pages-head"><b>페이지</b><span id="tx-pg-count">' + pg.order.length + '쪽 · 체크한 쪽이 「고른 쪽만 저장」과 분리에 쓰입니다</span></div>' +
        '<div class="pg-grid" id="tx-pg-grid"></div><div class="tx-progress" id="tx-pg-prog" hidden></div>';
      drawGrid();
      qs(area, '#tx-pg-saveall').addEventListener('click', function () { exportPages(pg.order.slice(), ''); });
      qs(area, '#tx-pg-savesel').addEventListener('click', function () {
        var sel = pg.order.filter(function (it) { return it.sel; });
        if (!sel.length) { toast('저장할 쪽을 먼저 체크하세요.', 'warn'); return; }
        exportPages(sel, '_고른쪽');
      });
      qs(area, '#tx-pg-split1').addEventListener('click', function () { splitPages(1); });
      qs(area, '#tx-pg-splitn').addEventListener('click', function () { splitPages(Math.max(1, Math.min(500, parseInt(qs(area, '#tx-pg-n').value, 10) || 1))); });
      qs(area, '#tx-pg-reset').addEventListener('click', function () {
        pg.order = []; for (var i = 0; i < pg.total; i++) pg.order.push({ orig: i, rot: 0, sel: true });
        drawGrid(); toast('원래 순서와 회전으로 되돌렸습니다.');
      });
    }

    function drawGrid() {
      var pg = P.pages, grid = qs(area, '#tx-pg-grid'); if (!grid) return;
      var cEl = qs(area, '#tx-pg-count'); if (cEl) cEl.textContent = pg.order.length + ' / ' + pg.total + '쪽 · 체크한 쪽이 「고른 쪽만 저장」과 분리에 쓰입니다';
      grid.innerHTML = pg.order.map(function (it, k) {
        return '<div class="pg-card' + (it.sel ? ' sel' : '') + '" data-k="' + k + '">' +
          '<label class="pg-head"><input type="checkbox" data-pg-sel="' + k + '"' + (it.sel ? ' checked' : '') + ' aria-label="' + (k + 1) + '쪽 고르기"><span>' + (k + 1) + '쪽</span><span class="pg-rot">' + (it.rot ? it.rot + '°' : '') + (it.orig !== k ? ' · 원 ' + (it.orig + 1) + '쪽' : '') + '</span></label>' +
          '<img alt="' + (k + 1) + '쪽 미리보기" data-pg-img="' + k + '" style="max-width:100%;height:auto;border:1px solid var(--line);border-radius:3px;display:block;background:#fff" src="' + (pgThumbCache[it.orig + ':' + it.rot] || '') + '">' +
          '<div class="pg-btns"><button class="pg-btn" data-pg-move="-1" title="앞으로">←</button><button class="pg-btn" data-pg-move="1" title="뒤로">→</button><button class="pg-btn" data-pg-rot="-90" title="왼쪽으로 90° 회전">↺</button><button class="pg-btn" data-pg-rot="90" title="오른쪽으로 90° 회전">↻</button><button class="pg-btn danger" data-pg-del="1" title="이 쪽 빼기">✕</button></div></div>';
      }).join('');
      pg.order.forEach(function (it, k) {
        if (pgThumbCache[it.orig + ':' + it.rot]) return;
        getThumb(it.orig, it.rot).then(function (url) {
          pgThumbCache[it.orig + ':' + it.rot] = url;
          var img = qs(grid, '[data-pg-img="' + k + '"]');
          if (img && P.pages.order[k] && P.pages.order[k].orig === it.orig && P.pages.order[k].rot === it.rot) img.src = url;
        }).catch(function () {});
      });
      qsa(grid, '[data-pg-sel]').forEach(function (c) { c.addEventListener('change', function () { var k = +c.getAttribute('data-pg-sel'); if (pg.order[k]) { pg.order[k].sel = c.checked; c.closest('.pg-card').classList.toggle('sel', c.checked); } }); });
      qsa(grid, '[data-pg-move]').forEach(function (b) { b.addEventListener('click', function () { var k = +b.closest('.pg-card').getAttribute('data-k'); var d = +b.getAttribute('data-pg-move'); var j = k + d; if (j < 0 || j >= pg.order.length) return; var t = pg.order[k]; pg.order[k] = pg.order[j]; pg.order[j] = t; drawGrid(); }); });
      qsa(grid, '[data-pg-rot]').forEach(function (b) { b.addEventListener('click', function () { var k = +b.closest('.pg-card').getAttribute('data-k'); pg.order[k].rot = (pg.order[k].rot + (+b.getAttribute('data-pg-rot')) + 360) % 360; drawGrid(); }); });
      qsa(grid, '[data-pg-del]').forEach(function (b) { b.addEventListener('click', function () { var k = +b.closest('.pg-card').getAttribute('data-k'); pg.order.splice(k, 1); drawGrid(); toast('이 쪽을 편집 결과에서 뺐습니다. 「원래 순서·회전으로」를 누르면 되돌아옵니다.'); }); });
    }

    async function getThumb(orig, rot) {
      var page = await P.pages.doc.getPage(orig + 1);
      var total = (((page.rotate || 0) + rot) % 360 + 360) % 360;
      var vp0 = page.getViewport({ scale: 1, rotation: total });
      var scale = 220 / vp0.width;
      var vp = page.getViewport({ scale: scale, rotation: total });
      var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(vp.width)); cv.height = Math.max(1, Math.round(vp.height));
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      return cv.toDataURL('image/jpeg', 0.78);
    }

    async function buildSubset(PDFLib, srcBytes, items) {
      var src = await PDFLib.PDFDocument.load(new Uint8Array(srcBytes.slice(0)), { ignoreEncryption: true });
      var out = await PDFLib.PDFDocument.create();
      var copied = await out.copyPages(src, items.map(function (it) { return it.orig; }));
      copied.forEach(function (p, k) {
        var cur = p.getRotation().angle || 0;
        p.setRotation(PDFLib.degrees(((cur + (items[k].rot || 0)) % 360 + 360) % 360));
        out.addPage(p);
      });
      return await out.save();
    }

    async function exportPages(items, suffix) {
      if (!items.length) { toast('저장할 쪽이 없습니다.', 'warn'); return; }
      var prog = qs(area, '#tx-pg-prog'); if (prog) { prog.hidden = false; prog.textContent = '편집한 PDF를 저장하는 중…'; }
      try {
        var lib = await pdfLibLoad(P.pages.bytes);
        var bytes = await buildSubset(lib.PDFLib, P.pages.bytes, items);
        var name = baseName(P.pages.name) + (suffix || '_편집') + '_' + todayDash() + '.pdf';
        downloadBytes(bytes, name, 'application/pdf');
        if (prog) prog.textContent = '완료: ' + items.length + '쪽 · ' + fmtBytes(bytes.length) + ' · 「' + name + '」을 내려받았습니다.';
        toast(items.length + '쪽 PDF를 내려받았습니다.');
      } catch (err) { if (prog) prog.textContent = ''; toast('PDF를 저장하지 못했습니다: ' + errText(err), 'warn'); }
    }

    async function splitPages(n) {
      var pg = P.pages;
      var sel = pg.order.filter(function (it) { return it.sel; });
      var items = sel.length ? sel : pg.order.slice();
      if (!items.length) { toast('나눌 쪽이 없습니다.', 'warn'); return; }
      var prog = qs(area, '#tx-pg-prog'); if (prog) { prog.hidden = false; prog.textContent = '쪽을 나눠 ZIP으로 묶는 중…'; }
      try {
        var lib = await pdfLibLoad(pg.bytes), PDFLib = lib.PDFLib;
        var files = [], chunkNo = 0;
        for (var i = 0; i < items.length; i += n) {
          var chunk = items.slice(i, i + n); chunkNo++;
          var bytes = await buildSubset(PDFLib, pg.bytes, chunk);
          var suffix = n === 1 ? ('_' + (i + 1) + '쪽') : ('_' + (i + 1) + '-' + (i + chunk.length) + '쪽');
          files.push({ name: baseName(pg.name) + suffix + '.pdf', data: bytes });
          if (prog) prog.textContent = '쪽을 나눠 ZIP으로 묶는 중… ' + chunkNo + ' / ' + Math.ceil(items.length / n);
        }
        var zip = A().makeZip(files);
        var zname = baseName(pg.name) + '_' + (n === 1 ? '1장씩' : n + '장씩') + '_' + todayDash() + '.zip';
        downloadBytes(zip, zname, 'application/zip');
        if (prog) prog.textContent = '완료: ' + files.length + '개 PDF · ' + fmtBytes(zip.length) + ' · 「' + zname + '」을 내려받았습니다.';
        toast('PDF ' + files.length + '개로 나눠 ZIP을 내려받았습니다.');
      } catch (err) { if (prog) prog.textContent = ''; toast('나누지 못했습니다: ' + errText(err), 'warn'); }
    }
  }

  /* ═════════════════════════ 워터마크 ═════════════════════════ */
  function makeWatermarkOverlay(pw, ph, opts) {
    var S = 2;
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(pw * S)); c.height = Math.max(1, Math.round(ph * S));
    var ctx = c.getContext('2d'); ctx.scale(S, S);
    ctx.font = '700 ' + opts.size + 'px "Pretendard Variable", Pretendard, "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.fillStyle = 'rgba(28,28,28,' + (opts.opacity / 100) + ')';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var txt = opts.text;
    if (opts.mode === 'center') {
      ctx.translate(pw / 2, ph / 2); ctx.rotate(opts.angle * Math.PI / 180);
      ctx.fillText(txt, 0, 0, pw * 0.9);
    } else if (opts.mode === 'bottom') {
      ctx.fillText(txt, pw / 2, ph - Math.max(30, opts.size * 0.8), pw * 0.9);
    } else {
      ctx.translate(pw / 2, ph / 2); ctx.rotate(opts.angle * Math.PI / 180);
      var tw = ctx.measureText(txt).width;
      var stepX = Math.max(tw + 120, pw * 0.55), stepY = Math.max(opts.size * 3.4, 150);
      var R = Math.sqrt(pw * pw + ph * ph) / 2 + stepX;
      var nx = Math.ceil(R / stepX), ny = Math.ceil(R / stepY);
      for (var gy = -ny; gy <= ny; gy++) for (var gx = -nx; gx <= nx; gx++) {
        if (((gx + gy) % 2 + 2) % 2 !== 0 && opts.mode === 'tile') { /* 엇갈린 배열 */ }
        ctx.fillText(txt, gx * stepX + (gy % 2 ? stepX / 2 : 0), gy * stepY);
      }
    }
    return c.toDataURL('image/png');
  }

  function viewWatermark(host) {
    var wm = P.wm;
    var presets = ['사본', '대외비', '열람용', '초안', '개인정보 포함', '무단 복제 금지'];
    host.innerHTML = '<div class="card">' +
      '<div class="tx-row"><input type="file" id="tx-wm-file" accept=".pdf,application/pdf" class="tx-hidden-file"><button class="btn" id="tx-wm-pick">' + ic('upload', 14) + ' PDF 파일 고르기</button><span class="tx-sub" id="tx-wm-name">' + (wm.name ? esc(wm.name) : '고른 PDF 없음') + '</span></div>' +
      '<label class="tx-field">워터마크 글자 <input id="tx-wm-text" class="input" value="' + escAttr(wm.text) + '" maxlength="40" placeholder="예: 사본 · 대외비 · 열람용"></label>' +
      '<div>' + presets.map(function (p) { return '<button type="button" class="tx-wl" data-wm-preset="' + escAttr(p) + '">' + esc(p) + '</button>'; }).join('') + '</div>' +
      '<div class="tx-field-row">' +
        '<label class="tx-field">배치 <select id="tx-wm-mode" class="select"><option value="center"' + (wm.mode === 'center' ? ' selected' : '') + '>가운데 (한 번, 비스듬히)</option><option value="tile"' + (wm.mode === 'tile' ? ' selected' : '') + '>대각선 반복 (여러 번)</option><option value="bottom"' + (wm.mode === 'bottom' ? ' selected' : '') + '>아래 가운데</option></select></label>' +
        '<label class="tx-field">투명도 <span id="tx-wm-opv">' + wm.opacity + '</span>% <input type="range" id="tx-wm-op" min="5" max="70" value="' + wm.opacity + '"></label>' +
        '<label class="tx-field">회전 <span id="tx-wm-angv">' + wm.angle + '</span>° <input type="range" id="tx-wm-ang" min="-90" max="90" value="' + wm.angle + '"></label>' +
        '<label class="tx-field">글자 크기 <span id="tx-wm-szv">' + wm.size + '</span>pt <input type="range" id="tx-wm-sz" min="16" max="140" value="' + wm.size + '"></label>' +
      '</div>' +
      '<div class="tx-row top"><button class="btn primary" id="tx-wm-run"' + (wm.bytes ? '' : ' disabled') + '>' + ic('download', 14) + ' 워터마크 넣고 PDF 저장</button></div>' +
      '<div id="tx-wm-out"></div></div>';
    var $b = function (id) { return qs(host, '#' + id); };
    var fileIn = $b('tx-wm-file'), out = $b('tx-wm-out');
    $b('tx-wm-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      F.readFileBytes(f).then(function (buf) { wm.name = f.name; wm.bytes = buf; $b('tx-wm-name').textContent = f.name; $b('tx-wm-run').disabled = false; out.innerHTML = ''; });
    });
    $b('tx-wm-text').addEventListener('input', function () { wm.text = this.value; });
    qsa(host, '[data-wm-preset]').forEach(function (b) { b.addEventListener('click', function () { wm.text = b.getAttribute('data-wm-preset'); $b('tx-wm-text').value = wm.text; }); });
    $b('tx-wm-mode').addEventListener('change', function () { wm.mode = this.value; });
    $b('tx-wm-op').addEventListener('input', function () { wm.opacity = +this.value; $b('tx-wm-opv').textContent = wm.opacity; });
    $b('tx-wm-ang').addEventListener('input', function () { wm.angle = +this.value; $b('tx-wm-angv').textContent = wm.angle; });
    $b('tx-wm-sz').addEventListener('input', function () { wm.size = +this.value; $b('tx-wm-szv').textContent = wm.size; });
    $b('tx-wm-run').addEventListener('click', async function () {
      if (!wm.bytes) { toast('먼저 PDF 파일을 고르세요.', 'warn'); return; }
      var text = String(wm.text || '').trim();
      if (!text) { toast('워터마크로 넣을 글자를 입력하세요.', 'warn'); return; }
      var btn = this; btn.disabled = true;
      out.innerHTML = '<div class="tx-progress">워터마크를 넣는 중…</div>';
      try {
        var lib = await pdfLibLoad(wm.bytes), PDFLib = lib.PDFLib;
        var outDoc = await PDFLib.PDFDocument.create();
        var pages = await outDoc.copyPages(lib.src, lib.src.getPageIndices());
        var cache = {}, count = 0;
        var opts = { text: text, opacity: wm.opacity, angle: wm.angle, mode: wm.mode, size: wm.size };
        for (var i = 0; i < pages.length; i++) {
          var pg = pages[i];
          var sz = pg.getSize();
          outDoc.addPage(pg);
          var key = Math.round(sz.width) + 'x' + Math.round(sz.height);
          if (!cache[key]) {
            out.innerHTML = '<div class="tx-progress">워터마크를 넣는 중… ' + (i + 1) + ' / ' + pages.length + '쪽</div>';
            var png = await outDoc.embedPng(F.dataUrlToBytes(makeWatermarkOverlay(sz.width, sz.height, opts)));
            cache[key] = png;
          }
          pg.drawImage(cache[key], { x: 0, y: 0, width: sz.width, height: sz.height });
          count++;
        }
        var bytes = await outDoc.save();
        var name = baseName(wm.name) + '_워터마크_' + todayDash() + '.pdf';
        downloadBytes(bytes, name, 'application/pdf');
        out.innerHTML = '<div class="tx-result">완료: ' + count + '쪽 모두에 「' + esc(text) + '」 워터마크 · ' + fmtBytes(bytes.length) + ' · 「' + esc(name) + '」을 내려받았습니다.</div>';
        toast('워터마크를 넣어 저장했습니다 (' + count + '쪽).');
      } catch (err) { out.innerHTML = '<div class="tx-libwarn">' + esc(errText(err)) + '</div>'; toast('워터마크를 넣지 못했습니다.', 'warn'); }
      btn.disabled = false;
    });
  }

  /* ═════════════════════════ 쪽 번호 매기기 ═════════════════════════ */
  function viewPagenum(host) {
    var pn = P.pn;
    host.innerHTML = '<div class="card">' +
      '<div class="tx-row"><input type="file" id="tx-pn-file" accept=".pdf,application/pdf" class="tx-hidden-file"><button class="btn" id="tx-pn-pick">' + ic('upload', 14) + ' PDF 파일 고르기</button><span class="tx-sub" id="tx-pn-name">' + (pn.name ? esc(pn.name) : '고른 PDF 없음') + '</span></div>' +
      '<div class="tx-field-row">' +
        '<label class="tx-field">위치 <select id="tx-pn-pos" class="select"><option value="center"' + (pn.pos === 'center' ? ' selected' : '') + '>아래 가운데</option><option value="right"' + (pn.pos === 'right' ? ' selected' : '') + '>아래 오른쪽</option><option value="left"' + (pn.pos === 'left' ? ' selected' : '') + '>아래 왼쪽</option></select></label>' +
        '<label class="tx-field">형식 <select id="tx-pn-fmt" class="select"><option value="slash"' + (pn.fmt === 'slash' ? ' selected' : '') + '>1 / 5</option><option value="dash"' + (pn.fmt === 'dash' ? ' selected' : '') + '>- 1 -</option><option value="plain"' + (pn.fmt === 'plain' ? ' selected' : '') + '>1</option></select></label>' +
        '<label class="tx-field">시작 번호 <input id="tx-pn-start" class="input" type="number" min="1" max="999" value="' + pn.start + '"></label>' +
        '<label class="tx-field">글자 크기 (pt) <input id="tx-pn-size" class="input" type="number" min="6" max="20" value="' + pn.size + '"></label>' +
      '</div>' +
      '<div class="tx-row top"><button class="btn primary" id="tx-pn-run"' + (pn.bytes ? '' : ' disabled') + '>' + ic('download', 14) + ' 쪽 번호 넣고 PDF 저장</button></div>' +
      '<div id="tx-pn-out"></div></div>';
    var $b = function (id) { return qs(host, '#' + id); };
    var fileIn = $b('tx-pn-file'), out = $b('tx-pn-out');
    $b('tx-pn-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      F.readFileBytes(f).then(function (buf) { pn.name = f.name; pn.bytes = buf; $b('tx-pn-name').textContent = f.name; $b('tx-pn-run').disabled = false; out.innerHTML = ''; });
    });
    $b('tx-pn-pos').addEventListener('change', function () { pn.pos = this.value; });
    $b('tx-pn-fmt').addEventListener('change', function () { pn.fmt = this.value; });
    $b('tx-pn-start').addEventListener('change', function () { pn.start = Math.max(1, parseInt(this.value, 10) || 1); });
    $b('tx-pn-size').addEventListener('change', function () { pn.size = Math.max(6, Math.min(20, parseInt(this.value, 10) || 10)); });
    $b('tx-pn-run').addEventListener('click', async function () {
      if (!pn.bytes) { toast('먼저 PDF 파일을 고르세요.', 'warn'); return; }
      var btn = this; btn.disabled = true;
      out.innerHTML = '<div class="tx-progress">쪽 번호를 넣는 중…</div>';
      try {
        var lib = await pdfLibLoad(pn.bytes), PDFLib = lib.PDFLib;
        var outDoc = await PDFLib.PDFDocument.create();
        var font = await outDoc.embedFont(PDFLib.StandardFonts.Helvetica);
        var pages = await outDoc.copyPages(lib.src, lib.src.getPageIndices());
        var n = pages.length, last = pn.start + n - 1;
        pages.forEach(function (pg, k) {
          outDoc.addPage(pg);
          var num = pn.start + k;
          var text = pn.fmt === 'slash' ? (num + ' / ' + last) : pn.fmt === 'dash' ? ('- ' + num + ' -') : String(num);
          var sz = pg.getSize();
          var w = font.widthOfTextAtSize(text, pn.size);
          var x = pn.pos === 'center' ? (sz.width - w) / 2 : pn.pos === 'right' ? sz.width - 34 - w : 34;
          pg.drawText(text, { x: x, y: 22, size: pn.size, font: font, color: PDFLib.rgb(0.38, 0.38, 0.38) });
        });
        var bytes = await outDoc.save();
        var name = baseName(pn.name) + '_쪽번호_' + todayDash() + '.pdf';
        downloadBytes(bytes, name, 'application/pdf');
        out.innerHTML = '<div class="tx-result">완료: ' + n + '쪽에 쪽 번호를 넣었습니다 (' + (pn.fmt === 'slash' ? '1 / ' + n + ' 형식' : pn.fmt === 'dash' ? '- 1 - 형식' : '숫자만') + ', ' + (pn.pos === 'center' ? '아래 가운데' : pn.pos === 'right' ? '아래 오른쪽' : '아래 왼쪽') + ') · ' + fmtBytes(bytes.length) + ' · 「' + esc(name) + '」을 내려받았습니다.</div>';
        toast('쪽 번호를 넣어 저장했습니다 (' + n + '쪽).');
      } catch (err) { out.innerHTML = '<div class="tx-libwarn">' + esc(errText(err)) + '</div>'; toast('쪽 번호를 넣지 못했습니다.', 'warn'); }
      btn.disabled = false;
    });
  }

  /* ═════════════════════════ 용량 줄이기 ═════════════════════════ */
  function viewCompress(host) {
    var cp = P.comp;
    host.innerHTML = '<div class="card">' +
      '<div class="tx-row"><input type="file" id="tx-cp-file" accept=".pdf,application/pdf" class="tx-hidden-file"><button class="btn" id="tx-cp-pick">' + ic('upload', 14) + ' PDF 파일 고르기</button><span class="tx-sub" id="tx-cp-name">' + (cp.name ? esc(cp.name) + ' · ' + fmtBytes(cp.bytes.byteLength) : '고른 PDF 없음') + '</span></div>' +
      '<div class="tx-field-row">' +
        '<label class="tx-field">해상도 <select id="tx-cp-dpi" class="select"><option value="72"' + (cp.dpi === 72 ? ' selected' : '') + '>낮음 (72dpi · 화면용)</option><option value="110"' + (cp.dpi === 110 ? ' selected' : '') + '>보통 (110dpi · 메일 첨부)</option><option value="150"' + (cp.dpi === 150 ? ' selected' : '') + '>높음 (150dpi · 인쇄)</option></select></label>' +
        '<label class="tx-field">JPEG 품질 <span id="tx-cp-qv">' + cp.q + '</span>% <input type="range" id="tx-cp-q" min="35" max="95" value="' + cp.q + '"></label>' +
      '</div>' +
      '<div class="tx-row top"><button class="btn primary" id="tx-cp-run"' + (cp.bytes ? '' : ' disabled') + '>' + ic('download', 14) + ' 용량 줄여서 저장</button>' +
      '<button class="btn" id="tx-cp-dl"' + (cp.result ? '' : ' disabled') + '>결과 다시 내려받기</button></div>' +
      '<div id="tx-cp-out">' + (cp.info || '') + '</div>' +
      '<p class="tx-note">각 쪽을 JPEG 그림으로 다시 그려 용량을 줄입니다. 글자 복사·검색은 되지 않는 그림 PDF가 됩니다. 스캔 문서·사진 위주 PDF에서 특히 효과가 큽니다.</p></div>';
    var $b = function (id) { return qs(host, '#' + id); };
    var fileIn = $b('tx-cp-file'), out = $b('tx-cp-out');
    $b('tx-cp-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      F.readFileBytes(f).then(function (buf) { cp.name = f.name; cp.bytes = buf; cp.result = null; cp.info = ''; $b('tx-cp-name').textContent = f.name + ' · ' + fmtBytes(buf.byteLength); $b('tx-cp-run').disabled = false; $b('tx-cp-dl').disabled = true; out.innerHTML = ''; });
    });
    $b('tx-cp-dpi').addEventListener('change', function () { cp.dpi = +this.value; });
    $b('tx-cp-q').addEventListener('input', function () { cp.q = +this.value; $b('tx-cp-qv').textContent = cp.q; });
    $b('tx-cp-run').addEventListener('click', async function () {
      if (!cp.bytes) { toast('먼저 PDF 파일을 고르세요.', 'warn'); return; }
      var btn = this; btn.disabled = true;
      var placed = false;
      try {
        var pdf = await pdfLoadBytes(cp.bytes);
        var PDFLib = await T.loadLib('pdflib');
        var outDoc = await PDFLib.PDFDocument.create();
        out.innerHTML = '<div class="tx-progress">용량을 줄이는 중…</div>';
        for (var i = 1; i <= pdf.numPages; i++) {
          out.innerHTML = '<div class="tx-progress">용량을 줄이는 중… ' + i + ' / ' + pdf.numPages + '쪽</div>';
          var page = await pdf.getPage(i);
          var vp1 = page.getViewport({ scale: 1 });
          var vp = page.getViewport({ scale: cp.dpi / 72 });
          var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(vp.width)); cv.height = Math.max(1, Math.round(vp.height));
          var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          var img = await outDoc.embedJpg(F.dataUrlToBytes(cv.toDataURL('image/jpeg', cp.q / 100)));
          var pg = outDoc.addPage([vp1.width, vp1.height]);
          pg.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
          placed = true;
        }
        var bytes = await outDoc.save();
        cp.result = bytes;
        var orig = cp.bytes.byteLength, pct = Math.round(bytes.length / orig * 100);
        var diff = orig - bytes.length;
        cp.info = '<div class="tx-result"><span class="tx-sub" style="font-weight:700;color:var(--muted)">원본 대비 용량</span><span class="tx-big">' + pct + '% <span class="tx-sub">(' + fmtBytes(orig) + ' → ' + fmtBytes(bytes.length) + ')</span></span>' +
          (diff > 0 ? '약 ' + fmtBytes(diff) + ' 줄었습니다 (' + Math.round((1 - bytes.length / orig) * 100) + '% 감소).' : '원본보다 커졌습니다 — 해상도나 품질을 낮추거나 원본을 그대로 쓰세요.') + '</div>';
        var name = baseName(cp.name) + '_줄임_' + todayDash() + '.pdf';
        downloadBytes(bytes, name, 'application/pdf');
        out.innerHTML = cp.info;
        $b('tx-cp-dl').disabled = false;
        toast('용량을 줄인 PDF를 내려받았습니다 (' + pct + '%).');
      } catch (err) { out.innerHTML = '<div class="tx-libwarn">' + esc(errText(err)) + '</div>'; toast('용량을 줄이지 못했습니다.', 'warn'); }
      btn.disabled = !cp.bytes;
    });
    $b('tx-cp-dl').addEventListener('click', function () {
      if (!cp.result) return;
      downloadBytes(cp.result, baseName(cp.name) + '_줄임_' + todayDash() + '.pdf', 'application/pdf');
      toast('결과 PDF를 다시 내려받았습니다.');
    });
  }

  /* ═════════════════════════ 사진 → PDF ═════════════════════════ */
  function viewImg2Pdf(host) {
    var st = P.img2pdf;
    host.innerHTML = '<div class="card">' +
      '<p class="tx-p">JPG·PNG 사진을 고른 순서대로 A4에 맞춰 한 PDF로 묶습니다.</p>' +
      '<div class="tx-row top"><input type="file" id="tx-i2p-file" accept="image/jpeg,image/png,image/webp,image/*" multiple class="tx-hidden-file"><button class="btn" id="tx-i2p-pick">' + ic('upload', 14) + ' 사진 고르기 (여러 장)</button>' +
      '<button class="btn primary" id="tx-i2p-run"' + (st.files.length ? '' : ' disabled') + '>' + ic('download', 14) + ' 사진을 PDF로 저장</button>' +
      '<button class="btn sm" id="tx-i2p-clear"' + (st.files.length ? '' : ' disabled') + '>목록 비우기</button></div>' +
      '<div class="tx-field-row">' +
        '<label class="tx-field">여백 <select id="tx-i2p-margin" class="select"><option value="0"' + (st.margin === 0 ? ' selected' : '') + '>없음 (꽉 차게)</option><option value="10"' + (st.margin === 10 ? ' selected' : '') + '>보통 (10mm)</option><option value="20"' + (st.margin === 20 ? ' selected' : '') + '>넓게 (20mm)</option></select></label>' +
        '<label class="tx-field">용지 방향 <select id="tx-i2p-orient" class="select"><option value="portrait"' + (st.orient === 'portrait' ? ' selected' : '') + '>A4 세로 고정</option><option value="auto"' + (st.orient === 'auto' ? ' selected' : '') + '>가로 사진은 A4 가로로</option></select></label>' +
      '</div>' +
      '<div class="tx-list" id="tx-i2p-list"></div><div id="tx-i2p-out"></div></div>';
    var listEl = qs(host, '#tx-i2p-list'), out = qs(host, '#tx-i2p-out'), fileIn = qs(host, '#tx-i2p-file');
    function render() {
      qs(host, '#tx-i2p-run').disabled = !st.files.length;
      qs(host, '#tx-i2p-clear').disabled = !st.files.length;
      if (!st.files.length) { listEl.innerHTML = '<div class="tx-empty">고른 사진이 없습니다.</div>'; return; }
      listEl.innerHTML = st.files.map(function (f, i) {
        return '<div class="tx-file-row"><img src="' + f.dataUrl + '" alt="" style="width:46px;height:36px;object-fit:cover;border:1px solid var(--line-soft);border-radius:4px;flex:none"><b class="tx-sub" style="width:16px;text-align:right;flex:none">' + (i + 1) + '</b><span class="nm">' + esc(f.name) + '</span><span class="sz">' + f.w + '×' + f.h + 'px</span>' +
          '<button class="pg-btn" data-i2p-up="' + i + '"' + (i === 0 ? ' disabled' : '') + '>↑</button><button class="pg-btn" data-i2p-down="' + i + '"' + (i === st.files.length - 1 ? ' disabled' : '') + '>↓</button><button class="pg-btn danger" data-i2p-del="' + i + '">✕</button></div>';
      }).join('');
      qsa(listEl, '[data-i2p-up]').forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-i2p-up'); if (i > 0) { var t = st.files[i - 1]; st.files[i - 1] = st.files[i]; st.files[i] = t; render(); } }); });
      qsa(listEl, '[data-i2p-down]').forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-i2p-down'); if (i < st.files.length - 1) { var t = st.files[i + 1]; st.files[i + 1] = st.files[i]; st.files[i] = t; render(); } }); });
      qsa(listEl, '[data-i2p-del]').forEach(function (b) { b.addEventListener('click', function () { st.files.splice(+b.getAttribute('data-i2p-del'), 1); render(); }); });
    }
    qs(host, '#tx-i2p-pick').addEventListener('click', function () { fileIn.click(); });
    qs(host, '#tx-i2p-clear').addEventListener('click', function () { st.files = []; render(); out.innerHTML = ''; });
    fileIn.addEventListener('change', function () {
      var fs = Array.prototype.slice.call(fileIn.files || []); fileIn.value = '';
      if (!fs.length) return;
      Promise.all(fs.map(function (file) {
        return F.loadImageFile(file).then(function (img) {
          var max = 2400, sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          var w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
          return { name: file.name, w: w, h: h, dataUrl: cv.toDataURL('image/jpeg', 0.9), bytes: F.dataUrlToBytes(cv.toDataURL('image/jpeg', 0.9)) };
        });
      })).then(function (items) { items.forEach(function (it) { st.files.push(it); }); render(); }).catch(function () { toast('사진을 읽지 못했습니다.', 'warn'); });
    });
    qs(host, '#tx-i2p-margin').addEventListener('change', function () { st.margin = +this.value; });
    qs(host, '#tx-i2p-orient').addEventListener('change', function () { st.orient = this.value; });
    qs(host, '#tx-i2p-run').addEventListener('click', async function () {
      if (!st.files.length) return;
      var btn = this; btn.disabled = true;
      out.innerHTML = '<div class="tx-progress">사진을 PDF로 묶는 중…</div>';
      try {
        var PDFLib = await T.loadLib('pdflib');
        var outDoc = await PDFLib.PDFDocument.create();
        var A4W = 595.28, A4H = 841.89, mar = st.margin * 72 / 25.4;
        for (var i = 0; i < st.files.length; i++) {
          var f = st.files[i];
          var landscape = st.orient === 'auto' && f.w > f.h;
          var pw = landscape ? A4H : A4W, ph = landscape ? A4W : A4H;
          var img = await outDoc.embedJpg(f.bytes);
          var fit = img.scaleToFit(pw - mar * 2, ph - mar * 2);
          var page = outDoc.addPage([pw, ph]);
          page.drawImage(img, { x: (pw - fit.width) / 2, y: (ph - fit.height) / 2, width: fit.width, height: fit.height });
        }
        var bytes = await outDoc.save();
        var name = '사진모음_' + todayDash() + '.pdf';
        downloadBytes(bytes, name, 'application/pdf');
        out.innerHTML = '<div class="tx-result">완료: 사진 ' + st.files.length + '장 → ' + st.files.length + '쪽 · ' + fmtBytes(bytes.length) + ' · 「' + esc(name) + '」을 내려받았습니다.</div>';
        toast('사진 ' + st.files.length + '장을 PDF로 묶었습니다.');
      } catch (err) { out.innerHTML = '<div class="tx-libwarn">' + esc(errText(err)) + '</div>'; toast('PDF를 만들지 못했습니다.', 'warn'); }
      btn.disabled = !st.files.length;
    });
    render();
  }

  /* ═════════════════════════ PDF → 사진 ═════════════════════════ */
  function viewPdf2Img(host) {
    var st = P.pdf2img;
    host.innerHTML = '<div class="card">' +
      '<div class="tx-row"><input type="file" id="tx-p2i-file" accept=".pdf,application/pdf" class="tx-hidden-file"><button class="btn" id="tx-p2i-pick">' + ic('upload', 14) + ' PDF 파일 고르기</button><span class="tx-sub" id="tx-p2i-name">' + (st.name ? esc(st.name) + ' · ' + st.total + '쪽' : '고른 PDF 없음') + '</span></div>' +
      '<div class="tx-field-row"><label class="tx-field">해상도 <select id="tx-p2i-scale" class="select"><option value="1"' + (st.scale === 1 ? ' selected' : '') + '>1배 (72dpi · 작은 미리보기)</option><option value="2"' + (st.scale === 2 ? ' selected' : '') + '>2배 (144dpi · 보통)</option><option value="3"' + (st.scale === 3 ? ' selected' : '') + '>3배 (216dpi · 선명)</option></select></label></div>' +
      '<div class="tx-row top"><button class="btn primary" id="tx-p2i-run"' + (st.doc ? '' : ' disabled') + '>' + ic('printer', 14) + ' 각 쪽을 PNG로 변환</button>' +
      '<button class="btn" id="tx-p2i-zip"' + (st.pages.length ? '' : ' disabled') + '>' + ic('download', 14) + ' 전부 ZIP으로 저장</button></div>' +
      '<div id="tx-p2i-out"></div><div class="tx-progress" id="tx-p2i-prog" hidden></div><div class="pg-grid" id="tx-p2i-grid" style="margin-top:12px"></div></div>';
    var $b = function (id) { return qs(host, '#' + id); };
    var fileIn = $b('tx-p2i-file'), out = $b('tx-p2i-out'), grid = $b('tx-p2i-grid');
    $b('tx-p2i-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      out.innerHTML = '<div class="tx-progress">PDF를 여는 중…</div>';
      F.readFileBytes(f).then(function (buf) { return pdfLoadBytes(buf).then(function (pdf) { st.name = f.name; st.bytes = buf; st.doc = pdf; st.total = pdf.numPages; st.pages = []; $b('tx-p2i-name').textContent = f.name + ' · ' + pdf.numPages + '쪽'; $b('tx-p2i-run').disabled = false; render(); out.innerHTML = ''; }); })
        .catch(function (err) { out.innerHTML = '<div class="tx-libwarn">' + esc(errText(err)) + '</div>'; });
    });
    $b('tx-p2i-scale').addEventListener('change', function () { st.scale = +this.value; });
    function render() {
      $b('tx-p2i-zip').disabled = !st.pages.length;
      grid.innerHTML = st.pages.map(function (p, i) {
        return '<div class="pg-card"><div class="pg-head"><span>' + p.no + '쪽</span><span class="pg-rot">PNG</span></div><img src="' + p.url + '" alt="' + p.no + '쪽" style="max-width:100%;height:auto;border:1px solid var(--line)"><button class="btn sm" data-p2i-dl="' + i + '">' + ic('download', 13) + ' PNG 저장</button></div>';
      }).join('');
      qsa(grid, '[data-p2i-dl]').forEach(function (b) { b.addEventListener('click', function () { var p = st.pages[+b.getAttribute('data-p2i-dl')]; if (p) { A().downloadBlob(p.blob, baseName(st.name) + '_' + p.no + '쪽.png'); toast(p.no + '쪽 PNG를 내려받았습니다.'); } }); });
    }
    $b('tx-p2i-run').addEventListener('click', async function () {
      if (!st.doc) return;
      var btn = this; btn.disabled = true;
      var prog = $b('tx-p2i-prog'); prog.hidden = false;
      try {
        st.pages.forEach(function (p) { try { URL.revokeObjectURL(p.url); } catch (e) {} });
        st.pages = [];
        var S = st.scale;
        for (var i = 1; i <= st.total; i++) {
          prog.textContent = 'PNG로 바꾸는 중… ' + i + ' / ' + st.total + '쪽';
          var page = await st.doc.getPage(i);
          var vp = page.getViewport({ scale: S });
          var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(vp.width)); cv.height = Math.max(1, Math.round(vp.height));
          var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          var blob = await F.canvasToBlob(cv, 'image/png');
          st.pages.push({ no: i, blob: blob, url: URL.createObjectURL(blob), w: cv.width, h: cv.height });
          render();
        }
        prog.textContent = '완료: PNG ' + st.pages.length + '장 · ' + st.pages[0].w + '×' + st.pages[0].h + 'px (' + S + '배)';
        toast('PNG ' + st.pages.length + '장으로 바꿨습니다.');
      } catch (err) { prog.textContent = ''; toast('PNG로 바꾸지 못했습니다: ' + errText(err), 'warn'); }
      btn.disabled = false;
    });
    $b('tx-p2i-zip').addEventListener('click', async function () {
      if (!st.pages.length) return;
      var prog = $b('tx-p2i-prog'); prog.hidden = false; prog.textContent = 'ZIP으로 묶는 중…';
      try {
        var files = [];
        for (var i = 0; i < st.pages.length; i++) {
          var ab = await st.pages[i].blob.arrayBuffer();
          files.push({ name: baseName(st.name) + '_' + ('0' + st.pages[i].no).slice(-2) + '쪽.png', data: new Uint8Array(ab) });
        }
        var zip = A().makeZip(files);
        var zname = baseName(st.name) + '_PNG_' + todayDash() + '.zip';
        downloadBytes(zip, zname, 'application/zip');
        prog.textContent = '완료: PNG ' + files.length + '장을 ZIP으로 묶었습니다 (' + fmtBytes(zip.length) + ').';
        toast('ZIP을 내려받았습니다.');
      } catch (err) { prog.textContent = ''; toast('ZIP을 만들지 못했습니다.', 'warn'); }
    });
    render();
  }

  /* ═════════════════════════ 도장 · 서명 찍기 (PDF) ═════════════════════════ */
  /* v3.3: 크기를 쪽 가로 %가 아닌 실제 mm로 찍는다. 1mm = 72/25.4 pt (2.83465pt) */
  var PT_PER_MM = 72 / 25.4;
  var STAMP_MIN_MM = 8, STAMP_MAX_MM = 60, STAMP_DEF_MM = 16;
  function stampClampMm(v) { v = +v; if (!isFinite(v)) return STAMP_DEF_MM; return Math.max(STAMP_MIN_MM, Math.min(STAMP_MAX_MM, Math.round(v))); }
  function stampMmText(mm) { return String(Math.round(mm * 10) / 10); }
  function stampDimsText(mm, imgW, imgH) {
    var h = mm * ((imgH || 1) / (imgW || 1));
    return '가로 ' + stampMmText(mm) + 'mm × 세로 ' + stampMmText(h) + 'mm';
  }
  function viewStampPdf(host) {
    var st = P.stamp;
    var stamps = T.getStamps ? T.getStamps() : [];
    st.sizeMm = stampClampMm(st.sizeMm);
    host.innerHTML = '<div class="card">' +
      '<div class="tx-row"><input type="file" id="tx-ps-file" accept=".pdf,application/pdf" class="tx-hidden-file"><button class="btn" id="tx-ps-pick">' + ic('upload', 14) + ' PDF 파일 고르기</button><span class="tx-sub" id="tx-ps-name">' + (st.name ? esc(st.name) + ' · ' + st.total + '쪽' : '고른 PDF 없음') + '</span></div>' +
      '<div class="tx-h" style="margin-top:14px">찍을 도장·서명 고르기</div>' +
      (stamps.length ? '<div class="tx-imgpick" id="tx-ps-pickimg">' + stamps.map(function (it) { return '<button type="button" data-ps-img="' + escAttr(it.id) + '" class="' + (st.imgId === it.id ? 'on' : '') + '"><img src="' + it.dataUrl + '" alt=""><span>' + esc(it.name) + '</span></button>'; }).join('') + '</div>'
        : '<p class="tx-p">저장해 둔 도장·서명이 없습니다. 실무 도구함 → <b>내 도장·서명</b>에서 먼저 만들거나, 아래 「이미지 파일 고르기」로 PNG·JPG를 올릴 수 있습니다. <button class="btn sm" data-action="open-tool" data-id="stamp">' + ic('edit', 13) + ' 내 도장·서명 만들기</button></p>') +
      '<div class="tx-row top"><input type="file" id="tx-ps-imgfile" accept="image/png,image/jpeg" class="tx-hidden-file"><button class="btn sm" id="tx-ps-imgpick">' + ic('upload', 13) + ' 이미지 파일 고르기 (PNG·JPG)</button><span class="tx-sub" id="tx-ps-imgname">' + (st.img ? '고른 도장: ' + esc(st.imgName || '이미지') : '고른 도장 없음') + '</span></div>' +
      '<div class="tx-h" style="margin-top:14px">이름으로 도장 바로 만들기 <span class="tx-tag">원형 · 타원 · 사각</span></div>' +
      '<div class="tx-field-row">' +
        '<label class="tx-field" style="flex:2 1 170px">이름 또는 상호 (최대 12자)<input id="tx-ps-nst-text" class="input" type="text" maxlength="12" placeholder="예: 권혁철, 행복행정사" autocomplete="off" spellcheck="false"></label>' +
        '<label class="tx-field" style="flex:1 1 110px">모양<select id="tx-ps-nst-shape" class="select"><option value="circle">원형 인감</option><option value="ellipse">타원형 막도장</option><option value="rect">사각형 직인</option></select></label>' +
        '<label class="tx-field" style="flex:1 1 110px">색상<select id="tx-ps-nst-color" class="select"><option value="#C81E1E">주홍 인주</option><option value="#991B1B">진빨강</option><option value="#1D4ED8">파랑</option></select></label>' +
      '</div>' +
      '<div class="tx-row top">' +
        '<label class="tx-inline"><input type="checkbox" id="tx-ps-nst-in" checked> 끝에 인(印) 붙이기</label>' +
        '<label class="tx-inline"><input type="checkbox" id="tx-ps-nst-vintage" checked> 빈티지 인주 질감</label>' +
        '<button class="btn primary sm" id="tx-ps-nst-make">' + ic('edit', 13) + ' 이름 도장 만들어 찍기</button>' +
        '<span class="tx-sub" id="tx-ps-nst-state">이름을 넣고 누르면 바로 찍을 도장으로 선택됩니다.</span>' +
      '</div>' +
      '<div class="tx-h" style="margin-top:14px">찍는 크기 <span class="tx-tag">8~60mm · 1mm = 2.83465pt</span></div>' +
      '<label class="tx-field"><span>찍는 도장 가로 <b id="tx-ps-szv">' + st.sizeMm + '</b>mm <span class="tx-sub" id="tx-ps-szdim">' + (st.img ? '실제 크기 ' + stampDimsText(st.sizeMm, st.imgW, st.imgH) : '도장을 고르면 실제 가로×세로 mm가 표시됩니다') + '</span></span><input type="range" id="tx-ps-size" min="' + STAMP_MIN_MM + '" max="' + STAMP_MAX_MM + '" step="1" value="' + st.sizeMm + '"></label>' +
      '<div class="tx-row top"><span class="tx-sub" id="tx-ps-selstate"></span></div>' +
      '<div class="tx-row top"><button class="btn primary" id="tx-ps-save"' + ((st.doc && st.placed.length) ? '' : ' disabled') + '>' + ic('download', 14) + ' 새 PDF로 저장</button>' +
      '<button class="btn sm" id="tx-ps-undo"' + (st.placed.length ? '' : ' disabled') + '>마지막 찍기 취소</button><button class="btn sm" id="tx-ps-delsel" disabled>선택한 도장 지우기</button><button class="btn sm" id="tx-ps-clear"' + (st.placed.length ? '' : ' disabled') + '>전체 지우기</button>' +
      '<span class="tx-sub" id="tx-ps-count">찍은 도장 ' + st.placed.length + '곳</span></div>' +
      '<p class="tx-note">아래 미리보기를 누르면 그 자리에 도장이 찍힙니다(쪽마다 여러 곳 가능). 찍은 도장을 누르면 선택되고 <b>끌어서 (인) 자리로 옮길 수</b> 있으며, 선택한 도장은 위 <b>크기 슬라이더(8~60mm)</b>로 그 자리에서 바로 줄이거나 늘릴 수 있습니다. 「새 PDF로 저장」을 누르면 화면에서 본 그 크기(mm)와 위치 그대로 새 PDF에 얹힙니다.</p>' +
      '<div id="tx-ps-area"></div></div>';
    var $b = function (id) { return qs(host, '#' + id); };
    var area = $b('tx-ps-area'), fileIn = $b('tx-ps-file'), imgFileIn = $b('tx-ps-imgfile');
    function selItem() {
      if (st.sel == null || st.sel < 0) return null;
      var p = st.placed[st.sel];
      return (p && p.page === st.pageNo) ? p : null;
    }
    function updateSelUI() {
      var sv = $b('tx-ps-szv'); if (sv) sv.textContent = stampClampMm(st.sizeMm);
      var dim = $b('tx-ps-szdim');
      if (dim) dim.textContent = st.img ? ('실제 크기 ' + stampDimsText(st.sizeMm, st.imgW, st.imgH)) : '도장을 고르면 실제 가로×세로 mm가 표시됩니다';
      var p = selItem();
      var ss = $b('tx-ps-selstate');
      if (ss) ss.textContent = p
        ? '선택한 도장 ' + (st.sel + 1) + '번째 · ' + stampDimsText(p.mm, p.imgW, p.imgH) + ' — 끌어서 옮기거나 슬라이더로 크기를 바꾸세요'
        : '선택한 도장 없음 — 미리보기를 누르면 가로 ' + stampClampMm(st.sizeMm) + 'mm로 찍힙니다';
      var del = $b('tx-ps-delsel'); if (del) del.disabled = !p;
    }
    function updateBtns() {
      if (st.sel != null && st.sel >= st.placed.length) st.sel = -1;
      $b('tx-ps-save').disabled = !(st.doc && st.placed.length);
      $b('tx-ps-undo').disabled = !st.placed.length;
      $b('tx-ps-clear').disabled = !st.placed.length;
      var c = $b('tx-ps-count'); if (c) c.textContent = '찍은 도장 ' + st.placed.length + '곳';
      updateSelUI();
    }
    function clampCenter(nx, ny, p) {
      var pw = st.pageWpt || 595.28, ph = st.pageHpt || 841.89;
      var wf = (p.mm * PT_PER_MM) / pw, hf = (p.mm * PT_PER_MM * ((p.imgH || 1) / (p.imgW || 1))) / ph;
      function ax(v, f) { return f >= 1 ? 0.5 : Math.min(1 - f / 2, Math.max(f / 2, v)); }
      return { nx: ax(nx, wf), ny: ax(ny, hf) };
    }
    function drawOverlays() {
      var stage = qs(host, '#tx-ps-stage'); if (!stage) return;
      qsa(stage, '.tx-placed').forEach(function (x) { x.parentNode.removeChild(x); });
      var pw = st.pageWpt || 595.28;
      st.placed.forEach(function (p, idx) {
        if (p.page !== st.pageNo) return;
        var img = document.createElement('img');
        img.className = 'tx-placed' + (idx === st.sel ? ' sel' : '');
        img.src = p.img; img.alt = ''; img.draggable = false; img.setAttribute('data-idx', idx);
        img.style.left = (p.nx * 100) + '%'; img.style.top = (p.ny * 100) + '%';
        img.style.width = ((p.mm * PT_PER_MM) / pw * 100) + '%';
        stage.appendChild(img);
      });
    }
    function select(idx) {
      st.sel = idx;
      var p = st.placed[idx];
      if (p) { st.sizeMm = stampClampMm(p.mm); $b('tx-ps-size').value = st.sizeMm; }
      drawOverlays(); updateBtns();
    }
    function placeAt(nx, ny) {
      var p = { page: st.pageNo, nx: 0.5, ny: 0.5, mm: stampClampMm(st.sizeMm), imgId: st.imgId, img: st.img, imgW: st.imgW, imgH: st.imgH };
      var c = clampCenter(nx, ny, p);
      p.nx = c.nx; p.ny = c.ny;
      st.placed.push(p);
      st.sel = st.placed.length - 1;
      drawOverlays(); updateBtns();
    }
    $b('tx-ps-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      area.innerHTML = '<div class="tx-progress">PDF를 여는 중…</div>';
      F.readFileBytes(f).then(function (buf) {
        return pdfLoadBytes(buf).then(function (pdf) {
          st.name = f.name; st.bytes = buf; st.doc = pdf; st.total = pdf.numPages; st.pageNo = 1; st.placed = []; st.sel = -1; st.pageWpt = 0; st.pageHpt = 0;
          $b('tx-ps-name').textContent = f.name + ' · ' + pdf.numPages + '쪽';
          renderStage();
          updateBtns();
        });
      }).catch(function (err) { area.innerHTML = '<div class="tx-libwarn">' + esc(errText(err)) + '</div>'; });
    });
    qsa(host, '#tx-ps-pickimg button').forEach(function (b) {
      b.addEventListener('click', function () {
        var it = stamps.filter(function (x) { return x.id === b.getAttribute('data-ps-img'); })[0]; if (!it) return;
        selectImage(it.dataUrl, it.id, it.name);
        qsa(host, '#tx-ps-pickimg button').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    $b('tx-ps-imgpick').addEventListener('click', function () { imgFileIn.click(); });
    imgFileIn.addEventListener('change', function () {
      var f = imgFileIn.files && imgFileIn.files[0]; if (!f) return;
      F.readFileDataUrl(f).then(function (url) { selectImage(url, 'up' + Date.now(), f.name); qsa(host, '#tx-ps-pickimg button').forEach(function (x) { x.classList.remove('on'); }); });
    });
    $b('tx-ps-nst-make').addEventListener('click', function () {
      var nm = String($b('tx-ps-nst-text').value || '').trim();
      if (!nm) { toast('도장에 넣을 이름을 입력하세요.', 'warn'); return; }
      var o = { text: nm, shape: $b('tx-ps-nst-shape').value, color: $b('tx-ps-nst-color').value, autoIn: $b('tx-ps-nst-in').checked, vintage: $b('tx-ps-nst-vintage').checked };
      var url = T.nameStamp.dataUrl(o);
      var label = T.nameStamp.label(o);
      selectImage(url, 'name' + Date.now(), label + ' 도장');
      qsa(host, '#tx-ps-pickimg button').forEach(function (x) { x.classList.remove('on'); });
      $b('tx-ps-nst-state').textContent = '방금 만든 이름 도장 「' + label + '」을 찍을 도장으로 골랐습니다.';
    });
    function selectImage(dataUrl, id, name) {
      F.loadImage(dataUrl).then(function (img) {
        st.img = dataUrl; st.imgId = id; st.imgName = name; st.imgW = img.naturalWidth; st.imgH = img.naturalHeight;
        $b('tx-ps-imgname').textContent = '고른 도장: ' + name;
        drawOverlays(); updateSelUI();
      }).catch(function () { toast('도장 이미지를 열지 못했습니다.', 'warn'); });
    }
    $b('tx-ps-size').addEventListener('input', function () {
      var v = stampClampMm(+this.value);
      st.sizeMm = v;
      var p = selItem();
      if (p) p.mm = v; /* 선택한 도장은 그 자리에서 바로 크기가 바뀐다 */
      drawOverlays(); updateSelUI();
    });
    $b('tx-ps-undo').addEventListener('click', function () {
      st.placed.pop();
      if (st.sel >= st.placed.length) st.sel = -1;
      drawOverlays(); updateBtns();
    });
    $b('tx-ps-delsel').addEventListener('click', function () {
      if (st.sel < 0 || !st.placed[st.sel]) return;
      st.placed.splice(st.sel, 1); st.sel = -1;
      drawOverlays(); updateBtns();
    });
    $b('tx-ps-clear').addEventListener('click', function () { st.placed = []; st.sel = -1; drawOverlays(); updateBtns(); });
    $b('tx-ps-save').addEventListener('click', async function () {
      if (!st.bytes || !st.placed.length) return;
      var btn = this; btn.disabled = true;
      area.insertAdjacentHTML('beforeend', '<div class="tx-progress" id="tx-ps-prog">새 PDF를 만드는 중…</div>');
      try {
        var lib = await pdfLibLoad(st.bytes), PDFLib = lib.PDFLib;
        var outDoc = await PDFLib.PDFDocument.create();
        var pages = await outDoc.copyPages(lib.src, lib.src.getPageIndices());
        pages.forEach(function (pg) { outDoc.addPage(pg); });
        var imgCache = {};
        for (var i = 0; i < st.placed.length; i++) {
          var pl = st.placed[i];
          if (!imgCache[pl.imgId]) {
            var bytes = F.dataUrlToBytes(pl.img);
            imgCache[pl.imgId] = /^data:image\/jpe?g/i.test(pl.img) ? await outDoc.embedJpg(bytes) : await outDoc.embedPng(bytes);
          }
          var pg = outDoc.getPage(pl.page - 1); if (!pg) continue;
          var sz = pg.getSize();
          /* 화면 미리보기와 같은 mm·pt: 가로 = mm × 72/25.4 pt, 세로 = 가로 × 이미지 세로/가로 비율 */
          var w = pl.mm * PT_PER_MM, h = w * (pl.imgH / pl.imgW || 1);
          var x = pl.nx * sz.width - w / 2, y = sz.height - pl.ny * sz.height - h / 2;
          x = Math.max(0, Math.min(sz.width - w, x)); y = Math.max(0, Math.min(sz.height - h, y));
          pg.drawImage(imgCache[pl.imgId], { x: x, y: y, width: w, height: h });
        }
        var outBytes = await outDoc.save();
        var name = baseName(st.name) + '_도장_' + todayDash() + '.pdf';
        downloadBytes(outBytes, name, 'application/pdf');
        var prog = qs(document, '#tx-ps-prog'); if (prog) prog.textContent = '완료: 도장 ' + st.placed.length + '곳 · ' + st.total + '쪽 · ' + fmtBytes(outBytes.length) + ' · 「' + name + '」을 내려받았습니다.';
        toast('도장을 찍은 새 PDF를 내려받았습니다 (' + st.placed.length + '곳).');
      } catch (err) { var prog2 = qs(document, '#tx-ps-prog'); if (prog2) prog2.textContent = ''; toast('도장을 찍지 못했습니다: ' + errText(err), 'warn'); }
      btn.disabled = false;
    });

    function renderStage() {
      if (!st.doc) { area.innerHTML = ''; return; }
      area.innerHTML = '<div class="tx-row" style="justify-content:space-between;margin-top:8px"><div class="tx-row"><button class="btn sm" id="tx-ps-prev"' + (st.pageNo <= 1 ? ' disabled' : '') + '>‹ 이전 쪽</button><span class="tx-sub" id="tx-ps-pn">' + st.pageNo + ' / ' + st.total + '쪽</span><button class="btn sm" id="tx-ps-next"' + (st.pageNo >= st.total ? ' disabled' : '') + '>다음 쪽 ›</button></div><span class="tx-sub">눌러서 찍기 · 찍은 도장은 끌어서 이동</span></div>' +
        '<div style="overflow-x:auto;margin-top:6px"><div class="tx-stage" id="tx-ps-stage" style="cursor:copy"><canvas id="tx-ps-canvas"></canvas></div></div>';
      var stage = qs(area, '#tx-ps-stage'), canvas = qs(area, '#tx-ps-canvas');
      qs(area, '#tx-ps-prev').addEventListener('click', function () { if (st.pageNo > 1) { st.pageNo--; st.sel = -1; renderStage(); updateBtns(); } });
      qs(area, '#tx-ps-next').addEventListener('click', function () { if (st.pageNo < st.total) { st.pageNo++; st.sel = -1; renderStage(); updateBtns(); } });
      var myPage = st.pageNo;
      var cssW = Math.max(240, Math.min(680, (area.clientWidth || 660) - 2));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      st.cssW = cssW;
      st.doc.getPage(myPage).then(function (page) {
        if (st.pageNo !== myPage) return;
        var vp1 = page.getViewport({ scale: 1 });
        st.pageWpt = vp1.width; st.pageHpt = vp1.height;
        var cssH = Math.round(cssW * vp1.height / vp1.width);
        var vp = page.getViewport({ scale: (cssW * dpr) / vp1.width });
        canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
        canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
        stage.style.width = cssW + 'px'; stage.style.height = cssH + 'px';
        return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      }).then(function () { drawOverlays(); updateSelUI(); });

      var drag = null;
      stage.addEventListener('pointerdown', function (e) {
        if (e.button != null && e.button !== 0) return;
        var r = stage.getBoundingClientRect();
        var over = e.target && e.target.closest ? e.target.closest('.tx-placed') : null;
        if (over && stage.contains(over)) {
          e.preventDefault();
          var idx = +over.getAttribute('data-idx');
          if (!st.placed[idx]) return;
          select(idx);
          drag = { idx: idx, sx: e.clientX, sy: e.clientY, nx: st.placed[idx].nx, ny: st.placed[idx].ny, r: r };
          try { stage.setPointerCapture(e.pointerId); } catch (err) {}
          return;
        }
        if (!st.img) { toast('먼저 찍을 도장·서명을 고르세요.', 'warn'); return; }
        e.preventDefault();
        placeAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      });
      stage.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var p = st.placed[drag.idx]; if (!p) return;
        e.preventDefault();
        var nx = drag.nx + (e.clientX - drag.sx) / drag.r.width, ny = drag.ny + (e.clientY - drag.sy) / drag.r.height;
        var c = clampCenter(nx, ny, p);
        p.nx = c.nx; p.ny = c.ny;
        var el = qs(stage, '.tx-placed[data-idx="' + drag.idx + '"]');
        if (el) { el.style.left = (p.nx * 100) + '%'; el.style.top = (p.ny * 100) + '%'; }
        updateSelUI();
      });
      function endDrag(e) { if (!drag) return; drag = null; try { stage.releasePointerCapture(e.pointerId); } catch (err) {} }
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
    }
    if (st.doc) { renderStage(); updateBtns(); }
  }
})();
