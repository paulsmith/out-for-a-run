'use strict';
// Error reports. When the game breaks for somebody, this says what broke, where in the game, and in what kind of browser, by way of Sentry (sentry.io).
// It never says who: no name, no IP address, no cookies, and no recording of anybody playing. The reports go to /oops on this same address, and src/worker.js hands them on.
// It comes in after the game is up, and the game does not notice if it never does.
(() => {
  const DSN = 'https://d42ade5f453e6ffe4c7f3e7cc6384b4f@o4512660824915968.ingest.us.sentry.io/4512660830617600', RELEASE = 'out-for-a-run@2026.12.25-28ea684', HOST = 'bloomingdaletrail.run';
  const live = location.hostname === HOST, ask = new URLSearchParams(location.search).get('oops'); // ?oops=test on the end of the address sends one report on purpose, to see that they get through
  if (!live && ask === null) return;
  const MOST = 8, said = new Set(); let S = null, sent = 0; // however badly things go, one visit sends a handful of reports at most

  const get = f => { try { const v = f(); return v === null || v === '' || v !== v ? undefined : v; } catch (e) { return undefined; } }; // any of this may be the very thing that broke
  const game = () => ({ screen: get(() => Main.scr) || 'loading', route: get(() => Game.route || Game.dir), stage: get(() => Game.C.stages[Game.stage].title), address: get(() => Math.round(Game.C.addr(Game.P.z / Course.SL)) + ' W'), state: get(() => Game.state), demo: get(() => Game.demo), playtest: get(() => !!Main.test), runner: get(() => World.RUNNERS[Game.runner].name), language: get(() => Words.lang), 'runs so far': get(() => Game.save.runs), 'seconds on this screen': get(() => Math.round(Main.T)) });
  const machine = () => ({ window: innerWidth + 'x' + innerHeight, 'game pixels': get(() => Gfx.W + 'x' + Gfx.H), 'device pixel ratio': devicePixelRatio, 'touch points': navigator.maxTouchPoints, input: get(() => Input.kind), 'on the home screen': get(() => navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches), online: navigator.onLine, hidden: document.hidden, fps: get(() => Math.round(Main.fps)), 'ms to draw a frame': get(() => +Main.ms.toFixed(1)), 'half speed': get(() => Main.lite), cores: navigator.hardwareConcurrency, 'memory, GB': navigator.deviceMemory });

  const once = (key, fn) => { if (S && !said.has(key) && said.size < 40) { said.add(key); fn(); } };
  /** One thing that went wrong. what: where it was noticed. e: the error, or for a file its address. */
  function tell(what, e) {
    if (what === 'lost') { const f = get(() => new URL(e).pathname.slice(1)) || String(e); return once('lost ' + f, () => S.captureMessage('Lost a file: ' + f, { level: 'error', fingerprint: ['lost', f], tags: { noticed: what } })); }
    if (what === 'blocked') { const u = get(() => new URL(e)); if (u && /(^|\.)cloudflareinsights\.com$/.test(u.host)) return; /* the visitor counter that Cloudflare adds to the page, which ad blockers stop: nothing to do with the game */ const f = u ? (/^http/.test(u.protocol) ? u.host : u.protocol) + u.pathname : 'something'; return once('blocked ' + f, () => S.captureMessage('Stopped by something in the browser: ' + f, { level: 'info', fingerprint: ['blocked', f], tags: { noticed: what } })); } // not ours, and the game does not need it
    const err = e instanceof Error ? e : new Error(what + ': ' + (get(() => e.message) || String(e))), bare = what === 'uncaught' || what === 'promise'; once(what + err.message, () => S.captureException(err, { mechanism: { type: what.replace(/\W+/g, '_'), handled: !bare }, captureContext: { tags: { noticed: what } } }));
  }

  function start() {
    S = window.SentryLib; if (!S) return;
    S.init({
      dsn: DSN, release: RELEASE, environment: live ? 'production' : 'test', tunnel: '/oops', maxBreadcrumbs: 40, attachStacktrace: false, sendClientReports: false, defaultIntegrations: false, denyUrls: [/^(chrome|moz|safari-web|safari)-extension:/], transportOptions: { fetchOptions: { credentials: 'omit' } },
      integrations: [S.eventFiltersIntegration(), S.linkedErrorsIntegration(), S.dedupeIntegration(), S.breadcrumbsIntegration({ console: false, dom: false, fetch: true, history: false, sentry: false, xhr: false }), S.browserSessionIntegration()],
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false, graphQL: { document: false, variables: false }, genAI: { inputs: false, outputs: false }, mcp: { inputs: false, outputs: false }, databaseQueryData: false, queues: false, stackFrameVariables: false, frameContextLines: 0 },
      beforeSend(ev) { if (++sent > MOST) return null; const g = game(); delete ev.user; ev.tags = { ...ev.tags, screen: g.screen, route: g.route, language: g.language, input: get(() => Input.kind) }; ev.contexts = { ...ev.contexts, game: g, machine: machine() }; ev.request = { url: location.origin + location.pathname, headers: { 'User-Agent': navigator.userAgent } }; return ev; },
    });
    const early = Oops.list.splice(0); Oops.tell = tell; for (const [w, e] of early) tell(w, e);
    // how long it took to come up, and whether it keeps coming up again
    const via = get(() => navigator.connection.effectiveType) || 'unknown'; if (Oops.up) S.metrics.distribution('load.time', Math.round(Oops.up), { unit: 'millisecond', attributes: { connection: via } });
    try { const L = JSON.parse(sessionStorage.getItem('oops') || '[]').filter(t => Date.now() - t < 40000); L.push(Date.now()); sessionStorage.setItem('oops', JSON.stringify(L)); if (L.length > 3) once('again', () => S.captureMessage('Loaded ' + L.length + ' times in 40 seconds', { level: 'error', fingerprint: ['again'] })); } catch (e) { /* storage is off */ }
    let scr = '', fps = []; setInterval(() => { // which screens they went through, and how smoothly each run went
      const s = get(() => Main.scr) || ''; if (s !== scr) { S.addBreadcrumb({ category: 'screen', message: s, data: { route: get(() => Game.route || Game.dir), address: game().address } }); if (fps.length) pace(fps.sort((a, b) => a - b)); fps = []; scr = s; }
      if (s === 'race' && !document.hidden && get(() => Game.state === 'race' && !Main.halted && !Main.manual)) fps.push(Main.fps);
    }, 1000);
    const pace = L => { const mid = Math.round(L[L.length >> 1]); if (L.length < 10) return; S.metrics.distribution('race.fps', mid, { attributes: { route: game().route || '', 'half speed': !!get(() => Main.lite), screen: innerWidth + 'x' + innerHeight + '@' + devicePixelRatio } }); if (mid < 24) once('slow', () => S.captureMessage('Runs slowly', { level: 'warning', fingerprint: ['slow'], tags: { fps: mid } })); };
    if (ask === 'test') setTimeout(() => { throw new Error('A test report. Nothing is wrong.'); }, 1500);
  }
  const fetchIt = () => { const s = document.createElement('script'); s.src = 'js/oops-lib.js'; s.onload = start; document.head.append(s); };
  (function wait(n) { if (Oops.up || Oops.list.length || n > 20) fetchIt(); else setTimeout(wait, 500, n + 1); })(0); // the game first
})();
