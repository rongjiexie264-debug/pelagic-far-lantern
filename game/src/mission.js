/* Original Pelagic expedition rules. Pure simulation: browser and Node tests run the same code. */
(function (root) {
  'use strict';
  const HOME = { id: 'home', name: 'Asterion Gate', x: 138, y: 430, radius: 24, color: '#8de4d0' };
  const CHART = [
    { id: 'vesper', name: 'Vesper Bloom', kind: 'RINGED GAS WORLD', x: 235, y: 163, radius: 49, color: '#d4a0c9', type: 'rings', reward: { fuel: 18 },
      hint: 'A violet atmosphere. A garden inside its rings.', title: 'A garden without a sun',
      discovery: 'Ice orchids turn toward the Kestrel. They drink the faint radiation between stars. One folds a glass petal around your probe.', specimen: 'GLASS ORCHID', note: 'Photosynthesis at the edge of starlight.', risk: 'Fuel-rich ice can refill the tank.' },
    { id: 'morrow', name: 'Morrowdeep', kind: 'TIDAL OCEAN MOON', x: 677, y: 154, radius: 57, color: '#71d5dc', type: 'ocean', reward: { oxygen: 23 },
      hint: 'An ocean holds its breath beneath a moving aurora.', title: 'The ocean remembers',
      discovery: 'A ribbon of living light follows your wake. The whole ocean is a slow nervous system. It remembers the shape of your ship.', specimen: 'TIDE MEMORY', note: 'A living ocean answers the survey pulse.', risk: 'Algae replenish oxygen reserves.' },
    { id: 'cinder', name: 'Cinder Choir', kind: 'VOLCANIC RESONATOR', x: 865, y: 413, radius: 44, color: '#efaa74', type: 'lava', reward: { fuel: 24 },
      hint: 'Basalt towers sing in the stellar wind.', title: 'A song carved in stone',
      discovery: 'The basalt spires vibrate at eighteen hertz. Their harmonics form a map of the wind. You record a stone choir no ear has heard.', specimen: 'BASALT CHORD', note: 'An acoustic map of the stellar wind.', risk: 'Volcanic hydrogen can fuel a return burn.' },
    { id: 'thimble', name: 'Thimble Station', kind: 'ABANDONED BOTANICAL RELAY', x: 710, y: 672, radius: 38, color: '#d7cba3', type: 'station', reward: { fuel: 12, oxygen: 10 },
      hint: 'A small relay still tends its empty greenhouse.', title: 'Someone left the lights on',
      discovery: 'No crew, no distress call. A patient little machine has watered the same moss for four centuries. You leave the garden growing.', specimen: 'MOSS ARCHIVE', note: 'Four centuries of life in a locked greenhouse.', risk: 'The station carries a modest reserve cache.' },
    { id: 'nacre', name: 'Nacre Reach', kind: 'FOSSIL REEF PLANET', x: 276, y: 678, radius: 50, color: '#a3d3ad', type: 'reef', reward: { oxygen: 20 },
      hint: 'Pearl reefs trace the coast of a vanished sea.', title: 'The shape of a lost sea',
      discovery: 'The pale ridges are not mountains. They are the shells of one enormous reef. Every valley once carried a different tide.', specimen: 'PEARL ATLAS', note: 'A continent-sized reef maps an ancient sea.', risk: 'Dormant oxygen pockets remain in the reef.' },
    { id: 'eye', name: 'The Listening Eye', kind: 'UNCLASSIFIED SIGNAL', x: 516, y: 408, radius: 67, color: '#efce81', type: 'eye', reward: {},
      hint: 'Something at the center is listening back.', title: 'Not an eye. A seed.',
      discovery: 'The dark shell opens a fraction. Inside: a star-shaped embryo, folded for a journey longer than the age of this sun. You let it sleep.', specimen: 'STELLAR SEED', note: 'A seed older than the star that warms it.', risk: 'No reserves here. Keep enough fuel for home.' }
  ];
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function createMission() {
    return {
      mode: 'title', ship: { x: HOME.x, y: HOME.y, angle: 0 }, fuel: 100, oxygen: 100,
      elapsed: 0, discoveries: [], specimens: 0, target: null, scan: null, event: null,
      sites: CHART.map(site => ({ ...site, visited: false })), trail: [], trailClock: 0,
      logs: [{ time: 0, title: 'Kestrel is awake.', text: 'Chart all six signals. Bring the archive home.', type: 'system' }],
      notice: 'Welcome aboard, cartographer.', noticeTime: 0, arrived: null, endedReason: ''
    };
  }
  function addLog(m, title, text, type = 'discovery') {
    m.logs.unshift({ time: m.elapsed, title, text, type });
  }
  function start(m) {
    if (m.mode !== 'title') return;
    m.mode = 'flight';
    m.notice = 'Click a world to plot a course. Press E when the approach ring turns gold.';
    m.noticeTime = 9;
  }
  function nearest(m) {
    const all = [HOME, ...m.sites];
    return all.find(site => distance(m.ship, site) <= site.radius + 23) || null;
  }
  function selectTarget(m, id) {
    if (m.mode !== 'flight') return false;
    const site = id === 'home' ? HOME : m.sites.find(s => s.id === id);
    if (!site) return false;
    m.target = id;
    m.arrived = null;
    m.notice = `Course plotted: ${site.name}. Hold SHIFT for a costly boost.`;
    m.noticeTime = 4;
    return true;
  }
  function interact(m) {
    if (m.mode !== 'flight') return false;
    const site = nearest(m);
    if (!site) {
      m.notice = 'No site in range. Click a named world, then approach its ring.';
      m.noticeTime = 4;
      return false;
    }
    if (site.id === 'home') {
      if (m.discoveries.length === 6) {
        m.mode = 'victory';
        m.target = null;
        addLog(m, 'The Kestrel is home.', 'Six signals preserved. The map is no longer empty.', 'home');
        return true;
      }
      m.notice = `${6 - m.discoveries.length} signals still uncharted. Home will wait.`;
      m.noticeTime = 4;
      return false;
    }
    if (site.visited) {
      m.notice = `${site.name} is charted. Its reserve cache has already been collected.`;
      m.noticeTime = 4;
      return false;
    }
    m.mode = 'choice';
    m.target = null;
    m.event = site;
    return true;
  }
  function chooseSurvey(m, deep) {
    if (m.mode !== 'choice') return false;
    const cost = deep ? 10 : 3;
    if (m.fuel <= cost || m.oxygen <= 3) {
      m.notice = 'Too few reserves for this survey. Choose the lighter sweep or find a cache.';
      m.noticeTime = 4;
      return false;
    }
    m.fuel -= cost;
    m.mode = 'scanning';
    m.scan = { id: m.event.id, elapsed: 0, duration: deep ? 30 : 18, deep: !!deep };
    m.event = null;
    return true;
  }
  function completeScan(m) {
    const site = m.sites.find(s => s.id === m.scan.id);
    site.visited = true;
    m.discoveries.push(site.id);
    if (m.scan.deep) m.specimens++;
    m.fuel = Math.min(100, m.fuel + (site.reward.fuel || 0));
    m.oxygen = Math.min(100, m.oxygen + (site.reward.oxygen || 0));
    const reserve = [site.reward.fuel ? `+${site.reward.fuel} fuel` : '', site.reward.oxygen ? `+${site.reward.oxygen} oxygen` : ''].filter(Boolean).join(' · ');
    addLog(m, site.specimen, site.note + (reserve ? ` ${reserve}.` : ''), 'discovery');
    m.mode = 'discovery';
    m.event = site;
    m.scan = null;
    m.notice = m.discoveries.length === 6 ? 'ARCHIVE COMPLETE. Return to Asterion Gate, then press E.' : 'A new page in the field guide.';
    m.noticeTime = 8;
  }
  function dismiss(m) {
    if (m.mode === 'discovery' || m.mode === 'choice') {
      m.mode = 'flight';
      m.event = null;
      return true;
    }
    return false;
  }
  function end(m, reason) {
    m.mode = 'lost';
    m.endedReason = reason;
    m.target = null;
    m.scan = null;
    m.event = null;
    addLog(m, 'The signal goes quiet.', reason, 'warning');
  }
  function step(m, dt, input = {}) {
    if (!(dt > 0) || dt > 0.25) return;
    if (!['flight', 'scanning'].includes(m.mode)) return;
    m.elapsed += dt;
    m.noticeTime = Math.max(0, m.noticeTime - dt);
    m.oxygen = Math.max(0, m.oxygen - dt * 0.19);
    if (m.oxygen <= 0) { end(m, 'Oxygen depleted. Try a route through Morrowdeep or Nacre Reach.'); return; }
    if (m.mode === 'scanning') {
      m.scan.elapsed += dt;
      if (m.scan.elapsed >= m.scan.duration) completeScan(m);
      return;
    }
    let dx = input.x || 0, dy = input.y || 0;
    if (dx || dy) m.target = null;
    let remaining = Infinity;
    if (m.target && !dx && !dy) {
      const target = m.target === 'home' ? HOME : m.sites.find(s => s.id === m.target);
      const d = distance(m.ship, target);
      const stop = target.radius + 13;
      if (d <= stop + 0.5) {
        m.arrived = target.id;
        m.target = null;
        m.notice = target.id === 'home' ? 'ASTERION GATE · Press E to return.' : `${target.name} · Press E to survey.`;
        m.noticeTime = 8;
      } else {
        dx = (target.x - m.ship.x) / d;
        dy = (target.y - m.ship.y) / d;
        remaining = d - stop;
      }
    }
    const magnitude = Math.hypot(dx, dy);
    if (magnitude && m.fuel > 0) {
      const boost = !!input.boost;
      const amount = Math.min(remaining, dt * (boost ? 24 : 10.5));
      const old = { x: m.ship.x, y: m.ship.y };
      m.ship.x = Math.max(30, Math.min(970, m.ship.x + dx / magnitude * amount));
      m.ship.y = Math.max(65, Math.min(755, m.ship.y + dy / magnitude * amount));
      m.ship.angle = Math.atan2(dy, dx) + Math.PI / 2;
      m.fuel = Math.max(0, m.fuel - distance(old, m.ship) * (boost ? 0.078 : 0.038));
      m.trailClock += dt;
      if (m.trailClock > 0.5) {
        m.trail.push(old);
        if (m.trail.length > 150) m.trail.shift();
        m.trailClock = 0;
      }
    }
    if (m.fuel <= 0) end(m, 'Fuel depleted. Reserve fuel for the return burn; boost only when the route can afford it.');
  }
  root.Pelagic = Object.freeze({ HOME, CHART, createMission, start, nearest, selectTarget, interact, chooseSurvey, dismiss, step, distance });
})(globalThis);
