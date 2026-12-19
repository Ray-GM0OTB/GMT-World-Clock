/* GMT World Clock — map, clock, solar indices and HF propagation estimate. */
(function () {
'use strict';
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const LONDON = { lat: 51.5074, lon: -0.1278 };

/* ---------- cities with real IANA zones ---------- */
const CITIES = [
  ['London','Europe/London',51.51,-0.13],['Dublin','Europe/Dublin',53.35,-6.26],['Reykjavik','Atlantic/Reykjavik',64.15,-21.94],
  ['Lisbon','Europe/Lisbon',38.72,-9.14],['Madrid','Europe/Madrid',40.42,-3.70],['Paris','Europe/Paris',48.86,2.35],
  ['Berlin','Europe/Berlin',52.52,13.40],['Rome','Europe/Rome',41.90,12.50],['Stockholm','Europe/Stockholm',59.33,18.07],
  ['Athens','Europe/Athens',37.98,23.73],['Helsinki','Europe/Helsinki',60.17,24.94],['Kyiv','Europe/Kyiv',50.45,30.52],
  ['Istanbul','Europe/Istanbul',41.01,28.98],['Moscow','Europe/Moscow',55.76,37.62],['Cairo','Africa/Cairo',30.04,31.24],
  ['Lagos','Africa/Lagos',6.52,3.38],['Accra','Africa/Accra',5.60,-0.19],['Nairobi','Africa/Nairobi',-1.29,36.82],
  ['Johannesburg','Africa/Johannesburg',-26.20,28.05],['Casablanca','Africa/Casablanca',33.57,-7.59],['Kinshasa','Africa/Kinshasa',-4.44,15.27],
  ['Riyadh','Asia/Riyadh',24.71,46.68],['Tehran','Asia/Tehran',35.69,51.39],['Dubai','Asia/Dubai',25.20,55.27],
  ['Karachi','Asia/Karachi',24.86,67.01],['Delhi','Asia/Kolkata',28.61,77.21],['Mumbai','Asia/Kolkata',19.08,72.88],
  ['Kathmandu','Asia/Kathmandu',27.72,85.32],['Dhaka','Asia/Dhaka',23.81,90.41],['Yangon','Asia/Yangon',16.84,96.17],
  ['Bangkok','Asia/Bangkok',13.76,100.50],['Jakarta','Asia/Jakarta',-6.21,106.85],['Singapore','Asia/Singapore',1.35,103.82],
  ['Hong Kong','Asia/Hong_Kong',22.32,114.17],['Beijing','Asia/Shanghai',39.90,116.40],['Perth','Australia/Perth',-31.95,115.86],
  ['Seoul','Asia/Seoul',37.57,126.98],['Tokyo','Asia/Tokyo',35.68,139.69],['Darwin','Australia/Darwin',-12.46,130.84],
  ['Adelaide','Australia/Adelaide',-34.93,138.60],['Brisbane','Australia/Brisbane',-27.47,153.03],['Sydney','Australia/Sydney',-33.87,151.21],
  ['Vladivostok','Asia/Vladivostok',43.12,131.89],['Magadan','Asia/Magadan',59.56,150.80],['Auckland','Pacific/Auckland',-36.85,174.76],
  ['Fiji','Pacific/Fiji',-18.14,178.44],['Tonga','Pacific/Tongatapu',-21.14,-175.20],['Kiritimati','Pacific/Kiritimati',1.87,-157.36],
  ['Honolulu','Pacific/Honolulu',21.31,-157.86],['Anchorage','America/Anchorage',61.22,-149.90],['Vancouver','America/Vancouver',49.28,-123.12],
  ['Los Angeles','America/Los_Angeles',34.05,-118.24],['Denver','America/Denver',39.74,-104.99],['Phoenix','America/Phoenix',33.45,-112.07],
  ['Mexico City','America/Mexico_City',19.43,-99.13],['Chicago','America/Chicago',41.88,-87.63],['New York','America/New_York',40.71,-74.01],
  ['Toronto','America/Toronto',43.65,-79.38],['Halifax','America/Halifax',44.65,-63.58],["St John's",'America/St_Johns',47.56,-52.71],
  ['Bogotá','America/Bogota',4.71,-74.07],['Lima','America/Lima',-12.05,-77.04],['Caracas','America/Caracas',10.48,-66.90],
  ['Santiago','America/Santiago',-33.45,-70.67],['Buenos Aires','America/Argentina/Buenos_Aires',-34.60,-58.38],['São Paulo','America/Sao_Paulo',-23.55,-46.63],
  ['Nuuk','America/Nuuk',64.18,-51.69],['Azores','Atlantic/Azores',37.74,-25.67],['Cape Verde','Atlantic/Cape_Verde',14.93,-23.51],
  ['Novosibirsk','Asia/Novosibirsk',55.01,82.93],['Yekaterinburg','Asia/Yekaterinburg',56.84,60.60],['Almaty','Asia/Almaty',43.24,76.89],
  ['Manila','Asia/Manila',14.60,120.98],['Port Moresby','Pacific/Port_Moresby',-9.44,147.18],['Noumea','Pacific/Noumea',-22.27,166.46],
  ['Tahiti','Pacific/Tahiti',-17.53,-149.57],['Falklands','Atlantic/Stanley',-51.70,-57.85]
].map(([name, tz, lat, lon]) => ({ name, tz, lat, lon }));

/* ---------- time helpers ---------- */
const fmtCache = {};
function fmt(tz, opts) {
  const k = tz + JSON.stringify(opts);
  return fmtCache[k] || (fmtCache[k] = new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: tz }, opts)));
}
function tzOffsetMin(tz, d) {
  const p = {};
  fmt(tz, { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23' })
    .formatToParts(d).forEach(x => p[x.type] = x.value);
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUTC - Math.floor(d.getTime() / 1000) * 1000) / 60000);
}
function offStr(min) {
  const s = min < 0 ? '−' : '+', a = Math.abs(min);
  return 'UTC' + s + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0');
}
function diffStr(min) {
  if (min === 0) return 'same as GMT';
  const a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
  return (h ? h + 'h' : '') + (m ? (h ? ' ' : '') + m + 'm' : '') + (min > 0 ? ' ahead of GMT' : ' behind GMT');
}
const pad = n => String(n).padStart(2, '0');
function parseT(s) {
  if (!s) return NaN;
  s = String(s).trim().replace(' ', 'T');
  if (!/[zZ]|[+-]\d\d:?\d\d$/.test(s)) s += 'Z';
  return Date.parse(s);
}

/* ---------- sun ---------- */
function sunPos(date) {
  const d = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) * DEG;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)) * DEG;
  const gmst = ((18.697374558 + 24.06570982441908 * d) % 24 + 24) % 24;
  let lon = ra - gmst * 15;
  lon = ((lon + 540) % 360) - 180;
  return { lat: dec, lon };
}
function sunElev(lat, lon, date) {
  const s = sunPos(date);
  const v = Math.sin(lat * RAD) * Math.sin(s.lat * RAD) +
            Math.cos(lat * RAD) * Math.cos(s.lat * RAD) * Math.cos((lon - s.lon) * RAD);
  return Math.asin(Math.max(-1, Math.min(1, v))) * DEG;
}

