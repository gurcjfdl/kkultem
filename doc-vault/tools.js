/* 행복행정사 문서고 · tools.js — v3 실무 도구함 (공통 뼈대 · 도장/서명 · 거래처 · 날짜 계산기)
 * 모든 파일 처리는 이 브라우저 안에서만 합니다. 서버로 보내는 코드가 없습니다.
 * tools-files.js(파일 열기·표→엑셀·개인정보 가리기·신분증), tools-pdf.js(PDF 편집실)가 이 파일의 DOCV_TOOLS에 도구를 더합니다.
 */
(function () {
  'use strict';
  var T = window.DOCV_TOOLS = window.DOCV_TOOLS || {};
  var REG = T._reg = T._reg || { tools: {}, order: [] };
  T.registerTool = function (def) {
    if (!REG.tools[def.id]) REG.order.push(def.id);
    REG.tools[def.id] = def;
  };
  T.toolCount = function () { return REG.order.length; };
  T.orderedIds = function () { return REG.order.slice().sort(function (a, b) { return (REG.tools[a].ord || 99) - (REG.tools[b].ord || 99); }); };
  T.toolTitle = function (id) { return (id && REG.tools[id]) ? REG.tools[id].name : ''; };
  T.toolIds = function () { return T.orderedIds(); };

  function A() { return window.DOCV_API; }
  function esc(s) { return A().esc(s); }
  function escAttr(s) { return A().escAttr(s); }
  function ic(n, s) { return A().ic(n, s || 15); }
  function toast(m, k) { A().toast(m, k); }
  function $(id) { return document.getElementById(id); }
  function qs(root, sel) { return root.querySelector(sel); }
  function qsa(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtBytes(n) { return A().fmtBytes(n); }
  function todayDash() { return A().fmtDash(Date.now()); }
  function uid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function trim(s) { return String(s == null ? '' : s).trim(); }
  T._u = { esc: esc, escAttr: escAttr, ic: ic, toast: toast, qs: qs, qsa: qsa, pad2: pad2, fmtBytes: fmtBytes, todayDash: todayDash, uid: uid };

  /* ───────────────────────── 라이브러리(CDN) 불러오기 ───────────────────────── */
  var LIBS = T.LIBS = {
    pdflib: { url: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', global: 'PDFLib', label: 'PDF 편집 라이브러리(pdf-lib)' },
    pdfjs: { url: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', global: 'pdfjsLib', label: 'PDF 보기 라이브러리(pdf.js)', worker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js' },
    xlsx: { url: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', global: 'XLSX', label: '엑셀 라이브러리(SheetJS)' },
    jszip: { url: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', global: 'JSZip', label: '압축(ZIP) 라이브러리(JSZip)' }
  };
  var libPromises = {};
  function loadLib(name) {
    var def = LIBS[name];
    if (window[def.global]) {
      if (def.worker && window[def.global].GlobalWorkerOptions) window[def.global].GlobalWorkerOptions.workerSrc = def.worker;
      return Promise.resolve(window[def.global]);
    }
    if (libPromises[name]) return libPromises[name];
    libPromises[name] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = def.url; s.async = true;
      s.onload = function () {
        if (window[def.global]) {
          if (def.worker && window[def.global].GlobalWorkerOptions) window[def.global].GlobalWorkerOptions.workerSrc = def.worker;
          resolve(window[def.global]);
        } else { libPromises[name] = null; reject(new Error(def.label + '를 불러오지 못했습니다.')); }
      };
      s.onerror = function () { libPromises[name] = null; reject(new Error(def.label + '를 불러오지 못했습니다.')); };
      document.head.appendChild(s);
    });
    return libPromises[name];
  }
  T.loadLib = loadLib;
  function libMsg(name, err) {
    var def = LIBS[name] || { label: '라이브러리' };
    return '<div class="tx-libwarn">' + esc(def.label) + '를 인터넷(CDN)에서 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요. (파일은 이 브라우저 밖으로 나가지 않았습니다.)' +
      (err && err.message ? '<span style="display:block;font-size:11px;opacity:.75;margin-top:2px">' + esc(err.message) + '</span>' : '') + '</div>';
  }
  T.libMsg = libMsg;
  function warnLib(host, name, err) {
    if (host) host.innerHTML = libMsg(name, err);
    toast((LIBS[name] ? LIBS[name].label : '라이브러리') + '를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', 'warn');
  }
  T.warnLib = warnLib;

  /* ───────────────────────── 파일·캔버스 도우미 ───────────────────────── */
  function readFileBytes(file) {
    if (file.arrayBuffer) return file.arrayBuffer();
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej(fr.error || new Error('파일을 읽지 못했습니다.')); }; fr.readAsArrayBuffer(file); });
  }
  function decodeTextAuto(buf) {
    var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (e) { try { return new TextDecoder('euc-kr').decode(bytes); } catch (e2) { return new TextDecoder('utf-8').decode(bytes); } }
  }
  function dataUrlToBytes(dataUrl) {
    var b64 = String(dataUrl).split(',')[1] || '';
    var bin = atob(b64), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }
  function canvasToBlob(canvas, type, q) {
    return new Promise(function (res) { if (canvas.toBlob) canvas.toBlob(function (b) { res(b); }, type || 'image/png', q); else res(null); });
  }
  function dataUrlToBlob(dataUrl) { var parts = String(dataUrl).split(','); var mime = (/^data:([^;]+)/.exec(parts[0]) || [])[1] || 'application/octet-stream'; return new Blob([dataUrlToBytes(dataUrl)], { type: mime }); }
  function loadImage(src) { return new Promise(function (res, rej) { var img = new Image(); img.onload = function () { res(img); }; img.onerror = function () { rej(new Error('이미지를 열지 못했습니다.')); }; img.src = src; }); }
  function loadImageFile(file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { loadImage(r.result).then(res, rej); }; r.onerror = function () { rej(new Error('파일을 읽지 못했습니다.')); }; r.readAsDataURL(file); }); }
  function extOf(name) { var m = /\.([a-z0-9]+)$/i.exec(String(name || '')); return m ? m[1].toLowerCase() : ''; }
  function baseName(name) { return String(name || '').replace(/\.[^.]+$/, ''); }
  function readFileDataUrl(file) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result || '')); }; fr.onerror = function () { rej(fr.error); }; fr.readAsDataURL(file); }); }
  T.files = { readFileBytes: readFileBytes, decodeTextAuto: decodeTextAuto, dataUrlToBytes: dataUrlToBytes, canvasToBlob: canvasToBlob, dataUrlToBlob: dataUrlToBlob, loadImage: loadImage, loadImageFile: loadImageFile, extOf: extOf, baseName: baseName, readFileDataUrl: readFileDataUrl };
  T._esc = esc; T._escAttr = escAttr; T._ic = ic; T._toast = toast; T._qs = qs; T._qsa = qsa; T._pad2 = pad2; T._fmtBytes = fmtBytes; T._todayDash = todayDash; T._uid = uid; T._trim = trim;

  /* ───────────────────────── 저장소: 도장·서명 / 거래처 ───────────────────────── */
  var STAMP_KEY = 'haengbok-doc-vault-stamps-v1';
  var CLIENT_KEY = 'haengbok-doc-vault-clients-v1';
  function readLS(key) { try { var raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  function writeLS(key, obj) { try { window.localStorage.setItem(key, JSON.stringify(obj)); return true; } catch (e) { return false; } }
  function loadStamps() { var s = readLS(STAMP_KEY); return (s && Array.isArray(s.items)) ? s.items.filter(function (x) { return x && x.dataUrl && x.id; }) : []; }
  function saveStamps(items) { if (!writeLS(STAMP_KEY, { version: 1, items: items })) { toast('브라우저 저장 공간이 부족해 저장하지 못했습니다. PNG로 내려받아 두세요.', 'warn'); return false; } return true; }
  function loadClients() { var s = readLS(CLIENT_KEY); return (s && Array.isArray(s.clients)) ? s.clients.filter(function (x) { return x && x.name; }) : []; }
  function saveClients(list) { if (!writeLS(CLIENT_KEY, { version: 1, clients: list })) { toast('브라우저 저장 공간이 부족해 거래처를 저장하지 못했습니다.', 'warn'); return false; } return true; }
  T.getStamps = loadStamps; T.getClients = loadClients;

  T.backupExtra = function () { return { stamps: loadStamps(), clients: loadClients() }; };
  T.backupSummaryText = function () { return '거래처 ' + loadClients().length + '곳 · 도장·서명 ' + loadStamps().length + '개'; };
  T.restoreExtra = function (extra, overwrite) {
    if (!extra || typeof extra !== 'object') {
      if (overwrite) { writeLS(STAMP_KEY, { version: 1, items: [] }); writeLS(CLIENT_KEY, { version: 1, clients: [] }); }
      return;
    }
    if (Array.isArray(extra.stamps)) {
      if (overwrite) saveStamps(extra.stamps);
      else {
        var cur = loadStamps(), seen = {}; cur.forEach(function (x) { seen[x.id] = 1; });
        extra.stamps.forEach(function (x) { if (x && x.dataUrl && x.id && !seen[x.id]) { cur.push(x); seen[x.id] = 1; } });
        saveStamps(cur);
      }
    }
    if (Array.isArray(extra.clients)) {
      if (overwrite) saveClients(extra.clients);
      else {
        var list = loadClients(), byId = {}, byName = {};
        list.forEach(function (x) { byId[x.id] = 1; byName[trim(x.name)] = 1; });
        extra.clients.forEach(function (x) { if (x && x.name && !byId[x.id] && !byName[trim(x.name)]) { list.push(x); byId[x.id] = 1; byName[trim(x.name)] = 1; } });
        saveClients(list);
      }
    }
  };
  T.printStampFor = function (doc) {
    if (!doc || !doc.printStamp || !doc.printStamp.stampId) return null;
    var items = loadStamps();
    for (var i = 0; i < items.length; i++) if (items[i].id === doc.printStamp.stampId) return items[i].dataUrl;
    return null;
  };

  /* ───────────────────────── 이름 도장 자동 생성 (캔버스 → 투명 PNG) ───────────────────────── */
  var NS_MAXLEN = 12;
  var NS_FONT = '"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo",Batang,"바탕",serif';
  var NS_SHAPES = {
    circle: { w: 480, h: 480, label: '원형 인감' },
    ellipse: { w: 320, h: 480, label: '타원형 막도장' },
    rect: { w: 480, h: 360, label: '사각형 직인' }
  };
  var NS_COLORS = { '#C81E1E': '주홍 인주', '#991B1B': '진빨강', '#1D4ED8': '파랑' };
  T.nameStampShapes = NS_SHAPES; T.nameStampColors = NS_COLORS; T.nameStampMaxLen = NS_MAXLEN;
  function nsMmDims(shape, mm) {
    var sh = NS_SHAPES[shape] || NS_SHAPES.circle;
    var w = Math.round(mm * 10) / 10, h = Math.round(mm * sh.h / sh.w * 10) / 10;
    return '가로 ' + w + 'mm × 세로 ' + h + 'mm';
  }
  function nsTrimText(s) { return trim(s).replace(/\s+/g, ' ').slice(0, NS_MAXLEN); }
  function nsHash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function nsRand(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function nsLabel(opts) {
    var t = nsTrimText(opts && opts.text);
    if (!t) return '';
    if (!(opts && opts.autoIn === false) && !/[인印]$/.test(t)) t += '印';
    return t;
  }
  function nsLines(text, maxPer) {
    if (text.length <= maxPer) return [text];
    var count = Math.ceil(text.length / maxPer);
    var per = Math.ceil(text.length / count);
    var out = [];
    for (var i = 0; i < text.length; i += per) out.push(text.slice(i, i + per));
    return out;
  }
  function nsFit(ctx, lines, maxW, maxH, maxFont) {
    var size = maxFont;
    while (size > 10) {
      ctx.font = '700 ' + size + 'px ' + NS_FONT;
      var w = 0;
      for (var i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
      if (w <= maxW && size * 1.08 * lines.length <= maxH) break;
      size -= 2;
    }
    return size;
  }
  /* 타원형 막도장: 세로로 길쭉한 타원(rx < ry) 안에 글자를 세로쓰기(위→아래, 여러 열이면 오른쪽→왼쪽)로 채운다 */
  var NS_ELL_RX = 144, NS_ELL_RY = 224;      /* 바깥 테두리 타원 반지름 */
  var NS_ELL_IRX = 130, NS_ELL_IRY = 208;    /* 안쪽 가는 테두리 타원 반지름 */
  var NS_ELL_PAD = 7;                        /* 글자가 안쪽 테두리에 닿지 않게 남기는 여백 */
  function nsEllipseFit(ctx, chars) {
    /* 4글자까지는 한 줄로 세로쓰기(예: 권 / 혁 / 철 / 印). 5글자부터는 열을 나눠 글자가 더 크게 들어가게 한다. */
    var best = null, maxCols = chars.length <= 4 ? 1 : Math.min(chars.length, 5);
    var limX = NS_ELL_IRX - NS_ELL_PAD, limY = NS_ELL_IRY - NS_ELL_PAD;
    for (var cols = 1; cols <= maxCols; cols++) {
      var rowsArr = [], base = Math.floor(chars.length / cols), rem = chars.length % cols;
      for (var c0 = 0; c0 < cols; c0++) rowsArr.push(base + (c0 < rem ? 1 : 0));
      for (var size = 140; size >= 12; size -= 2) {
        var lineH = size * 1.08, colGap = size * 1.12;
        ctx.font = '700 ' + size + 'px ' + NS_FONT;
        var boxes = [], k = 0, ok = true;
        for (var c = 0; c < cols && ok; c++) {
          var xc = ((cols - 1) / 2 - c) * colGap, rows = rowsArr[c];
          for (var r = 0; r < rows; r++) {
            var ch = chars[k++];
            var w = Math.min(size, ctx.measureText(ch).width);
            var yc = (r - (rows - 1) / 2) * lineH;
            var ex = Math.abs(xc) + w / 2, ey = Math.abs(yc) + size * 0.5;
            if ((ex * ex) / (limX * limX) + (ey * ey) / (limY * limY) > 1) { ok = false; break; }
            boxes.push({ ch: ch, x: xc, y: yc });
          }
        }
        if (ok) { if (!best || size > best.size) best = { size: size, boxes: boxes, cols: cols }; break; }
      }
    }
    return best;
  }
  function nsRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function nsVintage(cv, seedText) {
    var ctx = cv.getContext('2d');
    var tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height;
    tmp.getContext('2d').drawImage(cv, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.filter = 'blur(1.6px)'; ctx.globalAlpha = 0.28; ctx.drawImage(tmp, 0, 0); ctx.restore();
    ctx.drawImage(tmp, 0, 0);
    var rnd = nsRand(nsHash(seedText));
    var sc = Math.max(cv.width, cv.height) / 480, area = cv.width * cv.height;
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
    var n = Math.round(area / 1400);
    for (var i = 0; i < n; i++) {
      var x = rnd() * cv.width, y = rnd() * cv.height, r = (0.5 + rnd() * 2.2) * sc;
      ctx.globalAlpha = 0.05 + rnd() * 0.22;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    var m = Math.round(area / 24000) + 2;
    for (var j = 0; j < m; j++) {
      var x2 = rnd() * cv.width, y2 = rnd() * cv.height, r2 = (2 + rnd() * 4.5) * sc;
      ctx.globalAlpha = 0.04 + rnd() * 0.08;
      ctx.beginPath(); ctx.arc(x2, y2, r2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function nsDraw(cv, opts) {
    opts = opts || {};
    var shape = NS_SHAPES[opts.shape] ? opts.shape : 'circle';
    var dim = NS_SHAPES[shape];
    var color = NS_COLORS[opts.color] ? opts.color : '#C81E1E';
    var text = nsLabel(opts);
    cv.width = dim.w; cv.height = dim.h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, dim.w, dim.h);
    if (!text) return cv;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineJoin = 'round';
    var lines, maxW, maxH, maxFont, cx = dim.w / 2, cy = dim.h / 2;
    if (shape === 'circle') {
      ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(cx, cy, 224, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(cx, cy, 205, 0, Math.PI * 2); ctx.stroke();
      lines = nsLines(text, 4); maxW = 338; maxH = 330; maxFont = 132;
    } else if (shape === 'ellipse') {
      /* 세로로 길쭉한 타원 + 세로쓰기 */
      ctx.lineWidth = 14; ctx.beginPath(); ctx.ellipse(cx, cy, NS_ELL_RX, NS_ELL_RY, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(cx, cy, NS_ELL_IRX, NS_ELL_IRY, 0, 0, Math.PI * 2); ctx.stroke();
      var lay = nsEllipseFit(ctx, text.split(''));
      if (lay) {
        ctx.font = '700 ' + lay.size + 'px ' + NS_FONT;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
        for (var bi = 0; bi < lay.boxes.length; bi++) ctx.fillText(lay.boxes[bi].ch, cx + lay.boxes[bi].x, cy + lay.boxes[bi].y + lay.size * 0.02);
      }
      if (opts.vintage !== false) nsVintage(cv, text + '|' + shape + '|' + color);
      return cv;
    } else {
      ctx.lineWidth = 16; nsRoundRect(ctx, 14, 14, dim.w - 28, dim.h - 28, 12); ctx.stroke();
      ctx.lineWidth = 3.5; nsRoundRect(ctx, 38, 38, dim.w - 76, dim.h - 76, 6); ctx.stroke();
      lines = nsLines(text, 6); maxW = 360; maxH = 246; maxFont = 124;
    }
    var size = nsFit(ctx, lines, maxW, maxH, maxFont);
    ctx.font = '700 ' + size + 'px ' + NS_FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
    var lineH = size * 1.08;
    var startY = cy - (lines.length - 1) * lineH / 2 + size * 0.02;
    for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], cx, startY + i * lineH);
    if (opts.vintage !== false) nsVintage(cv, text + '|' + shape + '|' + color);
    return cv;
  }
  /* 미리보기 캔버스를 보여 줄 가로 폭(px). 세로로 긴 모양은 높이 상한(maxH)에 맞춰 폭을 줄여 비율을 지킨다. */
  function nsPreviewWidth(shape, mm, scale, maxW, maxH) {
    var w = Math.max(96, Math.min(maxW, mm * scale));
    var sh = NS_SHAPES[shape];
    if (sh && sh.h > sh.w) w = Math.min(w, maxH * sh.w / sh.h);
    return Math.round(w);
  }
  T.nameStamp = {
    make: function (opts) { var cv = document.createElement('canvas'); return nsDraw(cv, opts); },
    render: function (cv, opts) { return nsDraw(cv, opts); },
    dataUrl: function (opts) { return nsDraw(document.createElement('canvas'), opts).toDataURL('image/png'); },
    label: nsLabel,
    text: nsTrimText
  };

  /* ───────────────────────── 도구함 화면 뼈대 ───────────────────────── */
  function homeHTML() {
    var h = '<div class="tx-toolhead"><h1><span class="tx-ico">' + ic('tools', 18) + '</span>실무 도구함</h1>' +
      '<p class="tx-lede">행정사 실무에 바로 쓰는 도구 ' + REG.order.length + '가지입니다. 도장·서명 만들기, PDF 합치기·나누기·용량 줄이기, 개인정보 가리기, 신분증 스캔본, 날짜·기한 계산, 거래처 저장, 받은 파일 바로 열기까지 한곳에 모았습니다. 파일은 내 브라우저 안에서만 처리하고 서버로 보내지 않습니다.</p>' +
      '<div class="tx-priv">' + ic('shield', 13) + ' 모든 파일 처리는 이 브라우저 안에서만 됩니다 · 서버 업로드 0건</div></div><div class="tx-grid">';
    T.orderedIds().forEach(function (id) {
      var d = REG.tools[id];
      h += '<button class="tx-cardbtn" data-action="open-tool" data-id="' + escAttr(id) + '"><span class="tx-ico">' + ic(d.icon || 'tools', 18) + '</span><b>' + esc(d.name) + '</b><span>' + esc(d.desc) + '</span><em>' + esc(d.tag || '도구') + '</em></button>';
    });
    h += '</div>';
    h += '<p class="tx-note" style="margin-top:16px">문서 편집기 안에서도 쓸 수 있습니다 — 문서의 <b>⋯</b> 메뉴와 오른쪽 <b>문서 정보</b>에서 「(인) 도장·서명 찍기」, 「거래처 불러오기」, 「보내기 전 점검」, 「복제(날짜만 오늘로)」, 「표 → 엑셀」을 누르세요.</p>';
    return h;
  }

  T.mount = function (host) {
    var ui = A().ui;
    var id = ui.toolId;
    if (!id) { host.innerHTML = homeHTML(); return; }
    var def = REG.tools[id];
    if (!def) {
      host.innerHTML = '<div class="tx-toolhead"><h1>도구를 찾을 수 없습니다</h1><p class="tx-lede">주소가 바뀌었거나 없는 도구입니다.</p></div><button class="btn" data-action="open-tools">' + ic('back', 14) + ' 실무 도구함으로</button>';
      return;
    }
    host.innerHTML = '<div class="tx-back"><button class="btn sm" data-action="open-tools">' + ic('back', 13) + ' 실무 도구함</button></div>' +
      '<div class="tx-toolhead"><h1><span class="tx-ico">' + ic(def.icon || 'tools', 18) + '</span>' + esc(def.name) + '</h1>' +
      '<p class="tx-lede">' + esc(def.desc) + '</p>' +
      '<div class="tx-priv">' + ic('shield', 13) + ' 모든 파일 처리는 이 브라우저 안에서만 됩니다 · 서버 업로드 0건</div></div>' +
      '<div id="tx-body"></div>';
    var body = $('tx-body');
    try { def.mount(body, ui.toolArg); }
    catch (e) { body.innerHTML = '<div class="tx-libwarn">도구를 그리는 중 문제가 생겼습니다: ' + esc(e && e.message ? e.message : e) + '</div>'; }
  };

  /* 편집기에서 부르는 동작들 */
  T.handleAction = function (action, el) {
    switch (action) {
      case 'open-tools': A().go('#/tools'); return true;
      case 'open-tool': A().go('#/tools/' + el.getAttribute('data-id')); return true;
      case 'tool-stamp-doc': openStampDoc(); return true;
      case 'tool-check-doc': openCheckDoc(); return true;
      case 'tool-clients-doc': openClientsDoc(); return true;
      case 'tool-dup-today': duplicateToday(el.getAttribute('data-id')); return true;
      case 'tool-table-xlsx': exportTablesXlsx(A().activeDoc()); return true;
    }
    return false;
  };

  /* ═════════════════════════ 1. 내 도장 · 서명 ═════════════════════════ */
  T.registerTool({
    id: 'stamp', ord: 1, name: '내 도장 · 서명', icon: 'edit', tag: '도장 배경 지우기 · 서명 패드 · 투명 PNG',
    desc: '흰 종이에 찍은 도장 사진에서 배경을 투명하게 지워 PNG로 저장하고, 손글씨 서명 패드로 서명을 만듭니다. 저장한 도장·서명은 문서의 (인) 자리와 PDF에 바로 찍을 수 있습니다.',
    mount: mountStampTool
  });

  function mountStampTool(body) {
    body.innerHTML =
      '<section class="card" id="tx-nst-card">' +
        '<h3 class="tx-h">이름만 치면 도장 자동 생성 <span class="tx-tag">원형 · 타원 · 사각</span></h3>' +
        '<p class="tx-p">이름이나 상호(최대 12자)를 넣으면 잉크 색과 모양에 맞춰 뒤가 투명한 도장 PNG를 바로 만듭니다. 만든 도장은 문서의 (인) 자리와 PDF에 찍을 수 있습니다.</p>' +
        '<div class="tx-grid-2" style="margin-top:10px">' +
          '<div>' +
            '<label class="tx-field">이름 또는 상호 (최대 12자)<input id="tx-nst-text" class="input" type="text" maxlength="12" placeholder="예: 권혁철, 행복행정사" autocomplete="off" spellcheck="false"></label>' +
            '<div class="tx-field-row">' +
              '<label class="tx-field">모양<select id="tx-nst-shape" class="select"><option value="circle">원형 인감</option><option value="ellipse">타원형 막도장</option><option value="rect">사각형 직인</option></select></label>' +
              '<label class="tx-field">색상<select id="tx-nst-color" class="select"><option value="#C81E1E">주홍 인주</option><option value="#991B1B">진빨강</option><option value="#1D4ED8">파랑</option></select></label>' +
            '</div>' +
            '<label class="tx-field"><span>찍을 때 크기(가로) — <b id="tx-nst-sizev">16</b> mm <span class="tx-sub" id="tx-nst-sizeh">가로 16mm × 세로 16mm</span></span><input type="range" id="tx-nst-size" min="8" max="60" value="16"></label>' +
            '<div class="tx-row top">' +
              '<label class="tx-inline"><input type="checkbox" id="tx-nst-in" checked> 끝에 인(印) 붙이기</label>' +
              '<label class="tx-inline"><input type="checkbox" id="tx-nst-vintage" checked> 빈티지 인주 질감</label>' +
            '</div>' +
            '<div class="tx-row top">' +
              '<button class="btn primary" id="tx-nst-save" disabled>' + ic('plus', 14) + ' 내 도장으로 저장</button>' +
              '<button class="btn" id="tx-nst-dl" disabled>' + ic('download', 14) + ' 투명 PNG 다운로드</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="tx-sub">미리보기 · 투명 배경</div>' +
            '<div class="tx-nst-board tx-checker" id="tx-nst-board"><canvas id="tx-nst-canvas" aria-label="도장 미리보기"></canvas></div>' +
            '<div class="tx-sub" id="tx-nst-meta">이름을 입력하면 도장이 만들어집니다.</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="tx-grid-2" style="margin-top:12px">' +
      '<section class="card" id="tx-st-card">' +
        '<h3 class="tx-h">도장 사진 → 배경 지우기</h3>' +
        '<p class="tx-p">도장이 찍힌 종이 사진을 고른 뒤, 강도를 움직여 흰 종이 배경이 투명하게 빠지는 지점을 맞추세요. 붉은·푸른 잉크는 남습니다.</p>' +
        '<div class="tx-row top"><input type="file" id="tx-st-file" accept="image/*" class="tx-hidden-file"><button class="btn" id="tx-st-pick">' + ic('upload', 14) + ' 도장 사진 고르기</button><span class="tx-sub" id="tx-st-name">고른 사진 없음</span></div>' +
        '<label class="tx-field">배경 지우기 강도 <span id="tx-st-tval">70</span><input type="range" id="tx-st-thresh" min="20" max="100" value="70"></label>' +
        '<div class="tx-grid-2" style="margin-top:8px;gap:8px">' +
          '<div class="tx-canvas-box"><div class="tx-sub" style="margin-bottom:4px">원본</div><canvas id="tx-st-src" class="tx-canvas" width="300" height="160"></canvas></div>' +
          '<div class="tx-canvas-box"><div class="tx-sub" style="margin-bottom:4px">투명 배경 결과</div><canvas id="tx-st-out" class="tx-canvas tx-checker" width="300" height="160"></canvas></div>' +
        '</div>' +
        '<div class="tx-row top"><button class="btn" id="tx-st-dl" disabled>' + ic('download', 14) + ' 투명 PNG 다운로드</button><button class="btn primary" id="tx-st-save" disabled>' + ic('plus', 14) + ' 내 도장으로 저장</button></div>' +
        '<p class="tx-note">저장용 도장은 긴 변 520px 이하로 줄여 브라우저(localStorage)에만 보관합니다. 인감도장처럼 정밀한 원본이 필요하면 「투명 PNG 다운로드」로 따로 보관하세요.</p>' +
      '</section>' +
      '<section class="card" id="tx-sg-card">' +
        '<h3 class="tx-h">손글씨 서명 패드</h3>' +
        '<p class="tx-p">마우스나 손가락으로 서명을 그리면 뒤가 투명한 서명 이미지가 됩니다. 서명 이미지는 서명란·도장 자리에 넣을 수 있습니다.</p>' +
        '<div class="tx-row top"><label class="tx-inline">펜 굵기 <input type="range" id="tx-sg-w" min="1" max="6" value="2" style="width:80px"></label>' +
          '<select id="tx-sg-color" class="select" style="height:30px;font-size:12px;width:auto" aria-label="펜 색"><option value="#1C1C1C">검정</option><option value="#1F3A4D">남색</option><option value="#9A3B2D">빨강</option></select>' +
          '<button class="btn sm" id="tx-sg-undo">' + ic('undo', 13) + ' 한 획 지우기</button><button class="btn sm" id="tx-sg-clear">전체 지우기</button></div>' +
        '<div class="tx-pad-wrap tx-checker" id="tx-sg-wrap" style="margin-top:8px"><canvas id="tx-sg-canvas"></canvas></div>' +
        '<div class="tx-row top"><button class="btn" id="tx-sg-dl" disabled>' + ic('download', 14) + ' 투명 PNG 다운로드</button><button class="btn primary" id="tx-sg-save" disabled>' + ic('plus', 14) + ' 내 서명으로 저장</button></div>' +
        '<p class="tx-note">「한 획 지우기」는 마지막으로 그린 선 하나를 지웁니다. 저장한 서명은 「내 서명」 이름으로 목록에 남습니다.</p>' +
      '</section>' +
    '</div>' +
    '<section class="card" style="margin-top:12px" id="tx-saved-card">' +
      '<h3 class="tx-h">저장해 둔 도장 · 서명 <span class="tx-tag">문서 (인) 자리 · PDF에 찍기</span></h3>' +
      '<div class="tx-row"><span class="tx-sub">문서 편집기에서 「(인) 도장·서명」을 누르면 여기 저장한 도장이 (인) 글자 자리에 들어갑니다.</span></div>' +
      '<div class="tx-list" id="tx-saved-list"></div>' +
      '<div class="tx-row top"><button class="btn sm" id="tx-st-go-pdf">' + ic('file', 13) + ' 저장한 도장·서명을 PDF에 찍으러 가기</button></div>' +
    '</section>';
    initNameStampGen(body);
    initStampPhoto(body);
    initSignPad(body);
    renderSavedStamps(body);
    var goPdf = qs(body, '#tx-st-go-pdf');
    if (goPdf) goPdf.addEventListener('click', function () { if (T.openPdfTab) T.openPdfTab('stamp'); else A().go('#/tools/pdf'); });
  }

  function initNameStampGen(body) {
    var txt = qs(body, '#tx-nst-text'), shape = qs(body, '#tx-nst-shape'), color = qs(body, '#tx-nst-color');
    var size = qs(body, '#tx-nst-size'), sizeV = qs(body, '#tx-nst-sizev');
    var autoIn = qs(body, '#tx-nst-in'), vintage = qs(body, '#tx-nst-vintage');
    var cv = qs(body, '#tx-nst-canvas'), board = qs(body, '#tx-nst-board'), meta = qs(body, '#tx-nst-meta');
    var dl = qs(body, '#tx-nst-dl'), sv = qs(body, '#tx-nst-save');
    if (!txt || !cv) return;
    function opts() {
      return { text: txt.value, shape: shape.value, color: color.value, autoIn: autoIn.checked, vintage: vintage.checked, mm: +size.value || 16 };
    }
    function draw() {
      var o = opts();
      T.nameStamp.render(cv, o);
      var has = !!nsTrimText(o.text);
      cv.style.display = has ? 'block' : 'none';
      cv.style.width = nsPreviewWidth(o.shape, o.mm, 5.2, 250, 270) + 'px';
      dl.disabled = !has; sv.disabled = !has;
      board.classList.toggle('empty', !has);
      var sizeH = qs(body, '#tx-nst-sizeh'); if (sizeH) sizeH.textContent = nsMmDims(o.shape, o.mm);
      meta.textContent = has
        ? nsLabel(o) + ' · ' + NS_SHAPES[o.shape].label + ' · ' + NS_COLORS[o.color] + ' · 찍을 때 ' + nsMmDims(o.shape, o.mm)
        : '이름을 입력하면 도장이 만들어집니다.';
    }
    txt.addEventListener('input', draw);
    [shape, color, autoIn, vintage].forEach(function (el) { el.addEventListener('change', draw); });
    size.addEventListener('input', function () { sizeV.textContent = size.value; draw(); });
    dl.addEventListener('click', function () {
      var t = nsTrimText(txt.value); if (!t) return;
      canvasToBlob(cv, 'image/png').then(function (blob) {
        if (blob) A().downloadBlob(blob, '도장_' + A().safeFileName(t) + '_' + todayDash() + '.png');
      });
    });
    sv.addEventListener('click', function () {
      var o = opts(); var t = nsTrimText(o.text); if (!t) return;
      var label = t + (o.shape === 'circle' ? ' 인감' : o.shape === 'ellipse' ? ' 막도장' : ' 직인');
      A().promptDialog('도장 이름', '저장할 이름', label).then(function (name) {
        if (!name) return;
        var items = loadStamps();
        items.unshift({ id: uid('s'), name: name, kind: 'stamp', dataUrl: cv.toDataURL('image/png'), createdAt: Date.now(), mm: o.mm, shape: o.shape, color: o.color });
        if (saveStamps(items)) { toast('「' + name + '」 도장을 저장했습니다.'); renderSavedStamps(body); }
      });
    });
    draw();
  }

  function initStampPhoto(body) {
    var fileIn = qs(body, '#tx-st-file'), pick = qs(body, '#tx-st-pick'), nameEl = qs(body, '#tx-st-name');
    var srcC = qs(body, '#tx-st-src'), outC = qs(body, '#tx-st-out'), th = qs(body, '#tx-st-thresh'), tval = qs(body, '#tx-st-tval');
    var dl = qs(body, '#tx-st-dl'), sv = qs(body, '#tx-st-save');
    var work = null; /* 긴 변 520px로 줄인 원본 캔버스 */
    function process() {
      if (!work) return;
      var w = work.width, h = work.height;
      outC.width = w; outC.height = h;
      var ctx = outC.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(work, 0, 0);
      var img = ctx.getImageData(0, 0, w, h), d = img.data;
      var T0 = (+th.value) * 2.55;
      var soft = 42;
      for (var i = 0; i < d.length; i += 4) {
        var r = d[i], g = d[i + 1], b = d[i + 2];
        var lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum >= T0) { d[i + 3] = 0; }
        else if (lum >= T0 - soft) {
          var a = Math.round(255 * (T0 - lum) / soft);
          d[i + 3] = a < 12 ? 0 : a;
        } else { d[i + 3] = 255; }
      }
      ctx.putImageData(img, 0, 0);
    }
    pick.addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      nameEl.textContent = f.name;
      loadImageFile(f).then(function (img) {
        var max = 520, sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
        work = document.createElement('canvas'); work.width = w; work.height = h;
        work.getContext('2d').drawImage(img, 0, 0, w, h);
        srcC.width = w; srcC.height = h; srcC.getContext('2d').drawImage(work, 0, 0);
        process();
        dl.disabled = false; sv.disabled = false;
      }).catch(function (err) { toast(err && err.message ? err.message : '이미지를 열지 못했습니다.', 'warn'); });
    });
    th.addEventListener('input', function () { tval.textContent = th.value; process(); });
    dl.addEventListener('click', function () {
      if (!work) return;
      canvasToBlob(outC, 'image/png').then(function (blob) { if (blob) A().downloadBlob(blob, '도장_투명_' + todayDash() + '.png'); });
    });
    sv.addEventListener('click', function () {
      if (!work) return;
      A().promptDialog('도장 이름', '저장할 이름', '내 도장').then(function (name) {
        if (!name) return;
        var items = loadStamps();
        items.unshift({ id: uid('s'), name: name, kind: 'stamp', dataUrl: outC.toDataURL('image/png'), createdAt: Date.now() });
        if (saveStamps(items)) { toast('「' + name + '」 도장을 저장했습니다.'); renderSavedStamps(body); }
      });
    });
  }

  function initSignPad(body) {
    var wrap = qs(body, '#tx-sg-wrap'), cv = qs(body, '#tx-sg-canvas');
    var wIn = qs(body, '#tx-sg-w'), cIn = qs(body, '#tx-sg-color');
    var undoB = qs(body, '#tx-sg-undo'), clearB = qs(body, '#tx-sg-clear');
    var dl = qs(body, '#tx-sg-dl'), sv = qs(body, '#tx-sg-save');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cw = Math.max(280, Math.min(640, (wrap.clientWidth || 480)));
    var ch = Math.round(cw * 0.4);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    cv.style.height = ch + 'px';
    var ctx = cv.getContext('2d');
    var strokes = [], cur = null, drawing = false;
    function redraw() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      strokes.forEach(function (s) {
        ctx.beginPath(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = s.color; ctx.lineWidth = s.width * dpr;
        for (var i = 0; i < s.points.length; i++) {
          var p = s.points[i];
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        if (s.points.length === 1) { ctx.lineTo(s.points[0].x + 0.1, s.points[0].y + 0.1); }
        ctx.stroke();
      });
      var has = strokes.length > 0;
      dl.disabled = !has; sv.disabled = !has;
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) }; }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      drawing = true;
      cur = { color: cIn.value, width: +wIn.value, points: [pos(e)] };
      strokes.push(cur); redraw();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing || !cur) return;
      e.preventDefault();
      cur.points.push(pos(e)); redraw();
    });
    function end(e) { if (!drawing) return; drawing = false; cur = null; redraw(); }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', function (e) { if (drawing && e.buttons === 0) end(e); });
    undoB.addEventListener('click', function () { strokes.pop(); redraw(); });
    clearB.addEventListener('click', function () { strokes = []; redraw(); });
    dl.addEventListener('click', function () {
      if (!strokes.length) return;
      canvasToBlob(cv, 'image/png').then(function (blob) { if (blob) A().downloadBlob(blob, '서명_투명_' + todayDash() + '.png'); });
    });
    sv.addEventListener('click', function () {
      if (!strokes.length) return;
      A().promptDialog('서명 이름', '저장할 이름', '내 서명').then(function (name) {
        if (!name) return;
        var items = loadStamps();
        items.unshift({ id: uid('s'), name: name, kind: 'sign', dataUrl: cv.toDataURL('image/png'), createdAt: Date.now() });
        if (saveStamps(items)) { toast('「' + name + '」 서명을 저장했습니다.'); renderSavedStamps(body); }
      });
    });
    redraw();
  }

  function renderSavedStamps(body) {
    var host = qs(body, '#tx-saved-list'); if (!host) return;
    var items = loadStamps();
    if (!items.length) { host.innerHTML = '<div class="tx-empty">저장한 도장·서명이 아직 없습니다. 위에서 이름으로 도장을 만들거나, 도장 사진의 배경을 지우거나, 서명을 그려 「저장」을 누르면 여기에 모입니다.</div>'; return; }
    host.innerHTML = items.map(function (it) {
      return '<div class="tx-item"><div class="tx-thumb tx-checker"><img src="' + it.dataUrl + '" alt=""></div>' +
        '<div class="tx-meta"><b>' + esc(it.name) + '</b><span>' + (it.kind === 'sign' ? '서명' : (it.shape && NS_SHAPES[it.shape] ? NS_SHAPES[it.shape].label : '도장')) + (it.mm ? ' · ' + it.mm + 'mm' : '') + ' · ' + A().fmtDot(it.createdAt || Date.now()) + ' 저장</span></div>' +
        '<div class="tx-act"><button class="btn sm" data-tx-st-dl="' + escAttr(it.id) + '">' + ic('download', 13) + ' PNG</button>' +
        '<button class="btn icon sm quiet" data-tx-st-del="' + escAttr(it.id) + '" title="지우기" aria-label="지우기">' + ic('trash', 14) + '</button></div></div>';
    }).join('');
    qsa(host, '[data-tx-st-dl]').forEach(function (b) {
      b.addEventListener('click', function () {
        var it = loadStamps().filter(function (x) { return x.id === b.getAttribute('data-tx-st-dl'); })[0]; if (!it) return;
        A().downloadBlob(dataUrlToBlob(it.dataUrl), A().safeFileName(it.name) + '.png');
      });
    });
    qsa(host, '[data-tx-st-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-tx-st-del');
        var it = loadStamps().filter(function (x) { return x.id === id; })[0]; if (!it) return;
        A().confirmDialog('도장·서명을 지울까요?', '「' + it.name + '」을 이 브라우저에서 지웁니다. 이미 문서에 찍은 도장 그림은 그대로 남습니다.', '지우기', true).then(function (yes) {
          if (!yes) return;
          saveStamps(loadStamps().filter(function (x) { return x.id !== id; }));
          renderSavedStamps(body); toast('지웠습니다.');
        });
      });
    });
  }

  /* ── 문서 편집기: (인) 도장·서명 찍기 ── */
  function openStampDoc() {
    var doc = A().activeDoc(); if (!doc) { toast('문서를 연 상태에서 누르세요.', 'warn'); return; }
    A().flushPending();
    var stamps = loadStamps();
    var settings = A().state().settings || {};
    var defName = nsTrimText(settings.adminName || '');
    var mode = stamps.length ? 'saved' : 'name';
    var cur = stamps.length ? stamps[0].id : null;
    var savedName = stamps.length ? stamps[0].name : '';
    var body = '<p class="modal-note">문서 안의 <b>(인)</b> 글자를 찾아 도장·서명 그림으로 바꿔 넣습니다. 이름만 넣으면 도장을 그 자리에서 만들어 바로 찍습니다.</p>' +
      '<div class="modal-section">' +
        '<h3>이름으로 도장 바로 만들기 <span class="tx-tag">원형 · 타원 · 사각</span></h3>' +
        '<div class="tx-field-row" style="margin-top:8px">' +
          '<label class="tx-field" style="flex:2 1 180px">이름 또는 상호 (최대 12자)<input id="tx-sd-name" name="stName" class="input" maxlength="12" placeholder="예: 권혁철, 행복행정사" value="' + escAttr(defName) + '" autocomplete="off" spellcheck="false"></label>' +
          '<label class="tx-field" style="flex:1 1 110px">모양<select id="tx-sd-shape" name="stShape" class="select"><option value="circle">원형 인감</option><option value="ellipse">타원형 막도장</option><option value="rect">사각형 직인</option></select></label>' +
          '<label class="tx-field" style="flex:1 1 110px">색상<select id="tx-sd-color" name="stColor" class="select"><option value="#C81E1E">주홍 인주</option><option value="#991B1B">진빨강</option><option value="#1D4ED8">파랑</option></select></label>' +
        '</div>' +
        '<div class="tx-row top">' +
          '<label class="tx-inline"><input type="checkbox" id="tx-sd-in" name="stAutoIn" checked> 끝에 인(印) 붙이기</label>' +
          '<label class="tx-inline"><input type="checkbox" id="tx-sd-vintage" name="stVintage" checked> 빈티지 인주 질감</label>' +
          '<label class="tx-inline"><input type="checkbox" id="tx-sd-save" name="stSave" checked> 내 도장에도 저장</label>' +
        '</div>' +
        '<div class="tx-nst-board tx-checker" id="tx-sd-board" title="누르면 이 이름 도장으로 찍습니다" style="margin-top:8px"><canvas id="tx-sd-prev" aria-label="이름 도장 미리보기"></canvas></div>' +
      '</div>' +
      '<div class="modal-section">' +
        '<h3>저장한 도장·서명 쓰기</h3>' +
        (stamps.length
          ? '<div class="tx-imgpick" id="tx-sd-pick">' + stamps.map(function (it) { return '<button type="button" data-sd-id="' + escAttr(it.id) + '" class="' + (mode === 'saved' && it.id === cur ? 'on' : '') + '"><img src="' + it.dataUrl + '" alt=""><span>' + esc(it.name) + '</span></button>'; }).join('') + '</div>'
          : '<p class="modal-note">저장해 둔 도장·서명이 없습니다. 위에서 이름을 넣어 첫 도장을 만들어 보세요.</p>') +
      '</div>' +
      '<div class="form-grid" style="margin-top:4px">' +
        '<div class="field"><label for="tx-sd-size">크기 (가로 mm)</label><input id="tx-sd-size" name="stSize" class="input" type="number" min="8" max="60" step="1" value="16"></div>' +
        '<div class="field"><label for="tx-sd-where">찍는 방법</label><select id="tx-sd-where" name="stWhere" class="select"><option value="find">문서 안의 (인) 글자 자리에 넣기</option><option value="end">문서 맨 아래(서명란 끝)에 붙이기</option></select></div>' +
      '</div>' +
      '<input type="hidden" name="stSrc" id="tx-sd-src" value="' + mode + '">' +
      '<div class="tx-result" style="margin-top:10px" id="tx-sd-info"></div>' +
      '<div class="modal-section" style="margin-top:8px"><h3>모든 페이지에 도장 찍기 (인쇄 간인)</h3>' +
        '<p class="modal-note">PDF(인쇄)로 내보낼 때 모든 쪽의 같은 자리에 도장을 함께 찍습니다. 화면 지면에는 보이지 않고 인쇄·PDF에만 나옵니다.</p>' +
        '<div class="tx-row top"><label class="tx-inline"><input type="checkbox" id="tx-sd-all" name="stAll"' + (doc.printStamp ? ' checked' : '') + '> 모든 쪽에 간인 도장 찍기</label>' +
        '<select id="tx-sd-pos" name="stPos" class="select" style="height:32px;font-size:12.5px;width:auto"><option value="tr"' + (doc.printStamp && doc.printStamp.pos === 'tr' ? ' selected' : '') + '>오른쪽 위</option><option value="br"' + (doc.printStamp && doc.printStamp.pos === 'br' ? ' selected' : '') + '>오른쪽 아래</option><option value="bl"' + (doc.printStamp && doc.printStamp.pos === 'bl' ? ' selected' : '') + '>왼쪽 아래</option><option value="tl"' + (doc.printStamp && doc.printStamp.pos === 'tl' ? ' selected' : '') + '>왼쪽 위</option></select></div>' +
        (doc.printStamp ? '<p class="tx-note">지금 「모든 쪽 간인 도장」이 켜져 있습니다. 체크를 풀고 저장하면 해제됩니다.</p>' : '') +
      '</div>';
    A().openModal({
      title: '(인) 도장·서명 찍기', wide: true, body: body,
      actions: [{ label: '취소', value: 'cancel' }, { label: '문서에 찍기', value: 'ok', kind: 'primary' }],
      onMount: function (back) {
        var info = qs(back, '#tx-sd-info');
        var where = qs(back, '#tx-sd-where');
        var srcEl = qs(back, '#tx-sd-src');
        var nameInp = qs(back, '#tx-sd-name'), shapeEl = qs(back, '#tx-sd-shape'), colorEl = qs(back, '#tx-sd-color');
        var inEl = qs(back, '#tx-sd-in'), vintEl = qs(back, '#tx-sd-vintage');
        var sizeEl = qs(back, '#tx-sd-size');
        var prev = qs(back, '#tx-sd-prev'), board = qs(back, '#tx-sd-board');
        function countIn() {
          var d = document.createElement('div'); d.innerHTML = doc.html;
          var txt = d.textContent || '';
          var m = txt.match(/\(\s*인\s*\)/g);
          return m ? m.length : 0;
        }
        function drawPrev() {
          var o = { text: nameInp.value, shape: shapeEl.value, color: colorEl.value, autoIn: inEl.checked, vintage: vintEl.checked };
          T.nameStamp.render(prev, o);
          var has = !!nsTrimText(o.text);
          prev.style.display = has ? 'block' : 'none';
          var mm = Math.max(8, Math.min(60, +sizeEl.value || 16));
          prev.style.width = nsPreviewWidth(shapeEl.value, mm, 4.6, 190, 210) + 'px';
          board.classList.toggle('empty', !has);
        }
        function refresh() {
          var n = countIn();
          var srcText = mode === 'name'
            ? '찍을 도장: <b>이름으로 만들기</b>' + (nsTrimText(nameInp.value) ? ' — 「' + esc(nsLabel({ text: nameInp.value, autoIn: inEl.checked })) + '」' : '')
            : '찍을 도장: <b>저장한 도장</b> 「' + esc(savedName) + '」';
          var whereText = where.value === 'find'
            ? (n ? '문서에서 <b>(인)</b> 글자 <b>' + n + '곳</b>을 찾았습니다. 「문서에 찍기」를 누르면 그 자리에 도장이 들어갑니다.' : '문서에 <b>(인)</b> 글자가 없습니다. 「문서 맨 아래에 붙이기」를 고르거나, 지면에 (인)을 먼저 써 넣으세요.')
            : '문서 맨 아래(서명란 끝)에 도장을 붙입니다.';
          info.innerHTML = '<div>' + srcText + '</div><div style="margin-top:4px">' + whereText + '</div>';
        }
        function setMode(m) {
          mode = m; srcEl.value = m;
          qsa(back, '#tx-sd-pick button').forEach(function (x) { x.classList.toggle('on', m === 'saved' && x.getAttribute('data-sd-id') === cur); });
          refresh();
        }
        nameInp.addEventListener('input', function () { if (mode !== 'name') setMode('name'); else refresh(); drawPrev(); });
        [shapeEl, colorEl, inEl, vintEl].forEach(function (el) {
          el.addEventListener('change', function () { if (mode !== 'name') setMode('name'); else refresh(); drawPrev(); });
        });
        sizeEl.addEventListener('input', drawPrev);
        board.addEventListener('click', function () { setMode('name'); try { nameInp.focus(); } catch (e) {} });
        qsa(back, '#tx-sd-pick button').forEach(function (b) {
          b.addEventListener('click', function () {
            cur = b.getAttribute('data-sd-id');
            var it = stamps.filter(function (x) { return x.id === cur; })[0];
            savedName = it ? it.name : '';
            if (it && it.mm) sizeEl.value = Math.max(8, Math.min(60, +it.mm || 16));
            setMode('saved'); drawPrev();
          });
        });
        where.addEventListener('change', refresh);
        var okBtn = back.querySelector('[data-modal-action="ok"]');
        if (okBtn) okBtn.addEventListener('click', function (e) {
          if (mode === 'name' && !nsTrimText(nameInp.value)) {
            e.preventDefault(); e.stopPropagation();
            toast('도장에 넣을 이름을 입력해 주세요.', 'warn');
            try { nameInp.focus(); } catch (err) {}
          }
        });
        drawPrev(); refresh();
      }
    }).then(function (res) {
      if (!res || res.action !== 'ok') return;
      var d = res.data || {};
      var sizeMm = Math.max(8, Math.min(60, +d.stSize || 16));
      var whereVal = d.stWhere === 'end' ? 'end' : 'find';
      var allOn = !!d.stAll;
      var pos = d.stPos || 'tr';
      var src = d.stSrc === 'name' ? 'name' : 'saved';
      var stamp = null;
      if (src === 'name') {
        var nm = nsTrimText(d.stName || '');
        if (!nm) { toast('도장에 넣을 이름을 입력해 주세요.', 'warn'); return; }
        var o = { text: nm, shape: d.stShape, color: d.stColor, autoIn: !!d.stAutoIn, vintage: !!d.stVintage };
        var label = nm + (o.shape === 'circle' ? ' 인감' : o.shape === 'ellipse' ? ' 막도장' : ' 직인');
        stamp = { id: uid('s'), name: label, kind: 'stamp', dataUrl: T.nameStamp.dataUrl(o), createdAt: Date.now(), mm: sizeMm, shape: o.shape, color: o.color };
        if (d.stSave || allOn) {
          var items = loadStamps();
          var same = items.filter(function (x) { return x.name === stamp.name && x.dataUrl === stamp.dataUrl; })[0];
          if (same) stamp = same;
          else { items.unshift(stamp); saveStamps(items); }
        }
      } else {
        stamp = loadStamps().filter(function (x) { return x.id === cur; })[0];
        if (!stamp) { toast('저장한 도장을 찾지 못했습니다.', 'warn'); return; }
      }
      applyStampToDoc(doc, stamp, sizeMm, whereVal, allOn, stamp.id, pos);
    });
  }

  function applyStampToDoc(doc, stamp, sizeMm, where, allOn, stampId, pos) {
    A().flushPending();
    var d = document.createElement('div');
    d.innerHTML = doc.html;
    var created = 0;
    var imgHTML = '<img class="doc-stamp" alt="도장" src="' + stamp.dataUrl + '" style="width:' + sizeMm + 'mm;height:auto">';
    function replaceInTextNode(node) {
      var v = node.nodeValue;
      var re = /\(\s*인\s*\)/g;
      if (!re.test(v)) return;
      var tmp = document.createElement('span');
      var last = 0, m; re.lastIndex = 0;
      while ((m = re.exec(v))) {
        if (m.index > last) tmp.appendChild(document.createTextNode(v.slice(last, m.index)));
        var holder = document.createElement('span'); holder.innerHTML = imgHTML;
        tmp.appendChild(holder.firstChild);
        created++; last = m.index + m[0].length;
      }
      if (last < v.length) tmp.appendChild(document.createTextNode(v.slice(last)));
      if (node.parentNode) node.parentNode.replaceChild(tmp, node);
    }
    if (where === 'find') {
      var walker = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, null);
      var texts = [], n; while ((n = walker.nextNode())) texts.push(n);
      texts.forEach(replaceInTextNode);
    }
    if ((where === 'find' && !created) || where === 'end') {
      /* 맨 아래에 붙이기 */
      var holder2 = document.createElement('p');
      holder2.className = 'center';
      holder2.style.marginTop = '8px';
      holder2.innerHTML = imgHTML;
      d.appendChild(holder2);
      created = created || 1;
    }
    doc.html = A().sanitizeEditable(d.innerHTML);
    if (allOn) doc.printStamp = { stampId: stampId, pos: pos || 'tr' };
    else doc.printStamp = null;
    doc.updatedAt = Date.now();
    A().persist();
    A().renderContent();
    A().renderInspector();
    toast(created ? '도장을 ' + created + '곳에 찍었습니다.' + (allOn ? ' 모든 쪽 간인 도장도 켰습니다.' : '') : '도장을 넣지 못했습니다.', created ? undefined : 'warn');
  }

  /* ═════════════════════════ 6. 거래처 저장함 ═════════════════════════ */
  T.registerTool({
    id: 'clients', ord: 6, name: '거래처 저장함', icon: 'folder', tag: '거래처 저장 · 문서 빈칸 자동 채우기 · JSON 백업',
    desc: '상호·대표자·사업자번호·전화·이메일·주소를 거래처별로 저장해 두고, 문서 편집기의 「거래처 불러오기」로 빈칸을 한 번에 채웁니다. JSON으로 따로 백업하고 복원할 수 있습니다.',
    mount: mountClientsTool
  });

  var CLIENT_FIELDS = [
    ['name', '상호 / 성명 *', '예: 행복상사 / 홍길동', false],
    ['rep', '대표자', '예: 홍길동', false],
    ['bizno', '사업자등록번호', '예: 123-45-67890', false],
    ['phone', '전화', '예: 010-1234-5678', false],
    ['email', '이메일', '예: info@example.com', false],
    ['address', '주소', '예: 대전광역시 중구 목중로 12, 3층', true],
    ['memo', '메모 (선택)', '예: 3월 위임 · 담당 김대리', true]
  ];

  function mountClientsTool(body) {
    body.innerHTML = '<div class="card">' +
      '<div class="tx-row" style="justify-content:space-between">' +
        '<div class="tx-row"><button class="btn primary" id="tx-cl-add">' + ic('plus', 14) + ' 새 거래처</button>' +
        '<input id="tx-cl-search" class="input" type="search" placeholder="이름·대표자·번호 검색" style="max-width:220px" autocomplete="off" aria-label="거래처 검색"></div>' +
        '<div class="tx-row"><button class="btn sm" id="tx-cl-exp">' + ic('download', 13) + ' JSON 내보내기</button><button class="btn sm" id="tx-cl-imp">' + ic('upload', 13) + ' JSON 가져오기</button><input type="file" id="tx-cl-file" accept=".json,application/json" class="tx-hidden-file"></div>' +
      '</div>' +
      '<p class="tx-note" id="tx-cl-count"></p>' +
      '<div class="tx-list" id="tx-cl-list"></div>' +
    '</div>';
    var listHost = qs(body, '#tx-cl-list'), search = qs(body, '#tx-cl-search'), countEl = qs(body, '#tx-cl-count');
    function render() {
      var all = loadClients();
      var q = trim(search.value).toLowerCase();
      var list = q ? all.filter(function (c) { return [c.name, c.rep, c.bizno, c.phone, c.email, c.address, c.memo].join(' ').toLowerCase().indexOf(q) >= 0; }) : all;
      countEl.textContent = '저장된 거래처 ' + all.length + '곳' + (q ? ' · 검색 결과 ' + list.length + '곳' : '') + ' · 이 브라우저에만 저장됩니다.';
      if (!list.length) { listHost.innerHTML = '<div class="tx-empty">' + (all.length ? '검색어에 맞는 거래처가 없습니다.' : '아직 저장한 거래처가 없습니다. 「새 거래처」로 첫 거래처를 저장해 보세요. 문서 편집기의 「거래처 불러오기」에 바로 나옵니다.') + '</div>'; return; }
      listHost.innerHTML = list.map(function (c) {
        var sub = [c.rep ? '대표 ' + c.rep : '', c.bizno, c.phone, c.email].filter(Boolean).join(' · ');
        return '<div class="tx-item"><div class="tx-meta"><b>' + esc(c.name) + '</b><span>' + esc(sub || '추가 정보 없음') + '</span>' +
          (c.address ? '<span>' + esc(c.address) + '</span>' : '') + (c.memo ? '<span>' + esc(c.memo) + '</span>' : '') + '</div>' +
          '<div class="tx-act"><button class="btn sm" data-cl-edit="' + escAttr(c.id) + '">' + ic('edit', 13) + ' 고치기</button>' +
          '<button class="btn icon sm quiet" data-cl-del="' + escAttr(c.id) + '" title="지우기" aria-label="지우기">' + ic('trash', 14) + '</button></div></div>';
      }).join('');
      qsa(listHost, '[data-cl-edit]').forEach(function (b) { b.addEventListener('click', function () { var c = loadClients().filter(function (x) { return x.id === b.getAttribute('data-cl-edit'); })[0]; if (c) clientModal(c, render); }); });
      qsa(listHost, '[data-cl-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var c = loadClients().filter(function (x) { return x.id === b.getAttribute('data-cl-del'); })[0]; if (!c) return;
          A().confirmDialog('거래처를 지울까요?', '「' + c.name + '」 정보를 이 브라우저에서 지웁니다.', '지우기', true).then(function (yes) { if (!yes) return; saveClients(loadClients().filter(function (x) { return x.id !== c.id; })); render(); toast('거래처를 지웠습니다.'); });
        });
      });
    }
    qs(body, '#tx-cl-add').addEventListener('click', function () { clientModal(null, render); });
    search.addEventListener('input', render);
    qs(body, '#tx-cl-exp').addEventListener('click', function () {
      var list = loadClients();
      if (!list.length) { toast('내보낼 거래처가 없습니다.'); return; }
      var payload = { app: 'haengbok-doc-vault-clients', version: 1, exportedAt: Date.now(), clients: list };
      A().downloadBlob(new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' }), '행복행정사-거래처-' + todayDash() + '.json');
      toast('거래처 ' + list.length + '곳을 JSON으로 내려받았습니다.');
    });
    var fileIn = qs(body, '#tx-cl-file');
    qs(body, '#tx-cl-imp').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      A().readFileText(f).then(function (txt) {
        var obj = null; try { obj = JSON.parse(txt); } catch (e) { obj = null; }
        var arr = obj && Array.isArray(obj.clients) ? obj.clients : (Array.isArray(obj) ? obj : null);
        if (!arr) { toast('거래처 JSON 파일이 아닙니다.', 'warn'); return; }
        var cur = loadClients(), ids = {}, names = {};
        cur.forEach(function (x) { ids[x.id] = 1; names[trim(x.name)] = 1; });
        var added = 0;
        arr.forEach(function (raw) {
          if (!raw || !trim(raw.name)) return;
          if (names[trim(raw.name)]) return;
          var c = { id: uid('c'), name: trim(raw.name), rep: trim(raw.rep), bizno: trim(raw.bizno), phone: trim(raw.phone), email: trim(raw.email), address: trim(raw.address), memo: trim(raw.memo), createdAt: Date.now(), updatedAt: Date.now() };
          cur.push(c); names[c.name] = 1; added++;
        });
        saveClients(cur); render(); fileIn.value = '';
        toast(added ? '거래처 ' + added + '곳을 가져왔습니다.' : '새로 가져올 거래처가 없습니다(이미 있는 이름은 건너뜀).');
      }).catch(function () { toast('파일을 읽지 못했습니다.', 'warn'); });
    });
    render();
  }

  function clientModal(edit, after) {
    var c = edit || { name: '', rep: '', bizno: '', phone: '', email: '', address: '', memo: '' };
    var bodyHtml = '<p class="modal-note">입력한 내용은 이 브라우저에만 저장됩니다. 상호/성명은 꼭 적어 주세요.</p><div class="form-grid" style="margin-top:10px">' +
      CLIENT_FIELDS.map(function (f) {
        return '<div class="field' + (f[3] ? ' full' : '') + '"><label for="cf-' + f[0] + '">' + esc(f[1]) + '</label><input id="cf-' + f[0] + '" class="input" name="' + f[0] + '" value="' + escAttr(c[f[0]] || '') + '" placeholder="' + escAttr(f[2]) + '" autocomplete="off" spellcheck="false"></div>';
      }).join('') + '</div>';
    A().openModal({ title: edit ? '거래처 고치기' : '새 거래처', body: bodyHtml, actions: [{ label: '취소', value: 'cancel' }, { label: '저장', value: 'ok', kind: 'primary' }] }).then(function (res) {
      if (!res || res.action !== 'ok') return;
      var d = res.data || {};
      var name = trim(d.name);
      if (!name) { toast('상호/성명을 입력하세요.', 'warn'); return; }
      var list = loadClients();
      if (edit) {
        list = list.map(function (x) { return x.id === edit.id ? Object.assign({}, x, { name: name, rep: trim(d.rep), bizno: trim(d.bizno), phone: trim(d.phone), email: trim(d.email), address: trim(d.address), memo: trim(d.memo), updatedAt: Date.now() }) : x; });
      } else {
        list.unshift({ id: uid('c'), name: name, rep: trim(d.rep), bizno: trim(d.bizno), phone: trim(d.phone), email: trim(d.email), address: trim(d.address), memo: trim(d.memo), createdAt: Date.now(), updatedAt: Date.now() });
      }
      if (saveClients(list)) { toast(edit ? '거래처를 고쳤습니다.' : '거래처 「' + name + '」을 저장했습니다.'); if (after) after(); }
    });
  }

  function clientFieldFor(label) {
    var L = String(label || '').replace(/\s+/g, '');
    if (!L) return null;
    if (/사업자.*번호|사업자등록/.test(L)) return 'bizno';
    if (/이메일|메일|e-?mail/i.test(L)) return 'email';
    if (/전화|연락처|휴대폰|핸드폰|tel/i.test(L)) return 'phone';
    if (/주소|소재지/.test(L)) return 'address';
    if (/대표자|대표성명|대표명|^대표$/.test(L)) return 'rep';
    if (/상호|법인명|기관명|회사명|업체명|상호명|의뢰인|성명|이름/.test(L)) return 'name';
    return null;
  }
  T.clientFieldFor = clientFieldFor;

  function applyClientToDoc(doc, c) {
    var d = document.createElement('div');
    d.innerHTML = doc.html;
    var filled = 0, empty = 0;
    Array.prototype.forEach.call(d.querySelectorAll('[data-ph]'), function (el) {
      if (trim((el.textContent || '').replace(/\u00a0/g, ' ')) !== '') return;
      var lab = el.getAttribute('data-label') || el.getAttribute('data-ph') || '';
      var key = clientFieldFor(lab);
      if (!key) return;
      var val = trim(c[key]);
      if (!val) { empty++; return; }
      el.textContent = val;
      filled++;
    });
    if (!filled) {
      toast('채울 수 있는 빈칸이 없습니다. 문서에 이름·대표자·전화·주소 같은 빈칸(data-ph)이 있어야 채워집니다.', 'warn');
      return 0;
    }
    doc.html = A().sanitizeEditable(d.innerHTML);
    doc.updatedAt = Date.now();
    A().persist();
    A().renderContent();
    A().renderInspector();
    toast('「' + c.name + '」 정보로 ' + filled + '칸을 채웠습니다.' + (empty ? ' (거래처 정보가 비어 있어 못 채운 칸 ' + empty + '개)' : ''));
    return filled;
  }
  T.applyClientToDoc = applyClientToDoc;

  function openClientsDoc() {
    var doc = A().activeDoc(); if (!doc) { toast('문서를 연 상태에서 누르세요.', 'warn'); return; }
    A().flushPending();
    var clients = loadClients();
    if (!clients.length) {
      A().openModal({
        title: '거래처 불러오기',
        body: '<p>저장된 거래처가 없습니다. 먼저 <b>실무 도구함 → 거래처 저장함</b>에서 거래처를 저장해 주세요.</p>',
        actions: [{ label: '닫기', value: 'close' }, { label: '거래처 저장함으로', value: 'go', kind: 'primary' }]
      }).then(function (res) { if (res && res.action === 'go') A().go('#/tools/clients'); });
      return;
    }
    var body = '<p class="modal-note">거래처를 고르면 문서에서 <b>비어 있는 빈칸</b> 가운데 이름·대표자·사업자번호·전화·이메일·주소에 해당하는 칸을 거래처 정보로 채웁니다. 이미 적힌 칸은 그대로 둡니다.</p>' +
      '<div class="tx-list" id="tx-cl-pick">' + clients.map(function (c) {
        var sub = [c.rep, c.bizno, c.phone].filter(Boolean).join(' · ') || '추가 정보 없음';
        return '<button type="button" class="tx-item" data-cl-pick="' + escAttr(c.id) + '" style="text-align:left;cursor:pointer"><div class="tx-meta"><b>' + esc(c.name) + '</b><span>' + esc(sub) + '</span></div><span class="tx-tag">채우기</span></button>';
      }).join('') + '</div>';
    A().openModal({
      title: '거래처 불러오기', wide: true, body: body,
      actions: [{ label: '닫기', value: 'close' }],
      onMount: function (back, close) {
        qsa(back, '[data-cl-pick]').forEach(function (b) { b.addEventListener('click', function () { close({ action: 'pick', data: { id: b.getAttribute('data-cl-pick') } }); }); });
      }
    }).then(function (res) {
      if (!res || res.action !== 'pick') return;
      var c = clients.filter(function (x) { return x.id === res.data.id; })[0];
      if (c) applyClientToDoc(doc, c);
    });
  }

  /* ═════════════════════════ 5. 날짜·기한 계산기 ═════════════════════════ */
  /* 2025~2028 대한민국 법정 공휴일·대체공휴일(+ 확정된 선거일·임시공휴일) — 관공서의 공휴일에 관한 규정 기준 */
  var HOLIDAYS = {
    /* 2025 */
    '2025-01-01': '신정', '2025-01-27': '임시공휴일', '2025-01-28': '설날 연휴', '2025-01-29': '설날', '2025-01-30': '설날 연휴',
    '2025-03-01': '삼일절', '2025-03-03': '대체공휴일(삼일절)',
    '2025-05-05': '어린이날·부처님오신날', '2025-05-06': '대체공휴일(어린이날)',
    '2025-06-03': '제21대 대통령선거일', '2025-06-06': '현충일', '2025-08-15': '광복절', '2025-10-03': '개천절',
    '2025-10-05': '추석 연휴', '2025-10-06': '추석', '2025-10-07': '추석 연휴', '2025-10-08': '대체공휴일(추석)', '2025-10-09': '한글날', '2025-12-25': '기독탄신일',
    /* 2026 — 노동절(5/1)·제헌절(7/17) 공휴일 시행, 6/3 지방선거일 */
    '2026-01-01': '신정', '2026-02-16': '설날 연휴', '2026-02-17': '설날', '2026-02-18': '설날 연휴',
    '2026-03-01': '삼일절', '2026-03-02': '대체공휴일(삼일절)', '2026-05-01': '노동절', '2026-05-05': '어린이날',
    '2026-05-24': '부처님오신날', '2026-05-25': '대체공휴일(부처님오신날)', '2026-06-03': '제9회 전국동시지방선거일', '2026-06-06': '현충일',
    '2026-07-17': '제헌절', '2026-08-15': '광복절', '2026-08-17': '대체공휴일(광복절)',
    '2026-09-24': '추석 연휴', '2026-09-25': '추석', '2026-09-26': '추석 연휴', '2026-10-03': '개천절', '2026-10-05': '대체공휴일(개천절)', '2026-10-09': '한글날', '2026-12-25': '기독탄신일',
    /* 2027 — 우주항공청 2027년 월력요항 기준 */
    '2027-01-01': '신정', '2027-02-06': '설날 연휴', '2027-02-07': '설날', '2027-02-08': '설날 연휴', '2027-02-09': '대체공휴일(설날)',
    '2027-03-01': '삼일절', '2027-05-01': '노동절', '2027-05-03': '대체공휴일(노동절)', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-06-06': '현충일',
    '2027-07-17': '제헌절', '2027-07-19': '대체공휴일(제헌절)', '2027-08-15': '광복절', '2027-08-16': '대체공휴일(광복절)',
    '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴', '2027-10-03': '개천절', '2027-10-04': '대체공휴일(개천절)', '2027-10-09': '한글날', '2027-10-11': '대체공휴일(한글날)', '2027-12-25': '기독탄신일', '2027-12-27': '대체공휴일(기독탄신일)',
    /* 2028 — 월력요항 발표 전 예정 기준(국회의원선거일 4/12 반영) */
    '2028-01-01': '신정', '2028-01-26': '설날 연휴', '2028-01-27': '설날', '2028-01-28': '설날 연휴', '2028-03-01': '삼일절', '2028-04-12': '국회의원선거일',
    '2028-05-01': '노동절', '2028-05-02': '부처님오신날', '2028-05-05': '어린이날', '2028-06-06': '현충일', '2028-07-17': '제헌절', '2028-08-15': '광복절',
    '2028-10-02': '추석 연휴', '2028-10-03': '추석·개천절', '2028-10-04': '추석 연휴', '2028-10-05': '대체공휴일(추석·개천절)', '2028-10-09': '한글날', '2028-12-25': '기독탄신일'
  };
  T.HOLIDAYS = HOLIDAYS;
  var DOW_KR = ['일', '월', '화', '수', '목', '금', '토'];
  function ymdOf(ms) { var d = new Date(ms); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  function parseYmd(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trim(s)); if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var t = Date.UTC(y, mo - 1, d), dt = new Date(t);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return t;
  }
  function addDays(ms, n) { return ms + n * 86400000; }
  function dowOf(ms) { return new Date(ms).getUTCDay(); }
  function isHol(ms) { return HOLIDAYS[ymdOf(ms)] || null; }
  function isWorkday(ms) { var w = dowOf(ms); return w !== 0 && w !== 6 && !isHol(ms); }
  function nonWorkReason(ms) { var h = isHol(ms); if (h) return '공휴일(' + h + ')'; var w = dowOf(ms); if (w === 0) return '일요일'; if (w === 6) return '토요일'; return ''; }
  function localTodayMs() { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
  function krDate(ms) { return ymdOf(ms) + ' (' + DOW_KR[dowOf(ms)] + ')'; }
  function dataYearCheck(ms) { var y = new Date(ms).getUTCFullYear(); return y >= 2025 && y <= 2028; }
  T.dateCalc = { ymdOf: ymdOf, parseYmd: parseYmd, addDays: addDays, dowOf: dowOf, isWorkday: isWorkday, isHol: isHol, localTodayMs: localTodayMs };

  function calcPlus(baseMs, n, mode, excludeFirst, rollover) {
    var start = excludeFirst ? addDays(baseMs, 1) : baseMs;
    var res, skipped = [], guard = 0;
    if (mode === 'cal') {
      res = addDays(start, Math.max(0, n - 1));
    } else {
      var cur = start, c = 0;
      if (n <= 0) res = baseMs;
      else {
        while (guard++ < 20000) {
          if (isWorkday(cur)) { c++; if (c === n) { res = cur; break; } }
          else if (cur <= addDays(baseMs, 3 * 365)) skipped.push(cur);
          cur = addDays(cur, 1);
        }
      }
    }
    var finalRes = res, rolled = false, rollSteps = [];
    if (rollover) {
      var g2 = 0;
      while (!isWorkday(finalRes) && g2++ < 60) { rolled = true; rollSteps.push({ ms: finalRes, why: nonWorkReason(finalRes) }); finalRes = addDays(finalRes, 1); }
    }
    return { start: start, raw: res, res: finalRes, rolled: rolled, rollSteps: rollSteps, skipped: skipped };
  }
  T.calcPlus = calcPlus;

  function calcBetween(aMs, bMs) {
    var swapped = false;
    if (bMs < aMs) { var t = aMs; aMs = bMs; bMs = t; swapped = true; }
    var cal = Math.round((bMs - aMs) / 86400000);
    var work = 0, hol = 0, we = 0, holNames = [];
    for (var d = addDays(aMs, 1); d <= bMs; d = addDays(d, 1)) {
      if (isWorkday(d)) work++;
      else { var h = isHol(d); if (h) { hol++; holNames.push(ymdOf(d) + ' ' + h); } else we++; }
    }
    return { cal: cal, work: work, hol: hol, weekend: we, holNames: holNames, swapped: swapped };
  }
  T.calcBetween = calcBetween;

  var DATE_PRESETS = [
    { label: '행정심판 청구 90일', days: 90, mode: 'cal' },
    { label: '행정소송 제소 90일', days: 90, mode: 'cal' },
    { label: '이의신청 60일', days: 60, mode: 'cal' },
    { label: '정보공개 처리 10일(근무일)', days: 10, mode: 'work' },
    { label: '내용증명 회신 7일', days: 7, mode: 'cal' },
    { label: '내용증명 회신 14일', days: 14, mode: 'cal' }
  ];

  T.registerTool({
    id: 'date', ord: 5, name: '날짜 · 기한 계산기', icon: 'clock', tag: '2025~2028 공휴일 내장 · 초일 불산입 · 말일 순연',
    desc: '2025~2028년 대한민국 법정 공휴일·대체공휴일을 넣고 계산합니다. 기준일에서 N일 뒤(달력일/근무일), 두 날짜 사이 기간, 민법상 초일 불산입과 말일이 공휴일이면 다음 영업일로 넘기는 순연까지 한 번에 확인합니다.',
    mount: mountDateTool
  });

  function mountDateTool(body) {
    var today = ymdOf(localTodayMs());
    body.innerHTML = '<div class="tx-grid-2">' +
      '<section class="card">' +
        '<h3 class="tx-h">① 기준일 + N일</h3>' +
        '<div class="tx-field-row"><div class="tx-field"><label for="tx-dt-base">기준일</label><input type="date" id="tx-dt-base" class="input" value="' + today + '"></div>' +
        '<div class="tx-field"><label for="tx-dt-days">N일</label><input type="number" id="tx-dt-days" class="input" min="1" max="3650" value="10"></div>' +
        '<div class="tx-field"><label for="tx-dt-mode">셈 방식</label><select id="tx-dt-mode" class="select"><option value="cal">달력일 (주말·공휴일 포함)</option><option value="work">근무일 (토·일·공휴일 빼고)</option></select></div></div>' +
        '<div class="tx-row top"><label class="tx-inline"><input type="checkbox" id="tx-dt-excl" checked> 초일 불산입 (민법 제159조 · 기준일 다음 날부터 셈)</label></div>' +
        '<div class="tx-row"><label class="tx-inline"><input type="checkbox" id="tx-dt-roll" checked> 말일이 주말·공휴일이면 다음 영업일로 순연 (민법 제161조)</label></div>' +
        '<div class="tx-row top"><button class="btn primary" id="tx-dt-run">계산하기</button><span class="tx-sub">Enter를 눌러도 계산됩니다.</span></div>' +
        '<div id="tx-dt-out"></div>' +
      '</section>' +
      '<section class="card">' +
        '<h3 class="tx-h">② 두 날짜 사이 기간</h3>' +
        '<div class="tx-field-row"><div class="tx-field"><label for="tx-dt-a">시작일</label><input type="date" id="tx-dt-a" class="input" value="' + today + '"></div>' +
        '<div class="tx-field"><label for="tx-dt-b">종료일</label><input type="date" id="tx-dt-b" class="input" value="' + ymdOf(addDays(localTodayMs(), 30)) + '"></div></div>' +
        '<div class="tx-row top"><button class="btn primary" id="tx-dt-brun">기간 계산</button></div>' +
        '<div id="tx-dt-bout"></div>' +
        '<p class="tx-note">기산일(시작일) 다음 날부터 종료일까지를 셉니다(초일 불산입). 근무일은 토·일요일과 아래 공휴일을 뺀 날입니다.</p>' +
      '</section>' +
    '</div>' +
    '<section class="card" style="margin-top:12px">' +
      '<h3 class="tx-h">③ 행정사 자주 쓰는 기한 <span class="tx-tag">누르면 바로 세팅</span></h3>' +
      '<p class="tx-p">기준일(①의 기준일)에서 시작해 초일 불산입·말일 순연을 켠 상태로 계산합니다. 실제 사건에서는 처분·도달한 날과 법령의 기산 규정을 한 번 더 확인하세요.</p>' +
      '<div id="tx-dt-presets">' + DATE_PRESETS.map(function (p, i) { return '<button class="tx-wl" data-dt-preset="' + i + '">' + esc(p.label) + '</button>'; }).join('') + '</div>' +
    '</section>' +
    '<details class="tx-details"><summary>내장 공휴일 목록 보기 (2025~2028년)</summary><div class="tx-details-body">' +
      '<div class="tx-row" style="margin-bottom:6px"><label class="tx-inline">연도 <select id="tx-dt-hyear" class="select" style="height:30px;font-size:12.5px;width:auto"><option>2025</option><option>2026</option><option selected>2027</option><option>2028</option></select></label></div>' +
      '<div id="tx-dt-hlist"></div>' +
      '<p class="tx-note">관공서의 공휴일에 관한 규정(2026년 개정: 노동절 5/1·제헌절 7/17 공휴일)과 우주항공청 월력요항을 기준으로 넣었습니다. 2025년 임시공휴일(1/27)·대통령선거일(6/3), 2026년 지방선거일(6/3), 2028년 국회의원선거일(4/12)이 들어 있고, 그 밖의 임시공휴일은 정해지는 대로 생기므로 빠져 있습니다. 2028년은 월력요항 발표 전 예정 기준입니다.</p>' +
    '</div></details>';

    var $b = function (id) { return qs(body, '#' + id); };
    function readBase() { var v = parseYmd($b('tx-dt-base').value); return v == null ? localTodayMs() : v; }
    function run() {
      var base = readBase(); var n = Math.floor(+$b('tx-dt-days').value || 0);
      var mode = $b('tx-dt-mode').value; var ex = $b('tx-dt-excl').checked; var ro = $b('tx-dt-roll').checked;
      var out = $b('tx-dt-out');
      if (n < 1) { out.innerHTML = '<div class="tx-result">N일은 1 이상의 숫자로 넣어 주세요.</div>'; return; }
      var r = calcPlus(base, n, mode, ex, ro);
      var h = '<div class="tx-result"><span class="tx-sub" style="font-weight:700;color:var(--muted)">결과일</span><span class="tx-big">' + krDate(r.res) + '</span><ul>';
      h += '<li>기준일 <b>' + krDate(base) + '</b> · 초일 ' + (ex ? '불산입 → <b>' + krDate(r.start) + '</b>부터 셈' : '산입 → 기준일부터 셈') + '</li>';
      h += '<li>' + (mode === 'work' ? '근무일(토·일·공휴일 제외)' : '달력일') + ' <b>' + n + '일</b> 째' + (r.rolled ? '는 ' + krDate(r.raw) + ' — ' + r.rollSteps.map(function (s) { return s.why; }).join(' → ') + '이라 다음 영업일로 순연' : '') + '</li>';
      if (mode === 'work') {
        var skipDays = Math.round((r.res - r.start) / 86400000) + 1 - n;
        h += '<li>그사이 건너뛴 주말·공휴일 <b>' + Math.max(0, skipDays) + '일</b>';
        if (r.skipped.length) {
          var holSkip = r.skipped.filter(function (d) { return !!isHol(d); });
          if (holSkip.length) h += ' (공휴일: ' + holSkip.slice(0, 6).map(function (d) { return ymdOf(d).slice(5).replace('-', '/') + ' ' + isHol(d); }).join(', ') + (holSkip.length > 6 ? ' 외' : '') + ')';
        }
        h += '</li>';
      }
      if (!dataYearCheck(base) || !dataYearCheck(r.res)) h += '<li>내장 공휴일 데이터는 2025~2028년만 반영되었습니다. 그 밖의 연도는 토·일요일만 뺐습니다.</li>';
      h += '</ul></div>';
      out.innerHTML = h;
    }
    function runBetween() {
      var a = parseYmd($b('tx-dt-a').value), b = parseYmd($b('tx-dt-b').value);
      var out = $b('tx-dt-bout');
      if (a == null || b == null) { out.innerHTML = '<div class="tx-result">두 날짜를 모두 골라 주세요.</div>'; return; }
      var r = calcBetween(a, b);
      var h = '<div class="tx-result"><span class="tx-sub" style="font-weight:700;color:var(--muted)">두 날짜 사이</span><span class="tx-big">' + r.cal + '일</span><ul>' +
        '<li>' + (r.swapped ? '종료일이 더 빨라 두 날짜를 바꿔 셈 · ' : '') + '달력일 <b>' + r.cal + '일</b> (기산일 다음 날부터 종료일까지, ' + krDate(b) + ' 포함)</li>' +
        '<li>그중 근무일 <b>' + r.work + '일</b> · 주말 ' + r.weekend + '일 · 공휴일 ' + r.hol + '일' + (r.holNames.length ? ' (' + r.holNames.slice(0, 6).join(', ') + (r.holNames.length > 6 ? ' 외' : '') + ')' : '') + '</li></ul></div>';
      out.innerHTML = h;
    }
    function renderHolidayList() {
      var y = $b('tx-dt-hyear').value;
      var keys = Object.keys(HOLIDAYS).filter(function (k) { return k.slice(0, 4) === y; }).sort();
      $b('tx-dt-hlist').innerHTML = '<table class="tx-holiday-tbl">' + keys.map(function (k) {
        var ms = parseYmd(k);
        var cls = dowOf(ms) === 0 ? ' class="sun"' : '';
        return '<tr' + cls + '><td>' + k.slice(5).replace('-', '월 ') + '일</td><td>' + esc(HOLIDAYS[k]) + '</td><td>' + DOW_KR[dowOf(ms)] + '</td></tr>';
      }).join('') + '</table>';
    }
    $b('tx-dt-run').addEventListener('click', run);
    $b('tx-dt-brun').addEventListener('click', runBetween);
    ['tx-dt-base', 'tx-dt-days', 'tx-dt-mode', 'tx-dt-excl', 'tx-dt-roll'].forEach(function (id) {
      $b(id).addEventListener('change', run);
      $b(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    });
    $b('tx-dt-days').addEventListener('input', function () { /* change 때만 계산 */ });
    qsa(body, '[data-dt-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = DATE_PRESETS[+btn.getAttribute('data-dt-preset')];
        $b('tx-dt-days').value = p.days; $b('tx-dt-mode').value = p.mode;
        $b('tx-dt-excl').checked = true; $b('tx-dt-roll').checked = true;
        run();
        toast('「' + p.label + '」 세팅으로 계산했습니다.');
      });
    });
    $b('tx-dt-hyear').addEventListener('change', renderHolidayList);
    renderHolidayList();
    run(); runBetween();
  }

  /* ═════════════════════════ 7-1. 서류 속 기한 찾기 ═════════════════════════ */
  T.registerTool({
    id: 'deadlines', ord: 7, name: '서류 속 기한 찾기', icon: 'clock', tag: '날짜·까지·기한·마감 줄 추출 · D-Day',
    desc: '서류 본문을 붙여넣거나 내 문서·파일(.txt, .md, .html, .pdf)을 불러오면 날짜와 「까지·기한·마감」이 들어간 줄만 뽑아 D-Day와 함께 보여 줍니다.',
    mount: mountDeadlinesTool
  });

  var DL_KW_RE = /(까지|기한|마감|기일|소멸|제출|회신|납부|신고|만료|유효|마침|접수|도달|보정)/;

  function findDatesInLine(line, refYear) {
    var found = [], used = [];
    function overlaps(a, b) { for (var i = 0; i < used.length; i++) if (a < used[i][1] && b > used[i][0]) return true; return false; }
    function push(idx, len, y, m, d) {
      if (overlaps(idx, idx + len)) return;
      used.push([idx, idx + len]);
      var ms = null;
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) { var t = Date.UTC(y, m - 1, d), dt = new Date(t); if (dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) ms = t; }
      found.push({ index: idx, y: y, m: m, d: d, raw: line.slice(idx, idx + len), ms: ms });
    }
    var re, m;
    re = /(\d{4})\s*([-./])\s*(\d{1,2})\s*\2\s*(\d{1,2})/g;
    while ((m = re.exec(line))) push(m.index, m[0].length, +m[1], +m[3], +m[4]);
    re = /(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    while ((m = re.exec(line))) push(m.index, m[0].length, +m[1], +m[2], +m[3]);
    re = /(^|[^\d])(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    while ((m = re.exec(line))) { var lead = m[1].length; push(m.index + lead, m[0].length - lead, refYear, +m[2], +m[3]); }
    re = /(^|[^\d])(\d{1,2})\s*\/\s*(\d{1,2})(?![\d])/g;
    while ((m = re.exec(line))) { var lead2 = m[1].length; push(m.index + lead2, m[0].length - lead2, refYear, +m[2], +m[3]); }
    found.sort(function (a, b) { return a.index - b.index; });
    return found;
  }
  T.findDatesInLine = findDatesInLine;

  function extractDeadlines(text, todayMs, refYear) {
    var lines = String(text || '').split(/\r?\n/);
    var res = [];
    lines.forEach(function (raw, li) {
      var line = raw.replace(/[ \t\u00a0]+/g, ' ').trim();
      if (!line) return;
      var dates = findDatesInLine(line, refYear).filter(function (d) { return d.ms != null; });
      var kw = DL_KW_RE.test(line);
      if (!dates.length && !kw) return;
      var last = dates.length ? dates[dates.length - 1] : null;
      res.push({ line: line, lineNo: li + 1, dates: dates, kw: kw, ms: last ? last.ms : null });
    });
    res.sort(function (a, b) {
      if (a.ms != null && b.ms != null) return a.ms - b.ms;
      if (a.ms != null) return -1;
      if (b.ms != null) return 1;
      return a.lineNo - b.lineNo;
    });
    return res;
  }
  T.extractDeadlines = extractDeadlines;

  function mountDeadlinesTool(body) {
    var docs = A().state().docs.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    var today = ymdOf(localTodayMs());
    body.innerHTML = '<div class="card">' +
      '<div class="tx-row"><label class="tx-inline">내 문서 <select id="tx-dl-doc" class="select" style="height:32px;font-size:12.5px;width:auto;max-width:240px"><option value="">— 문서 고르기 —</option>' +
        docs.map(function (d) { return '<option value="' + escAttr(d.id) + '">' + esc(d.title) + '</option>'; }).join('') + '</select></label>' +
        '<input type="file" id="tx-dl-file" accept=".txt,.md,.html,.htm,.pdf,text/plain" class="tx-hidden-file"><button class="btn sm" id="tx-dl-pick">' + ic('upload', 13) + ' 파일 불러오기 (.txt .md .html .pdf)</button>' +
        '<span class="tx-sub" id="tx-dl-fname"></span></div>' +
      '<label class="tx-field">서류 내용<textarea id="tx-dl-text" class="textarea" rows="7" placeholder="서류 본문을 붙여넣거나 위에서 내 문서·파일을 고르세요. 예: 2027년 1월 15일까지 의견서를 제출하여야 한다." spellcheck="false"></textarea></label>' +
      '<div class="tx-row top"><label class="tx-inline">오늘 기준일 <input type="date" id="tx-dl-today" class="input" style="width:auto;height:32px" value="' + today + '"></label>' +
        '<button class="btn primary" id="tx-dl-run">' + ic('clock', 14) + ' 기한 찾기</button></div>' +
      '<div id="tx-dl-out"></div>' +
    '</div>';
    var $b = function (id) { return qs(body, '#' + id); };
    var textEl = $b('tx-dl-text'), outEl = $b('tx-dl-out');
    var last = [];
    var docSel = $b('tx-dl-doc');
    docSel.addEventListener('change', function () {
      var d = A().getDoc(docSel.value); if (!d) return;
      textEl.value = A().htmlToText(d.html);
      $b('tx-dl-fname').textContent = '「' + d.title + '」 불러옴';
      run();
    });
    var fileIn = $b('tx-dl-file');
    $b('tx-dl-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      $b('tx-dl-fname').textContent = f.name;
      var ext = extOf(f.name);
      if (ext === 'pdf') {
        outEl.innerHTML = '<div class="tx-progress">PDF에서 글자를 뽑는 중…</div>';
        readFileBytes(f).then(function (buf) { return loadLib('pdfjs').then(function (pdfjsLib) { return pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; }); })
          .then(async function (pdf) {
            var texts = [];
            for (var i = 1; i <= pdf.numPages; i++) {
              var pg = await pdf.getPage(i); var tc = await pg.getTextContent();
              var s = ''; (tc.items || []).forEach(function (it) { s += (it.str || '') + (it.hasEOL ? '\n' : ' '); });
              texts.push(s);
            }
            textEl.value = texts.join('\n');
            run();
          }).catch(function (err) { outEl.innerHTML = '<div class="tx-libwarn">PDF에서 글자를 뽑지 못했습니다. ' + esc(err && err.message ? err.message : '') + '</div>'; });
      } else {
        readFileBytes(f).then(function (buf) {
          var txt = decodeTextAuto(buf);
          if (ext === 'html' || ext === 'htm') txt = A().htmlToText(txt);
          textEl.value = txt; run();
        });
      }
    });
    function run() {
      var text = textEl.value;
      if (!trim(text)) { outEl.innerHTML = '<div class="tx-empty">서류 내용을 붙여넣거나 내 문서·파일을 고르세요.</div>'; last = []; return; }
      var tms = parseYmd($b('tx-dl-today').value); if (tms == null) tms = localTodayMs();
      var refYear = new Date(tms).getUTCFullYear();
      last = extractDeadlines(text, tms, refYear);
      if (!last.length) { outEl.innerHTML = '<div class="tx-empty">날짜나 기한 표현이 들어간 줄을 찾지 못했습니다.</div>'; return; }
      var h = '<div class="tx-result" style="margin-top:12px"><div class="tx-row" style="justify-content:space-between"><span>기한 <b>' + last.length + '</b>줄 · 기준일 ' + krDate(tms) + '</span><span class="tx-row"><button class="btn sm" data-dl-copy="1">' + ic('copy', 13) + ' 복사</button><button class="btn sm" data-dl-txt="1">' + ic('download', 13) + ' TXT</button></span></div><div class="tx-list">';
      last.forEach(function (it) {
        var dday = '', cls = 'tx-dday';
        if (it.ms != null) {
          var diff = Math.round((it.ms - tms) / 86400000);
          if (diff === 0) { dday = '오늘 D-day'; cls += ' soon'; }
          else if (diff > 0) { dday = 'D−' + diff; if (diff <= 7) cls += ' soon'; }
          else { dday = 'D+' + (-diff); cls += ' past'; }
        } else { dday = '날짜 없음'; cls += ' past'; }
        var meta = [];
        if (it.ms != null) meta.push(krDate(it.ms) + ' 기한');
        if (it.dates.length > 1) meta.push('줄 안 날짜: ' + it.dates.map(function (x) { return x.raw.trim(); }).join(', '));
        if (it.kw) meta.push('기한 표현 있음');
        h += '<div class="tx-dl-item"><span class="' + cls + '">' + dday + '</span><div class="tx-dl-main"><div class="tx-dl-text">' + esc(it.line.length > 160 ? it.line.slice(0, 160) + '…' : it.line) + '</div><div class="tx-dl-meta">' + esc(meta.join(' · ')) + '</div></div></div>';
      });
      h += '</div></div>';
      outEl.innerHTML = h;
      var lines = last.map(function (it) {
        var dday = it.ms == null ? '날짜 없음' : (Math.round((it.ms - tms) / 86400000) === 0 ? '오늘 D-day' : (it.ms > tms ? 'D−' + Math.round((it.ms - tms) / 86400000) : 'D+' + Math.round((tms - it.ms) / 86400000)));
        return '[' + dday + '] ' + (it.ms != null ? krDate(it.ms) : '-') + ' · ' + it.line;
      }).join('\n');
      var copyB = qs(outEl, '[data-dl-copy]'), txtB = qs(outEl, '[data-dl-txt]');
      if (copyB) copyB.addEventListener('click', function () { A().copyText(lines).then(function () { toast('기한 목록을 복사했습니다.'); }, function () { toast('복사하지 못했습니다.', 'warn'); }); });
      if (txtB) txtB.addEventListener('click', function () { A().downloadBlob(new Blob(['\ufeff' + lines], { type: 'text/plain;charset=utf-8' }), '기한목록_' + ymdOf(tms) + '.txt'); toast('TXT로 내려받았습니다.'); });
    }
    $b('tx-dl-run').addEventListener('click', run);
    $b('tx-dl-today').addEventListener('change', run);
  }

  /* ═════════════════════════ 7-2. 압축파일(ZIP) 풀기 ═════════════════════════ */
  T.registerTool({
    id: 'zip', ord: 8, name: '압축파일(ZIP) 풀기', icon: 'folder', tag: '.zip 목록 · 개별 다운로드 · 글자 미리보기',
    desc: '.zip 파일을 설치 없이 브라우저에서 열어 안의 파일 목록과 용량을 보여 주고, 필요한 파일만 골라 내려받게 합니다. 글자 파일(.txt·.csv·.md·.xml·.json)은 내용을 바로 미리 볼 수 있습니다.',
    mount: mountZipTool
  });

  function mountZipTool(body) {
    body.innerHTML = '<div class="card">' +
      '<div class="tx-row"><input type="file" id="tx-zip-file" accept=".zip,application/zip,application/x-zip-compressed" class="tx-hidden-file"><button class="btn primary" id="tx-zip-pick">' + ic('upload', 14) + ' ZIP 파일 고르기</button><span class="tx-sub" id="tx-zip-name">고른 ZIP 파일 없음</span></div>' +
      '<div id="tx-zip-out"></div>' +
    '</div>';
    var fileIn = qs(body, '#tx-zip-file'), out = qs(body, '#tx-zip-out');
    qs(body, '#tx-zip-pick').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      qs(body, '#tx-zip-name').textContent = f.name;
      out.innerHTML = '<div class="tx-progress">ZIP을 여는 중…</div>';
      readFileBytes(f).then(function (buf) { return loadLib('jszip').then(function (JSZip) { return JSZip.loadAsync(buf); }); }).then(function (zip) {
        var entries = [];
        zip.forEach(function (path, entry) { if (!entry.dir) entries.push(entry); });
        entries.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
        var total = 0;
        entries.forEach(function (e) { var sz = e._data && e._data.uncompressedSize; if (typeof sz === 'number') total += sz; });
        if (!entries.length) { out.innerHTML = '<div class="tx-empty">이 ZIP 안에는 파일이 없습니다.</div>'; return; }
        var max = 400;
        var h = '<div class="tx-result" style="margin-top:12px"><div class="tx-row" style="justify-content:space-between"><span>파일 <b>' + entries.length + '</b>개' + (total ? ' · 펼친 용량 약 ' + fmtBytes(total) : '') + '</span><span class="tx-sub">' + esc(f.name) + '</span></div><div class="tx-list">';
        entries.slice(0, max).forEach(function (e, i) {
          var sz = e._data && e._data.uncompressedSize;
          var isText = /\.(txt|csv|md|json|xml|html?|log)$/i.test(e.name);
          h += '<div class="tx-item"><div class="tx-meta"><b>' + esc(e.name) + '</b><span>' + (typeof sz === 'number' ? fmtBytes(sz) : '용량 정보 없음') + '</span></div>' +
            '<div class="tx-act">' + (isText ? '<button class="btn sm" data-zip-view="' + i + '">' + ic('eye', 13) + ' 보기</button>' : '') +
            '<button class="btn sm" data-zip-dl="' + i + '">' + ic('download', 13) + ' 저장</button></div></div>';
        });
        h += '</div>' + (entries.length > max ? '<p class="tx-note">목록이 많아 앞의 ' + max + '개만 보여 줍니다.</p>' : '') + '</div>';
        out.innerHTML = h;
        qsa(out, '[data-zip-dl]').forEach(function (b) {
          b.addEventListener('click', function () {
            var e = entries[+b.getAttribute('data-zip-dl')]; if (!e) return;
            b.disabled = true;
            e.async('blob').then(function (blob) {
              A().downloadBlob(blob, A().safeFileName(e.name.split('/').pop() || 'file'));
              b.disabled = false;
            }, function () { b.disabled = false; toast('파일을 꺼내지 못했습니다.', 'warn'); });
          });
        });
        qsa(out, '[data-zip-view]').forEach(function (b) {
          b.addEventListener('click', function () {
            var e = entries[+b.getAttribute('data-zip-view')]; if (!e) return;
            e.async('string').then(function (txt) {
              var cut = txt.length > 8000;
              A().openModal({ title: e.name.split('/').pop(), wide: true, body: '<pre class="tx-pretext">' + esc(txt.slice(0, 8000)) + '</pre>' + (cut ? '<p class="tx-note">앞 8,000자만 보여 줍니다. 전체는 「저장」으로 내려받으세요.</p>' : ''), actions: [{ label: '닫기', value: 'close' }] });
            }, function () { toast('글자로 읽지 못했습니다.', 'warn'); });
          });
        });
      }).catch(function (err) {
        var msg = err && err.message ? err.message : '';
        out.innerHTML = '<div class="tx-libwarn">ZIP을 열지 못했습니다. ' + (/password|encrypt/i.test(msg) ? '암호가 걸린 ZIP은 열 수 없습니다.' : 'ZIP 파일이 맞는지, 인터넷 연결(라이브러리 로드)이 되는지 확인해 주세요.') + (msg ? ' <span style="display:block;font-size:11px;opacity:.75;margin-top:2px">' + esc(msg) + '</span>' : '') + '</div>';
      });
    });
  }

  /* ═════════════════════════ 7-4. 표 → 엑셀 (CSV · XLSX) ═════════════════════════ */
  T.registerTool({
    id: 'sheet', ord: 10, name: '표 → 엑셀 (CSV · XLSX)', icon: 'download', tag: '문서 표 미리보기 · XLSX · CSV',
    desc: '내 문서에 들어 있는 표를 읽어 한 번에 엑셀(.xlsx, 표마다 시트)이나 CSV로 내려받습니다. 문서 편집기의 「⋯ → 표 → 엑셀」으로도 바로 받을 수 있습니다.',
    mount: mountSheetTool
  });

  function tableToAoa(tbl) {
    var rows = Array.prototype.slice.call(tbl.rows || []);
    var grid = [];
    rows.forEach(function (r, ri) {
      grid[ri] = grid[ri] || [];
      var ci = 0;
      Array.prototype.forEach.call(r.cells, function (c) {
        while (grid[ri][ci] !== undefined) ci++;
        var text = A().cellText(c).replace(/\u00a0/g, ' ');
        var cs = Math.max(1, Math.min(60, c.colSpan || 1)), rs = Math.max(1, Math.min(500, c.rowSpan || 1));
        for (var rr = 0; rr < rs; rr++) {
          grid[ri + rr] = grid[ri + rr] || [];
          for (var cc = 0; cc < cs; cc++) grid[ri + rr][ci + cc] = (rr === 0 && cc === 0) ? text : '';
        }
        ci += cs;
      });
    });
    var maxLen = 0;
    grid.forEach(function (r) { if (r && r.length > maxLen) maxLen = r.length; });
    return grid.map(function (r) { var o = []; for (var i = 0; i < maxLen; i++) o.push(r && r[i] !== undefined ? r[i] : ''); return o; });
  }
  function docTables(html) {
    var d = document.createElement('div'); d.innerHTML = html || '';
    return Array.prototype.slice.call(d.querySelectorAll('table')).map(tableToAoa);
  }
  T.docTables = docTables;

  function toCsvText(aoa) {
    return '\ufeff' + aoa.map(function (row) {
      return row.map(function (v) { var s = String(v == null ? '' : v); if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"'; return s; }).join(',');
    }).join('\r\n');
  }
  T.toCsvText = toCsvText;

  async function tablesToXlsx(tables, name) {
    var XLSX;
    try { XLSX = await loadLib('xlsx'); } catch (e) { toast('엑셀 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', 'warn'); return false; }
    try {
      var wb = XLSX.utils.book_new();
      tables.forEach(function (aoa, i) {
        var ws = XLSX.utils.aoa_to_sheet(aoa);
        XLSX.utils.book_append_sheet(wb, ws, ('표' + (i + 1)).slice(0, 31));
      });
      var out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      A().downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), A().safeFileName(name || '표') + '.xlsx');
      return true;
    } catch (e) { toast('엑셀 파일을 만들지 못했습니다: ' + (e && e.message ? e.message : e), 'warn'); return false; }
  }
  T.tablesToXlsx = tablesToXlsx;

  async function exportTablesXlsx(doc) {
    if (!doc) { toast('문서를 찾지 못했습니다.', 'warn'); return; }
    A().flushPending();
    var tables = docTables(doc.html).filter(function (t) { return t.length; });
    if (!tables.length) { toast('이 문서에는 내보낼 표가 없습니다.', 'warn'); return; }
    var ok = await tablesToXlsx(tables, baseName(doc.title) + '_표');
    if (ok) toast('표 ' + tables.length + '개를 엑셀(.xlsx)로 내려받았습니다.');
  }
  T.exportTablesXlsx = exportTablesXlsx;

  function aoaPreviewTable(aoa, maxRows, maxCols) {
    var rows = aoa.slice(0, maxRows || 6).map(function (r) { return r.slice(0, maxCols || 8); });
    return '<div style="overflow-x:auto"><table class="tx-prev-table">' + rows.map(function (r, ri) {
      return '<tr' + (ri === 0 ? ' class="hdr"' : '') + '>' + r.map(function (c) { return '<td>' + esc(String(c).length > 60 ? String(c).slice(0, 60) + '…' : c) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</table></div>';
  }

  function mountSheetTool(body) {
    var docs = A().state().docs.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    if (!docs.length) { body.innerHTML = '<div class="tx-empty">아직 만든 문서가 없습니다. 양식으로 문서를 만들어 표를 넣은 뒤 다시 오세요.</div>'; return; }
    var curDoc = A().activeDoc();
    var selId = curDoc ? curDoc.id : docs[0].id;
    body.innerHTML = '<div class="card"><div class="tx-row"><label class="tx-inline">문서 <select id="tx-sh-doc" class="select" style="height:34px;font-size:13px;width:auto;max-width:340px">' +
      docs.map(function (d) { return '<option value="' + escAttr(d.id) + '"' + (d.id === selId ? ' selected' : '') + '>' + esc(d.title) + ' (' + A().fmtDot(d.updatedAt) + ')</option>'; }).join('') + '</select></label>' +
      '<button class="btn primary" id="tx-sh-xlsx">' + ic('download', 14) + ' 모든 표 XLSX로 저장</button></div><div id="tx-sh-out"></div></div>';
    var sel = qs(body, '#tx-sh-doc'), out = qs(body, '#tx-sh-out');
    var tables = [];
    function render() {
      var doc = A().getDoc(sel.value); tables = doc ? docTables(doc.html).filter(function (t) { return t.length; }) : [];
      if (!tables.length) { out.innerHTML = '<div class="tx-empty">이 문서에는 표가 없습니다. 문서 편집기에서 표를 넣거나 다른 문서를 골라 주세요.</div>'; return; }
      out.innerHTML = '<p class="tx-note">표 ' + tables.length + '개를 찾았습니다. 표마다 엑셀 시트 하나로 저장됩니다.</p><div class="tx-list">' + tables.map(function (t, i) {
        return '<div class="tx-item" style="display:block"><div class="tx-row" style="justify-content:space-between"><b style="font-size:12.8px">표 ' + (i + 1) + ' · ' + t.length + '행 × ' + (t[0] ? t[0].length : 0) + '열</b><button class="btn sm" data-sh-csv="' + i + '">' + ic('download', 13) + ' CSV</button></div><div style="margin-top:6px">' + aoaPreviewTable(t, 5, 8) + '</div>' + (t.length > 5 || (t[0] && t[0].length > 8) ? '<div class="tx-sub" style="margin-top:4px">미리보기는 앞 5행 × 8열까지만 보여 줍니다.</div>' : '') + '</div>';
      }).join('') + '</div>';
      qsa(out, '[data-sh-csv]').forEach(function (b) {
        b.addEventListener('click', function () {
          var doc = A().getDoc(sel.value); var i = +b.getAttribute('data-sh-csv'); var t = tables[i]; if (!t) return;
          A().downloadBlob(new Blob([toCsvText(t)], { type: 'text/csv;charset=utf-8' }), A().safeFileName(baseName(doc.title) + '_표' + (i + 1)) + '.csv');
          toast('표 ' + (i + 1) + '을 CSV로 내려받았습니다.');
        });
      });
    }
    sel.addEventListener('change', render);
    qs(body, '#tx-sh-xlsx').addEventListener('click', function () {
      if (!tables.length) { toast('내보낼 표가 없습니다.', 'warn'); return; }
      var doc = A().getDoc(sel.value);
      tablesToXlsx(tables, baseName(doc ? doc.title : '표') + '_표').then(function (ok) { if (ok) toast('표 ' + tables.length + '개를 엑셀(.xlsx)로 내려받았습니다.'); });
    });
    render();
  }

  /* ═════════════════════════ 6-3. 보내기 전 점검 ═════════════════════════ */
  function checkBlankSection(doc) {
    var d = document.createElement('div'); d.innerHTML = doc.html;
    var items = [];
    Array.prototype.forEach.call(d.querySelectorAll('[data-ph]'), function (el) {
      if ((el.textContent || '').replace(/\u00a0/g, ' ').trim() === '' && !el.querySelector('img, table')) items.push((el.getAttribute('data-label') || el.getAttribute('data-ph') || '빈칸').trim());
    });
    var text = d.textContent || '';
    var tokens = [];
    [['[입력]', '[입력]'], ['〇〇', '〇〇'], ['○○', '○○']].forEach(function (t) { var c = text.split(t[0]).length - 1; if (c > 0) tokens.push(t[1] + ' ' + c + '곳'); });
    var total = items.length + tokens.reduce(function (a, t) { return a + (+(/(\d+)곳/.exec(t) || [0, 0])[1]); }, 0);
    var list = [];
    if (items.length) list.push('비어 있는 빈칸(data-ph) ' + items.length + '곳: ' + items.slice(0, 8).map(function (s) { return '「' + s + '」'; }).join(', ') + (items.length > 8 ? ' 외' : ''));
    if (tokens.length) list.push('글 안에 남은 자리표시 말: ' + tokens.join(', '));
    return { key: 'blank', title: '남은 빈칸', status: total ? 'warn' : 'ok', items: list, okText: '비어 있는 빈칸이 없습니다.' };
  }
  function checkPrivacySection(doc) {
    var text = A().htmlToText(doc.html);
    var hits = T.detectSensitive ? T.detectSensitive(text) : [];
    var byType = {};
    hits.forEach(function (h) { (byType[h.type] = byType[h.type] || []).push(h); });
    var items = Object.keys(byType).map(function (k) { return k + ' ' + byType[k].length + '건 — 예: ' + byType[k][0].masked; });
    return { key: 'privacy', title: '주민번호·연락처·계좌·이메일 노출', status: hits.length ? 'bad' : 'ok', items: items, okText: '주민등록번호·전화번호·계좌번호·이메일·사업자번호가 발견되지 않았습니다.' };
  }
  function checkDateSection(doc) {
    var text = A().htmlToText(doc.html);
    var bad = [], kinds = {}, m;
    function vadd(y, mo, d, raw, sep, kind) {
      kinds[kind] = 1;
      var t = Date.UTC(y, mo - 1, d), dt = new Date(t);
      if (mo < 1 || mo > 12 || d < 1 || d > 31 || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) bad.push(raw.trim());
    }
    var re1 = /(\d{4})\s*([-./])\s*(\d{1,2})\s*\2\s*(\d{1,2})/g;
    while ((m = re1.exec(text))) vadd(+m[1], +m[3], +m[4], m[0], m[2], m[2] === '-' ? '하이픈(-)' : m[2] === '.' ? '점(.)' : '빗금(/)');
    var re2 = /(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    while ((m = re2.exec(text))) vadd(+m[1], +m[2], +m[3], m[0], '년', '한글(년·월·일)');
    var kindNames = Object.keys(kinds);
    var items = [];
    if (bad.length) items.push('달력에 없는 날짜 ' + bad.length + '곳: ' + bad.slice(0, 6).join(', ') + (bad.length > 6 ? ' 외' : ''));
    if (kindNames.length >= 2) items.push('날짜 표기가 섞여 있습니다: ' + kindNames.join(', '));
    var status = bad.length ? 'bad' : (kindNames.length >= 2 ? 'warn' : 'ok');
    return { key: 'date', title: '날짜 형식', status: status, items: items, okText: kindNames.length ? '날짜 ' + kindNames.join(', ') + ' 표기 — 잘못된 날짜가 없습니다.' : '날짜 표기가 없습니다.' };
  }
  function checkAmountSection(doc) {
    var text = A().htmlToText(doc.html);
    var issues = [], seen = {}, forms = {}, m;
    function add(msg) { if (!seen[msg]) { seen[msg] = 1; issues.push(msg); } }
    var re = /(\d[\d,]*)\s*(만\s*원|천\s*원|억\s*원|원)/g;
    while ((m = re.exec(text))) {
      var num = m[1], unit = m[2].replace(/\s+/g, '');
      var digits = num.replace(/,/g, '');
      if (!/^\d+$/.test(digits)) continue;
      var raw = m[0].replace(/\s+/g, ' ').trim();
      if (num.indexOf(',') >= 0 && !/^\d{1,3}(,\d{3})+$/.test(num)) add('쉼표 위치가 어긋남: ' + raw);
      if (unit === '원' && num.indexOf(',') < 0 && digits.length >= 4) add('천 단위 쉼표 없음: ' + raw);
      var factor = unit === '원' ? 1 : unit === '천원' ? 1000 : unit === '만원' ? 10000 : 100000000;
      var val = String(parseInt(digits, 10) * factor);
      (forms[val] = forms[val] || []).push({ raw: raw, unit: unit });
    }
    Object.keys(forms).forEach(function (val) {
      var arr = forms[val]; if (arr.length < 2) return;
      var units = {}, raws = [];
      arr.forEach(function (x) { units[x.unit] = 1; if (raws.indexOf(x.raw) < 0) raws.push(x.raw); });
      if (raws.length > 1) add((Object.keys(units).length > 1 ? '같은 금액을 다른 단위로 표기: ' : '같은 금액을 다르게 표기: ') + raws.join(' / '));
    });
    return { key: 'amount', title: '금액 표기', status: issues.length ? 'warn' : 'ok', items: issues.slice(0, 8), okText: '금액 표기에 어긋난 곳이 없습니다.' };
  }
  function checkOfficeSection(doc) {
    var s = A().state().settings;
    var items = [];
    var missing = ['officeName', 'adminName', 'phone', 'address'].filter(function (k) { return !trim(s[k]); });
    var names = { officeName: '사무소명', adminName: '대표 행정사', phone: '전화', address: '주소' };
    if (doc.useOffice) {
      if (missing.length) items.push('사무소 정보 설정이 비어 있음: ' + missing.map(function (k) { return names[k]; }).join(', ') + ' (왼쪽 아래 「기본 사무소 정보 설정」에서 채우세요)');
      return { key: 'office', title: '사무소 정보', status: missing.length ? 'warn' : 'ok', items: items, okText: '사무소 정보가 들어가 있습니다 — ' + [s.officeName, s.adminName].filter(Boolean).join(' · ') };
    }
    return { key: 'office', title: '사무소 정보', status: 'warn', items: ['지금은 사무소 정보를 뺀 상태입니다. 우리 사무소 명의로 낼 문서라면 오른쪽 「문서 정보 → 사무소 정보 넣기」를 누르세요.'], okText: '' };
  }
  function buildCheckReport(doc) {
    var secs = [checkBlankSection(doc), checkPrivacySection(doc), checkDateSection(doc), checkAmountSection(doc), checkOfficeSection(doc)];
    var bad = secs.filter(function (s) { return s.status === 'bad'; }).length;
    var warn = secs.filter(function (s) { return s.status === 'warn'; }).length;
    return { secs: secs, bad: bad, warn: warn };
  }
  T.buildCheckReport = buildCheckReport;

  function openCheckDoc() {
    var doc = A().activeDoc(); if (!doc) { toast('문서를 연 상태에서 누르세요.', 'warn'); return; }
    A().flushPending();
    var rep = buildCheckReport(doc);
    var label = { ok: '통과', warn: '확인', bad: '주의' };
    var h = '<p class="modal-note">「' + esc(doc.title) + '」 문서를 보내기 전에 확인할 항목입니다. 주의 ' + rep.bad + '개 · 확인 ' + rep.warn + '개</p>';
    h += rep.secs.map(function (s) {
      return '<div class="rep-sec"><div class="rep-head"><span class="tx-tag ' + s.status + '">' + label[s.status] + '</span>' + esc(s.title) + '</div>' +
        (s.items.length ? '<ul class="rep-list">' + s.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<div class="rep-ok">' + esc(s.okText || '이상 없음') + '</div>') + '</div>';
    }).join('');
    A().openModal({ title: '보내기 전 점검', wide: true, body: h, actions: [{ label: '닫기', value: 'close' }] });
  }

  /* ═════════════════════════ 6-2. 지난 서류로 새로 쓰기 (복제 · 날짜만 오늘로) ═════════════════════════ */
  function padIf(orig, n) { return String(orig).length === 2 && String(orig).charAt(0) === '0' ? pad2(n) : String(n); }
  function shiftDatesInString(str, deltaDays) {
    var s = String(str);
    if (!deltaDays) return s;
    function shifted(y, m, d) {
      if (m < 1 || m > 12 || d < 1 || d > 31) return null;
      var t = Date.UTC(y, m - 1, d), dt = new Date(t);
      if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
      return new Date(addDays(t, deltaDays));
    }
    s = s.replace(/(\d{4})(\s*)([-./])(\s*)(\d{1,2})(\s*)\3(\s*)(\d{1,2})/g, function (all, y, sp1, sep, sp2, m, sp3, sp4, d) {
      var dt = shifted(+y, +m, +d); if (!dt) return all;
      return dt.getUTCFullYear() + sp1 + sep + sp2 + pad2(dt.getUTCMonth() + 1) + sp3 + sep + sp4 + pad2(dt.getUTCDate());
    });
    s = s.replace(/(\d{4})(\s*년\s*)(\d{1,2})(\s*월\s*)(\d{1,2})(\s*일)/g, function (all, y, ytail, m, mtail, d, dtail) {
      var dt = shifted(+y, +m, +d); if (!dt) return all;
      return dt.getUTCFullYear() + ytail + (dt.getUTCMonth() + 1) + mtail + dt.getUTCDate() + dtail;
    });
    return s;
  }
  function shiftDatesInHtml(html, deltaDays) {
    if (!deltaDays) return html;
    var d = document.createElement('div'); d.innerHTML = html;
    var w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, null), n, nodes = [];
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (nd) {
      if (!/\d/.test(nd.nodeValue)) return;
      var nv = shiftDatesInString(nd.nodeValue, deltaDays);
      if (nv !== nd.nodeValue) nd.nodeValue = nv;
    });
    return d.innerHTML;
  }
  T.shiftDatesInString = shiftDatesInString; T.shiftDatesInHtml = shiftDatesInHtml;

  function duplicateToday(id) {
    var src = id ? A().getDoc(id) : A().activeDoc();
    if (!src) { toast('복제할 문서를 찾지 못했습니다.', 'warn'); return null; }
    A().flushPending();
    var today = localTodayMs();
    var c0 = new Date(src.createdAt);
    var created = Date.UTC(c0.getFullYear(), c0.getMonth(), c0.getDate());
    var delta = Math.round((today - created) / 86400000);
    var now = Date.now();
    var newTitle = shiftDatesInString(src.title, delta);
    if (newTitle === src.title) newTitle = src.title + ' (복제 ' + ymdOf(today).slice(5).replace('-', '.') + ')';
    var html = shiftDatesInHtml(src.html, delta);
    var doc = {
      id: uid('d'), templateId: src.templateId, title: newTitle, caseId: src.caseId, fav: false,
      createdAt: now, updatedAt: now, useOffice: src.useOffice, html: A().sanitizeEditable(html), linked: [],
      printStamp: src.printStamp ? A().clone(src.printStamp) : null,
      history: [{ ts: now, title: newTitle, html: A().sanitizeEditable(html), label: delta ? '복제(날짜 ' + delta + '일 이동)' : '복제' }], lastSnapshotAt: now
    };
    A().state().docs.unshift(doc);
    A().persist();
    toast(delta ? '문서를 복제하고 안의 날짜를 작성일 기준 ' + (delta > 0 ? delta + '일 뒤' : (-delta) + '일 앞') + '로 옮겼습니다.' : '문서를 오늘 날짜 그대로 복제했습니다.');
    A().go('#/d/' + doc.id);
    return doc;
  }
  T.duplicateToday = duplicateToday;
})();
