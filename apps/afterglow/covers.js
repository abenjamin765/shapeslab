/* Afterglow · twelve album covers, each its own composition, drawn as SVG and used as a CSS background
   (so the Lightbox can copy it, and the room can blow it up into light). No images, no network. */

const W = 400;
// a deterministic scatter, so a cover is the same every time it is drawn
const rand = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => "#" + [0, 2, 4].map(i => Math.round(lerp(parseInt(a.slice(1 + i, 3 + i), 16), parseInt(b.slice(1 + i, 3 + i), 16), t)).toString(16).padStart(2, "0")).join("");
const ramp = (stops, t) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(t * n)); return mix(stops[i], stops[i + 1], t * n - i); };
const lin = (id, stops, [x1, y1, x2, y2] = [0, 0, 0, 1]) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rad = (id, stops, attrs = "") =>
  `<radialGradient id="${id}" ${attrs}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
let small = false;   // drawing a thumbnail: no lettering and no grain, which at 36px are only noise
const type = (x, y, text, fill, size = 11, extra = "") => small ? "" :
  `<text x="${x}" y="${y}" fill="${fill}" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="${size}" font-weight="600" letter-spacing="${size * .28}" ${extra}>${text}</text>`;

/* Every cover gets the same film grain, laid over in overlay mode, so flat colour reads as printed. */
const grain = (amount = .16) => small ? "" :
  `<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="${W}" height="${W}" filter="url(#n)" opacity="${amount}" style="mix-blend-mode:overlay"/>`;
const svg = (body, g) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}">${body}${grain(g)}</svg>`;