/* ---------- storage (best effort) ---------- */
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- home location ---------- */
function toLocator(lat, lon) {
  const U = 'ABCDEFGHIJKLMNOPQR', l = 'abcdefghijklmnopqrstuvwx';
  let L = Math.min(359.999, Math.max(0, lon + 180)), A = Math.min(179.999, Math.max(0, lat + 90));
  const a = U[Math.floor(L / 20)] + U[Math.floor(A / 10)]; L %= 20; A %= 10;
  const b = String(Math.floor(L / 2)) + Math.floor(A); L %= 2; A %= 1;
  return a + b + l[Math.floor(L * 12)] + l[Math.floor(A * 24)];
}
function fromLocator(g) {
  g = g.toUpperCase();
  let lon = (g.charCodeAt(0) - 65) * 20 - 180 + (+g[2]) * 2, lat = (g.charCodeAt(1) - 65) * 10 - 90 + (+g[3]);
  if (g.length >= 6) { lon += (g.charCodeAt(4) - 65) * (2 / 24) + 1 / 24; lat += (g.charCodeAt(5) - 65) / 24 + 1 / 48; }
  else { lon += 1; lat += 0.5; }
  return { lat, lon };
}
let HOME = store.get('gwc.home') || { lat: 51.5074, lon: -0.1278, name: 'London', loc: 'IO91wm' };

/* ---------- map ---------- */
const NS = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('map');
const tip = document.getElementById('tip');
const countries = topojson.feature(WORLD, WORLD.objects.countries);
let proj, path, layers = {};
let selection = store.get('gwc.sel') || { kind: 'city', name: 'New York', tz: 'America/New_York' };

function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}

