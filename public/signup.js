(function () {
  var form = document.getElementById('signup');
  if (!form) return;
  var msg = document.getElementById('form-msg');
  var btn = form.querySelector('button[type=submit]');
  var started = Date.now();

  // Keep where people came from: UTM tags, referrer and landing page.
  // Saved for the session so it survives a reload.
  var source;
  try {
    var params = new URLSearchParams(location.search);
    var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'];
    var fresh = {};
    keys.forEach(function (k) { if (params.get(k)) fresh[k] = params.get(k).slice(0, 200); });
    var stored = JSON.parse(sessionStorage.getItem('sb_source') || 'null');
    if (Object.keys(fresh).length || !stored) {
      source = fresh;
      source.referrer = (document.referrer || '').slice(0, 300);
      source.landing_page = (location.pathname + location.search).slice(0, 300);
      sessionStorage.setItem('sb_source', JSON.stringify(source));
    } else {
      source = stored;
    }
  } catch (e) { source = {}; }
  form.elements.source.value = JSON.stringify(source);

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var USER = /^[A-Za-z0-9._-]{2,30}$/;

  // Country code picker: show "US +1" on the button, full names in the list.
  var cc = form.elements.country, ccLabel = document.getElementById('cc-label');
  function dial() { var o = cc && cc.options[cc.selectedIndex]; return o ? o.getAttribute('data-dial') : '1'; }
  if (cc && ccLabel) {
    var syncCC = function () { ccLabel.textContent = cc.value + ' +' + dial(); };
    cc.addEventListener('change', function () { syncCC(); setErr('phone'); });
    syncCC();
  }

  // Quick check here; the server does the full per-country check.
  function phoneOk(v) {
    var d = v.replace(/[^\d+]/g, '');
    if (d.charAt(0) === '+') return /^\+\d{8,15}$/.test(d);
    d = d.replace(/\D/g, '');
    if (dial() === '1') {
      if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
      return /^[2-9]\d{2}[2-9]\d{6}$/.test(d);
    }
    return d.length >= 4 && d.length <= 14;
  }

  function setErr(name, text) {
    var el = document.getElementById(name + '-err');
    if (el) el.textContent = text || '';
    var input = form.elements[name];
    if (input && input.setAttribute) input.setAttribute('aria-invalid', text ? 'true' : 'false');
  }

  function check() {
    var f = form.elements, ok = true, first = null;
    var u = f.username.value.trim(), e = f.email.value.trim(), p = f.phone.value.trim();
    var t = form.querySelector('input[name=type]:checked');
    function bad(name, text) { setErr(name, text); ok = false; if (!first) first = name; }
    setErr('username'); setErr('email'); setErr('phone'); setErr('type');
    if (!u) bad('username', 'Pick a username.');
    else if (!USER.test(u)) bad('username', 'Use 2 to 30 letters, numbers, dots, dashes or underscores. No spaces.');
    if (!e) bad('email', 'Add your email address.');
    else if (!EMAIL.test(e)) bad('email', 'That email address doesn\u2019t look right.');
    if (!p) bad('phone', 'Add your phone number.');
    else if (!phoneOk(p)) bad('phone', dial() === '1' ? 'Use a 10-digit number, like 973-555-0142.' : 'That number doesn\u2019t look right for the country you picked.');
    if (!t) bad('type', 'Choose Artist, Patron or Both.');
    if (first) {
      var el = first === 'type' ? form.querySelector('input[name=type]') : f[first];
      if (el && el.focus) el.focus();
    }
    return ok;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    msg.textContent = ''; msg.className = 'form-msg';
    if (!check()) return;
    form.elements.t.value = String(Date.now() - started);
    btn.disabled = true; btn.textContent = 'Joining\u2026';

    var body = new URLSearchParams(new FormData(form));
    fetch(form.action, { method: 'POST', body: body, headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { j.status = r.status; return j; }); })
      .then(function (j) {
        if (j.ok) {
          try { sessionStorage.setItem('sb_username', j.username || ''); } catch (e) {}
          location.href = '/welcome';
          return;
        }
        btn.disabled = false; btn.textContent = 'Join Now';
        if (j.field) { setErr(j.field, j.error); var el = form.elements[j.field]; if (el && el.focus) el.focus(); }
        if (j.code === 'already_in') {
          msg.innerHTML = 'You\u2019re already in. That email is on the list, so you can bid on the night. <a href="/welcome">See the show details</a>.';
          return;
        }
        if (!j.field) { msg.className = 'form-msg bad'; msg.textContent = j.error || 'Something went wrong on our end. Try again in a minute.'; }
      })
      .catch(function () {
        btn.disabled = false; btn.textContent = 'Join Now';
        msg.className = 'form-msg bad';
        msg.textContent = 'Couldn\u2019t reach the server. Check your connection and try again.';
      });
  });
})();
