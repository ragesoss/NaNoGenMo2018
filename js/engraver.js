/* Engraver: turns a photograph into a few hundred translucent triangles, in the browser.
 *
 * The idea is Michael Fogleman's `primitive`, which the 2018 version of this book shelled
 * out to: keep adding whichever triangle brings the picture closest to the photograph.
 * The bookkeeping is different. For a fixed opacity, everything needed to score a triangle
 * can be summed along each row beforehand, so trying one costs its height, not its area,
 * and a phone can try a few hundred thousand while you read the first paragraph.
 *
 * It also reads the photograph's colours, which set the inks for the rest of the page.
 */
(function (book) {
  'use strict';

  const OPACITY = 0.56;
  const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

  // ---- Colour ------------------------------------------------------------------------

  const linear = Float64Array.from({ length: 256 }, (_, i) => {
    const c = i / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });

  function oklab(r, g, b) {
    const R = linear[r], G = linear[g], B = linear[b];
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }

  // ---- Where is the flower? ----------------------------------------------------------

  // Orchid photographs mostly have a plain surround and a loud middle, so a pixel matters
  // more the less it looks like the border, the more colourful it is, and the more detail
  // there is around it.
  function salience(rgba, w, h) {
    const n = w * h;
    const lab = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) lab.set(oklab(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]), i * 3);

    const border = [];
    const rim = Math.max(2, Math.round(Math.min(w, h) * 0.06));
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (x < rim || y < rim || x >= w - rim || y >= h - rim) border.push(y * w + x);
      }
    }
    const surround = cluster(border.map((i) => [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2], 1]), 3);

    let map = new Float32Array(n);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x, L = lab[i * 3], A = lab[i * 3 + 1], B = lab[i * 3 + 2];
        let nearest = Infinity;
        for (const c of surround) {
          const d = 0.6 * (L - c[0]) ** 2 + 4 * ((A - c[1]) ** 2 + (B - c[2]) ** 2);
          if (d < nearest) nearest = d;
        }
        const right = x < w - 1 ? i + 1 : i - 1, down = y < h - 1 ? i + w : i - w;
        const edge = Math.abs(L - lab[right * 3]) + Math.abs(L - lab[down * 3]);
        const dx = (x + 0.5) / w - 0.5, dy = (y + 0.5) / h - 0.5;
        const middle = 1 - 1.1 * (dx * dx + dy * dy);
        map[i] = (Math.sqrt(nearest) + 0.9 * edge + 0.35 * Math.hypot(A, B)) * middle;
      }
    }
    map = blur(blur(map, w, h, Math.max(1, Math.round(w / 40))), w, h, Math.max(1, Math.round(w / 40)));

    const ranked = Float32Array.from(map).sort();
    const lo = ranked[Math.floor(n * 0.08)], hi = ranked[Math.floor(n * 0.96)] || 1;
    for (let i = 0; i < n; i++) map[i] = clamp((map[i] - lo) / (hi - lo || 1), 0, 1);
    return { map, lab };
  }

  function blur(src, w, h, r) {
    const pass = (from, count, length, step, stride) => {
      const to = new Float32Array(from.length);
      for (let k = 0; k < count; k++) {
        const base = k * stride;
        let sum = 0;
        for (let j = -r; j <= r; j++) sum += from[base + clamp(j, 0, length - 1) * step];
        for (let j = 0; j < length; j++) {
          to[base + j * step] = sum / (2 * r + 1);
          sum += from[base + clamp(j + r + 1, 0, length - 1) * step] - from[base + clamp(j - r, 0, length - 1) * step];
        }
      }
      return to;
    };
    return pass(pass(src, h, w, 1, w), w, h, w, 1);
  }

  // Weighted k-means over [L, a, b, weight], seeded without chance so a photograph always
  // gives the same palette, and therefore the same entry.
  function cluster(points, k) {
    if (!points.length) return [];
    const mean = [0, 0, 0];
    let total = 0;
    for (const p of points) { total += p[3]; for (let c = 0; c < 3; c++) mean[c] += p[c] * p[3]; }
    let centres = [mean.map((v) => v / total)];
    const gap = (p, c) => (p[0] - c[0]) ** 2 + 2.5 * ((p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2);
    while (centres.length < k) {
      let best = null, far = -1;
      for (const p of points) {
        const d = Math.min(...centres.map((c) => gap(p, c))) * Math.sqrt(p[3]);
        if (d > far) { far = d; best = p; }
      }
      centres.push(best.slice(0, 3));
    }
    for (let round = 0; round < 9; round++) {
      const sums = centres.map(() => [0, 0, 0, 0]);
      for (const p of points) {
        let at = 0, d = Infinity;
        for (let i = 0; i < centres.length; i++) { const g = gap(p, centres[i]); if (g < d) { d = g; at = i; } }
        const s = sums[at];
        s[0] += p[0] * p[3]; s[1] += p[1] * p[3]; s[2] += p[2] * p[3]; s[3] += p[3];
      }
      centres = sums.map((s, i) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3], s[3]] : [...centres[i].slice(0, 3), 0]));
    }
    return centres.filter((c) => c[3] > 0).sort((a, b) => b[3] - a[3]);
  }

  // ---- Reading the photograph --------------------------------------------------------

  const pixels = (img, w, h, crop) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    if (crop) g.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, w, h);
    else g.drawImage(img, 0, 0, w, h);
    return g.getImageData(0, 0, w, h).data;
  };

  const size = (img) => [img.naturalWidth || img.width, img.naturalHeight || img.height];

  // Everything the page needs to know about a picture, independent of plate shape. `old` says
  // that it is thought to be a page from an old book, or a sheet from a herbarium.
  function read(img, old = false) {
    const [wide, high] = size(img), scale = 150 / Math.max(wide, high);
    const w = Math.max(24, Math.round(wide * scale)), h = Math.max(24, Math.round(high * scale));
    const rgba = pixels(img, w, h);
    const { map, lab } = salience(rgba, w, h);

    const flower = [], surround = [];
    for (let i = 0; i < w * h; i++) {
      const p = [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]];
      if (map[i] > 0.45) flower.push([...p, map[i] ** 2]);
      else if (map[i] < 0.35) surround.push([...p, 1 - map[i]]);
    }
    const ground = cluster(surround.length > 40 ? surround : flower, 2)[0];
    // Such a page has been engraved once already, and does not need doing again.
    const paint = painted(lab, ground), tinted = paint.length > 0.03 * w * h;
    const drawn = ground[0] > 0.7 && (!tinted || (old && margins(lab, w, h, ground) > 0.4));
    const petals = drawn && tinted ? paint.map((i) => [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2], 0.2 + map[i] ** 2]) : flower;
    const colours = cluster(petals.length > 40 ? petals : surround, 6);
    const chroma = (c) => Math.hypot(c[1], c[2]);
    const heaviest = Math.max(...colours.map((c) => c[3]));
    // The bloom is the colour you would name if asked: vivid first, common second, and the
    // green of leaves only if there is nothing better to say. White is as good as vivid when
    // it stands out from what is behind it.
    const leafy = (c) => { const hue = (Math.atan2(c[2], c[1]) * 180) / Math.PI; return hue > 105 && hue < 155; };
    const shining = (c) => 0.5 * Math.max(0, c[0] - Math.max(0.78, ground[0] + 0.2));
    const vivid = (c) => (chroma(c) + shining(c) + 0.012) * Math.sqrt(c[3] / heaviest) * (c[0] < 0.25 ? 0.5 : 1) * (leafy(c) ? 0.35 : 1);
    const bloom = [...colours].sort((a, b) => vivid(b) - vivid(a))[0];
    return { width: w, height: h, map, colours, bloom, ground, drawn, tinted };
  }

  // Ink only makes the paper darker. Whatever is of another colour has been painted, and these
  // are the pixels where it is.
  function painted(lab, paper) {
    const found = [];
    for (let i = 0; i < lab.length / 3; i++) {
      const shade = lab[i * 3] / paper[0];
      if (Math.hypot(lab[i * 3 + 1] - paper[1] * shade, lab[i * 3 + 2] - paper[2] * shade) > 0.03) found.push(i);
    }
    return found;
  }

  // How much of the edge of the picture is bare paper.
  function margins(lab, w, h, paper) {
    const rim = Math.max(2, Math.round(Math.min(w, h) * 0.05));
    let edge = 0, bare = 0;
    for (let i = 0; i < w * h; i++) {
      const x = i % w, y = (i - x) / w;
      if (x >= rim && y >= rim && x < w - rim && y < h - rim) continue;
      edge++;
      if (lab[i * 3] > paper[0] - 0.15 && Math.hypot(lab[i * 3 + 1] - paper[1], lab[i * 3 + 2] - paper[2]) < 0.04) bare++;
    }
    return bare / edge;
  }

  // Choose the part of the photograph that fills a plate of this shape with the most flower.
  function frame(img, reading, aspect) {
    const { width: w, height: h, map } = reading;
    const sums = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) {
        row += map[y * w + x];
        sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + row;
      }
    }
    const inside = (x, y, a, b) => sums[(y + b) * (w + 1) + x + a] - sums[y * (w + 1) + x + a] - sums[(y + b) * (w + 1) + x] + sums[y * (w + 1) + x];
    const all = inside(0, 0, w, h) || 1;
    const fullW = Math.min(w, h * aspect), fullH = fullW / aspect;
    let best = null;
    for (const zoom of [1, 0.88, 0.76, 0.66]) {
      const a = Math.floor(fullW * zoom), b = Math.floor(fullH * zoom);
      for (let y = 0; y + b <= h; y += 2) {
        for (let x = 0; x + a <= w; x += 2) {
          const caught = inside(x, y, a, b);
          // Reward keeping the flower and filling the frame with it; punish cutting it off.
          const score = (caught / all) ** 1.5 * (caught / (a * b)) ** 0.45;
          if (!best || score > best.score) best = { score, x, y, a, b };
        }
      }
    }
    const [wide, high] = size(img), k = wide / w, l = high / h;
    return { x: best.x * k, y: best.y * l, w: best.a * k, h: best.b * l };
  }

  // ---- Triangles ---------------------------------------------------------------------

  function Engraving(img, reading, aspect, random) {
    const crop = frame(img, reading, aspect);
    const area = 25000;
    const w = Math.round(Math.sqrt(area * aspect)), h = Math.round(w / aspect);
    const rgba = pixels(img, w, h, crop);
    const care = salience(rgba, w, h).map;
    const n = w * h, stride = w + 1, a = OPACITY;

    const want = new Float32Array(n * 3), have = new Float32Array(n * 3), weight = new Float32Array(n);
    const start = [0, 0, 0];
    let quiet = 0;
    for (let i = 0; i < n; i++) {
      weight[i] = 0.3 + 1.7 * care[i];
      const q = 1.02 - care[i];
      quiet += q;
      for (let c = 0; c < 3; c++) { want[i * 3 + c] = rgba[i * 4 + c]; start[c] += rgba[i * 4 + c] * q; }
    }
    for (let c = 0; c < 3; c++) start[c] = Math.round(start[c] / quiet);
    for (let i = 0; i < n; i++) have.set(start, i * 3);

    // Row-wise running sums: weight, weighted residual per channel, weighted gain, weighted error.
    const sW = new Float64Array(stride * h), sR = new Float64Array(stride * h), sG = new Float64Array(stride * h);
    const sB = new Float64Array(stride * h), sQ = new Float64Array(stride * h), sE = new Float64Array(stride * h);
    function sumRow(y, from) {
      for (let x = from, i = y * w + from, o = y * stride + from; x < w; x++, i++, o++) {
        const k = weight[i], j = i * 3;
        const dr = want[j] - (1 - a) * have[j], dg = want[j + 1] - (1 - a) * have[j + 1], db = want[j + 2] - (1 - a) * have[j + 2];
        const er = want[j] - have[j], eg = want[j + 1] - have[j + 1], eb = want[j + 2] - have[j + 2];
        const e = er * er + eg * eg + eb * eb;
        sW[o + 1] = sW[o] + k;
        sR[o + 1] = sR[o] + k * dr; sG[o + 1] = sG[o] + k * dg; sB[o + 1] = sB[o] + k * db;
        sQ[o + 1] = sQ[o] + k * (dr * dr + dg * dg + db * db - e);
        sE[o + 1] = sE[o] + k * e;
      }
    }
    for (let y = 0; y < h; y++) sumRow(y, 0);

    // Visit the pixel span a triangle covers on each row.
    function spans(t, visit) {
      let ax = t[0], ay = t[1], bx = t[2], by = t[3], cx = t[4], cy = t[5], s;
      if (by < ay) { s = ax; ax = bx; bx = s; s = ay; ay = by; by = s; }
      if (cy < ay) { s = ax; ax = cx; cx = s; s = ay; ay = cy; cy = s; }
      if (cy < by) { s = bx; bx = cx; cx = s; s = by; by = cy; cy = s; }
      const y0 = Math.max(0, Math.ceil(ay - 0.5)), y1 = Math.min(h - 1, Math.ceil(cy - 0.5) - 1);
      const long = (cx - ax) / (cy - ay || 1e-9), top = (bx - ax) / (by - ay || 1e-9), low = (cx - bx) / (cy - by || 1e-9);
      for (let y = y0; y <= y1; y++) {
        const at = y + 0.5;
        const p = ax + (at - ay) * long, q = at < by ? ax + (at - ay) * top : bx + (at - by) * low;
        const x0 = Math.max(0, Math.ceil((p < q ? p : q) - 0.5)), x1 = Math.min(w, Math.ceil((p < q ? q : p) - 0.5));
        if (x1 > x0) visit(y, x0, x1);
      }
    }

    const ink = [0, 0, 0];
    let tW, tR, tG, tB, tQ, tN;
    const tally = (y, x0, x1) => {
      const o = y * stride, p = o + x0, q = o + x1;
      tW += sW[q] - sW[p]; tR += sR[q] - sR[p]; tG += sG[q] - sG[p]; tB += sB[q] - sB[p]; tQ += sQ[q] - sQ[p]; tN += x1 - x0;
    };
    // Change in total error if this triangle were printed in its best ink. Lower is better.
    function weigh(t) {
      tW = tR = tG = tB = tQ = tN = 0;
      spans(t, tally);
      if (tN < 6) return Infinity;
      const r = clamp(tR / (a * tW), 0, 255), g = clamp(tG / (a * tW), 0, 255), b = clamp(tB / (a * tW), 0, 255);
      ink[0] = r; ink[1] = g; ink[2] = b;
      return tQ - 2 * a * (r * tR + g * tG + b * tB) + a * a * (r * r + g * g + b * b) * tW;
    }

    const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    // No slivers: every corner at least this open.
    const MIN = Math.cos((13 * Math.PI) / 180);
    function sound(t) {
      for (let i = 0; i < 3; i++) {
        const p = i * 2, q = ((i + 1) % 3) * 2, r = ((i + 2) % 3) * 2;
        const ux = t[q] - t[p], uy = t[q + 1] - t[p + 1], vx = t[r] - t[p], vy = t[r + 1] - t[p + 1];
        const c = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1e-9);
        if (c > MIN) return false;
      }
      return true;
    }
    // Start where the picture is still most wrong.
    function trouble() {
      let total = 0;
      for (let y = 0; y < h; y++) total += sE[y * stride + w];
      let left = random() * total, y = 0;
      while (y < h - 1 && left > sE[y * stride + w]) { left -= sE[y * stride + w]; y++; }
      let lo = 0, hi = w;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (sE[y * stride + mid + 1] < left) lo = mid + 1; else hi = mid; }
      return [Math.min(lo, w - 1) + 0.5, y + 0.5];
    }

    function add(progress) {
      const reach = Math.max(w, h) * (0.55 * (1 - progress) ** 2.2 + 0.035);
      let best = null, value = Infinity;
      for (let i = 0; i < 46; i++) {
        const [x, y] = trouble(), t = new Float64Array(6), turn = random() * 6.283, size = reach * (0.35 + random());
        for (let v = 0; v < 3; v++) {
          const angle = turn + (v * 2.094) + (random() - 0.5) * 1.6;
          t[v * 2] = x + Math.cos(angle) * size * (0.5 + random());
          t[v * 2 + 1] = y + Math.sin(angle) * size * (0.5 + random());
        }
        if (!sound(t)) continue;
        const s = weigh(t);
        if (s < value) { value = s; best = t; }
      }
      if (!best) return null;
      let step = Math.max(1.6, reach * 0.42), stale = 0;
      for (let i = 0; i < 210 && stale < 60; i++) {
        const v = Math.floor(random() * 3) * 2, ox = best[v], oy = best[v + 1];
        best[v] = clamp(ox + gauss() * step, -w * 0.2, w * 1.2);
        best[v + 1] = clamp(oy + gauss() * step, -h * 0.2, h * 1.2);
        const s = sound(best) ? weigh(best) : Infinity;
        if (s < value) { value = s; stale = 0; } else { best[v] = ox; best[v + 1] = oy; stale++; step = Math.max(0.6, step * 0.985); }
      }
      if (value >= 0) return null;
      weigh(best);
      const [r, g, b] = ink.map(Math.round);
      spans(best, (y, x0, x1) => {
        for (let j = (y * w + x0) * 3, end = (y * w + x1) * 3; j < end; j += 3) {
          have[j] += a * (r - have[j]); have[j + 1] += a * (g - have[j + 1]); have[j + 2] += a * (b - have[j + 2]);
        }
        sumRow(y, x0);
      });
      return { t: best, ink: [r, g, b] };
    }

    return { width: w, height: h, crop, start, add };
  }

  // ---- Printing ----------------------------------------------------------------------

  // Corners are given as shares of the plate, so that it can be printed at any size.
  function wash(g, ink) {
    g.fillStyle = `rgb(${ink})`;
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  }
  function cut(g, t, ink) {
    const { width: w, height: h } = g.canvas;
    g.fillStyle = `rgba(${ink},${OPACITY})`;
    g.beginPath();
    g.moveTo(t[0] * w, t[1] * h); g.lineTo(t[2] * w, t[3] * h); g.lineTo(t[4] * w, t[5] * h);
    g.fill();
  }

  // Engrave onto a canvas over a few seconds, large shapes first, never holding up the page
  // for more than a few milliseconds at a time. The crop is known at once. The finished
  // plate comes later, even if `current` says that the reader has moved on, since it may
  // still be wanted for their edition.
  function engrave(canvas, img, reading, { count = 560, random, still = false, seconds = 3.4, current = () => true }) {
    const box = canvas.getBoundingClientRect(), aspect = box.width / box.height || 0.75;
    const density = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(box.width * density));
    canvas.height = Math.max(1, Math.round(box.height * density));
    const work = Engraving(img, reading, aspect, random), g = canvas.getContext('2d');
    const bytes = [], shapes = [], began = performance.now();
    if (!still) wash(g, work.start);
    const done = new Promise((resolve) => {
      let made = 0;
      const turn = () => {
        const now = performance.now(), watched = current();
        const due = still || !watched ? count : Math.ceil(count * Math.min(1, (now - began) / (seconds * 1000)) ** 1.8);
        while (made < due && performance.now() - now < (watched ? 11 : 4)) {
          const shape = work.add(made++ / count);
          if (!shape) continue;
          const t = Array.from(shape.t, (v, i) => v / (i % 2 ? work.height : work.width));
          bytes.push(...t.map((v) => Math.round(clamp((v + 0.25) / 1.5, 0, 1) * 255)), ...shape.ink);
          if (still) shapes.push([t, shape.ink]); else if (watched) cut(g, t, shape.ink);
        }
        if (made < count) { requestAnimationFrame(turn); return; }
        // Readers who would rather not watch things move get the plate when it is finished.
        if (still) { wash(g, work.start); shapes.forEach((s) => cut(g, ...s)); }
        resolve({ aspect: Number(aspect.toFixed(3)), start: work.start, cuts: btoa(String.fromCharCode(...bytes)) });
      };
      turn();
    });
    return { crop: work.crop, done };
  }

  // Print a finished plate again. Each triangle was kept in nine bytes, six for its corners
  // and three for its ink, so a plate takes up less room than the words beside it.
  function reprint({ aspect, start, cuts }, width) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = Math.round(width / aspect);
    const g = canvas.getContext('2d'), bytes = Array.from(atob(cuts), (c) => c.charCodeAt(0));
    wash(g, start);
    for (let i = 0; i < bytes.length; i += 9) cut(g, bytes.slice(i, i + 6).map((v) => (v / 255) * 1.5 - 0.25), bytes.slice(i + 6, i + 9));
    return canvas;
  }

  // ---- Orchids that do not exist -----------------------------------------------------

  // Paint a plausible flower, for the frontispiece and for species nobody has photographed.
  // It only has to survive being turned into triangles.
  function imagine(random) {
    const c = document.createElement('canvas');
    c.width = 720; c.height = 960;
    const g = c.getContext('2d');
    const between = (a, b) => a + random() * (b - a), any = (list) => list[Math.floor(random() * list.length)];
    const hue = any([between(290, 350), between(290, 350), between(20, 95), between(0, 20), between(100, 125)]);
    // Orchids do nearly every colour except blue.
    const lipHue = any([between(80, 95), between(20, 50), between(350, 375), hue + between(-30, 15)]), dark = random() < 0.6;
    const ink = (l, k, h, a = 1) => `oklch(${l} ${k} ${h} / ${a})`;

    const back = g.createLinearGradient(0, 0, between(0, 720), 960), wood = between(110, 165);
    back.addColorStop(0, ink(dark ? 0.3 : 0.78, 0.045, wood)); back.addColorStop(1, ink(dark ? 0.16 : 0.62, 0.06, wood + 20));
    g.fillStyle = back; g.fillRect(0, 0, 720, 960);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = ink(dark ? between(0.16, 0.36) : between(0.55, 0.85), 0.06, wood + between(-25, 25), 0.35);
      g.beginPath(); g.ellipse(between(0, 720), between(0, 960), between(60, 220), between(50, 160), between(0, 3), 0, 7); g.fill();
    }
    const x = 360 + between(-30, 30), y = 400 + between(-30, 30), lean = between(-0.16, 0.16);
    g.strokeStyle = ink(0.52, 0.1, 128); g.lineWidth = 15; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + between(-120, 120), 990); g.quadraticCurveTo(x + between(-60, 60), 720, x, y); g.stroke();

    const petal = (turn, length, width, l, k, h) => {
      g.save(); g.translate(x, y); g.rotate(turn + lean + between(-0.05, 0.05));
      const shade = g.createLinearGradient(0, 0, 0, -length);
      shade.addColorStop(0, ink(l - 0.2, k, h - 12)); shade.addColorStop(0.45, ink(l, k, h)); shade.addColorStop(1, ink(Math.min(0.95, l + 0.13), k * 0.7, h + 10));
      g.fillStyle = shade; g.beginPath(); g.moveTo(0, 0);
      g.bezierCurveTo(-width, -length * 0.35, -width * 0.8, -length * 0.85, 0, -length);
      g.bezierCurveTo(width * 0.8, -length * 0.85, width, -length * 0.35, 0, 0); g.fill();
      g.strokeStyle = ink(l - 0.24, k, h - 15, 0.55); g.lineWidth = 3;
      for (const v of [-0.34, 0, 0.34]) { g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(v * width, -length * 0.5, v * width * 0.4, -length * 0.86); g.stroke(); }
      g.restore();
    };
    const l = between(0.6, 0.82), k = between(0.1, 0.17), long = between(235, 300), slim = between(55, 95), splay = between(2.1, 2.55), broad = between(75, 135);
    petal(splay, long, slim, l - 0.08, k, hue); petal(-splay, long, slim, l - 0.08, k, hue); petal(0, long * 1.03, slim, l - 0.04, k, hue);
    petal(1.25, long * 0.92, broad, l, k, hue); petal(-1.25, long * 0.92, broad, l, k, hue);
    petal(Math.PI, long * 0.72, between(70, 120), 0.58, 0.17, lipHue);
    g.fillStyle = ink(0.35, 0.13, lipHue - 20);
    for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(x + between(-34, 34), y + between(50, 150), between(3, 8), 0, 7); g.fill(); }
    g.fillStyle = ink(0.88, 0.07, hue); g.beginPath(); g.ellipse(x, y + 4, 15, 27, lean, 0, 7); g.fill();
    g.fillStyle = ink(0.95, 0.09, 95); g.beginPath(); g.ellipse(x, y + 16, 9, 10, 0, 0, 7); g.fill();
    return c;
  }

  book.engraver = { read, engrave, reprint, imagine, oklab };
})(globalThis.OrchidCures ||= {});