let mapRect = { x: 0, y: 0, w: 0, h: 0 };
function drawMap() {
  const W = window.innerWidth, H = window.innerHeight;
  svg.setAttribute('width', W); svg.setAttribute('height', H);
  svg.innerHTML = '';
  // the map gets the area left of the side column, so no card covers it
  const side = document.getElementById('side');
  const sideW = side && W > 900 ? side.getBoundingClientRect().width + 32 : 0;
  const MW = W - sideW - 32;
  const DXMIN = 200, TOPM = 42, LEG = 46;                                     // DX table, brand line, legend
  const MH = H - TOPM - LEG - DXMIN - 16;
  const scale = Math.max(60, Math.min(MW / (2 * Math.PI), MH / (Math.PI * 148 / 180)));
  const mapW = 2 * Math.PI * scale, mapH = Math.PI * scale * (148 / 180);   // 84N..64S
  const left = 16 + (MW - mapW) / 2, top = TOPM;
  mapRect = { x: left, y: top, w: mapW, h: mapH };
  proj = d3.geoEquirectangular().scale(scale).translate([left + mapW / 2, top + scale * 84 * RAD]).precision(0.3);
  path = d3.geoPath(proj);
  const dn = document.getElementById('dn');
  if (dn) { dn.style.left = (left + mapW / 2) + 'px'; dn.style.top = (top + mapH + 8) + 'px'; dn.style.bottom = 'auto'; }
  const dxc = document.getElementById('dx');
  const bp = document.getElementById('bp');
  if (dxc) {
    const t = top + mapH + LEG, show = H - t - 16 >= 110;
    const bpW = bp && mapW > 900 ? Math.round(mapW * 0.42) : 0, gap = bpW ? 10 : 0;
    Object.assign(dxc.style, { left: left + 'px', width: (mapW - bpW - gap) + 'px', top: t + 'px' });
    dxc.style.display = show ? 'flex' : 'none';
    if (bp) { Object.assign(bp.style, { left: (left + mapW - bpW) + 'px', width: bpW + 'px', top: t + 'px' }); bp.style.display = show && bpW ? 'flex' : 'none'; }
  }

  el('rect', { x: 0, y: 0, width: W, height: H, fill: 'var(--bg)' }, svg);
  const defs = el('defs', {}, svg);
  const mc = el('clipPath', { id: 'mapclip' }, defs);
  el('rect', { x: left, y: top, width: mapW, height: mapH, rx: 10 }, mc);
  // soft twilight: day layer fades out over civil/nautical twilight
  const mask = el('mask', { id: 'daymask', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, defs);
  layers.mask = [102, 96, 90].map((r, i) => el('path', { fill: '#fff', 'fill-opacity': [0.28, 0.5, 1][i] }, mask));
  const glow = el('filter', { id: 'glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  el('feGaussianBlur', { stdDeviation: Math.max(1.2, scale / 110), result: 'b' }, glow);
  const fm = el('feMerge', {}, glow); el('feMergeNode', { in: 'b' }, fm); el('feMergeNode', { in: 'SourceGraphic' }, fm);
  const root = el('g', { 'clip-path': 'url(#mapclip)' }, svg);
  el('rect', { x: left - .5, y: top - .5, width: mapW + 1, height: mapH + 1, rx: 10, class: 'mapframe' }, svg);

  // satellite imagery (NASA Blue Marble by day, Black Marble city lights by night)
  const sphere = path({ type: 'Sphere' });
  const ix = proj([0, 0])[0] - Math.PI * scale, iy = proj([0, 90])[1];
  const img = (href, cls, parent) => {
    const im = el('image', { x: ix, y: iy, width: 2 * Math.PI * scale, height: Math.PI * scale, preserveAspectRatio: 'none', class: cls }, parent);
    im.setAttribute('href', href); im.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', href);
    return im;
  };
  const cPaths = countries.features.map(f => path(f));
  el('path', { d: sphere, class: 'ocean-n' }, root);
  img('img/earth-night.jpg', 'img-n', root);
  const gN = el('g', {}, root);
  for (const d of cPaths) el('path', { d, class: 'country-n' }, gN);
  const gD = el('g', { mask: 'url(#daymask)' }, root);
  img('img/earth-day.jpg', 'img-d', gD);
  for (const d of cPaths) el('path', { d, class: 'country-d' }, gD);
  el('path', { d: path(d3.geoGraticule10()), class: 'graticule' }, root);

  // nominal time-zone bands (clickable)
  layers.bands = el('g', {}, root);
  const yTop = proj([0, 84])[1], yBot = proj([0, -64])[1];
  for (let o = -12; o <= 12; o++) {
    const lo = Math.max(-180, o * 15 - 7.5), hi = Math.min(180, o * 15 + 7.5);
    const x0 = proj([lo, 0])[0], x1 = proj([hi, 0])[0];
    const r = el('rect', { x: x0, y: yTop, width: x1 - x0, height: yBot - yTop, class: 'band' + (o % 2 ? ' alt' : '') }, layers.bands);
    r.dataset.off = o;
    if (o > -12) el('line', { x1: x0, x2: x0, y1: yTop, y2: yBot, class: 'zoneline' }, layers.bands);
  }

  layers.night = el('g', {}, root);
  layers.lights = el('g', { filter: 'url(#glow)' }, root);
  const lr = scale / 240;
  layers.lightPts = (window.LIGHTS || []).map(([lon, lat, k]) => {
    const [x, y] = proj([lon, lat]);
    const c = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (Math.min(2.6, 0.35 + Math.sqrt(k) / 26) * lr).toFixed(2), class: 'light' }, layers.lights);
    return { lon, lat, c };
  });

  layers.labels = el('g', {}, root);
  for (let o = -12; o <= 12; o++) {
    const x = proj([Math.max(-176, Math.min(176, o * 15)), 0])[0];
    const t = el('text', { x, y: yTop + 13, class: 'blabel' }, layers.labels);
    t.textContent = o === 0 ? 'GMT' : (o > 0 ? '+' : '−') + Math.abs(o);
    t.dataset.off = o;
    const t2 = el('text', { x, y: yTop + 25, class: 'btime' }, layers.labels);
    t2.dataset.off = o;
  }

  layers.gc = el('g', {}, root);

  layers.cities = el('g', {}, root);
  for (const c of CITIES) {
    const [x, y] = proj([c.lon, c.lat]);
    const dot = el('circle', { cx: x, cy: y, r: 3.2, class: 'city' }, layers.cities);
    const lab = el('text', { x: x + 5, y: y + 3.5, class: 'clabel' }, layers.cities);
    lab.textContent = c.name;
    c.dot = dot; c.lab = lab;
    dot.addEventListener('click', e => { e.stopPropagation(); select({ kind: 'city', name: c.name, tz: c.tz }); });
    dot.addEventListener('mousemove', e => showTip(e, c.name + ' · ' + fmt(c.tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()) + ' · ' + offStr(tzOffsetMin(c.tz, new Date()))));
    dot.addEventListener('mouseleave', hideTip);
  }
  layers.spots = el('g', {}, root);
  layers.selspot = el('g', {}, root);
  // home QTH marker
  const [hx, hy] = proj([HOME.lon, HOME.lat]);
  const gh = el('g', { class: 'home' }, root);
  el('circle', { cx: hx, cy: hy, r: 11, class: 'home-pulse' }, gh);
  el('circle', { cx: hx, cy: hy, r: 6.5, class: 'home-ring' }, gh);
  el('circle', { cx: hx, cy: hy, r: 2.6, class: 'home-dot' }, gh);
  layers.sun = el('g', {}, root);
  drawSpots();
  showSel(selSpot);
  drawNight();
  updateBandTimes();
  highlight();
}

function drawNight() {
  if (!layers.night) return;
  layers.night.innerHTML = '';
  const now = new Date();
  const s = sunPos(now);
  const sun = [s.lon, s.lat];
  const anti = [((s.lon + 360) % 360) - 180, -s.lat];
  const circ = (c, r) => d3.geoCircle().center(c).radius(r).precision(0.5)();
  [102, 96, 90].forEach((r, i) => layers.mask[i].setAttribute('d', path(circ(sun, r))));
  // sunrise / sunset line
  el('path', { d: path({ type: 'LineString', coordinates: circ(anti, 90).coordinates[0] }), class: 'terminator' }, layers.night);
  // city lights fade in as the sun drops below the horizon
  const sl = Math.sin(s.lat * RAD), cl = Math.cos(s.lat * RAD);
  for (const p of layers.lightPts || []) {
    const e = Math.asin(Math.sin(p.lat * RAD) * sl + Math.cos(p.lat * RAD) * cl * Math.cos((p.lon - s.lon) * RAD)) * DEG;
    const op = Math.max(0, Math.min(1, (-e - 1) / 9));
    p.c.setAttribute('opacity', op.toFixed(2));
  }
  for (const c of CITIES) if (c.dot) c.dot.classList.toggle('lit', sunElev(c.lat, c.lon, now) < -4);
  layers.sun.innerHTML = '';
  const [x, y] = proj(sun);
  el('circle', { cx: x, cy: y, r: 7, class: 'sun' }, layers.sun);
}

function updateBandTimes() {
  const now = Date.now();
  layers.labels && layers.labels.querySelectorAll('.btime').forEach(t => {
    const d = new Date(now + (+t.dataset.off) * 3600e3);
    t.textContent = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
  });
}

function inMap(e) { return e.clientX >= mapRect.x && e.clientX <= mapRect.x + mapRect.w && e.clientY >= mapRect.y && e.clientY <= mapRect.y + mapRect.h; }
function showTip(e, text) { tip.textContent = text; tip.style.display = 'block'; tip.style.left = (e.clientX + 12) + 'px'; tip.style.top = (e.clientY + 12) + 'px'; }
function hideTip() { tip.style.display = 'none'; }

function gcDist(a, b) { return d3.geoDistance([a.lon, a.lat], [b.lon, b.lat]) * DEG; }

svg.addEventListener('click', e => {
  if (!inMap(e)) return;
  const ll = proj.invert([e.clientX, e.clientY]);
  if (!ll || isNaN(ll[0])) return;
  pickAt(ll[0], ll[1]);
});
function pickAt(lon, lat) {
  const p = { lon, lat };
  let best = null, bd = 1e9;
  for (const c of CITIES) { const d = gcDist(p, c); if (d < bd) { bd = d; best = c; } }
  if (best && bd < 7) select({ kind: 'city', name: best.name, tz: best.tz });
  else {
    const o = Math.max(-12, Math.min(12, Math.round(p.lon / 15)));
    select({ kind: 'band', name: o === 0 ? 'GMT (nominal zone)' : 'Nominal zone UTC' + (o > 0 ? '+' : '−') + Math.abs(o), tz: o === 0 ? 'Etc/UTC' : 'Etc/GMT' + (o > 0 ? '-' : '+') + Math.abs(o) });
  }
}
svg.addEventListener('mousemove', e => {
  if (e.target.classList && e.target.classList.contains('city')) return;
  if (!inMap(e)) return hideTip();
  const ll = proj.invert([e.clientX, e.clientY]);
  if (!ll || isNaN(ll[0]) || Math.abs(ll[1]) > 85) return hideTip();
  const o = Math.round(ll[0] / 15);
  const d = new Date(Date.now() + o * 3600e3);
  showTip(e, (o === 0 ? 'GMT' : 'UTC' + (o > 0 ? '+' : '−') + Math.abs(o)) + ' band · ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ' · ' + ll[1].toFixed(0) + '°, ' + ll[0].toFixed(0) + '°');
});
svg.addEventListener('mouseleave', hideTip);

function select(s) { selection = s; store.set('gwc.sel', s); highlight(); tickClock(); }

function highlight() {
  if (!layers.bands) return;
  const now = new Date();
  let off;
  try { off = tzOffsetMin(selection.tz, now); } catch (e) { selection = { kind: 'city', name: 'London', tz: 'Europe/London' }; off = 0; }
  const band = Math.max(-12, Math.min(12, Math.floor(off / 60 + 0.49)));
  layers.bands.querySelectorAll('.band').forEach(r => r.classList.toggle('sel', +r.dataset.off === band));
  layers.labels.querySelectorAll('.blabel').forEach(t => t.classList.toggle('sel', +t.dataset.off === band));
  for (const c of CITIES) {
    const same = tzOffsetMin(c.tz, now) === off;
    c.dot.classList.toggle('sel', same);
    c.lab.classList.toggle('sel', selection.kind === 'city' && c.name === selection.name);
  }
}

/* ---------- clock ---------- */
const $ = id => document.getElementById(id);
function tickClock() {
  const now = new Date();
  $('gmt').innerHTML = pad(now.getUTCHours()) + ':' + pad(now.getUTCMinutes()) + '<span class="s">:' + pad(now.getUTCSeconds()) + '</span>';
  $('gmtdate').textContent = fmt('UTC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now) + ' · UTC+00:00';
  const ukOff = tzOffsetMin('Europe/London', now);
  $('ukcivil').innerHTML = ukOff === 0
    ? 'UK clocks are on <b>GMT</b> right now.'
    : 'UK clocks are on <b>BST</b> (' + fmt('Europe/London', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now) + ' local, GMT+1).';

  const tz = selection.tz;
  const off = tzOffsetMin(tz, now);
  $('selname').textContent = selection.name + (selection.kind === 'city' ? '  ·  ' + tz.replace(/_/g, ' ') : '');
  $('seltime').textContent = fmt(tz, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(now);
  const y = now.getUTCFullYear();
  const std = Math.min(tzOffsetMin(tz, new Date(Date.UTC(y, 0, 15))), tzOffsetMin(tz, new Date(Date.UTC(y, 6, 15))));
  let abbr = '';
  try { abbr = fmt(tz, { timeZoneName: 'short' }).formatToParts(now).find(p => p.type === 'timeZoneName').value; } catch (e) {}
  $('selmeta').textContent = fmt(tz, { weekday: 'short', day: 'numeric', month: 'short' }).format(now) + ' · ' + offStr(off) +
    (abbr && !/^GMT|^UTC/.test(abbr) ? ' (' + abbr + ')' : '') + ' · ' + diffStr(off) + (off > std ? ' · daylight saving' : '');
}

/* ---------- data fetching (webview fetch, falls back to the native bridge) ---------- */
let nid = 0; const pending = {};
const hasNative = () => !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.native);
function nativeFetch(url) {
  if (!hasNative()) return Promise.reject(new Error('no native bridge'));
  return new Promise((res, rej) => {
    const id = ++nid; pending[id] = { res, rej };
    window.webkit.messageHandlers.native.postMessage(id + ' ' + url + (url.includes('?') ? '&' : '?') + '_=' + Date.now());
    setTimeout(() => { if (pending[id]) { delete pending[id]; rej(new Error('timeout')); } }, 25000);
  });
}
window.__nativeResolve = (id, text) => {
  const p = pending[id]; if (!p) return; delete pending[id];
  (text == null || text === '') ? p.rej(new Error('native fetch failed')) : p.res(text);
};
async function getText(url, nativeFirst) {
  if (nativeFirst && hasNative()) { try { return await nativeFetch(url); } catch (e) {} }
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } catch (e) {
    if (!nativeFirst) return await nativeFetch(url);
    throw e;
  }
}
async function getJSON(url) { return JSON.parse(await getText(url)); }
function rows(j) {
  if (!Array.isArray(j)) return [];
  if (Array.isArray(j[0])) { const h = j[0]; return j.slice(1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))); }
  return j;
}

