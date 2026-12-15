// NDI BRAIN WEBJE admin: small enhancements. Every page works without it.
(function () {
  'use strict';
  var root = document.documentElement;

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
})();
