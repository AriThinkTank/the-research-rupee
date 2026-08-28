/* ==========================================================================
   CHARTS — dependency-free SVG drawing in the Takshashila hairline idiom.
   No CDN, no build step. Everything scales through viewBox.
   ========================================================================== */

const NS = "http://www.w3.org/2000/svg";
const el = (n, a = {}) => {
  const e = document.createElementNS(NS, n);
  for (const k in a) e.setAttribute(k, a[k]);
  return e;
};
const HAIR = "rgba(23,20,19,0.16)";
const FAINT = "rgba(23,20,19,0.08)";
const INK50 = "rgba(23,20,19,0.50)";

/* Chart width tracks the container so the SVG scale factor stays near 1
   and label sizes survive on a phone. Falls back when clientWidth is 0. */
function cw(host, fallback) {
  const w = host && host.clientWidth ? host.clientWidth : fallback;
  return Math.max(280, Math.round(w));
}

function frame(host, w, h) {
  host.innerHTML = "";
  const s = el("svg", {
    viewBox: `0 0 ${w} ${h}`, class: "chart",
    preserveAspectRatio: "xMidYMid meet", role: "img"
  });
  host.appendChild(s);
  return s;
}

function txt(s, x, y, str, o = {}) {
  const t = el("text", {
    x, y, fill: o.fill || INK50,
    "font-family": o.mono === false ? "Inter, sans-serif" : "Roboto Mono, monospace",
    "font-size": o.size || 10,
    "text-anchor": o.anchor || "start",
    "letter-spacing": o.ls || "0.04em"
  });
  t.textContent = str;
  s.appendChild(t);
  return t;
}

function niceMax(v, steps = 4) {
  if (v <= 0) return 1;
  const raw = v / steps;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  return step * steps;
}

/* ------------------------------------------------------------------ LINE */
/* series: [{name, color, values:[{x,y}], dash}]  x is numeric (a year)   */

function lineChart(host, opt) {
  const w = opt.w || 640, h = opt.h || 300;
  const m = { t: 14, r: 14, b: 30, l: 44, ...(opt.margin || {}) };
  const s = frame(host, w, h);
  const iw = w - m.l - m.r, ih = h - m.t - m.b;

  const all = opt.series.flatMap(d => d.values);
  const xs = all.map(p => p.x), ys = all.map(p => p.y);
  const x0 = opt.xMin ?? Math.min(...xs), x1 = opt.xMax ?? Math.max(...xs);
  const y0 = opt.yMin ?? 0;
  const y1 = opt.yMax ?? niceMax(Math.max(...ys) * 1.02);

  const X = v => m.l + (v - x0) / (x1 - x0 || 1) * iw;
  const Y = v => m.t + ih - (v - y0) / (y1 - y0 || 1) * ih;

  const steps = opt.ySteps || 4;
  for (let i = 0; i <= steps; i++) {
    const v = y0 + (y1 - y0) * i / steps, y = Y(v);
    s.appendChild(el("line", { x1: m.l, x2: w - m.r, y1: y, y2: y, stroke: i === 0 ? HAIR : FAINT, "stroke-width": 1 }));
    txt(s, m.l - 8, y + 3.5, (opt.yFmt || (n => n))(v), { anchor: "end", size: 9.5 });
  }

  (opt.xTicks || []).forEach(tk => {
    txt(s, X(tk.x), h - 10, tk.label, { anchor: "middle", size: 9.5 });
    s.appendChild(el("line", { x1: X(tk.x), x2: X(tk.x), y1: m.t, y2: m.t + ih, stroke: FAINT }));
  });

  (opt.bands || []).forEach(b => {
    s.appendChild(el("rect", {
      x: X(b.from), y: m.t, width: Math.max(0, X(b.to) - X(b.from)), height: ih,
      fill: b.fill || "rgba(241,162,34,0.10)"
    }));
    if (b.label) txt(s, X(b.from) + 5, m.t + 12, b.label, { size: 9, fill: "rgba(23,20,19,0.45)" });
  });

  (opt.rules || []).forEach(r => {
    s.appendChild(el("line", {
      x1: m.l, x2: w - m.r, y1: Y(r.y), y2: Y(r.y),
      stroke: r.color || "var(--ink-32)", "stroke-width": 1, "stroke-dasharray": "3 3"
    }));
    if (r.label) txt(s, w - m.r - 3, Y(r.y) - 5, r.label, { anchor: "end", size: 9, fill: r.color || INK50 });
  });

  opt.series.forEach(sr => {
    const pts = sr.values.filter(p => p.y != null);
    if (!pts.length) return;
    if (sr.area) {
      const d = `M${X(pts[0].x)},${Y(y0)}` + pts.map(p => `L${X(p.x)},${Y(p.y)}`).join("") + `L${X(pts.at(-1).x)},${Y(y0)}Z`;
      s.appendChild(el("path", { d, fill: sr.area, stroke: "none" }));
    }
    const d = pts.map((p, i) => `${i ? "L" : "M"}${X(p.x)},${Y(p.y)}`).join("");
    s.appendChild(el("path", {
      d, fill: "none", stroke: sr.color, "stroke-width": sr.width || 1.75,
      "stroke-dasharray": sr.dash || "none", "stroke-linejoin": "round"
    }));
    if (sr.dots) pts.forEach(p => {
      if (p.hollow) {
        s.appendChild(el("circle", { cx: X(p.x), cy: Y(p.y), r: 2.6, fill: "#fff", stroke: sr.color, "stroke-width": 1.3 }));
      } else {
        s.appendChild(el("circle", { cx: X(p.x), cy: Y(p.y), r: 2.6, fill: sr.color }));
      }
    });
    if (sr.endLabel) {
      const p = pts.at(-1);
      txt(s, X(p.x) + 6, Y(p.y) + 3.5, sr.endLabel, { size: 9.5, fill: sr.color });
    }
  });

  (opt.marks || []).forEach(mk => {
    s.appendChild(el("circle", { cx: X(mk.x), cy: Y(mk.y), r: 3.4, fill: "#fff", stroke: mk.color || "var(--ink)", "stroke-width": 1.4 }));
    if (mk.label) txt(s, X(mk.x), Y(mk.y) - 10, mk.label, { anchor: "middle", size: 9, fill: mk.color || INK50 });
  });

  return s;
}

