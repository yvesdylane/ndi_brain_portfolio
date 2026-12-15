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

  // Upload: drop or pick files, preview them, remove any, then send with progress.
  var upload = document.querySelector('[data-upload]');
  if (upload && window.DataTransfer && window.FormData) {
    var input = upload.querySelector('input[type=file]');
    var drop = upload.querySelector('[data-drop]');
    var list = upload.querySelector('[data-picks]');
    var btn = upload.querySelector('[data-upload-btn]');
    var bar = upload.querySelector('[data-progress]');
    var barFill = upload.querySelector('[data-progress-bar]');
    var barText = upload.querySelector('[data-progress-text]');
    var MAX = 40 * 1024 * 1024;
    var TYPES = /^image\/(jpeg|png|webp|tiff|avif)$/;
    var picked = [];
    input.required = false; // checked below, with a clearer message than the browser's
    var mb = function (n) { return (n / 1024 / 1024).toFixed(n < 1024 * 1024 ? 2 : 1) + ' MB'; };

    var sync = function () {
      var dt = new DataTransfer();
      picked.forEach(function (p) { if (!p.problem) dt.items.add(p.file); });
      input.files = dt.files;
      var good = dt.files.length;
      btn.textContent = good ? 'Upload ' + good + (good === 1 ? ' image' : ' images') : 'Upload';
    };

    var render = function () {
      list.replaceChildren();
      picked.forEach(function (p, i) {
        var li = document.createElement('li');
        li.className = 'a-pick' + (p.problem ? ' bad' : '');
        var img = document.createElement('img');
        img.alt = '';
        img.src = p.url;
        var meta = document.createElement('div');
        meta.className = 'a-pick-m';
        var name = document.createElement('span'); name.className = 'a-pick-n'; name.textContent = p.file.name;
        var size = document.createElement('span'); size.className = 'a-pick-s'; size.textContent = mb(p.file.size) + (p.dims ? ' · ' + p.dims : '');
        meta.append(name, size);
        if (p.problem) { var err = document.createElement('span'); err.className = 'a-pick-e'; err.textContent = p.problem; meta.append(err); }
        var x = document.createElement('button');
        x.type = 'button'; x.className = 'a-pick-x'; x.setAttribute('aria-label', 'Remove ' + p.file.name); x.textContent = '×';
        x.addEventListener('click', function () { URL.revokeObjectURL(p.url); picked.splice(i, 1); render(); sync(); });
        li.append(img, meta, x);
        list.append(li);
        if (!p.dims && !p.problem) {
          img.addEventListener('load', function () {
            p.dims = img.naturalWidth + ' × ' + img.naturalHeight;
            if (Math.min(img.naturalWidth, img.naturalHeight) < 200) p.problem = 'Too small (under 200 px)';
            render(); sync();
          }, { once: true });
          img.addEventListener('error', function () { p.dims = 'no preview'; size.textContent = mb(p.file.size) + ' · no preview in this browser'; }, { once: true });
        }
      });
    };

    var add = function (files) {
      Array.prototype.forEach.call(files, function (file) {
        if (picked.length >= 30) return;
        if (picked.some(function (p) { return p.file.name === file.name && p.file.size === file.size; })) return;
        var problem = !TYPES.test(file.type) ? 'Not a JPEG, PNG, WebP, TIFF or AVIF image' : file.size > MAX ? 'Over 40 MB' : '';
        picked.push({ file: file, url: URL.createObjectURL(file), problem: problem });
      });
      render(); sync();
    };

    input.addEventListener('change', function () { add(input.files); });
    ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); add(e.dataTransfer.files); });

    upload.addEventListener('submit', function (e) {
      if (!input.files.length) {
        e.preventDefault();
        barText.textContent = 'Add at least one image first.';
        drop.focus();
        return;
      }
      e.preventDefault();
      var xhr = new XMLHttpRequest();
      xhr.open('POST', upload.action);
      xhr.upload.addEventListener('progress', function (ev) {
        if (!ev.lengthComputable) return;
        var pct = Math.round((ev.loaded / ev.total) * 100);
        barFill.style.width = pct + '%';
        barText.textContent = pct < 100 ? 'Sending… ' + pct + '%' : 'Checking the images…';
      });
      xhr.addEventListener('load', function () {
        if (xhr.status < 400) { window.location.href = xhr.responseURL; return; }
        var doc = new DOMParser().parseFromString(xhr.responseText, 'text/html');
        var msg = doc.querySelector('.a-msg.bad');
        barText.textContent = msg ? msg.textContent : 'The upload failed. Try again.';
        bar.hidden = true; btn.disabled = false;
      });
      xhr.addEventListener('error', function () { barText.textContent = 'The connection dropped. Try again.'; bar.hidden = true; btn.disabled = false; });
      bar.hidden = false; btn.disabled = true; barFill.style.width = '0';
      xhr.send(new FormData(upload));
    });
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