const SWPC = 'https://services.swpc.noaa.gov/';
const SRC = {
  kp:     SWPC + 'products/noaa-planetary-k-index-forecast.json',
  scales: SWPC + 'products/noaa-scales.json',
  f107:   SWPC + 'json/f107_cm_flux.json',
  xray:   SWPC + 'json/goes/primary/xrays-6-hour.json',
  plasma: SWPC + 'products/solar-wind/plasma-2-hour.json',
  mag:    SWPC + 'products/solar-wind/mag-2-hour.json',
  daily:  SWPC + 'text/daily-solar-indices.txt',
  fc:     SWPC + 'text/3-day-forecast.txt',
  hamqsl: 'https://www.hamqsl.com/solarxml.php'
};
let D = {};

async function loadAll() {
  $('status').textContent = 'Updating…';
  const jobs = {
    kp: () => getJSON(SRC.kp).then(rows),
    scales: () => getJSON(SRC.scales),
    f107: () => getJSON(SRC.f107).then(rows),
    xray: () => getJSON(SRC.xray).then(rows),
    plasma: () => getJSON(SRC.plasma).then(rows),
    mag: () => getJSON(SRC.mag).then(rows),
    daily: () => getText(SRC.daily),
    fc: () => getText(SRC.fc),
    hamqsl: () => getText(SRC.hamqsl, true).then(t => new DOMParser().parseFromString(t, 'text/xml'))
  };
  const keys = Object.keys(jobs);
  const res = await Promise.allSettled(keys.map(k => jobs[k]()));
  let ok = 0; const next = {};
  res.forEach((r, i) => { if (r.status === 'fulfilled') { next[keys[i]] = r.value; ok++; } else if (D[keys[i]]) next[keys[i]] = D[keys[i]]; });
  D = next;
  render();
  const t = new Date();
  $('status').textContent = ok === 0
    ? 'Couldn’t reach NOAA or hamqsl.com — check your internet connection. Retrying in 15 min.'
    : 'Updated ' + pad(t.getUTCHours()) + ':' + pad(t.getUTCMinutes()) + ' GMT · ' + ok + '/' + keys.length + ' feeds' ;
}

/* ---------- derive values ---------- */
function hq(tag) {
  const x = D.hamqsl; if (!x) return null;
  const n = x.getElementsByTagName(tag)[0];
  return n ? n.textContent.trim() : null;
}
function num(v) { const n = parseFloat(v); return isFinite(n) ? n : null; }
function latest(arr, key, filter) {
  if (!arr) return null;
  for (let i = arr.length - 1; i >= 0; i--) { const r = arr[i]; if (filter && !filter(r)) continue; const v = num(r[key]); if (v != null) return { v, t: r.time_tag }; }
  return null;
}
function sfi() {
  const h = num(hq('solarflux')); if (h) return { v: h, src: 'hamqsl' };
  const f = latest(D.f107, 'flux'); if (f) return { v: f.v, src: 'NOAA' };
  return null;
}
function ssn() {
  const h = num(hq('sunspots')); if (h != null) return h;
  if (D.daily) {
    const lines = D.daily.split('\n').filter(l => /^\d{4}\s+\d\d\s+\d\d/.test(l));
    if (lines.length) { const p = lines[lines.length - 1].trim().split(/\s+/); return num(p[4]); }
  }
  return null;
}
function kpSeries() {
  return (D.kp || []).map(r => ({ t: parseT(r.time_tag), kp: num(r.kp), obs: r.observed })).filter(r => isFinite(r.t) && r.kp != null);
}
function kpAt(t) {
  const s = kpSeries(); let v = null;
  for (const r of s) { if (r.t <= t) v = r.kp; else break; }
  return v;
}
function xrayClass(f) {
  if (!f || f <= 0) return '—';
  const cls = [['X', 1e-4], ['M', 1e-5], ['C', 1e-6], ['B', 1e-7], ['A', 1e-8]];
  for (const [c, b] of cls) if (f >= b) return c + (f / b).toFixed(1);
  return 'A0.0';
}

/* ---------- propagation model ---------- */
const BANDS = [['160m', 1.9], ['80m', 3.6], ['60m', 5.35], ['40m', 7.1], ['30m', 10.12], ['20m', 14.1],
               ['17m', 18.1], ['15m', 21.1], ['12m', 24.9], ['10m', 28.4], ['6m', 50.1]];
function predict(flux, kp, elev) {
  const x = Math.pow(Math.max(0, Math.sin((elev + 6) * RAD)), 0.35);   // ionisation (with twilight tail)
  const fD = 4.0 + 0.055 * flux, fN = 2.2 + 0.012 * flux;
  let foF2 = fN + (fD - fN) * x;
  if (kp != null && kp > 3) foF2 *= Math.max(0.55, 1 - 0.08 * (kp - 3));
  const muf = 3.0 * foF2;
  const out = BANDS.map(([, f]) => {
    const r = f / muf;
    let q = r > 1 ? 0 : r > 0.9 ? 1 : r > 0.72 ? 2 : 3;
    const absorb = Math.max(0, Math.sin(elev * RAD)) * Math.sqrt(flux / 100) * Math.pow(7 / f, 2);
    if (q > 0) { if (absorb > 1.4) q = Math.max(1, q - 2); else if (absorb > 0.55) q = Math.max(1, q - 1); }
    if (kp != null && kp >= 5 && q > 0) q -= 1;
    return q;
  });
  return { muf, q: out };
}