/* ------------------------------------------------------- HORIZONTAL BARS */

function barChart(host, opt) {
  const items = opt.items;
  const rowH = opt.rowH || 30, w = opt.w || 620;
  let labelW = opt.labelW || 128;
  const valW = opt.valW || 54;
  if (w < 460) labelW = Math.min(labelW, Math.round(w * 0.36));
  const h = items.length * rowH + 12;
  const s = frame(host, w, h);
  const iw = w - labelW - valW - 12;
  const max = opt.max || niceMax(Math.max(...items.map(d => d.v)));

  items.forEach((d, i) => {
    const y = i * rowH + 6;
    const bw = Math.max(1, d.v / max * iw);
    txt(s, labelW - 10, y + rowH / 2 + 3, d.c || d.size || d.s, {
      anchor: "end", size: 10.5, fill: d.self ? "var(--wine)" : "rgba(23,20,19,0.70)"
    });
    s.appendChild(el("rect", { x: labelW, y: y + 5, width: iw, height: rowH - 16, fill: "rgba(23,20,19,0.035)" }));
    s.appendChild(el("rect", {
      x: labelW, y: y + 5, width: bw, height: rowH - 16,
      fill: d.self ? "var(--wine)" : (d.color || "var(--cat-5)")
    }));
    txt(s, labelW + bw + 7, y + rowH / 2 + 3, (opt.fmt || (n => n))(d.v), {
      size: 10.5, fill: d.self ? "var(--wine)" : "rgba(23,20,19,0.70)"
    });
  });
  return s;
}

/* -------------------------------------------------------- STACKED SPLITS */
/* rows: [{name, parts:[{v,color,label}]}] — one horizontal 100% bar each  */

