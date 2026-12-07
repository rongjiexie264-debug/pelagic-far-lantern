/* Hand-authored procedural art: no image, font, engine, or network dependency. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
  function random(seed) {
    let a = seed >>> 0;
    return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function field(a, b, c) {
    return Math.sin(a * 4.3 + Math.sin(b * 3.2)) * .45 + Math.cos(b * 5.1 - c * 3.1) * .25 + Math.sin(c * 9 + a * 8) * .15 + Math.cos(b * 19 + c * 11) * .08 + Math.sin(a * 41 + b * 17) * .05;
  }
  function planetTexture(type, size = 240) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d'); const im = ctx.createImageData(size, size);
    for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
      const nx = (px + .5 - size / 2) / (size / 2), ny = (py + .5 - size / 2) / (size / 2), q = nx * nx + ny * ny;
      if (q > 1) continue;
      const nz = Math.sqrt(1 - q), n = field(nx, ny, nz), detail = field(nx * 3, ny * 3, nz * 3);
      let rgb;
      if (type === 'rings') {
        const band = .5 + .32 * Math.sin(ny * 28 + n * 4) + .1 * Math.sin(ny * 70 + nx * 3);
        rgb = mix([65, 54, 92], [218, 167, 187], Math.max(0, Math.min(1, band)));
      } else if (type === 'ocean') {
        rgb = n > .20 ? mix([100, 163, 161], [196, 222, 206], Math.min(1, (n - .2) * 3)) : mix([12, 53, 81], [39, 132, 160], Math.max(0, n + .7));
        const cloud = Math.max(0, field(nx * 2 + 9, ny * 2, nz) - .36) * 1.9;
        rgb = mix(rgb, [208, 231, 225], Math.min(.8, cloud));
      } else if (type === 'lava') {
        const vein = Math.abs(Math.sin(n * 13 + detail * 3));
        rgb = vein < .12 ? mix([253, 105, 41], [255, 213, 117], (.12 - vein) / .12) : mix([43, 39, 42], [111, 74, 58], (n + 1) / 2);
      } else if (type === 'reef') {
        rgb = mix([37, 79, 74], [163, 190, 157], (n + 1) / 2);
        if (Math.sin(n * 23 + detail * 3) > .48) rgb = mix(rgb, [208, 214, 182], .7);
        if (ny < -.62) rgb = mix(rgb, [214, 220, 203], (-ny - .62) * 2);
      } else {
        rgb = mix([54, 54, 64], [186, 170, 139], (n + 1) / 2);
        const craters = Math.sin(nx * 30 + ny * 8) * Math.cos(ny * 33 - nz * 20);
        if (craters > .76) rgb = mix(rgb, [43, 49, 54], .45);
      }
      const diffuse = Math.max(0, nx * -.54 + ny * -.51 + nz * .66);
      const light = .09 + .93 * diffuse;
      const atmosphere = Math.pow(1 - nz, 3) * .5;
      const index = (py * size + px) * 4;
      for (let k = 0; k < 3; k++) im.data[index + k] = Math.min(255, rgb[k] * light + [47, 80, 92][k] * atmosphere);
      im.data[index + 3] = Math.min(255, Math.max(0, (1 - q) * size * 1.5));
    }
    ctx.putImageData(im, 0, 0); return c;
  }
  class StarChart {
    constructor(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.width = 1; this.height = 1;
      this.textures = new Map(); this.background = document.createElement('canvas'); this.time = 0;
      for (const type of ['rings', 'ocean', 'lava', 'station', 'reef']) this.textures.set(type, planetTexture(type));
      this.resize();
    }
    resize() {
      const box = this.canvas.getBoundingClientRect(); this.width = box.width; this.height = box.height;
      this.ratio = Math.min(2, devicePixelRatio || 1);
      this.canvas.width = Math.round(this.width * this.ratio); this.canvas.height = Math.round(this.height * this.ratio);
      this.scale = Math.min(this.width / 1000, this.height / 800);
      this.offsetX = (this.width - this.scale * 1000) / 2; this.offsetY = (this.height - this.scale * 800) / 2;
      this.makeBackground();
    }
    screen(point) { return { x: this.offsetX + point.x * this.scale, y: this.offsetY + point.y * this.scale }; }
    world(x, y) { return { x: (x - this.offsetX) / this.scale, y: (y - this.offsetY) / this.scale }; }
    makeBackground() {
      const c = this.background; c.width = this.canvas.width; c.height = this.canvas.height;
      const x = c.getContext('2d'); x.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
      x.fillStyle = '#07121c'; x.fillRect(0, 0, this.width, this.height);
      const r = random(71841);
      for (let i = 0; i < 60; i++) {
        const t = r(), px = this.width * (.05 + .9 * t), py = this.height * (.72 - .45 * t) + (r() - .5) * this.height * .3;
        const radius = 50 + r() * this.width * .25;
        const g = x.createRadialGradient(px, py, 0, px, py, radius);
        const col = i % 3 ? '70,107,107' : '92,75,113';
        g.addColorStop(0, `rgba(${col},.055)`); g.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = g; x.fillRect(px - radius, py - radius, radius * 2, radius * 2);
      }
      for (let i = 0; i < 1100; i++) {
        const px = r() * this.width, py = r() * this.height, size = r() < .94 ? .35 + r() * .55 : .9 + r() * .6;
        x.globalAlpha = .12 + r() * .63; x.fillStyle = i % 7 ? '#b7d0ca' : '#edc899';
        x.fillRect(px, py, size, size);
        if (size > 1.3) { x.globalAlpha = .14; x.fillRect(px - 3, py + .5, 7, .6); x.fillRect(px + .5, py - 3, .6, 7); }
      }
      x.globalAlpha = 1;
    }
    glow(x, y, radius, color) {
      const c = this.ctx, g = c.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    rings(site, front) {
      const c = this.ctx;
      c.save(); c.translate(site.x, site.y); c.rotate(-.35); c.scale(1, .31);
      for (let k = 0; k < 15; k++) {
        c.strokeStyle = `rgba(${k % 3 ? '189,157,166' : '220,197,169'},${.13 + (k % 5) * .045})`;
        c.lineWidth = k === 5 ? 2 : 1.1; c.beginPath();
        c.arc(0, 0, site.radius * 1.27 + k * 1.65, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke();
      }
      c.restore();
    }
    eye(site, time) {
      const c = this.ctx, px = site.x, py = site.y, radius = site.radius;
      this.glow(px, py, radius * 2.6, 'rgba(184,140,62,.10)');
      c.save(); c.translate(px, py); c.rotate(-.21);
      for (let i = 0; i < 14; i++) {
        c.beginPath(); c.strokeStyle = `rgba(224,180,104,${.06 + i * .011})`; c.lineWidth = 1 + (i % 3) * .5;
        c.ellipse(0, 0, radius * (1.08 + i * .036), radius * (.28 + i * .012), 0, Math.PI, TAU); c.stroke();
      }
      const g = c.createRadialGradient(-radius * .25, -radius * .3, 0, 0, 0, radius);
      g.addColorStop(0, '#18252a'); g.addColorStop(.72, '#080f17'); g.addColorStop(.97, '#060b11'); g.addColorStop(1, '#dfbb77');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, radius, 0, TAU); c.fill();
      c.strokeStyle = '#c9a46077'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, radius + 4, 0, TAU); c.stroke();
      for (let i = 0; i < 14; i++) {
        c.beginPath(); c.strokeStyle = `rgba(235,195,123,${.11 + i * .012})`; c.lineWidth = .8 + i % 2;
        c.ellipse(0, 0, radius * (1.08 + i * .036), radius * (.28 + i * .012), 0, 0, Math.PI); c.stroke();
      }
      c.fillStyle = '#bba46a'; c.font = '7px monospace'; c.textAlign = 'center'; c.fillText('・ ・ ・', 0, 3);
      c.restore();
      c.strokeStyle = '#dac18324'; c.lineWidth = .8;
      c.beginPath(); c.arc(px, py, radius * 1.8 + (time * 3 % 10), 0, TAU); c.stroke();
    }
    station(site) {
      const c = this.ctx;
      c.drawImage(this.textures.get('station'), site.x - site.radius, site.y - site.radius, site.radius * 2, site.radius * 2);
      c.save(); c.translate(site.x - 30, site.y - 30); c.rotate(.38);
      c.strokeStyle = '#b7c6b2'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 31, 11, 0, 0, TAU); c.stroke();
      c.fillStyle = '#162b39'; c.strokeStyle = '#829d9d'; c.lineWidth = .8;
      for (const side of [-1, 1]) {
        c.fillRect(side * 17 - 14, -7, 27, 14); c.strokeRect(side * 17 - 14, -7, 27, 14);
        c.beginPath(); for (let j = 0; j < 4; j++) { c.moveTo(side * 17 - 10 + j * 6, -6); c.lineTo(side * 17 - 10 + j * 6, 6); } c.stroke();
      }
      c.fillStyle = '#cfceae'; c.fillRect(-4, -12, 8, 24); c.fillStyle = '#a8e9cd'; c.fillRect(-2, -3, 4, 6);
      c.restore();
    }
    planet(site, time, selected, scan) {
      const c = this.ctx, r = site.radius;
      this.glow(site.x - 8, site.y - 8, r * 1.8, site.type === 'lava' ? 'rgba(162,76,43,.17)' : 'rgba(93,158,154,.08)');
      if (site.type === 'rings') this.rings(site, false);
      if (site.type === 'eye') this.eye(site, time);
      else if (site.type === 'station') this.station(site);
      else {
        c.drawImage(this.textures.get(site.type), site.x - r, site.y - r, r * 2, r * 2);
        c.strokeStyle = site.color + '55'; c.lineWidth = .7; c.beginPath(); c.arc(site.x, site.y, r + .8, 0, TAU); c.stroke();
      }
      if (site.type === 'rings') this.rings(site, true);
      if (site.type === 'ocean') {
        c.strokeStyle = '#8bd8c45a'; c.lineWidth = 2; c.beginPath(); c.ellipse(site.x, site.y - r * .37, r * .83, r * .2, -.4, Math.PI, TAU + .4); c.stroke();
      }
      if (selected || site.visited || scan) {
        c.strokeStyle = site.visited ? '#a7d7c187' : '#dfc18c'; c.lineWidth = 1;
        c.setLineDash(selected ? [3, 7] : []); c.beginPath(); c.arc(site.x, site.y, r + 16, time * .05, TAU + time * .05); c.stroke(); c.setLineDash([]);
        if (scan) {
          c.strokeStyle = '#f3ce83'; c.lineWidth = 3; c.beginPath(); c.arc(site.x, site.y, r + 19, -Math.PI / 2, -Math.PI / 2 + TAU * scan.elapsed / scan.duration); c.stroke();
          c.strokeStyle = '#d1b47644'; c.lineWidth = 1; c.beginPath(); c.arc(site.x, site.y, r + 24 + (time * 12 % 20), 0, TAU); c.stroke();
        }
      }
      const labelY = site.y + r + (site.type === 'rings' ? 30 : 27);
      c.textAlign = 'center'; c.font = '15px Georgia'; c.fillStyle = site.visited ? '#c8dfc7' : '#e0dcc3'; c.fillText(site.name, site.x, labelY);
      c.font = '7px monospace'; c.fillStyle = site.visited ? '#82b5a3' : '#648994'; c.fillText(site.visited ? '✦  ARCHIVE SECURED' : site.kind, site.x, labelY + 15);
      c.textAlign = 'left'; c.font = '7px monospace'; c.fillStyle = '#6c959c'; c.fillText('0' + (root.Pelagic.CHART.findIndex(s => s.id === site.id) + 1), site.x - r - 17, site.y - r - 6);
    }
    gate(home, active, time) {
      const c = this.ctx; this.glow(home.x, home.y, 70, 'rgba(88,184,159,.13)');
      c.save(); c.translate(home.x, home.y); c.rotate(.2);
      c.strokeStyle = active ? '#c3e4bd' : '#75b2a5'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.stroke();
      c.strokeStyle = '#577d7d'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.stroke();
      c.fillStyle = '#b4cabb'; for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); c.fillRect(-3, -28, 6, 13); c.restore(); }
      c.restore(); c.textAlign = 'center'; c.fillStyle = '#b6d7cb'; c.font = '13px Georgia'; c.fillText(home.name, home.x, home.y + 48);
      c.fillStyle = '#598a87'; c.font = '7px monospace'; c.fillText(active ? 'RETURN WINDOW OPEN · E TO DOCK' : 'HOME BEACON / ORIGIN', home.x, home.y + 63);
      if (active) { c.strokeStyle = '#b7d9bc55'; c.lineWidth = 1; c.beginPath(); c.arc(home.x, home.y, 35 + time * 8 % 28, 0, TAU); c.stroke(); }
    }
    render(mission, time, hover) {
      const c = this.ctx; this.time = time;
      c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0); c.drawImage(this.background, 0, 0, this.width, this.height);
      c.save(); c.translate(this.offsetX, this.offsetY); c.scale(this.scale, this.scale);
      c.strokeStyle = '#3b657124'; c.lineWidth = .7;
      for (let gx = 50; gx < 1000; gx += 100) for (let gy = 65; gy < 800; gy += 100) {
        c.beginPath(); c.moveTo(gx - 3, gy); c.lineTo(gx + 3, gy); c.moveTo(gx, gy - 3); c.lineTo(gx, gy + 3); c.stroke();
      }
      c.save(); c.translate(516, 408); c.rotate(-.32); c.setLineDash([2, 8]);
      for (const [rx, ry] of [[245, 181], [399, 284]]) { c.beginPath(); c.strokeStyle = '#5a848b28'; c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.stroke(); }
      c.restore(); c.setLineDash([]);
      if (mission.trail.length > 1) {
        c.beginPath(); c.moveTo(mission.trail[0].x, mission.trail[0].y);
        for (const p of mission.trail) c.lineTo(p.x, p.y);
        c.lineTo(mission.ship.x, mission.ship.y); c.strokeStyle = '#a7d7c14f'; c.lineWidth = 1; c.stroke();
      }
      if (mission.target) {
        const target = mission.target === 'home' ? root.Pelagic.HOME : mission.sites.find(s => s.id === mission.target);
        c.setLineDash([3, 7]); c.strokeStyle = '#d3b77670'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(mission.ship.x, mission.ship.y); c.lineTo(target.x, target.y); c.stroke(); c.setLineDash([]);
      }
      for (const site of mission.sites) this.planet(site, time, mission.target === site.id || hover === site.id, mission.scan?.id === site.id ? mission.scan : null);
      this.gate(root.Pelagic.HOME, mission.discoveries.length === 6, time);
      const p = mission.ship;
      this.glow(p.x, p.y, 38, 'rgba(119,208,185,.16)');
      c.save(); c.translate(p.x, p.y); c.rotate(p.angle);
      if (mission.target || mission.mode === 'scanning') {
        c.fillStyle = '#9ed2bd'; c.globalAlpha = .6; c.beginPath(); c.moveTo(-3, 8); c.lineTo(0, 20 + Math.sin(time * 21) * 4); c.lineTo(3, 8); c.fill(); c.globalAlpha = 1;
      }
      c.fillStyle = '#ede9d2'; c.strokeStyle = '#96c9bd'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -14); c.lineTo(8, 9); c.lineTo(0, 5); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#3c6e75'; c.beginPath(); c.moveTo(0, -7); c.lineTo(3, 3); c.lineTo(-3, 3); c.closePath(); c.fill(); c.restore();
      c.font = '7px monospace'; c.textAlign = 'center'; c.fillStyle = '#a9d5c2'; c.fillText('KESTREL', p.x, p.y + 27);
      c.restore();
      const vignette = c.createRadialGradient(this.width / 2, this.height / 2, this.width * .22, this.width / 2, this.height / 2, this.width * .7);
      vignette.addColorStop(0, '#040a1000'); vignette.addColorStop(1, '#040a1077'); c.fillStyle = vignette; c.fillRect(0, 0, this.width, this.height);
    }
  }
  function drawSpecimen(canvas, site) {
    const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, rng = random(7600 + root.Pelagic.CHART.findIndex(s => s.id === site.id));
    c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2);
    c.strokeStyle = '#aac9a52a'; c.lineWidth = 1;
    for (const r of [60, 89, 108]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
    c.setLineDash([3, 7]); c.beginPath(); c.moveTo(-200, 0); c.lineTo(200, 0); c.moveTo(0, -110); c.lineTo(0, 110); c.stroke(); c.setLineDash([]);
    c.strokeStyle = site.color; c.lineWidth = 1.5;
    if (site.id === 'vesper') {
      for (let i = 0; i < 9; i++) { c.save(); c.rotate(i * TAU / 9); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-52, -45, -10, -120, 0, -86); c.bezierCurveTo(36, -118, 50, -34, 0, 0); c.stroke(); c.restore(); }
    } else if (site.id === 'morrow') {
      for (let j = 0; j < 13; j++) { c.beginPath(); for (let i = -155; i < 155; i += 2) { const y = Math.sin(i * .027 + j * .5) * (18 + j * 2) + (j - 6) * 8; if (i === -155) c.moveTo(i, y); else c.lineTo(i, y); } c.globalAlpha = .3 + j / 25; c.stroke(); }
    } else if (site.id === 'cinder') {
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = 70 + rng() * 25; c.beginPath(); c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); c.lineTo(Math.cos(a - .13) * r, Math.sin(a - .13) * r); c.lineTo(Math.cos(a) * (r + 15), Math.sin(a) * (r + 15)); c.closePath(); c.stroke(); }
    } else if (site.id === 'thimble') {
      for (let i = 0; i < 25; i++) { const a = rng() * TAU, r = rng() * 60; c.beginPath(); c.moveTo(0, 70); c.quadraticCurveTo(Math.cos(a) * r, 15, Math.cos(a) * r * 1.2, -55 + rng() * 60); c.stroke(); }
    } else if (site.id === 'nacre') {
      for (let j = 0; j < 13; j++) { c.beginPath(); const r = 12 + j * 6; for (let a = 0; a < TAU + .05; a += .03) { const d = r + Math.sin(a * 7 + j * .3) * (4 + j * .5); const px = Math.cos(a) * d * 1.3, py = Math.sin(a) * d * .8; if (!a) c.moveTo(px, py); else c.lineTo(px, py); } c.stroke(); }
    } else {
      for (let j = 0; j < 11; j++) { c.save(); c.rotate(j * .17); c.beginPath(); for (let a = 0; a < TAU + .02; a += .02) { const r = 55 + 22 * Math.cos(a * 5); const px = Math.cos(a) * r, py = Math.sin(a) * r; if (!a) c.moveTo(px, py); else c.lineTo(px, py); } c.globalAlpha = .2 + j / 17; c.stroke(); c.restore(); }
    }
    c.globalAlpha = 1; c.fillStyle = '#e6d6aa'; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill();
    c.textAlign = 'left'; c.font = '11px monospace'; c.fillStyle = '#809d99'; c.fillText('SPECIMEN / ' + site.specimen, -w / 2 + 28, h / 2 - 22);
    c.textAlign = 'right'; c.fillText('LIFE, IN ANOTHER FORM.', w / 2 - 28, -h / 2 + 29); c.restore();
  }
  root.PelagicArt = { StarChart, drawSpecimen };
})(globalThis);