/* ---------- render panel ---------- */
function tile(k, v, d) { return '<div class="tile"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="d">' + (d || '&nbsp;') + '</div></div>'; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function render() {
  const now = Date.now();
  const F = sfi(), S = ssn();
  const A = num(hq('aindex'));
  const kNow = kpAt(now);
  const xr = latest(D.xray, 'flux', r => !r.energy || r.energy === '0.1-0.8nm');
  const sw = latest(D.plasma, 'speed');
  const bz = latest(D.mag, 'bz_gsm');
  const noise = hq('signalnoise');
  const sfiLabel = F ? (F.v >= 150 ? 'very high' : F.v >= 120 ? 'high' : F.v >= 90 ? 'moderate' : 'low') : '';
  const kLabel = kNow == null ? '' : kNow >= 5 ? 'storm' : kNow >= 4 ? 'active' : kNow >= 3 ? 'unsettled' : 'quiet';
  $('tiles').innerHTML =
    tile('Solar flux', F ? Math.round(F.v) : '—', sfiLabel) +
    tile('Sunspots', S != null ? Math.round(S) : '—', 'SSN') +
    tile('A-index', A != null ? A : '—', A == null ? '' : A >= 30 ? 'disturbed' : A >= 16 ? 'active' : A >= 8 ? 'unsettled' : 'quiet') +
    tile('Kp now', kNow != null ? kNow.toFixed(1) : '—', kLabel) +
    tile('X-ray', xr ? xrayClass(xr.v) : esc(hq('xray') || '—'), 'GOES 0.1–0.8 nm') +
    tile('Solar wind', sw ? Math.round(sw.v) : (num(hq('solarwind')) != null ? Math.round(num(hq('solarwind'))) : '—'), 'km/s') +
    tile('Bz', bz ? bz.v.toFixed(1) : (num(hq('magneticfield')) != null ? num(hq('magneticfield')).toFixed(1) : '—'), 'nT · south is −') +
    tile('Noise', esc(noise || '—'), esc(hq('geomagfield') || ''));

  // NOAA scales
  const sc = D.scales;
  let h = '<div class="h"></div><div class="h">Now</div><div class="h">Day 1</div><div class="h">Day 2</div>';
  const names = { R: 'Radio blackout', S: 'Radiation', G: 'Geomagnetic' };
  ['R', 'S', 'G'].forEach(k => {
    h += '<div class="h">' + k + ' · ' + names[k].split(' ')[0] + '</div>';
    ['0', '1', '2'].forEach(day => {
      const o = sc && sc[day] && sc[day][k];
      let txt = '—', cls = '';
      if (o) {
        if (day === '0' || k === 'G') {
          const n = num(o.Scale) || 0; txt = k + n + (o.Text && o.Text !== 'none' ? ' ' + o.Text : '');
          cls = n >= 3 ? 'bad' : n >= 1 ? 'warn' : '';
        } else if (k === 'R') {
          const mi = num(o.MinorProb), ma = num(o.MajorProb);
          txt = 'R1–2 ' + (mi ?? '—') + '% · R3+ ' + (ma ?? '—') + '%';
          cls = (ma || 0) >= 10 ? 'bad' : (mi || 0) >= 25 ? 'warn' : '';
        } else {
          const p = num(o.Prob); txt = 'S1+ ' + (p ?? '—') + '%'; cls = (p || 0) >= 25 ? 'warn' : '';
        }
      }
      h += '<div class="pill ' + cls + '">' + txt + '</div>';
    });
  });
  $('scales').innerHTML = h;

  // Kp bars, next 24 h
  const slot0 = Math.floor(now / 10800e3) * 10800e3;
  const ser = kpSeries();
  let bars = '', lbl = '';
  for (let i = 0; i < 8; i++) {
    const t = slot0 + i * 10800e3;
    const r = ser.find(s => s.t === t);
    const v = r ? r.kp : null;
    const col = v == null ? 'var(--closed)' : v >= 5 ? 'var(--poor)' : v >= 4 ? 'var(--fair)' : 'var(--good)';
    const op = r && r.obs === 'predicted' ? 0.65 : 1;
    bars += '<div title="' + (r ? r.obs : 'no data') + '" style="height:' + (v == null ? 2 : Math.max(3, v / 9 * 100)) + '%;background:' + col + ';opacity:' + op + '"><span>' + (v == null ? '' : v.toFixed(1)) + '</span></div>';
    const d = new Date(t); lbl += '<div>' + pad(d.getUTCHours()) + 'z</div>';
  }
  $('kp').innerHTML = bars; $('kpx').innerHTML = lbl;

  // band heatmap
  const flux = F ? F.v : 100;
  const h0 = Math.floor(now / 3600e3) * 3600e3;
  const cols = [];
  for (let i = 0; i < 24; i++) {
    const t = h0 + i * 3600e3 + 1800e3;
    const e = sunElev(HOME.lat, HOME.lon, new Date(t));
    const k = kpAt(t);
    cols.push({ t: h0 + i * 3600e3, e, k, p: predict(flux, k, e) });
  }
  let tb = '<tr><th class="b">UTC</th>' + cols.map((c, i) => '<th>' + (i % 3 === 0 ? pad(new Date(c.t).getUTCHours()) : '') + '</th>').join('') + '</tr>';
  tb += '<tr class="sun"><th class="b">Sun</th>' + cols.map((c, i) =>
    '<td' + (i === 0 ? ' class="now"' : '') + ' title="' + pad(new Date(c.t).getUTCHours()) + ':00 UTC · sun ' + c.e.toFixed(0) + '° over ' + esc(HOME.name) + '"><i style="background:' +
    (c.e > 0 ? '#ffd84d' : c.e > -6 ? '#c9803a' : '#1d2836') + '"></i></td>').join('') + '</tr>';
  for (let b = BANDS.length - 1; b >= 0; b--) {
    tb += '<tr><th class="b">' + BANDS[b][0] + '</th>' + cols.map((c, i) => {
      const q = c.p.q[b];
      return '<td' + (i === 0 ? ' class="now"' : '') + ' title="' + BANDS[b][0] + ' · ' + pad(new Date(c.t).getUTCHours()) + ':00 UTC · ' +
        ['Closed', 'Poor', 'Fair', 'Good'][q] + ' · MUF≈' + c.p.muf.toFixed(0) + ' MHz' + (c.k != null ? ' · Kp ' + c.k.toFixed(1) : '') + '"><i class="r' + q + '"></i></td>';
    }).join('') + '</tr>';
  }
  $('hm').innerHTML = tb;
  const mufs = cols.map(c => c.p.muf);
  $('hmtitle').textContent = 'HF band forecast · next 24 h from ' + HOME.name;
  $('sunlbl').textContent = 'Sun up (' + HOME.name + ')';
  $('hmnote').innerHTML = 'Estimated MUF from ' + esc(HOME.name) + ': ' + Math.min(...mufs).toFixed(0) + '–' + Math.max(...mufs).toFixed(0) + ' MHz over the next 24 h (SFI ' +
    Math.round(flux) + (F ? '' : ', assumed') + '). Modelled for ~3000 km paths from the solar flux, NOAA’s predicted Kp for each 3-hour slot and the sun’s angle over ' + esc(HOME.name) + '. Sporadic-E isn’t modelled, so 10 m and 6 m can open unexpectedly. Hover a cell for details.';

  // hamqsl calculated band conditions
  if (D.hamqsl) {
    const bandsEl = Array.from(D.hamqsl.getElementsByTagName('band'));
    const byName = {};
    bandsEl.forEach(b => { const n = b.getAttribute('name'); (byName[n] = byName[n] || {})[b.getAttribute('time')] = b.textContent.trim(); });
    const c = s => /good/i.test(s) ? 'g' : /fair/i.test(s) ? 'f' : 'p';
    let bh = '<div class="h">Band</div><div class="h">Day</div><div class="h">Night</div>';
    Object.keys(byName).forEach(n => { const v = byName[n]; bh += '<div>' + esc(n) + '</div><div class="' + c(v.day || '') + '">' + esc(v.day || '—') + '</div><div class="' + c(v.night || '') + '">' + esc(v.night || '—') + '</div>'; });
    const vhf = Array.from(D.hamqsl.getElementsByTagName('phenomenon')).map(p => p.getAttribute('name') + ' (' + p.getAttribute('location').replace(/_/g, ' ') + '): ' + p.textContent.trim());
    const muf = hq('muf'), upd = hq('updated');
    $('bc').innerHTML = bh + '<div class="note" style="grid-column:1/-1">' + (muf && !/norpt/i.test(muf) ? 'MUF ' + esc(muf) + ' MHz · ' : '') + 'Updated ' + esc(upd || '—') +
      (vhf.length ? '<br>VHF: ' + vhf.map(esc).join(' · ') : '') + '</div>';
  } else {
    $('bc').innerHTML = '<div class="h" style="grid-column:1/-1">hamqsl.com feed unavailable.</div>';
  }
  $('fc').textContent = D.fc ? D.fc.trim() : 'Unavailable.';
}


/* ---------- DX cluster ---------- */
const BANDDEF = [['160m', 1800, 2000], ['80m', 3500, 4000], ['60m', 5250, 5450], ['40m', 7000, 7300], ['30m', 10100, 10150],
  ['20m', 14000, 14350], ['17m', 18068, 18168], ['15m', 21000, 21450], ['12m', 24890, 24990], ['10m', 28000, 29700],
  ['6m', 50000, 54000], ['4m', 70000, 70500], ['2m', 144000, 148000]];
const bandOf = f => { for (const [n, a, b] of BANDDEF) if (f >= a && f <= b) return n; return f >= 1e5 ? 'VHF+' : '—'; };
const FT8 = [1840, 3573, 5357, 7074, 10136, 14074, 18100, 21074, 24915, 28074, 50313, 70154, 144174];
const FT4 = [3575.5, 7047.5, 10140, 14080, 18104, 21140, 24919, 28180, 50318, 144170];
function modeOf(f, info) {
  const m = (info || '').match(/\b(FT8|FT4|CW|SSB|USB|LSB|RTTY|PSK31|PSK|JS8|FM|AM|SSTV|Q65|JT65|MSK144|FST4)\b/i);
  if (m) return m[1].toUpperCase().replace(/^[UL]SB$/, 'SSB');
  if (FT8.some(x => Math.abs(f - x) <= 3)) return 'FT8';
  if (FT4.some(x => Math.abs(f - x) <= 3)) return 'FT4';
  const b = BANDDEF.find(([, a, z]) => f >= a && f <= z);
  if (!b) return '';
  const cwTop = { '160m': 1840, '80m': 3570, '40m': 7040, '30m': 10150, '20m': 14070, '17m': 18095, '15m': 21070, '12m': 24915, '10m': 28070, '6m': 50100 }[b[0]];
  return cwTop && f < cwTop ? 'CW' : (b[0] === '30m' ? 'CW' : 'SSB');
}
let SPOTS = [], dxBand = 'All', dxSrc = '', selSpot = null;
let distUnit = store.get('gwc.unit') || 'mi';
const distFmt = km => km == null ? '' : Math.round(distUnit === 'mi' ? km * 0.621371 : km).toLocaleString('en-GB');
function setUnit(u) {
  distUnit = u; store.set('gwc.unit', u);
  document.querySelectorAll('#dxunit button').forEach(b => b.classList.toggle('on', b.dataset.u === u));
  $('dxdist').textContent = u === 'mi' ? 'Miles' : 'km';
  renderDX(); if (typeof showSel === 'function' && layers.selspot) showSel(selSpot);
}
function bearing(a, b) {
  const f1 = a.lat * RAD, f2 = b.lat * RAD, dl = (b.lon - a.lon) * RAD;
  return (Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) * DEG + 360) % 360;
}
function spotKm() {
  SPOTS.forEach(s => {
    const ok = s.lat != null && isFinite(s.lat) && isFinite(s.lon);
    s.km = ok ? Math.round(d3.geoDistance([HOME.lon, HOME.lat], [s.lon, s.lat]) * 6371) : null;
    s.brg = ok ? Math.round(bearing(HOME, s)) : null;
  });
}
function showSel(s) {
  if (!layers.selspot) return;
  layers.selspot.innerHTML = '';
  showPath(s);
  if (!s || s.lat == null || !isFinite(s.lat)) return;
  const [x, y] = proj([s.lon, s.lat]);
  const g = el('g', { class: 'selspot' }, layers.selspot);
  el('circle', { cx: x, cy: y, r: 14, class: 'sel-pulse' }, g);
  el('circle', { cx: x, cy: y, r: 8, class: 'sel-ring' }, g);
  el('path', { d: 'M' + x + ',' + (y - 6) + 'l6,6l-6,6l-6,-6z', class: 'sel-core' }, g);
  const right = x < mapRect.x + mapRect.w - 190;
  const t = el('text', { x: right ? x + 16 : x - 16, y: y - 4, class: 'sel-call', 'text-anchor': right ? 'start' : 'end' }, g);
  t.textContent = s.dx;
  const t2 = el('text', { x: right ? x + 16 : x - 16, y: y + 10, class: 'sel-sub', 'text-anchor': right ? 'start' : 'end' }, g);
  t2.textContent = s.c + (s.km != null ? ' · ' + distFmt(s.km) + ' ' + (distUnit === 'mi' ? 'mi' : 'km') + ' · ' + s.brg + '°' : '') + ' · ' + s.f.toFixed(1) + ' kHz';
}
function showPath(s) {
  if (!layers.gc) return;
  layers.gc.innerHTML = '';
  if (!s || s.lat == null || !isFinite(s.lat)) return;
  el('path', { d: path({ type: 'LineString', coordinates: [[HOME.lon, HOME.lat], [s.lon, s.lat]] }), class: 'gcpath' }, layers.gc);
}
async function loadDX() {
  try {
    const j = JSON.parse(await getText('https://www.dxsummit.fi/api/v1/spots?limit=80'));
    SPOTS = j.map(r => ({ t: parseT(r.time), f: +r.frequency, dx: r.dx_call, de: r.de_call, c: r.dx_country || '', info: r.info || '',
      lat: num(r.dx_latitude), lon: r.dx_longitude == null ? null : -num(r.dx_longitude) }));
    dxSrc = 'DX Summit';
  } catch (e) {
    try {
      const t = await getText('https://www.hamqth.com/dxc_csv.php?limit=80', true);
      SPOTS = t.split(/\r?\n/).map(l => l.split('^')).filter(a => a.length >= 9).map(a => {
        const m = (a[4] || '').match(/(\d\d)(\d\d) (\d{4}-\d\d-\d\d)/);
        return { t: m ? Date.parse(m[3] + 'T' + m[1] + ':' + m[2] + ':00Z') : NaN, f: +a[1], dx: a[2], de: a[0], c: a[9] || '', info: a[3] || '', lat: null, lon: null };
      });
      dxSrc = 'HamQTH';
    } catch (e2) { dxSrc = ''; }
  }
  SPOTS.forEach(s => { s.band = bandOf(s.f); s.mode = modeOf(s.f, s.info); }); spotKm();
  SPOTS.sort((a, b) => (b.t || 0) - (a.t || 0));
  if (selSpot) selSpot = SPOTS.find(x => x.dx === selSpot.dx && Math.abs(x.f - selSpot.f) < 1) || null;
  renderDX(); drawSpots(); showSel(selSpot);
}
function renderDX() {
  const now = new Date();
  $('dxstatus').textContent = dxSrc ? dxSrc + ' · ' + SPOTS.length + ' spots · updated ' + pad(now.getUTCHours()) + ':' + pad(now.getUTCMinutes()) + ' GMT'
                                    : 'DX cluster unreachable — retrying every minute';
  const present = BANDDEF.map(b => b[0]).filter(b => SPOTS.some(s => s.band === b));
  if (dxBand !== 'All' && !present.includes(dxBand)) dxBand = 'All';
  $('dxbands').innerHTML = ['All'].concat(present).map(b => '<button class="chip' + (b === dxBand ? ' on' : '') + '" data-b="' + b + '">' + b + '</button>').join('');
  const rows = SPOTS.filter(s => dxBand === 'All' || s.band === dxBand);
  $('dxbody').innerHTML = rows.map((s, i) => {
    const d = new Date(s.t);
    return '<tr data-i="' + SPOTS.indexOf(s) + '"' + (s === selSpot ? ' class="sel"' : '') + '><td class="mono">' + (isFinite(s.t) ? pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) : '') + '</td>' +
      '<td class="mono r">' + s.f.toFixed(1) + '</td><td><span class="bt">' + s.band + '</span></td><td>' + esc(s.mode) + '</td>' +
      '<td class="call">' + esc(s.dx) + '</td><td class="cty">' + esc(s.c) + '</td><td class="mono r">' + distFmt(s.km) + '</td><td class="mono r">' + (s.brg != null ? s.brg + '°' : '') + '</td>' +
      '<td class="de">' + esc(s.de) + '</td><td class="info">' + esc(s.info) + '</td></tr>';
  }).join('') || '<tr><td colspan="10" class="empty">No spots yet.</td></tr>';
  if (typeof planSpots === 'function') planSpots();
}
function drawSpots() {
  if (!layers.spots) return;
  layers.spots.innerHTML = '';
  SPOTS.slice(0, 60).forEach((s, i) => {
    if (s.lat == null || !isFinite(s.lat) || !isFinite(s.lon)) return;
    const [x, y] = proj([s.lon, s.lat]);
    const m = el('path', { d: 'M' + x + ',' + (y - 4.5) + 'l4.5,4.5l-4.5,4.5l-4.5,-4.5z', class: 'spot' + (dxBand !== 'All' && s.band !== dxBand ? ' dim' : '') }, layers.spots);
    m.dataset.i = SPOTS.indexOf(s);
    m.addEventListener('mousemove', e => { showPath(s); showTip(e, s.dx + ' · ' + s.f.toFixed(1) + ' kHz ' + s.mode + ' · ' + s.c + (s.km != null ? ' · ' + distFmt(s.km) + ' ' + (distUnit === 'mi' ? 'miles' : 'km') + ' · beam ' + s.brg + '°' : '')); });
    m.addEventListener('mouseleave', () => { hideTip(); showPath(selSpot); });
    m.addEventListener('click', e => { e.stopPropagation(); pickAt(s.lon, s.lat); selSpot = s; showSel(s); renderDX(); });
  });
}
$('dxbands').addEventListener('click', e => { const b = e.target.dataset && e.target.dataset.b; if (b) { dxBand = b; renderDX(); drawSpots(); } });
$('dxbody').addEventListener('click', e => {
  const tr = e.target.closest('tr'); if (!tr || tr.dataset.i == null) return;
  const s = SPOTS[+tr.dataset.i];
  if (selSpot === s) { selSpot = null; tr.classList.remove('sel'); showSel(null); return; }
  if (s && s.lat != null && isFinite(s.lat)) pickAt(s.lon, s.lat);
  selSpot = s; showSel(s);
  if (s && (s.lat == null || !isFinite(s.lat))) showTip(e, 'No location available for ' + s.dx + ' from this feed');
  document.querySelectorAll('#dxbody tr.sel').forEach(r => r.classList.remove('sel')); tr.classList.add('sel');
  layers.spots && layers.spots.querySelectorAll('.spot').forEach(m => m.classList.toggle('hi', m.dataset.i === tr.dataset.i));
});