function splitBars(host, opt) {
  const rows = opt.rows, w = opt.w || 620;
  const rowH = opt.rowH || 54;
  const s = frame(host, w, rows.length * rowH + 6);
  const labelW = w < 460 ? Math.round(w * 0.18) : (opt.labelW || 78);
  const iw = w - labelW - 8;

  rows.forEach((r, i) => {
    const yTop = i * rowH + 4;
    txt(s, 0, yTop + 12, r.name, { size: 10.5, fill: "rgba(23,20,19,0.70)" });
    let x = labelW;
    const tot = r.parts.reduce((a, p) => a + p.v, 0);
    r.parts.forEach(p => {
      const pw = p.v / tot * iw;
      s.appendChild(el("rect", { x, y: yTop, width: pw, height: 26, fill: p.color }));
      if (pw > 42) {
        txt(s, x + 7, yTop + 17, p.v.toFixed(1) + "%", { size: 10.5, fill: p.dark ? "rgba(23,20,19,0.8)" : "#fff" });
      }
      x += pw;
    });
    let lx = labelW;
    r.parts.forEach(p => {
      const pw = p.v / tot * iw;
      if (pw > 60) txt(s, lx + 7, yTop + 39, p.label, { size: 9, fill: "rgba(23,20,19,0.5)" });
      lx += pw;
    });
  });
  return s;
}

/* ------------------------------------------------------------ STEP CHART */

function stepChart(host, opt) {
  const w = opt.w || 620, h = opt.h || 210;
  const m = { t: 16, r: 16, b: 30, l: 46 };
  const s = frame(host, w, h);
  const iw = w - m.l - m.r, ih = h - m.t - m.b;
  const x0 = opt.xMin, x1 = opt.xMax;
  const y1 = opt.yMax;
  const X = v => m.l + (v - x0) / (x1 - x0) * iw;
  const Y = v => m.t + ih - v / y1 * ih;

  for (let i = 0; i <= 4; i++) {
    const v = y1 * i / 4, y = Y(v);
    s.appendChild(el("line", { x1: m.l, x2: w - m.r, y1: y, y2: y, stroke: i === 0 ? HAIR : FAINT }));
    txt(s, m.l - 8, y + 3.5, (opt.yFmt || (n => n))(v), { anchor: "end", size: 9.5 });
  }
  (opt.xTicks || []).forEach(t => txt(s, X(t), h - 10, "'" + String(t).slice(2), { anchor: "middle", size: 9.5 }));

  opt.steps.forEach(st => {
    const xa = X(st.from), xb = X(st.to + 1), y = Y(st.v);
    s.appendChild(el("rect", { x: xa, y, width: xb - xa, height: m.t + ih - y, fill: st.fill || "rgba(98,13,60,0.10)" }));
    s.appendChild(el("line", { x1: xa, x2: xb, y1: y, y2: y, stroke: "var(--wine)", "stroke-width": 2 }));
    txt(s, xa + 5, y - 7, st.label, { size: 9.5, fill: "var(--wine)" });
  });
  return s;
}

/* ------------------------------------------------------------- DOT PLOT */

function dotPlot(host, opt) {
  const items = opt.items, w = opt.w || 620, rowH = 26;
  const s = frame(host, w, items.length * rowH + 14);
  const labelW = w < 460 ? Math.round(w * 0.34) : 118;
  const iw = w - labelW - 64;
  const max = niceMax(Math.max(...items.map(d => d.v)));
  items.forEach((d, i) => {
    const y = i * rowH + 14;
    txt(s, labelW - 10, y + 4, d.c, { anchor: "end", size: 10.5, fill: d.self ? "var(--wine)" : "rgba(23,20,19,0.70)" });
    s.appendChild(el("line", { x1: labelW, x2: labelW + iw, y1: y, y2: y, stroke: FAINT }));
    const cx = labelW + d.v / max * iw;
    s.appendChild(el("line", { x1: labelW, x2: cx, y1: y, y2: y, stroke: d.self ? "var(--wine)" : "rgba(23,20,19,0.22)", "stroke-width": 1.5 }));
    s.appendChild(el("circle", { cx, cy: y, r: d.self ? 5 : 4, fill: d.self ? "var(--wine)" : "var(--cat-5)" }));
    txt(s, labelW + iw + 8, y + 4, (opt.fmt || (n => n))(d.v), { size: 10.5, fill: d.self ? "var(--wine)" : "rgba(23,20,19,0.7)" });
  });
  return s;
}
