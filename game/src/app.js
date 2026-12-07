(function () {
  'use strict';
  const P = Pelagic;
  const $ = id => document.getElementById(id);
  let mission = P.createMission(), paused = false, sound = true, audio = null, hover = null, lastMode = 'title';
  const keys = new Set(), chart = new PelagicArt.StarChart($('chart'));
  let last = performance.now(), journalVersion = -1, eventId = '', uiClock = 0;
  const formatTime = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  function tone(kind) {
    if (!sound) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      const start = audio.currentTime;
      const notes = kind === 'discovery' ? [261.63, 392, 523.25, 659.25] : kind === 'win' ? [261.63, 329.63, 392, 523.25, 783.99] : [174.61, 261.63];
      notes.forEach((freq, i) => {
        const oscillator = audio.createOscillator(), gain = audio.createGain(), t = start + i * .105;
        oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(.04, t + .025); gain.gain.exponentialRampToValueAtTime(.001, t + .65);
        oscillator.connect(gain).connect(audio.destination); oscillator.start(t); oscillator.stop(t + .7);
      });
    } catch (_) { /* A browser without audio still has the complete game. */ }
  }
  function journal() {
    if (journalVersion === mission.logs.length) return;
    journalVersion = mission.logs.length;
    $('journal').replaceChildren();
    mission.logs.forEach((entry, i) => {
      const article = document.createElement('article'); article.className = 'journal-entry' + (i === 0 && entry.type === 'discovery' ? ' new' : '');
      const time = document.createElement('time'); time.textContent = `T+ ${formatTime(entry.time)} / ${entry.type.toUpperCase()}`;
      const title = document.createElement('h3'); title.textContent = entry.title;
      const copy = document.createElement('p'); copy.textContent = entry.text;
      article.append(time, title, copy); $('journal').append(article);
    });
    $('journal-count').textContent = String(mission.logs.length).padStart(2, '0');
  }
  function updateEvent() {
    const visible = ['choice', 'discovery'].includes(mission.mode);
    $('event-layer').hidden = !visible;
    if (!visible) { eventId = ''; return; }
    const site = mission.event;
    const eventKey = site.id + mission.mode;
    if (eventId === eventKey) return;
    eventId = eventKey;
    const discovery = mission.mode === 'discovery';
    $('event-kicker').textContent = discovery ? 'NEW DISCOVERY / ARCHIVE SECURED' : 'SIGNAL ACQUIRED / CHOOSE YOUR SURVEY';
    $('event-number').textContent = `0${mission.sites.findIndex(s => s.id === site.id) + 1} / 06`;
    $('event-kind').textContent = `${site.name.toUpperCase()} · ${site.kind}`;
    $('event-title').textContent = discovery ? site.title : `What is ${site.name} hiding?`;
    $('event-text').textContent = discovery ? site.discovery : `${site.hint} ${site.risk} An orbital sweep charts the signal. A deep survey also collects its unique specimen.`;
    $('event-choices').hidden = discovery;
    $('sweep').disabled = mission.fuel <= 3 || mission.oxygen <= 3;
    $('deep').disabled = mission.fuel <= 10 || mission.oxygen <= 3;
    $('continue').hidden = !discovery;
    $('leave').hidden = discovery;
    $('event-reward').hidden = !discovery;
    $('event-reward').textContent = `ARCHIVE ${mission.discoveries.length} / 6  ·  ${site.reward.fuel ? `+${site.reward.fuel} FUEL  ` : ''}${site.reward.oxygen ? `+${site.reward.oxygen} OXYGEN` : ''}${!site.reward.fuel && !site.reward.oxygen ? 'UNIQUE SIGNAL PRESERVED' : ''}`;
    $('continue').firstChild.textContent = mission.discoveries.length === 6 ? 'PLOT A COURSE HOME ' : 'KEEP EXPLORING ';
    PelagicArt.drawSpecimen($('specimen-art'), site);
  }
  function updateEnding() {
    const visible = ['victory', 'lost'].includes(mission.mode);
    $('ending-layer').hidden = !visible;
    if (!visible) return;
    const win = mission.mode === 'victory';
    $('ending-kicker').textContent = win ? 'ARCHIVE RECEIVED · EXPEDITION COMPLETE' : 'KESTREL / FINAL TRANSMISSION';
    $('ending-title').innerHTML = win ? 'THE DARK<br><em>ANSWERED.</em>' : 'THE LANTERN<br><em>FADES.</em>';
    $('ending-copy').textContent = win ? 'Six worlds. Six stories. One small ship made it home.' : mission.endedReason;
    $('ending-signals').textContent = String(mission.discoveries.length).padStart(2, '0');
    $('ending-specimens').textContent = String(mission.specimens).padStart(2, '0');
    $('ending-time').textContent = formatTime(mission.elapsed);
    $('ending-reserves').textContent = `RETURN RESERVES / ${Math.floor(mission.fuel)}% FUEL · ${Math.floor(mission.oxygen)}% OXYGEN`;
  }
  function updateUI() {
    $('fuel-value').textContent = Math.floor(mission.fuel);
    $('oxygen-value').textContent = Math.floor(mission.oxygen);
    $('fuel-bar').style.width = `${mission.fuel}%`;
    $('oxygen-bar').style.width = `${mission.oxygen}%`;
    $('fuel-bar').style.background = mission.fuel < 20 ? '#ed8e6d' : '';
    $('oxygen-bar').style.background = mission.oxygen < 20 ? '#ed8e6d' : '';
    $('discovery-count').textContent = mission.discoveries.length;
    $('specimen-count').textContent = String(mission.specimens).padStart(2, '0');
    $('flight-clock').textContent = 'T+ ' + formatTime(mission.elapsed);
    $('coordinate').textContent = `X ${String(Math.round(mission.ship.x)).padStart(4, '0')} · Y ${String(Math.round(mission.ship.y)).padStart(4, '0')}`;
    const pips = $('signal-pips');
    if (pips.childElementCount !== 6) for (let i = 0; i < 6; i++) { const pip = document.createElement('i'); pip.className = 'pip'; pips.append(pip); }
    [...pips.children].forEach((pip, i) => pip.className = 'pip' + (i < mission.discoveries.length ? ' done' : ''));
    pips.setAttribute('aria-label', `${mission.discoveries.length} of 6 signals charted`);
    const near = P.nearest(mission);
    const target = mission.target === 'home' ? P.HOME : mission.sites.find(s => s.id === mission.target) || (near?.id !== 'home' ? near : null) || mission.sites.find(s => s.id === hover) || P.HOME;
    $('target-kind').textContent = target.kind || 'HOME BEACON / RETURN POINT';
    $('target-name').textContent = target.name;
    $('target-hint').textContent = target.hint || 'Your departure point. Chart all six worlds, then return here.';
    const d = Math.max(0, P.distance(mission.ship, target) - target.radius - 13);
    $('target-range').textContent = d < 1 ? 'IN ORBIT' : `${(d / 100).toFixed(2)} LM`;
    $('target-status').textContent = target.visited ? 'SIGNAL CHARTED' : mission.target ? `EST. ${Math.ceil(d / 10.5)} SECONDS` : near ? 'PRESS E TO INTERACT' : 'CLICK A WORLD TO FLY';
    $('interact').disabled = mission.mode !== 'flight' || !near || !!near.visited;
    $('interact').querySelector('span').textContent = near?.id === 'home' ? 'RETURN TO GATE' : 'SURVEY SITE';
    $('return-step').style.color = mission.discoveries.length === 6 ? 'var(--gold)' : '';
    $('notice').textContent = mission.noticeTime > 0 ? mission.notice : mission.discoveries.length === 6 ? 'ARCHIVE COMPLETE · RETURN TO ASTERION GATE · E TO DOCK' : 'CLICK A NAMED WORLD TO PLOT YOUR COURSE';
    $('intro-layer').hidden = mission.mode !== 'title';
    $('pause-layer').hidden = !paused;
    $('scan-readout').hidden = mission.mode !== 'scanning';
    if (mission.scan) {
      const site = mission.sites.find(s => s.id === mission.scan.id), progress = mission.scan.elapsed / mission.scan.duration;
      $('scan-name').textContent = mission.scan.deep ? 'DEEP SURVEY / ' + site.name.toUpperCase() : 'ORBITAL SWEEP / ' + site.name.toUpperCase();
      $('scan-percent').textContent = Math.floor(progress * 100) + '%';
      $('scan-bar').style.width = `${progress * 100}%`;
      $('scan-timer').textContent = `${Math.ceil(mission.scan.duration - mission.scan.elapsed)}s REMAINING · OXYGEN DRAWS CONTINUE`;
    }
    journal(); updateEvent(); updateEnding();
    if (mission.mode !== lastMode) {
      if (mission.mode === 'discovery') tone('discovery');
      if (mission.mode === 'victory') tone('win');
      lastMode = mission.mode;
    }
  }
  function restart() {
    mission = P.createMission(); paused = false; keys.clear(); journalVersion = -1; lastMode = 'title'; eventId = ''; updateUI();
  }
  function interact() { P.interact(mission); updateUI(); }
  function choose(deep) { if (P.chooseSurvey(mission, deep)) tone('scan'); updateUI(); }
  function togglePause() { if (!['title', 'victory', 'lost'].includes(mission.mode)) { paused = !paused; keys.clear(); updateUI(); } }
  $('begin').onclick = () => { P.start(mission); tone('scan'); updateUI(); };
  $('interact').onclick = interact;
  $('sweep').onclick = () => choose(false);
  $('deep').onclick = () => choose(true);
  $('continue').onclick = () => { P.dismiss(mission); updateUI(); };
  $('leave').onclick = () => { P.dismiss(mission); updateUI(); };
  $('again').onclick = restart;
  $('restart').onclick = restart;
  $('pause').onclick = togglePause;
  $('resume').onclick = togglePause;
  $('sound').onclick = () => { sound = !sound; $('sound').textContent = sound ? 'SOUND ON' : 'SOUND OFF'; };
  addEventListener('keydown', e => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
    keys.add(key);
    if (e.repeat) return;
    if (key === 'escape') { if (['choice', 'discovery'].includes(mission.mode)) { P.dismiss(mission); updateUI(); } else togglePause(); }
    if (key === 'e' && !paused) { if (mission.mode === 'discovery') P.dismiss(mission); else interact(); }
    if (key === 'r') restart();
    if (key === 'enter' && mission.mode === 'title') { P.start(mission); tone('scan'); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => { keys.clear(); if (['flight', 'scanning'].includes(mission.mode)) paused = true; });
  function hit(event) {
    const rect = $('chart').getBoundingClientRect(), point = chart.world(event.clientX - rect.left, event.clientY - rect.top);
    return [...mission.sites, P.HOME].find(site => P.distance(point, site) < site.radius + 24);
  }
  $('chart').addEventListener('pointermove', e => { hover = hit(e)?.id || null; $('chart').style.cursor = hover ? 'pointer' : 'crosshair'; });
  $('chart').addEventListener('pointerleave', () => hover = null);
  $('chart').addEventListener('click', e => { if (paused) return; const site = hit(e); if (site) { P.selectTarget(mission, site.id); tone('scan'); updateUI(); } });
  const observer = new ResizeObserver(() => chart.resize()); observer.observe($('chart'));
  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (!paused) P.step(mission, dt, { x: (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0), y: (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0), boost: keys.has('shift') });
    chart.render(mission, now / 1000, hover);
    uiClock += dt; if (uiClock > .08) { updateUI(); uiClock = 0; }
    requestAnimationFrame(frame);
  }
  updateUI(); requestAnimationFrame(frame);
  /* Read-only observability for deterministic acceptance tests. It cannot mutate the running mission. */
  Object.defineProperty(window, 'pelagicSnapshot', { value: () => JSON.parse(JSON.stringify(mission)), writable: false });
})();