/* ---------- UK HF band plan ---------- */
const PLANCOL = { cw: '#4f8fe8', nb: '#a26cf0', all: '#3ec58a', bcn: '#f2c14e', fm: '#f08a4b', sat: '#6b7787' };
function buildPlan() {
  const rows = (window.UKPLAN || []).map(B => {
    const span = B.hi - B.lo;
    const segs = B.s.map(([a, z, t, bw, txt]) =>
      '<i class="seg" style="left:' + ((a - B.lo) / span * 100) + '%;width:' + ((z - a) / span * 100) + '%;background:' + PLANCOL[t] + '" data-tip="' +
      esc(B.b + ' · ' + a + '–' + z + ' kHz' + (bw ? ' · max ' + bw : '') + ' · ' + txt) + '"></i>').join('');
    const ft = FT8.filter(f => f >= B.lo && f <= B.hi).map(f => '<b class="ft8" style="left:' + ((f - B.lo) / span * 100) + '%" data-tip="' + B.b + ' · FT8 dial ' + f + ' kHz (common use)"></b>').join('');
    return '<div class="bprow" data-b="' + B.b + '"><span class="bpb" data-tip="' + esc(B.b + ' · ' + B.lo + '–' + B.hi + ' kHz' + (B.note ? ' · ' + B.note : '') + ' · click to filter DX spots') + '">' + B.b + '</span>' +
      '<span class="bpe">' + fmtK(B.lo) + '</span><div class="bar" data-lo="' + B.lo + '" data-hi="' + B.hi + '">' + segs + ft + '<span class="sp"></span></div><span class="bpe r">' + fmtK(B.hi) + '</span></div>';
  }).join('');
  $('bprows').innerHTML = rows;
}
function fmtK(k) { return (k / 1000).toFixed(4).replace(/0+$/, '').replace(/\.$/, ''); }
function planSpots() {
  document.querySelectorAll('#bprows .bar').forEach(bar => {
    const lo = +bar.dataset.lo, hi = +bar.dataset.hi, sp = bar.querySelector('.sp');
    sp.innerHTML = SPOTS.filter(s => s.f >= lo && s.f <= hi).slice(0, 40).map(s =>
      '<u style="left:' + ((s.f - lo) / (hi - lo) * 100) + '%" data-tip="' + esc(s.dx + ' · ' + s.f.toFixed(1) + ' kHz ' + s.mode + ' · ' + s.c) + '"></u>').join('');
    bar.parentNode.classList.toggle('on', dxBand === bar.parentNode.dataset.b);
  });
}
$('bprows').addEventListener('mousemove', e => {
  const t = e.target.closest('[data-tip]'), bar = e.target.closest('.bar');
  if (!t && !bar) return hideTip();
  let fq = '';
  if (bar) { const r = bar.getBoundingClientRect(), lo = +bar.dataset.lo, hi = +bar.dataset.hi;
    const f = lo + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (hi - lo); fq = (f / 1000).toFixed(hi - lo > 1000 ? 3 : 4) + ' MHz'; }
  showTip(e, t ? t.dataset.tip : '');
  if (fq) tip.innerHTML = '<span class="fq">' + fq + '</span>' + esc(t ? t.dataset.tip : '');
});
$('bprows').addEventListener('mouseleave', hideTip);
$('bprows').addEventListener('click', e => { const r = e.target.closest('.bprow'); if (!r) return; dxBand = dxBand === r.dataset.b ? 'All' : r.dataset.b; renderDX(); drawSpots(); });
buildPlan();


