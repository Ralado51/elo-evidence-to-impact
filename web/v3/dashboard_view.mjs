/**
 * Elo v3 — desenho do painel da paciente (SVG feito à mão) e da visão da clínica.
 * Lógica de escalas, textos e ordenação fica em dashboard_model.mjs; aqui só DOM/SVG.
 * Cores vêm de classes CSS (dashboard.css) com tokens --ds-*; nenhum texto usa a cor da série.
 */
import { iconSvg } from "./ds/icons.mjs";
import {
  OBJECT_EMPTY, OBJECT_HELP, chartsWindowTitle, repsPerSession, repsReferenceText, tilesWindowTitle, PAUSE_THRESHOLD, alertAgentLabel, alertStateText, barSegments, columns, dayAria, dayMonth, dayParts,
  dayTitle, hasWatch, labelIndexes, labelStep, niceScale, objectBars, painRuns, repsBars, statTiles, tableRows, watchMinutes,
  weekdayShort, yFor,
} from "./dashboard_model.mjs";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const M = { left: 34, right: 8 };
/** Margem direita comum aos gráficos: com meta combinada e tela larga, o rótulo da linha fica fora da área das barras. */
const rightMargin = (data, W) => (repsPerSession(data) && W >= 520 ? 92 : M.right);

/** Caminho de retângulo com cantos superiores arredondados (r) e base reta. */
function topRounded(x, y, w, h, r) {
  const rr = Math.min(r, h / 2, w / 2);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

function axisLabels(cols, days, top) {
  const step = labelStep(cols[0].w);
  return labelIndexes(days.length, step).map((i) => `<text class="dh-xl" x="${cols[i].cx}" y="${top + 13}" text-anchor="middle">${dayMonth(days[i].date)}</text><text class="dh-xl dh-xl2" x="${cols[i].cx}" y="${top + 26}" text-anchor="middle">${weekdayShort(days[i].date)}</text>`).join("");
}

function grid(ticks, max, left, right, top, bottom, fmt = String) {
  return ticks.map((t) => {
    const y = yFor(t, max, top, bottom);
    return `<line class="dh-grid${t === 0 ? " dh-grid0" : ""}" x1="${left}" x2="${right}" y1="${y}" y2="${y}"/><text class="dh-yl" x="${left - 6}" y="${y + 4}" text-anchor="end">${fmt(t)}</text>`;
  }).join("");
}

function hitRects(cols, top, bottom, days, focusable) {
  return cols.map((c, i) => `<rect class="dh-hit" data-i="${i}" x="${c.x}" y="${top}" width="${c.w}" height="${bottom - top}" fill="transparent"${focusable ? ` tabindex="0" role="img" aria-label="${esc(dayAria(days[i]))}"` : ' aria-hidden="true"'}/>`).join("");
}

function repsChart(data, W) {
  const days = data.days;
  const R = rightMargin(data, W);
  const H = W < 520 ? 210 : 250;
  const top = 30, bottom = H - 34;
  const cols = columns(days.length, M.left, W - R);
  const bars = repsBars(days);
  const ref = repsPerSession(data);
  const sc = niceScale(Math.max(...bars.map((b) => b.total), ref || 0));
  const h = (v) => (v / sc.max) * (bottom - top);
  const bw = Math.max(cols[0].w * 0.58, 4);
  let body = "";
  let marks = ""; // alertas ficam depois das áreas de foco para receber o clique
  bars.forEach((b, i) => {
    const x = cols[i].cx - bw / 2;
    if (b.drawn) {
      for (const s of barSegments(b, bottom, h, 2)) {
        const cls = s.kind === "camera" ? "dh-camera" : "dh-manual";
        body += `<path class="${cls}" d="${s.top ? topRounded(x, s.y, bw, s.height, 4) : `M${x},${s.y} h${bw} v${s.height} h${-bw} Z`}"/>`;
      }
    } else if (b.zeroMark) {
      body += `<text class="dh-zero" x="${cols[i].cx}" y="${bottom - 5}" text-anchor="middle">0</text>`;
    }
    const alerts = days[i].alerts || [];
    if (alerts.length) {
      marks += `<g class="dh-alert" data-alert-i="${i}"><circle cx="${cols[i].cx}" cy="14" r="9"/><text x="${cols[i].cx}" y="18.5" text-anchor="middle">!</text></g>`;
    }
  });
  let refLine = "";
  if (ref) {
    const y = yFor(ref, sc.max, top, bottom);
    const wide = R > M.right;
    refLine = `<line class="dh-ref" x1="${M.left}" x2="${W - R}" y1="${y}" y2="${y}"/>` + (wide
      ? `<text class="dh-reflabel dh-reflabel-side" x="${W - R + 6}" y="${y - 2}" text-anchor="start">meta por sessão:</text><text class="dh-reflabel dh-reflabel-side" x="${W - R + 6}" y="${y + 12}" text-anchor="start">${ref}</text>`
      : ""); // em tela estreita o rótulo vai para a legenda (HTML), fora da área das barras
  }
  return `<svg class="dh-svg" data-chart="reps" viewBox="0 0 ${W} ${H}" width="100%" role="group" aria-label="Repetições por dia, câmera e anotadas. Use Tab para percorrer os dias.">
<defs><pattern id="dh-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" class="dh-hatch-bg"/><line x1="0" y1="0" x2="0" y2="6" class="dh-hatch-line"/></pattern></defs>
<rect class="dh-hl" x="0" y="${top - 4}" width="${cols[0].w}" height="${bottom - top + 4}" hidden="hidden"/>
${grid(sc.ticks, sc.max, M.left, W - R, top, bottom)}${refLine}${body}${axisLabels(cols, days, bottom)}${hitRects(cols, 0, bottom, days, true)}${marks}</svg>`;
}

function painChart(data, W) {
  const days = data.days;
  const R = rightMargin(data, W);
  const H = W < 520 ? 150 : 170;
  const top = 12, bottom = H - 34;
  const cols = columns(days.length, M.left, W - R);
  const yv = (v) => yFor(v, 10, top, bottom);
  const runs = painRuns(days);
  const band = `<rect class="dh-band" x="${M.left}" y="${yv(10)}" width="${W - M.left - R}" height="${yv(PAUSE_THRESHOLD) - yv(10)}"/><text class="dh-bandlabel" x="${W - R - 4}" y="${yv(10) + 13}" text-anchor="end">pausa (7 ou mais)</text>`;
  let lines = "", dots = "";
  for (const run of runs) {
    if (run.length > 1) lines += `<polyline class="dh-pain" points="${run.map((p) => `${cols[p.i].cx},${yv(p.value)}`).join(" ")}"/>`;
    dots += run.map((p) => `<circle class="dh-dot" cx="${cols[p.i].cx}" cy="${yv(p.value)}" r="5"/>`).join("");
  }
  const summary = runs.flat().map((p) => `${dayMonth(p.date)}: ${p.value}`).join("; ") || "sem desconforto relatado";
  return `<svg class="dh-svg" data-chart="pain" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Desconforto relatado por dia, de 0 a 10. ${esc(summary)}.">
<rect class="dh-hl" x="0" y="${top - 4}" width="${cols[0].w}" height="${bottom - top + 8}" hidden="hidden"/>
${band}${grid([0, 5, 10], 10, M.left, W - R, top, bottom)}${lines}${dots}${axisLabels(cols, days, bottom)}${hitRects(cols, 0, bottom, days, false)}</svg>`;
}

function watchChart(data, W) {
  const days = data.days;
  const R = rightMargin(data, W);
  const H = W < 520 ? 120 : 130;
  const top = 10, bottom = H - 34;
  const cols = columns(days.length, M.left, W - R);
  const mins = days.map(watchMinutes);
  const sc = niceScale(Math.max(...mins.map((m) => m || 0)), 2);
  const bw = Math.max(cols[0].w * 0.5, 4);
  const bars = mins.map((m, i) => (m === null || m <= 0 ? "" : `<path class="dh-watch" d="${topRounded(cols[i].cx - bw / 2, yFor(m, sc.max, top, bottom), bw, Math.max(bottom - yFor(m, sc.max, top, bottom), 1), 3)}"/>`)).join("");
  const summary = days.map((d, i) => (mins[i] === null ? null : `${dayMonth(d.date)}: ${mins[i]} min`)).filter(Boolean).join("; ");
  return `<svg class="dh-svg" data-chart="watch" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Movimento do punho por dia, em minutos. ${esc(summary)}.">
<rect class="dh-hl" x="0" y="${top - 4}" width="${cols[0].w}" height="${bottom - top + 4}" hidden="hidden"/>
${grid(sc.ticks, sc.max, M.left, W - R, top, bottom)}${bars}${axisLabels(cols, days, bottom)}${hitRects(cols, 0, bottom, days, false)}</svg>`;
}

function objectsHtml(data) {
  const rows = objectBars(data.by_object);
  if (!rows.length) return `<p class="dh-muted">${esc(OBJECT_EMPTY)}</p>`;
  return `<ul class="dh-objs">${rows.map((o) => `<li class="dh-obj"><span class="dh-obj-label">${esc(o.label)}</span><span class="dh-track" aria-hidden="true"><span class="dh-fill" style="width:${o.pct}%"></span></span><span class="dh-obj-text">${esc(o.text)}</span></li>`).join("")}</ul>
<p class="dh-muted">${esc(OBJECT_HELP)}</p>`;
}

function tableHtml(days) {
  return `<details class="dh-table"><summary>Ver como tabela</summary>
<div class="dh-table-scroll"><table><caption class="vh">Painel da paciente por dia, últimos ${days.length} dias</caption><thead><tr><th scope="col">Data</th><th scope="col">Câmera (Minha rotina, repetições)</th><th scope="col">Anotado (repetições)</th><th scope="col">Simuladas (fora dos totais)</th><th scope="col">Sessões do modo completo</th><th scope="col">Fez</th><th scope="col">Desconforto</th><th scope="col">Objeto</th><th scope="col">Alerta</th></tr></thead><tbody>
${tableRows(days).map((r) => `<tr><th scope="row">${esc(r.date)}</th><td>${esc(r.camera)}</td><td>${esc(r.manual)}</td><td>${esc(r.simulated)}</td><td>${esc(r.sessions)}</td><td>${esc(r.did)}</td><td>${esc(r.pain)}</td><td>${esc(r.object)}</td><td>${esc(r.alert)}</td></tr>`).join("")}
</tbody></table></div></details>`;
}

function tooltipHtml(day) {
  const parts = dayParts(day);
  const alerts = (day.alerts || []).map((a) => `<li class="dh-tt-alert">${iconSvg("safety.alert", { size: "xs" })}<span><b>${esc(alertAgentLabel(a))}</b> (${esc(alertStateText(a))}): ${esc(a.text)}</span></li>`).join("");
  return `<p class="dh-tt-title">${esc(dayTitle(day))}</p>${parts.length ? `<ul>${parts.filter((p) => !/^\d+ alertas?$/.test(p)).map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : '<p class="dh-tt-none">Sem registro neste dia.</p>'}${alerts ? `<ul class="dh-tt-alerts">${alerts}</ul>` : ""}`;
}

let cleanup = null;

/** Desenha o card "Painel da paciente" em `root`. `onAlert()` é chamado ao clicar num alerta. */
export function renderDashboard(root, data, { onAlert } = {}) {
  if (cleanup) cleanup();
  const days = data.days;
  const tiles = statTiles(data);
  root.innerHTML = `<h3 class="dh-window" id="dh-h-tiles">${esc(tilesWindowTitle(data))}</h3>
<div class="dh-tiles" role="group" aria-labelledby="dh-h-tiles">${tiles.map((t) => `<div class="dh-tile"><p class="dh-tile-value">${esc(t.value)}</p><p class="dh-tile-label">${esc(t.label)}</p></div>`).join("")}</div>
<h3 class="dh-window" id="dh-h-charts">${esc(chartsWindowTitle(data))}</h3>
<div class="dh-wrap" role="group" aria-labelledby="dh-h-charts">
<section aria-labelledby="dh-h-reps" class="dh-sec"><h4 id="dh-h-reps">Repetições por dia</h4>
<ul class="dh-legend"><li><span class="dh-sw dh-sw-camera" aria-hidden="true"></span>Câmera (Minha rotina)</li><li><span class="dh-sw dh-sw-manual" aria-hidden="true"></span>Anotado pela paciente</li>${repsPerSession(data) ? `<li data-ref-legend="" hidden="hidden"><span class="dh-sw-ref" aria-hidden="true"></span>${esc(repsReferenceText(data))}</li>` : ""}</ul>
<div class="dh-chart" data-slot="reps"></div></section>
<section aria-labelledby="dh-h-pain" class="dh-sec"><h4 id="dh-h-pain">Desconforto relatado (0 a 10)</h4><div class="dh-chart" data-slot="pain"></div>
<p class="dh-muted">A linha se interrompe nos dias sem check-in.</p></section>
${hasWatch(days) ? '<section aria-labelledby="dh-h-watch" class="dh-sec"><h4 id="dh-h-watch">Movimento do punho por dia (minutos)</h4><div class="dh-chart" data-slot="watch"></div></section>' : ""}
<div class="dh-tt" role="presentation" aria-hidden="true" hidden></div>
</div>
<section aria-labelledby="dh-h-obj" class="dh-sec"><h3 id="dh-h-obj">Por objeto</h3>${objectsHtml(data)}</section>
${tableHtml(days)}
<ul class="dh-limits">${(data.limitations || []).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;

  const wrap = root.querySelector(".dh-wrap");
  const tt = root.querySelector(".dh-tt");
  let width = 0;
  let current = -1;

  const hl = (i) => wrap.querySelectorAll(".dh-hl").forEach((r) => {
    if (i < 0) { r.setAttribute("hidden", "hidden"); return; }
    const svg = r.ownerSVGElement;
    const c = svg.querySelectorAll(".dh-hit")[i];
    r.setAttribute("x", c.getAttribute("x"));
    r.removeAttribute("hidden");
  });
  const show = (i) => {
    current = i;
    hl(i);
    tt.innerHTML = tooltipHtml(days[i]);
    tt.hidden = false;
    const hit = wrap.querySelector('[data-chart="reps"] .dh-hit[data-i="' + i + '"]');
    const w = wrap.getBoundingClientRect();
    const r = hit.getBoundingClientRect();
    const cx = r.left - w.left + r.width / 2;
    tt.style.top = `${r.top - w.top + 8}px`;
    tt.style.transform = "none";
    tt.style.left = "0px";
    const tw = tt.offsetWidth;
    let left = cx + 10 + tw <= w.width ? cx + 10 : cx - 10 - tw; // à direita da coluna; se não couber, à esquerda
    left = Math.min(Math.max(left, 0), Math.max(w.width - tw, 0));
    tt.style.left = `${left}px`;
  };
  const hide = () => { current = -1; hl(-1); tt.hidden = true; };

  const bind = () => {
    wrap.querySelectorAll(".dh-hit").forEach((el) => {
      const i = Number(el.dataset.i);
      el.addEventListener("mouseenter", () => show(i));
      el.addEventListener("focus", () => show(i));
      el.addEventListener("blur", hide);
      el.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && days[i].alerts?.length && onAlert) onAlert(days[i]); });
    });
    wrap.querySelectorAll("svg").forEach((svg) => svg.addEventListener("mouseleave", () => { if (!svg.contains(document.activeElement)) hide(); }));
    wrap.querySelectorAll(".dh-alert").forEach((g) => g.addEventListener("click", () => { if (onAlert) onAlert(days[Number(g.dataset.alertI)]); }));
  };

  const draw = () => {
    const W = Math.max(Math.round(wrap.clientWidth), 280);
    width = W;
    const keep = current;
    wrap.querySelector('[data-slot="reps"]').innerHTML = repsChart(data, W);
    wrap.querySelector('[data-slot="pain"]').innerHTML = painChart(data, W);
    const ws = wrap.querySelector('[data-slot="watch"]');
    if (ws) ws.innerHTML = watchChart(data, W);
    const refLi = wrap.querySelector("[data-ref-legend]");
    if (refLi) refLi.hidden = rightMargin(data, W) > M.right;
    bind();
    if (keep >= 0) show(keep);
  };
  draw();

  let ro = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => { if (Math.abs(wrap.clientWidth - width) > 4) draw(); });
    ro.observe(wrap);
  }
  const onKey = (ev) => { if (ev.key === "Escape" && !tt.hidden) hide(); };
  document.addEventListener("keydown", onKey);
  cleanup = () => { ro?.disconnect(); document.removeEventListener("keydown", onKey); cleanup = null; };
}

