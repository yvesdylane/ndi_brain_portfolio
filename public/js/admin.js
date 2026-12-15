// NDI BRAIN WEBJE admin: small enhancements. Every page works without it.
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  // Light/dark switch (same storage key as the public site).
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', next === 'dark' ? '#0A0A0A' : '#FFFFFF');
    });
  });

  // Show / hide password.
  document.querySelectorAll('[data-reveal]').forEach(function (btn) {
    var input = btn.parentNode.querySelector('input');
    btn.hidden = false;
    btn.setAttribute('aria-label', 'Show password');
    btn.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      input.focus();
    });
  });

  // Filters apply as soon as one changes.
  document.querySelectorAll('[data-autosubmit]').forEach(function (form) {
    var apply = form.querySelector('[data-apply]');
    if (apply) apply.hidden = true;
    form.addEventListener('change', function () { form.submit(); });
  });

  // Ask before deleting.
  document.querySelectorAll('form[data-confirm]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!window.confirm(form.getAttribute('data-confirm'))) e.preventDefault();
    });
  });

  // While images are being prepared, refresh the page once one is done.
  var poll = document.body.getAttribute('data-poll');
  if (poll) {
    var known = null;
    var check = function () {
      fetch(poll, { credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d) return;
          var now = d.processing.join(',');
          if (known !== null && now !== known) return window.location.reload();
          known = now;
          if (d.processing.length || known === null) setTimeout(check, 4000);
          else window.location.reload();
        })
        .catch(function () { setTimeout(check, 8000); });
    };
    setTimeout(check, 3000);
  }

  // Quick large preview of an image tile; the tile still links to its page.
  var viewer = document.querySelector('[data-viewer]');
  if (viewer && viewer.showModal) {
    var tiles = Array.prototype.slice.call(document.querySelectorAll('[data-preview]'));
    var stage = viewer.querySelector('[data-viewer-stage]');
    var at = 0;
    var set = function (sel, text) { viewer.querySelector(sel).textContent = text || ''; };
    var show = function (i) {
      at = (i + tiles.length) % tiles.length;
      var t = tiles[at].dataset;
      var pic = document.createElement('picture');
      if (t.avif) {
        var src = document.createElement('source');
        src.type = 'image/avif'; src.srcset = t.avif; src.sizes = '100vw';
        pic.appendChild(src);
      }
      var img = document.createElement('img');
      img.src = t.src; img.alt = t.title || ''; img.width = +t.w; img.height = +t.h;
      if (t.preview) img.style.backgroundImage = 'url(' + t.preview + ')';
      if (t.bg) img.style.background = t.bg;
      pic.appendChild(img);
      stage.replaceChildren(pic);
      set('[data-viewer-title]', t.title);
      set('[data-viewer-fr]', t.fr);
      set('[data-viewer-meta]', t.meta);
      var site = viewer.querySelector('[data-viewer-site]');
      site.hidden = !t.site; site.href = t.site || '#';
      viewer.querySelector('[data-viewer-detail]').href = t.detail;
    };
    tiles.forEach(function (tile, i) {
      tile.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        show(i);
        viewer.showModal();
      });
    });
    viewer.querySelector('[data-viewer-prev]').addEventListener('click', function () { show(at - 1); });
    viewer.querySelector('[data-viewer-next]').addEventListener('click', function () { show(at + 1); });
    viewer.querySelector('[data-viewer-close]').addEventListener('click', function () { viewer.close(); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target === stage) viewer.close(); });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
    viewer.addEventListener('close', function () { stage.replaceChildren(); });
  }

  // Batch upload: pick files or whole folders (any number), preview them, then
  // send them a few at a time. Each image shows its own state; batches that
  // fail because of the connection are retried, and nothing is sent twice.
  var upload = document.querySelector('[data-upload]');
  if (upload && window.FormData && window.XMLHttpRequest && window.Promise) {
    var q = function (sel) { return upload.querySelector(sel); };
    var input = q('#f-files');
    var folder = q('[data-folder]');
    var drop = q('[data-drop]');
    var list = q('[data-picks]');
    var btn = q('[data-upload-btn]');
    var bar = q('[data-progress]');
    var fill = q('[data-progress-bar]');
    var text = q('[data-progress-text]');
    var stopBtn = q('[data-stop]');
    var retryBtn = q('[data-retry]');
    var finish = q('[data-finish]');
    var pickBar = q('[data-pick-bar]');
    var pickCount = q('[data-pick-count]');
    q('[data-batch-note]').hidden = false;
    q('[data-plain-note]').hidden = true;
    // The script sends the files itself, batch by batch.
    input.required = false;
    input.removeAttribute('name');

    var MAX_BYTES = 40 * 1024 * 1024;
    var LIMIT = 1000;
    var BATCH_FILES = 6;
    var BATCH_BYTES = 60 * 1024 * 1024;
    var TYPES = /^image\/(jpeg|png|webp|tiff|avif)$/;
    var EXT = /\.(jpe?g|png|webp|tiff?|avif)$/i;
    var LABEL = { waiting: 'Ready', sending: 'Sending…', added: 'Added', refused: 'Refused', failed: 'Not sent' };
    var items = [];
    var running = false;
    var stopping = false;
    var skipped = 0;

    var mb = function (n) { return n < 1024 * 1024 ? (n / 1024).toFixed(0) + ' KB' : (n / 1024 / 1024).toFixed(1) + ' MB'; };
    var count = function (state) { return items.filter(function (it) { return it.state === state; }).length; };
    var isImage = function (file) { return TYPES.test(file.type) || (!file.type && EXT.test(file.name)); };

    var setState = function (it, state, note) {
      it.state = state;
      it.el.dataset.state = state;
      it.badge.textContent = LABEL[state];
      it.note.textContent = note || '';
      it.note.hidden = !note;
      it.x.hidden = running || state === 'added';
    };

    var make = function (file) {
      var it = { file: file, url: URL.createObjectURL(file) };
      var li = document.createElement('li');
      li.className = 'a-pick';
      var img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = it.url;
      var meta = document.createElement('div');
      meta.className = 'a-pick-m';
      var name = document.createElement('span');
      name.className = 'a-pick-n';
      name.textContent = file.webkitRelativePath || file.name;
      name.title = name.textContent;
      var size = document.createElement('span');
      size.className = 'a-pick-s';
      size.textContent = mb(file.size);
      it.note = document.createElement('span');
      it.note.className = 'a-pick-e';
      meta.append(name, size, it.note);
      it.badge = document.createElement('span');
      it.badge.className = 'a-pick-b';
      it.x = document.createElement('button');
      it.x.type = 'button';
      it.x.className = 'a-pick-x';
      it.x.textContent = '×';
      it.x.setAttribute('aria-label', 'Remove ' + file.name);
      it.x.addEventListener('click', function () {
        URL.revokeObjectURL(it.url);
        li.remove();
        items.splice(items.indexOf(it), 1);
        summary();
      });
      img.addEventListener('load', function () {
        size.textContent = mb(file.size) + ' · ' + img.naturalWidth + ' × ' + img.naturalHeight;
        if (it.state === 'waiting' && Math.min(img.naturalWidth, img.naturalHeight) < 200) setState(it, 'refused', 'Too small (under 200 px)');
        summary();
      }, { once: true });
      li.append(img, meta, it.badge, it.x);
      it.el = li;
      setState(it, 'waiting');
      if (!isImage(file)) setState(it, 'refused', 'Not a JPEG, PNG, WebP, TIFF or AVIF image');
      else if (file.size > MAX_BYTES) setState(it, 'refused', 'Over 40 MB');
      return it;
    };

    var add = function (files, fromFolder) {
      var frag = document.createDocumentFragment();
      // In name order (IMG_0002 before IMG_0010), so titles follow the camera's order.
      var path = function (f) { return f.webkitRelativePath || f.name; };
      var sorted = Array.prototype.slice.call(files).sort(function (x, y) { return path(x).localeCompare(path(y), undefined, { numeric: true, sensitivity: 'base' }); });
      sorted.forEach(function (file) {
        // In a folder, other files (.DS_Store, videos, documents) are simply left out.
        if (fromFolder && !isImage(file)) { skipped++; return; }
        if (items.length >= LIMIT) { skipped++; return; }
        var dup = items.some(function (it) { return it.file.name === file.name && it.file.size === file.size && it.file.lastModified === file.lastModified; });
        if (dup) return;
        var it = make(file);
        items.push(it);
        frag.append(it.el);
      });
      list.append(frag);
      summary();
    };

    var summary = function () {
      var ready = items.filter(function (it) { return it.state === 'waiting' || it.state === 'failed'; });
      var bytes = ready.reduce(function (n, it) { return n + it.file.size; }, 0);
      pickBar.hidden = !items.length;
      if (!running) {
        var parts = [items.length + (items.length === 1 ? ' image' : ' images')];
        if (count('added')) parts.push(count('added') + ' added');
        if (count('refused')) parts.push(count('refused') + ' refused');
        if (skipped) parts.push(skipped + (skipped === 1 ? ' other file' : ' other files') + ' left out');
        pickCount.textContent = parts.join(' · ');
        btn.textContent = ready.length ? 'Upload ' + ready.length + (ready.length === 1 ? ' image' : ' images') + ' (' + mb(bytes) + ')' : 'Upload';
        btn.disabled = !ready.length && items.length > 0;
      }
      retryBtn.hidden = running || !count('failed');
      finish.hidden = running || !count('added');
      finish.classList.toggle('p', !running && !!count('added') && !items.some(function (it) { return it.state === 'waiting' || it.state === 'failed'; }));
      finish.classList.toggle('s', !finish.classList.contains('p'));
    };

    // Dragging folders: walk them (Chrome, Edge, Firefox and Safari all support this).
    var walk = function (entry, out) {
      return new Promise(function (resolve) {
        if (entry.isFile) return entry.file(function (f) { out.push(f); resolve(); }, function () { resolve(); });
        if (!entry.isDirectory) return resolve();
        var reader = entry.createReader();
        var all = [];
        var more = function () {
          reader.readEntries(function (batch) {
            if (!batch.length) return Promise.all(all.map(function (e) { return walk(e, out); })).then(function () { resolve(); });
            all = all.concat(Array.prototype.slice.call(batch));
            more();
          }, function () { resolve(); });
        };
        more();
      });
    };

    input.addEventListener('change', function () { add(input.files, false); input.value = ''; });
    folder.addEventListener('change', function () { add(folder.files, true); folder.value = ''; });
    ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      if (running) return;
      var entries = Array.prototype.map.call(e.dataTransfer.items || [], function (i) { return i.webkitGetAsEntry && i.webkitGetAsEntry(); }).filter(Boolean);
      var hasFolder = entries.some(function (en) { return en.isDirectory; });
      if (!hasFolder) return add(e.dataTransfer.files, false);
      var out = [];
      Promise.all(entries.map(function (en) { return walk(en, out); })).then(function () { add(out, true); });
    });
    q('[data-clear]').addEventListener('click', function () {
      if (running) return;
      items.forEach(function (it) { URL.revokeObjectURL(it.url); });
      items = [];
      skipped = 0;
      list.replaceChildren();
      text.textContent = '';
      summary();
    });

    // One request: resolves with the HTTP status, the JSON answer and Retry-After.
    var send = function (batch, onProgress) {
      return new Promise(function (resolve) {
        var fd = new FormData();
        ['client', 'category', 'year', 'en', 'fr', 'moment'].forEach(function (k) {
          if (upload.elements[k]) fd.append(k, upload.elements[k].value);
        });
        fd.append('batchFrom', String(batch[0].number));
        fd.append('batchTotal', String(upload._total));
        batch.forEach(function (it) { fd.append('files', it.file, it.file.name); });
        var xhr = new XMLHttpRequest();
        xhr.open('POST', upload.action);
        xhr.setRequestHeader('Accept', 'application/json');
        xhr.upload.addEventListener('progress', function (ev) { if (ev.lengthComputable) onProgress(ev.loaded); });
        xhr.addEventListener('load', function () {
          var json = null;
          try { json = JSON.parse(xhr.responseText); } catch (err) {}
          resolve({ status: xhr.status, json: json, wait: +(xhr.getResponseHeader('Retry-After') || 0) });
        });
        xhr.addEventListener('error', function () { resolve({ status: 0 }); });
        xhr.addEventListener('timeout', function () { resolve({ status: 0 }); });
        xhr.timeout = 10 * 60 * 1000;
        xhr.send(fd);
      });
    };
    var sleep = function (s) { return new Promise(function (r) { setTimeout(r, s * 1000); }); };

    // Consecutive images, a few files and a few dozen MB at a time, so titles keep counting.
    var batches = function (queue) {
      var out = [];
      var cur = [];
      var bytes = 0;
      queue.forEach(function (it) {
        var last = cur[cur.length - 1];
        if (cur.length && (cur.length >= BATCH_FILES || bytes + it.file.size > BATCH_BYTES || it.number !== last.number + 1)) {
          out.push(cur);
          cur = [];
          bytes = 0;
        }
        cur.push(it);
        bytes += it.file.size;
      });
      if (cur.length) out.push(cur);
      return out;
    };

    var run = function () {
      var queue = items.filter(function (it) { return it.state === 'waiting' || it.state === 'failed'; });
      if (!queue.length) return;
      running = true;
      stopping = false;
      queue.forEach(function (it) { setState(it, 'waiting'); });
      var total = queue.reduce(function (n, it) { return n + it.file.size; }, 0);
      var done = 0;
      var groups = batches(queue);
      btn.disabled = true;
      btn.textContent = 'Uploading…';
      bar.hidden = false;
      stopBtn.hidden = false;
      retryBtn.hidden = true;
      finish.hidden = true;
      var show = function (extra) {
        fill.style.width = Math.min(100, Math.round(((done + extra) / total) * 100)) + '%';
        var sent = queue.filter(function (it) { return it.state === 'added' || it.state === 'refused'; }).length;
        text.textContent = sent + ' of ' + queue.length + ' sent' + (count('failed') ? ' · ' + count('failed') + ' not sent' : '');
      };
      var end = function (message) {
        running = false;
        stopBtn.hidden = true;
        bar.hidden = true;
        items.forEach(function (it) { it.x.hidden = it.state === 'added'; });
        var added = queue.filter(function (it) { return it.state === 'added'; }).length;
        var refused = queue.filter(function (it) { return it.state === 'refused'; }).length;
        var failed = queue.filter(function (it) { return it.state === 'failed'; }).length;
        var left = queue.filter(function (it) { return it.state === 'waiting'; }).length;
        text.textContent = message || [added + ' added', refused ? refused + ' refused' : '', failed ? failed + ' not sent (press Retry)' : '', left ? left + ' not sent yet' : ''].filter(Boolean).join(' · ') + (added ? '. They appear on the site once prepared.' : '');
        summary();
      };
      var next = function (g, tries) {
        if (g >= groups.length) return end();
        if (stopping) return end('Stopped. ' + queue.filter(function (it) { return it.state === 'added'; }).length + ' added; press Upload to send the rest.');
        var batch = groups[g];
        batch.forEach(function (it) { setState(it, 'sending'); });
        show(0);
        return send(batch, function (loaded) { show(loaded); }).then(function (r) {
          var size = batch.reduce(function (n, it) { return n + it.file.size; }, 0);
          if (r.json && r.json.results && r.json.results.length === batch.length) {
            r.json.results.forEach(function (res, i) { setState(batch[i], res.ok ? 'added' : 'refused', res.ok ? '' : res.reason); });
            done += size;
            return next(g + 1, 0);
          }
          if (r.status === 400 && r.json && r.json.errors) {
            // The details are wrong (client, category, year): nothing in this upload can go.
            batch.forEach(function (it) { setState(it, 'waiting'); });
            return end(r.json.errors.join(' '));
          }
          if (r.status === 404 || r.status === 403) {
            batch.forEach(function (it) { setState(it, 'failed', 'Signed out'); });
            return end('You were signed out. Sign in again in another tab, then press Retry failed.');
          }
          if (r.status === 413) {
            batch.forEach(function (it) { setState(it, 'failed', 'Too large for the server in one go'); });
            done += size;
            return next(g + 1, 0);
          }
          // Too many requests at once: wait as long as the server asks; this is not a failure.
          if (r.status === 429) {
            text.textContent = 'Pausing ' + (r.wait || 30) + ' s (the server asked to slow down)…';
            return sleep(r.wait || 30).then(function () { return next(g, tries); });
          }
          // Connection lost or the server busy: wait, then try again.
          if (tries < 3) {
            var wait = r.wait || [3, 10, 30][tries];
            text.textContent = 'Connection problem; trying again in ' + wait + ' s…';
            return sleep(wait).then(function () { return next(g, tries + 1); });
          }
          batch.forEach(function (it) { setState(it, 'failed', 'Connection problem'); });
          done += size;
          return next(g + 1, 0);
        });
      };
      next(0, 0);
    };

    upload.addEventListener('submit', function (e) {
      e.preventDefault();
      if (running) return;
      if (!items.length) { text.textContent = 'Add at least one image first.'; drop.focus(); return; }
      if (!upload.reportValidity()) return;
      // Titles count across the whole upload: number each image once, in order.
      if (!upload._numbered) {
        var n = 0;
        items.forEach(function (it) { if (it.state !== 'refused') it.number = n++; });
        upload._total = n;
        upload._numbered = true;
      }
      run();
    });
    stopBtn.addEventListener('click', function () { stopping = true; stopBtn.hidden = true; text.textContent = 'Stopping after this batch…'; });
    retryBtn.addEventListener('click', function () { if (!running && upload.reportValidity()) run(); });
    // Changing the details after a first upload starts a fresh numbering.
    upload.addEventListener('change', function (e) { if (!e.target.closest('[data-picks]') && e.target.type !== 'file') upload._numbered = false; });
    // Images added after numbering get numbers after the others.
    var addLater = add;
    add = function (files, fromFolder) {
      var before = items.length;
      addLater(files, fromFolder);
      if (upload._numbered) items.slice(before).forEach(function (it) { if (it.state !== 'refused') it.number = upload._total++; });
    };
    window.addEventListener('beforeunload', function (e) { if (running) { e.preventDefault(); e.returnValue = ''; } });
    summary();
  }

  // Upload: the moment field only for photos of a client with an event, and only its moments.
  var momentField = document.querySelector('[data-moment-field]');
  if (momentField) {
    var clientSel = document.getElementById('f-client');
    var catSel = document.getElementById('f-cat');
    var momentSel = document.getElementById('f-moment');
    var updateMoment = function () {
      var group = null;
      momentSel.querySelectorAll('optgroup').forEach(function (g) {
        var mine = g.getAttribute('data-client') === clientSel.value;
        g.hidden = !mine; g.disabled = !mine;
        if (mine) group = g;
      });
      var show = !!group && catSel.value === 'photo';
      momentField.hidden = !show;
      if (!show) momentSel.value = '';
      else if (momentSel.selectedOptions[0] && momentSel.selectedOptions[0].parentNode !== group) momentSel.value = '';
    };
    clientSel.addEventListener('change', updateMoment);
    catSel.addEventListener('change', updateMoment);
    updateMoment();
  }

  // Add client: the preview card follows what is typed.
  var clientForm = document.querySelector('[data-client-form]');
  if (clientForm) {
    var pv = function (sel) { return document.querySelector(sel); };
    var val = function (name) { return clientForm.elements[name].value.trim(); };
    var refresh = function () {
      var name = val('name');
      pv('[data-pv-name]').textContent = name || 'Client name';
      pv('[data-pv-initial]').textContent = (name || 'A').charAt(0);
      pv('[data-pv-year]').textContent = val('year');
      pv('[data-pv-focus]').textContent = val('focusEn') || 'Graphic Design';
      pv('[data-pv-blurb]').textContent = val('blurbEn') || (name ? 'Design work for ' + name + '.' : 'Design work for the client.');
    };
    clientForm.addEventListener('input', refresh);
    refresh();
  }
})();