$('dxunit').addEventListener('click', e => { const u = e.target.dataset && e.target.dataset.u; if (u) setUnit(u); });
$('dxdist').addEventListener('click', () => setUnit(distUnit === 'mi' ? 'km' : 'mi'));
setUnit(distUnit);

/* ---------- location entry ---------- */
let placeIdx = null;
const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function findPlaces(q, n) {
  if (!window.PLACES) return [];
  if (!placeIdx) placeIdx = PLACES.map(p => norm(p[0]));
  let [name, cc] = q.split(',').map(x => x && x.trim());
  name = norm(name || ''); cc = (cc || '').toUpperCase();
  if (name.length < 2) return [];
  const out = [];
  for (let i = 0; i < PLACES.length && out.length < n; i++)
    if (placeIdx[i].startsWith(name) && (!cc || PLACES[i][1].startsWith(cc))) out.push(PLACES[i]);
  out.sort((a, b) => (norm(b[0]) === name) - (norm(a[0]) === name));
  return out;
}
function parseLocation(q) {
  q = q.trim();
  if (/^[A-R]{2}[0-9]{2}([A-X]{2}([0-9]{2})?)?$/i.test(q)) {
    const p = fromLocator(q); const g = q.slice(0, 6);
    return { lat: p.lat, lon: p.lon, name: g.slice(0, 2).toUpperCase() + g.slice(2, 4) + g.slice(4).toLowerCase(), loc: toLocator(p.lat, p.lon).slice(0, Math.max(4, Math.min(6, q.length))) };
  }
  const m = q.match(/^(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EW])?$/i);
  if (m) {
    let lat = +m[1] * (/s/i.test(m[2] || '') ? -1 : 1), lon = +m[3] * (/w/i.test(m[4] || '') ? -1 : 1);
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon, name: Math.abs(lat).toFixed(2) + '°' + (lat >= 0 ? 'N' : 'S') + ' ' + Math.abs(lon).toFixed(2) + '°' + (lon >= 0 ? 'E' : 'W'), loc: toLocator(lat, lon) };
  }
  const f = findPlaces(q, 1)[0];
  if (f) return { lat: f[2], lon: f[3], name: f[0], loc: toLocator(f[2], f[3]) };
  return null;
}
function setHome(h) {
  HOME = h; store.set('gwc.home', h);
  $('locin').value = ''; $('locsug').innerHTML = ''; $('locsug').style.display = 'none';
  showLocInfo(); spotKm(); drawMap(); render(); renderDX();
}
function showLocInfo() {
  $('locinfo').innerHTML = '<b>' + esc(HOME.name) + '</b> · ' + esc(HOME.loc) + ' · ' + Math.abs(HOME.lat).toFixed(2) + '°' + (HOME.lat >= 0 ? 'N' : 'S') + ' ' + Math.abs(HOME.lon).toFixed(2) + '°' + (HOME.lon >= 0 ? 'E' : 'W');
}
let sugList = [], sugI = -1;
function showSug() {
  const q = $('locin').value;
  sugList = /^[A-R]{2}[0-9]{2}/i.test(q.trim()) || /^-?\d/.test(q.trim()) ? [] : findPlaces(q, 8);
  sugI = -1;
  $('locsug').innerHTML = sugList.map((p, i) => '<div data-i="' + i + '"><b>' + esc(p[0]) + '</b>, ' + p[1] + '<span>' + toLocator(p[2], p[3]) + '</span></div>').join('');
  $('locsug').style.display = sugList.length ? 'block' : 'none';
}
$('locin').addEventListener('input', showSug);
$('locin').addEventListener('keydown', e => {
  if (!sugList.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); sugI = (sugI + (e.key === 'ArrowDown' ? 1 : -1) + sugList.length) % sugList.length;
    $('locsug').querySelectorAll('div').forEach((d, i) => d.classList.toggle('on', i === sugI));
  } else if (e.key === 'Escape') { $('locsug').style.display = 'none'; }
});
$('locsug').addEventListener('mousedown', e => {
  const d = e.target.closest('[data-i]'); if (!d) return;
  const p = sugList[+d.dataset.i]; setHome({ lat: p[2], lon: p[3], name: p[0], loc: toLocator(p[2], p[3]) });
});
$('locin').addEventListener('blur', () => setTimeout(() => { $('locsug').style.display = 'none'; }, 150));
$('locform').addEventListener('submit', e => {
  e.preventDefault();
  if (sugI >= 0 && sugList[sugI]) { const p = sugList[sugI]; return setHome({ lat: p[2], lon: p[3], name: p[0], loc: toLocator(p[2], p[3]) }); }
  const h = parseLocation($('locin').value);
  if (h) setHome(h); else { $('locin').classList.add('bad'); setTimeout(() => $('locin').classList.remove('bad'), 900); }
});
showLocInfo();

/* ---------- panel toggle ---------- */
$('hide').onclick = () => { $('panel').classList.add('hidden'); $('toggle').style.display = 'block'; store.set('gwc.panel', false); drawMap(); };
$('toggle').onclick = () => { $('panel').classList.remove('hidden'); $('toggle').style.display = 'none'; store.set('gwc.panel', true); drawMap(); };
$('refresh').onclick = loadAll;
if (store.get('gwc.panel') === false) { $('panel').classList.add('hidden'); $('toggle').style.display = 'block'; }

/* ---------- start ---------- */
drawMap();
tickClock();
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawMap, 120); });
setInterval(tickClock, 1000);
setInterval(() => { drawNight(); updateBandTimes(); highlight(); }, 60000);
render();
loadAll();
setInterval(loadAll, 15 * 60000);
loadDX();
setInterval(loadDX, 60000);
window.__gwc = { get D() { return D; }, set D(v) { D = v; }, render, predict, setSpots(a) { SPOTS = a; dxSrc = 'test'; SPOTS.forEach(s => { s.band = bandOf(s.f); s.mode = modeOf(s.f, s.info); }); spotKm(); renderDX(); drawSpots(); } };
})();