const DRAW = {
  /* a low sun on a horizon, its reflection broken into bars */
  "low-tide-choir"() {
    const bars = Array.from({ length: 8 }, (_, i) => { const w = 132 - i * 15; return `<rect x="${200 - w / 2}" y="${272 + i * 15}" width="${w}" height="${4 - i * .3}" rx="2" fill="#ffe1c2" opacity="${.9 - i * .1}"/>`; }).join("");
    return svg(`<defs>${lin("s", [[0, "#ffd3b4"], [.6, "#f49384"], [1, "#e0656f"]])}${lin("w", [[0, "#1f8592"], [1, "#05222f"]])}${rad("g", [[0, "#fff4dd", .95], [1, "#fff4dd", 0]])}</defs>
      <rect width="400" height="262" fill="url(#s)"/><circle cx="200" cy="262" r="170" fill="url(#g)"/><circle cx="200" cy="262" r="62" fill="#fff6e6"/>
      <rect y="262" width="400" height="138" fill="url(#w)"/>${bars}
      ${type(30, 44, "MAREN ØSTBY", "#7a2a36", 10)}${type(30, 60, "LOW TIDE CHOIR", "#7a2a36", 10, 'opacity=".6"')}`);
  },
  /* streetlamps receding along a road at night */
  sodium() {
    const vp = [214, 150]; let lamps = "";
    for (const side of [[18, 372], [392, 384]]) for (let i = 0; i < 9; i++) {
      const t = 1 - Math.pow(.74, i), x = lerp(side[0], vp[0], t), y = lerp(side[1], vp[1], t), r = 26 * (1 - t * .92);
      lamps += `<circle cx="${x}" cy="${y}" r="${r * 4.2}" fill="url(#h)"/><circle cx="${x}" cy="${y}" r="${r * .42}" fill="#ffe6bd"/>`;
    }
    return svg(`<defs>${lin("b", [[0, "#04061a"], [.55, "#1a0f3d"], [1, "#2a0f2e"]])}${rad("h", [[0, "#ff9a3c", .75], [.35, "#ff6a1f", .3], [1, "#ff6a1f", 0]])}${lin("r", [[0, "#ff7a2f", 0], [1, "#ff7a2f", .25]])}</defs>
      <rect width="400" height="400" fill="url(#b)"/><path d="M0 400 L214 150 L400 400Z" fill="url(#r)" opacity=".5"/>
      <rect y="149" width="400" height="1.5" fill="#ff9a5a" opacity=".35"/>${lamps}`, .2);
  },
  /* three panes of coloured glass, screened over each other */
  "glass-harbour"() {
    return svg(`<rect width="400" height="400" fill="#070b1e"/>
      <g style="mix-blend-mode:screen"><rect x="48" y="58" width="208" height="208" rx="30" fill="#23cfff" opacity=".9"/>
      <rect x="146" y="118" width="208" height="208" rx="30" fill="#ff3fbf" opacity=".9"/>
      <rect x="92" y="186" width="170" height="170" rx="30" fill="#6b5bff" opacity=".9"/></g>
      <rect x="48.5" y="58.5" width="207" height="207" rx="30" fill="none" stroke="#fff" stroke-opacity=".5"/>
      ${type(48, 384, "GLASS HARBOUR", "#fff", 10, 'opacity=".75"')}`);
  },
  /* nine phases of the moon in vermilion on cream */
  "paper-moons"() {
    let moons = "";
    for (let k = 0; k < 9; k++) {
      const cx = 92 + (k % 3) * 108, cy = 88 + Math.floor(k / 3) * 108, dx = 72 - Math.abs(k - 4) * 18;
      moons += `<clipPath id="c${k}"><circle cx="${cx}" cy="${cy}" r="36"/></clipPath><circle cx="${cx}" cy="${cy}" r="35.5" fill="none" stroke="#d93c26" stroke-width="1.2"/>
        <g clip-path="url(#c${k})"><circle cx="${cx}" cy="${cy}" r="36" fill="#d93c26"/><circle cx="${cx - dx}" cy="${cy}" r="36" fill="#efe5d2"/></g>`;
    }
    return svg(`<rect width="400" height="400" fill="#efe5d2"/>${moons}${type(38, 386, "TOMAS ARKWRIGHT TRIO", "#2a1a14", 9)}`, .22);
  },
  /* arcs unfurling from a corner, under a pale sun */
  fernwork() {
    const pal = ["#174d2b", "#2c8044", "#6fc35a", "#c6ee93", "#2c8044"];
    const arcs = Array.from({ length: 20 }, (_, i) => `<circle cx="20" cy="380" r="${34 + i * 25}" fill="none" stroke="${pal[i % pal.length]}" stroke-width="12.5" opacity="${1 - i * .035}"/>`).join("");
    return svg(`<rect width="400" height="400" fill="#0a2417"/>${arcs}<circle cx="300" cy="104" r="40" fill="#0a2417"/><circle cx="300" cy="104" r="28" fill="#f2efc4"/>`);
  },
  /* hot bands of colour, scanned, one band slipped */
  "heatwave-static"() {
    const bands = n => Array.from({ length: n }, (_, i) => `<rect y="${i * 25}" width="400" height="26" fill="${ramp(["#ffe96b", "#ff8a2f", "#e0244a", "#5a0b3a"], i / (n - 1))}"/>`).join("");
    return svg(`<defs><pattern id="l" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.2" fill="#000" opacity=".22"/></pattern><clipPath id="k"><rect y="150" width="400" height="54"/></clipPath></defs>
      ${bands(16)}<g clip-path="url(#k)" transform="translate(38 0)">${bands(16)}</g><g clip-path="url(#k)" transform="translate(-362 0)">${bands(16)}</g>
      <rect width="400" height="400" fill="url(#l)"/>${type(28, 380, "PALE COMMITTEE", "#ffe96b", 10)}`, .2);
  },
  /* one warm light crossing a dark sea, its wake fanning out */
  "night-ferry"() {
    const r = rand(7); let stars = "";
    for (let i = 0; i < 34; i++) stars += `<circle cx="${r() * 400}" cy="${r() * 210}" r="${.5 + r() * 1.1}" fill="#fff" opacity="${.3 + r() * .6}"/>`;
    const wake = Array.from({ length: 7 }, (_, i) => `<path d="M150 247 Q 280 ${250 + i * 6} 400 ${252 + i * i * 4.5}" fill="none" stroke="#c9d4ff" stroke-width="${1.2 - i * .1}" opacity="${.5 - i * .05}"/>`).join("");
    return svg(`<defs>${lin("s", [[0, "#05071c"], [1, "#2a1f63"]])}${lin("w", [[0, "#0c0d2c"], [1, "#03040f"]])}${rad("f", [[0, "#ffcf80", .85], [1, "#ffcf80", 0]])}</defs>
      <rect width="400" height="240" fill="url(#s)"/>${stars}<rect y="240" width="400" height="160" fill="url(#w)"/>
      <circle cx="132" cy="238" r="58" fill="url(#f)"/><rect x="112" y="233" width="38" height="7" rx="2" fill="#ffd59a"/><rect x="124" y="226" width="14" height="7" rx="1.5" fill="#ffe7bf"/>
      ${wake}${Array.from({ length: 6 }, (_, i) => `<rect x="${124 - i * 1.5}" y="${252 + i * 9}" width="${16 + i * 3}" height="1.6" rx=".8" fill="#ffcf80" opacity="${.55 - i * .08}"/>`).join("")}`, .18);
  },
  /* a field of blue, one thin circle, one point */
  ultramarine() {
    return svg(`<defs>${rad("b", [[0, "#3a50ff"], [1, "#1424b8"]], 'cx=".32" cy=".28" r=".9"')}</defs>
      <rect width="400" height="400" fill="url(#b)"/><circle cx="232" cy="224" r="96" fill="none" stroke="#fff" stroke-width="1.6" opacity=".92"/>
      <circle cx="232" cy="128" r="5" fill="#fff"/>${type(30, 380, "ADA LINDQVIST", "#fff", 9, 'opacity=".8"')}`, .14);
  },
  /* halftone dots, swelling toward a bright corner */
  "orchard-radio"() {
    let dots = "";
    for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) {
      const cx = 12 + x * 24, cy = 12 + y * 24, d = Math.hypot(cx - 300, cy - 96) / 420, s = Math.max(0, 1 - d);
      dots += `<circle cx="${cx}" cy="${cy}" r="${(1.4 + s * s * 11).toFixed(2)}" fill="${ramp(["#ffb35c", "#ff6fa1", "#b4459b"], Math.min(1, d * 1.2))}"/>`;
    }
    return svg(`<rect width="400" height="400" fill="#2a0c2e"/>${dots}${type(26, 382, "KESTREL UNIT", "#ffd2a6", 10)}`, .14);
  },
  /* embers glowing in the dark, soft-edged */
  "cinder-garden"() {
    const r = rand(23); let embers = "", sparks = "";
    for (let i = 0; i < 7; i++) embers += `<circle cx="${60 + r() * 280}" cy="${190 + r() * 180}" r="${26 + r() * 52}" fill="${["#ff3b1f", "#ff8a00", "#c4160f"][i % 3]}" opacity="${.55 + r() * .4}"/>`;
    for (let i = 0; i < 26; i++) sparks += `<circle cx="${40 + r() * 320}" cy="${60 + r() * 240}" r="${.6 + r() * 1.4}" fill="#ffc46b" opacity="${.4 + r() * .6}"/>`;
    return svg(`<defs><filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter></defs>
      <rect width="400" height="400" fill="#0b0605"/><g filter="url(#b)">${embers}</g>${sparks}`, .28);
  },
  /* lilac weather, a low cloud, rain on a slant */
  "slow-weather"() {
    const r = rand(41); let rain = "";
    for (let i = 0; i < 46; i++) { const x = r() * 460 - 40, y = r() * 380, l = 18 + r() * 30; rain += `<path d="M${x} ${y} l${-l * .32} ${l}" stroke="#fff" stroke-width="1" opacity="${.18 + r() * .3}" stroke-linecap="round"/>`; }
    return svg(`<defs>${lin("s", [[0, "#5f78ab"], [.55, "#b2a2d6"], [1, "#f0d4df"]])}<filter id="b"><feGaussianBlur stdDeviation="16"/></filter></defs>
      <rect width="400" height="400" fill="url(#s)"/><ellipse cx="190" cy="130" rx="190" ry="40" fill="#fff" opacity=".28" filter="url(#b)"/>${rain}
      ${type(28, 382, "THE LANTERN SHIFT", "#3d3566", 9, 'opacity=".75"')}`, .16);
  },
  /* copper rings narrowing into a bright core */
  "copper-lung"() {
    const pal = ["#3d1609", "#7a3416", "#c0652b", "#e89a55", "#f6c98a"];
    const rings = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return `<circle cx="${lerp(220, 196, t)}" cy="${lerp(226, 184, t)}" r="${lerp(250, 12, t)}" fill="${pal[i % pal.length]}"/>`; }).join("");
    return svg(`<rect width="400" height="400" fill="#160a06"/>${rings}`, .22);
  },
};

