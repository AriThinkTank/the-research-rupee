/* ==========================================================================
   CHARTS — a small dependency-free SVG plotting kit.
   new Plot(el, {w, h, x:[min,max], y:[min,max], m:{t,r,b,l}})
   then .axes(), .line(), .area(), .band(), .dots(), .hline(), .vline(), .text()
   ========================================================================== */

const NS = "http://www.w3.org/2000/svg";
function S(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function H(tag, attrs = {}, html) {
  const e = document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (html !== undefined) e.innerHTML = html;
  return e;
}

const fmt = {
  cr: v => Math.abs(v) >= 1e5 ? "₹" + (v / 1e5).toFixed(2) + " lakh cr" : "₹" + Math.round(v).toLocaleString("en-IN") + " cr",
  crShort: v => Math.abs(v) >= 1e5 ? "₹" + (v / 1e5).toFixed(1) + "L cr" : "₹" + Math.round(v / 1000).toLocaleString("en-IN") + "k cr",
  pct: (v, d = 1) => v.toFixed(d) + "%",
  int: v => Math.round(v).toLocaleString("en-IN"),
  fy: y => "FY" + String((y + 1) % 100).padStart(2, "0")
};

class Plot {
  constructor(el, o) {
    this.el = typeof el === "string" ? document.querySelector(el) : el;
    this.el.innerHTML = "";
    this.w = o.w || 720; this.h = o.h || 380;
    this.m = Object.assign({ t: 24, r: 24, b: 44, l: 56 }, o.m || {});
    this.xd = o.x; this.yd = o.y;
    this.xlog = !!o.xlog; this.ylog = !!o.ylog;
    this.svg = S("svg", { viewBox: `0 0 ${this.w} ${this.h}`, class: "plot", role: "img", "aria-label": o.label || "chart" }, this.el);
    this.g = S("g", {}, this.svg);
    this.tip = null;
  }
  X(v) { const [a, b] = this.xd; const f = this.xlog ? (Math.log(v) - Math.log(a)) / (Math.log(b) - Math.log(a)) : (v - a) / (b - a); return this.m.l + f * (this.w - this.m.l - this.m.r); }
  Y(v) { const [a, b] = this.yd; const f = this.ylog ? (Math.log(v) - Math.log(a)) / (Math.log(b) - Math.log(a)) : (v - a) / (b - a); return this.h - this.m.b - f * (this.h - this.m.t - this.m.b); }
  axes(o = {}) {
    const g = S("g", { class: "axes" }, this.g);
    const yt = o.yticks || ticks(this.yd[0], this.yd[1], 5);
    yt.forEach(v => {
      S("line", { x1: this.m.l, x2: this.w - this.m.r, y1: this.Y(v), y2: this.Y(v), class: v === 0 ? "zero" : "grid" }, g);
      const t = S("text", { x: this.m.l - 10, y: this.Y(v) + 4, "text-anchor": "end", class: "tick" }, g);
      t.textContent = (o.yfmt || (x => x))(v);
    });
    const xt = o.xticks || ticks(this.xd[0], this.xd[1], 6);
    xt.forEach(v => {
      S("line", { x1: this.X(v), x2: this.X(v), y1: this.h - this.m.b, y2: this.h - this.m.b + 5, class: "tickmark" }, g);
      const t = S("text", { x: this.X(v), y: this.h - this.m.b + 22, "text-anchor": "middle", class: "tick" }, g);
      t.textContent = (o.xfmt || (x => x))(v);
    });
    S("line", { x1: this.m.l, x2: this.w - this.m.r, y1: this.h - this.m.b, y2: this.h - this.m.b, class: "baseline" }, g);
    if (o.ylabel) { const t = S("text", { x: this.m.l, y: this.m.t - 10, class: "axlabel" }, g); t.textContent = o.ylabel; }
    if (o.xlabel) { const t = S("text", { x: this.w - this.m.r, y: this.h - 6, "text-anchor": "end", class: "axlabel" }, g); t.textContent = o.xlabel; }
    return this;
  }
  path(pts) { return pts.map((p, i) => (i ? "L" : "M") + this.X(p[0]).toFixed(1) + "," + this.Y(p[1]).toFixed(1)).join(""); }
  line(pts, o = {}) {
    const p = S("path", { d: this.path(pts), class: "ln " + (o.cls || ""), stroke: o.color || "var(--wine)", "stroke-width": o.width || 3, "stroke-dasharray": o.dash, fill: "none" }, this.g);
    if (o.animate) { const L = p.getTotalLength ? p.getTotalLength() : 1000; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; requestAnimationFrame(() => { p.style.transition = `stroke-dashoffset ${o.animate}ms ease`; p.style.strokeDashoffset = 0; }); }
    return p;
  }
  area(pts, base = 0, o = {}) {
    const d = this.path(pts) + `L${this.X(pts.at(-1)[0])},${this.Y(base)}L${this.X(pts[0][0])},${this.Y(base)}Z`;
    return S("path", { d, fill: o.color || "var(--wine)", opacity: o.opacity ?? 0.12, class: o.cls }, this.g);
  }
  band(pts, o = {}) { // pts: [x, lo, hi]
    const up = pts.map(p => [p[0], p[2]]), dn = pts.map(p => [p[0], p[1]]).reverse();
    return S("path", { d: this.path(up) + dn.map(p => "L" + this.X(p[0]) + "," + this.Y(p[1])).join("") + "Z", fill: o.color || "var(--wine)", opacity: o.opacity ?? 0.15 }, this.g);
  }
  dots(pts, o = {}) {
    const g = S("g", {}, this.g);
    pts.forEach((p, i) => {
      const hollow = o.hollow && o.hollow(i);
      const c = S("circle", { cx: this.X(p[0]), cy: this.Y(p[1]), r: o.r || 5, fill: hollow ? "var(--paper)" : (o.color || "var(--wine)"), stroke: o.color || "var(--wine)", "stroke-width": 2.5, class: "dot" }, g);
      if (o.tip) this.hover(c, o.tip(p, i));
    });
    return g;
  }
  hline(v, o = {}) {
    S("line", { x1: this.m.l, x2: this.w - this.m.r, y1: this.Y(v), y2: this.Y(v), stroke: o.color || "var(--gold)", "stroke-width": o.width || 2, "stroke-dasharray": o.dash || "6 5" }, this.g);
    if (o.label) this.text(this.w - this.m.r - 4, this.Y(v) - 8, o.label, { anchor: "end", cls: "anno", color: o.color || "var(--gold-ink)" });
  }
  vline(v, o = {}) {
    S("line", { x1: this.X(v), x2: this.X(v), y1: this.m.t, y2: this.h - this.m.b, stroke: o.color || "var(--ink-32)", "stroke-width": o.width || 1.5, "stroke-dasharray": o.dash || "4 4" }, this.g);
    if (o.label) this.text(this.X(v) + 6, this.m.t + 14, o.label, { cls: "anno", color: o.color || "var(--ink-50)" });
  }
  text(x, y, s, o = {}) {
    const t = S("text", { x, y, "text-anchor": o.anchor || "start", class: o.cls || "lbl", fill: o.color, "font-size": o.size, "font-weight": o.weight }, this.g);
    t.textContent = s; return t;
  }
  hover(node, html) {
    if (!this.tip) { this.tip = H("div", { class: "ctip" }); this.el.style.position = "relative"; this.el.appendChild(this.tip); }
    node.style.cursor = "pointer";
    node.addEventListener("mouseenter", () => { this.tip.innerHTML = html; this.tip.style.opacity = 1; });
    node.addEventListener("mousemove", e => { const r = this.el.getBoundingClientRect(); this.tip.style.left = (e.clientX - r.left + 14) + "px"; this.tip.style.top = (e.clientY - r.top - 10) + "px"; });
    node.addEventListener("mouseleave", () => { this.tip.style.opacity = 0; });
  }
  /* a vertical crosshair that reports values of several series */
  crosshair(xs, report) {
    const g = S("g", { class: "xh" }, this.svg);
    const ln = S("line", { y1: this.m.t, y2: this.h - this.m.b, class: "xhl" }, g);
    const box = H("div", { class: "ctip" }); this.el.style.position = "relative"; this.el.appendChild(box);
    const ov = S("rect", { x: this.m.l, y: this.m.t, width: this.w - this.m.l - this.m.r, height: this.h - this.m.t - this.m.b, fill: "transparent" }, this.svg);
    ov.addEventListener("mousemove", e => {
      const pt = this.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const loc = pt.matrixTransform(this.svg.getScreenCTM().inverse());
      let best = xs[0]; xs.forEach(x => { if (Math.abs(this.X(x) - loc.x) < Math.abs(this.X(best) - loc.x)) best = x; });
      ln.setAttribute("x1", this.X(best)); ln.setAttribute("x2", this.X(best)); g.style.opacity = 1;
      box.innerHTML = report(best); box.style.opacity = 1;
      const r = this.el.getBoundingClientRect();
      const left = e.clientX - r.left + 16; box.style.left = (left > r.width - 230 ? left - 250 : left) + "px"; box.style.top = (e.clientY - r.top - 20) + "px";
    });
    ov.addEventListener("mouseleave", () => { g.style.opacity = 0; box.style.opacity = 0; });
  }
}

function ticks(a, b, n) {
  const span = b - a, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= step0) || mag * 10;
  const out = []; for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}

/* Horizontal bar list rendered in HTML (crisper at distance than SVG text) */
function barList(el, items, o = {}) {
  el = typeof el === "string" ? document.querySelector(el) : el;
  const max = o.max || Math.max(...items.map(i => i.v));
  el.innerHTML = items.map(i => `
    <div class="bl-row ${i.self ? "self" : ""}" ${i.tip ? `title="${i.tip}"` : ""}>
      <div class="bl-k">${i.k}</div>
      <div class="bl-track"><div class="bl-bar" style="width:${Math.max(0.4, i.v / max * 100)}%;background:${i.c || (i.self ? "var(--wine)" : "var(--ink-32)")}"></div></div>
      <div class="bl-v">${(o.fmt || (x => x))(i.v, i)}</div>
    </div>`).join("");
}

/* Count-up animation for big numbers */
function countUp(el, to, o = {}) {
  const d = o.decimals ?? 0, dur = o.dur || 1100, from = o.from || 0, t0 = performance.now();
  const step = now => {
    const f = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - f, 3);
    el.textContent = (o.prefix || "") + (from + (to - from) * e).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }) + (o.suffix || "");
    if (f < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
