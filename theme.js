/* Copy of app/src/main/assets/theme.js in EmeraldLanguageLearning/Emerald-tools: make changes there first. Difference: does not
   call the Android app's setTheme, because inside the app this site keeps its own light/dark choice */
/* Emerald Tools light/dark theme.
   Loaded first in <head> by every page. The pages follow the device's light/dark setting; a choice made
   with the sun/moon button overrides it on every page and is remembered
   on the device (localStorage "ell-theme" = "light" or "dark"; nothing stored = follow the device).
   The button is added next to the EN/FR switch (.lang), or at the end of the header if a page has none;
   a page can also place it itself with <button type="button" class="theme-btn" data-theme-toggle>.
   With a choice stored it:
   - sets data-theme and color-scheme on <html>,
   - makes the pages' own "@media (prefers-color-scheme: ...)" rules answer with the chosen theme,
   - makes matchMedia("(prefers-color-scheme: ...)") answer with it too, and tells its listeners. */
(function(){
  var KEY = 'ell-theme', root = document.documentElement;
  var RE = /\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)/gi, HAS = /prefers-color-scheme/i;
  var ON = '(min-width:0px)', OFF = '(max-width:0px)';   // always true / never true
  var nativeMM = window.matchMedia ? window.matchMedia.bind(window) : null;
  var sys = nativeMM && nativeMM('(prefers-color-scheme: dark)');
  // Old Safari (before iOS 13) does not know the media feature and drops it, so the CSS text is changed instead.
  var known = !!(sys && (sys.matches || nativeMM('(prefers-color-scheme: light)').matches));
  var choice = read(), lists = [], rules = [], texts = [];

  function read(){ try{ var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : ''; }catch(e){ return choice || ''; } }
  function systemTheme(){ return sys && sys.matches ? 'dark' : 'light'; }
  function current(){ return choice || systemTheme(); }
  function answer(text){ return text.replace(RE, function(m, v){ return v.toLowerCase() === choice ? ON : OFF; }); }

  /* ---------- CSS ---------- */
  function setRule(r){ var t = choice ? answer(r.text) : r.text; if(r.now !== t){ r.now = t; r.media.mediaText = t; } }
  function scan(list){
    for(var i = 0; i < list.length; i++){
      var r = list[i];
      if(r.media && HAS.test(r.media.mediaText)){ var o = { media: r.media, text: r.media.mediaText }; o.now = o.text; rules.push(o); setRule(o); }
      if(r.cssRules && r.type !== 1) scan(r.cssRules);
    }
  }
  function addSheet(el){
    if(known){
      var s = el.sheet, list = null;
      if(!s || s.__ell) return;
      try{ list = s.cssRules; }catch(e){ return; }   // Google Fonts: another site's sheet cannot be read
      if(!list) return;
      s.__ell = true; scan(list);
    } else if(el.tagName === 'STYLE' && !el.__ell && HAS.test(el.textContent)){
      var o = { el: el, text: el.textContent }; el.__ell = true; o.now = o.text; texts.push(o); setText(o);
    }
  }
  function setText(o){ var t = choice ? answer(o.text) : o.text; if(o.now !== t){ o.now = t; o.el.textContent = t; } }
  function addSheets(){ var els = document.querySelectorAll('style,link[rel="stylesheet"]'); for(var i = 0; i < els.length; i++) addSheet(els[i]); }

  /* ---------- matchMedia ---------- */
  function List(query){
    var self = this, real = nativeMM(query), fns = [];
    self.media = query; self.onchange = null;
    function now(){ return choice ? nativeMM(answer(query)).matches : real.matches; }
    var last = now();
    Object.defineProperty(self, 'matches', { get: now });
    self.addListener = function(f){ if(f && fns.indexOf(f) < 0) fns.push(f); };
    self.removeListener = function(f){ var i = fns.indexOf(f); if(i >= 0) fns.splice(i, 1); };
    self.addEventListener = function(t, f){ if(t === 'change') self.addListener(f); };
    self.removeEventListener = function(t, f){ if(t === 'change') self.removeListener(f); };
    self.dispatchEvent = function(){ return true; };
    self.check = function(){
      var v = now(); if(v === last) return; last = v;
      var ev = { type: 'change', matches: v, media: query, target: self, currentTarget: self };
      (self.onchange ? [self.onchange] : []).concat(fns).forEach(function(f){
        try{ if(typeof f === 'function') f.call(self, ev); else f.handleEvent(ev); }catch(e){ setTimeout(function(){ throw e; }); }
      });
    };
    if(real.addListener) real.addListener(self.check);
  }
  if(nativeMM) window.matchMedia = function(q){
    q = String(q);
    if(!HAS.test(q)) return nativeMM(q);
    var l = new List(q); lists.push(l); return l;
  };

  /* ---------- the button ---------- */
  var SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var MOON = SVG + '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>';
  var SUN = SVG + '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var LABEL = { en: { dark: 'Switch to dark mode', light: 'Switch to light mode' }, fr: { dark: 'Passer en mode sombre', light: 'Passer en mode clair' } };
  // Colours and size are set here so the button looks the same whatever a page does to its own buttons.
  var CSS = '.theme-btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:none!important;width:44px!important;height:44px!important;' +
    'min-width:0!important;min-height:0!important;padding:0!important;margin:-4px 0 -4px auto;border:0!important;border-radius:50%!important;background:transparent!important;box-shadow:none!important;' +
    'color:#457865!important;cursor:pointer;-webkit-appearance:none;-webkit-tap-highlight-color:transparent}' +
    '.theme-btn svg{width:20px!important;height:20px!important;flex:none;display:block;fill:none!important;stroke:currentColor!important}' +
    '.theme-btn:hover{background:rgba(73,177,144,.14)!important}.theme-btn:focus-visible{outline:2px solid #49B190!important;outline-offset:-2px!important}' +
    '@media (max-width:520px){.theme-btn{width:38px!important}}' +
    '@media print{.theme-btn{display:none!important}}' +
    '@media screen and (prefers-color-scheme:dark){.theme-btn{color:#8FD6BD!important}}';
  var placed = false;
  function place(done){
    if(placed || !document.body) return;
    var b = document.querySelector('[data-theme-toggle]'), at = !b && document.querySelector('.lang'), box = null;
    if(!b && !at){ if(!done) return; box = document.querySelector('header .site-in') || document.querySelector('header'); if(!box) return; }
    if(!b){
      b = document.createElement('button'); b.type = 'button'; b.className = 'theme-btn'; b.setAttribute('data-theme-toggle', '');
      if(at) at.parentNode.insertBefore(b, at); else box.appendChild(b);
    }
    placed = true; buttons();
  }
  function buttons(){
    var b = document.querySelectorAll('[data-theme-toggle]'), to = current() === 'dark' ? 'light' : 'dark';
    var label = LABEL[/^fr/i.test(root.lang) ? 'fr' : 'en'][to];
    for(var i = 0; i < b.length; i++){
      if(b[i].__to !== to){ b[i].__to = to; b[i].innerHTML = to === 'dark' ? MOON : SUN; }
      b[i].setAttribute('aria-label', label); b[i].title = label;
    }
  }
  document.addEventListener('click', function(e){
    var n = e.target;
    while(n && n !== document){ if(n.getAttribute && n.getAttribute('data-theme-toggle') !== null){ toggle(); return; } n = n.parentNode; }
  });

  function apply(){
    if(choice) root.setAttribute('data-theme', choice); else root.removeAttribute('data-theme');
    root.style.colorScheme = choice;
    addSheets(); rules.forEach(setRule); texts.forEach(setText);
    buttons();
    lists.forEach(function(l){ l.check(); });
  }
  /* Choosing the theme the device already uses goes back to following the device. */
  function toggle(){
    var to = current() === 'dark' ? 'light' : 'dark';
    choice = to === systemTheme() ? '' : to;
    try{ if(choice) localStorage.setItem(KEY, choice); else localStorage.removeItem(KEY); }catch(e){}
    apply();
  }
  function reread(){ var v = read(); if(v !== choice){ choice = v; apply(); } }

  if(choice){ root.setAttribute('data-theme', choice); root.style.colorScheme = choice; }
  (function(){ var st = document.createElement('style'); st.textContent = CSS; (document.head || root).appendChild(st); addSheet(st); })();
  // Style sheets are handled as the page is read, before it is first drawn.
  if(window.MutationObserver){
    new MutationObserver(function(ms){
      place(false);
      for(var i = 0; i < ms.length; i++) for(var a = ms[i].addedNodes, k = 0; k < a.length; k++)
        if(a[k].tagName === 'STYLE' || a[k].tagName === 'LINK' || a[k].tagName === 'HEAD'){ addSheets(); return; }
    }).observe(root, { childList: true, subtree: true });
    new MutationObserver(buttons).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }
  document.addEventListener('load', function(e){ if(e.target && e.target.tagName === 'LINK') addSheet(e.target); }, true);
  document.addEventListener('DOMContentLoaded', function(){ addSheets(); place(true); buttons(); });
  if(sys && sys.addListener) sys.addListener(buttons);
  window.addEventListener('storage', function(e){ if(e.key === KEY || e.key === null) reread(); });   // changed in another tab
  window.addEventListener('pageshow', function(e){ if(e.persisted) reread(); });                       // back button
  window.EmeraldTheme = { toggle: toggle, current: current };
})();