const cache = new Map();
/** The cover for an album id, as a CSS background-image value. */
export function cover(id) {
  if (!cache.has(id)) cache.set(id, `url("data:image/svg+xml,${encodeURIComponent(DRAW[id]())}")`);
  return cache.get(id);
}

/** The same cover for a 36px thumbnail: the composition alone, without its lettering and film grain. */
const thumbs = new Map();
export function thumb(id) {
  if (!thumbs.has(id)) { small = true; thumbs.set(id, `url("data:image/svg+xml,${encodeURIComponent(DRAW[id]())}")`); small = false; }
  return thumbs.get(id);
}

/** How light a cover is, 0–1 (mean relative luminance), measured by drawing it small. 0.5 if the browser won't say. */
const lums = new Map();
export function lightness(id) {
  if (!lums.has(id)) lums.set(id, (async () => {
    try {
      const img = new Image(); img.src = cover(id).slice(5, -2); await img.decode();
      const c = document.createElement("canvas"); c.width = c.height = 16;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0, 16, 16);
      const d = g.getImageData(0, 0, 16, 16).data, lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
      let sum = 0; for (let i = 0; i < d.length; i += 4) sum += .2126 * lin(d[i]) + .7152 * lin(d[i + 1]) + .0722 * lin(d[i + 2]);
      return sum / 256;
    } catch { return .5; }
  })());
  return lums.get(id);
}