// ---------- visão da clínica ----------

const CHIP_ICON = { alert: "safety.alert", norecord: "evidence.lookup" };

function miniBars(values) {
  const max = Math.max(...values, 1);
  const w = 4, gap = 2, H = 24;
  const bars = values.map((v, i) => (v > 0 ? `<rect class="dh-mini-bar" x="${i * (w + gap)}" y="${H - Math.max((v / max) * (H - 2), 2)}" width="${w}" height="${Math.max((v / max) * (H - 2), 2)}" rx="1"/>` : "")).join("");
  const total = values.length * (w + gap) - gap;
  return `<svg class="dh-mini" viewBox="0 0 ${total} ${H}" width="${total}" height="${H}" aria-hidden="true" focusable="false"><line class="dh-mini-base" x1="0" x2="${total}" y1="${H - 0.5}" y2="${H - 0.5}"/>${bars}</svg>`;
}

/** Lista "Seus pacientes". `rows` já vem ordenada (sortClinic). */
export function renderClinic(root, rows, { onSelect, selectedId = null } = {}) {
  root.innerHTML = `<ul class="dc-list">${rows.map((r) => `<li><button class="dc-row" type="button" data-id="${esc(r.id)}"${r.id === selectedId ? ' aria-current="true" data-selected="true"' : ""}${r.unavailable ? "" : ` aria-label="${esc(r.summary)}"`}>
<span class="dc-alias">${esc(r.alias)}${r.id === selectedId ? '<span class="dc-selected"> · Selecionado</span>' : ""}</span>
${r.unavailable ? '<span class="dc-unavail">dados indisponíveis</span>' : `${miniBars(r.bars)}<span class="dc-meta"><span>${esc(r.adherence)}</span><span>último registro: ${esc(r.last)}</span></span>
<span class="dc-chips">${r.chips.map((c) => `<span class="dc-chip dc-chip-${c.key}">${iconSvg(CHIP_ICON[c.key], { size: "xs" })}<span>${esc(c.text)}</span></span>`).join("")}</span>`}
</button></li>`).join("")}</ul>`;
  root.querySelectorAll(".dc-row").forEach((b) => b.addEventListener("click", () => onSelect?.(b.dataset.id)));
}

/** Moves the "Selecionado" mark (aria-current + style + text) without redrawing the list. */
export function markClinicSelected(root, id) {
  root.querySelectorAll(".dc-row").forEach((b) => {
    const on = b.dataset.id === id;
    if (on) { b.setAttribute("aria-current", "true"); b.dataset.selected = "true"; } else { b.removeAttribute("aria-current"); delete b.dataset.selected; }
    const alias = b.querySelector(".dc-alias");
    const tag = alias?.querySelector(".dc-selected");
    if (on && alias && !tag) { const sp = document.createElement("span"); sp.className = "dc-selected"; sp.textContent = " · Selecionado"; alias.append(sp); }
    if (!on && tag) tag.remove();
  });
}
