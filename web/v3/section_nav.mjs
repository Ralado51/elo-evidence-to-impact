// Elo · menu lateral como abas: só a seção escolhida fica na tela.
// Reutilizável (terapeuta, participante, painel). Só navegação e visibilidade: nenhuma lógica de negócio.
//
// Contrato de marcação:
//   - o menu é um <nav> cujos links "#sec-..." apontam para uma <section id="sec-...">;
//   - outros elementos podem acompanhar uma seção do menu com data-sec-group="sec-...";
//   - links que não começam com "#" (ex.: entre-sessoes.html) continuam links normais.
// Modo de compatibilidade opt-in: ?secoes=todas mostra todas as seções como antes.

import { readActivePid, withPid } from "./therapist_session.mjs";
import { eloIcon } from "./ds/icons.mjs";

// ---------- lógica pura (testada em web/tests/section_nav.test.mjs) ----------

/** "#sec-goal" ou "sec-goal" -> "sec-goal" se for uma seção conhecida; senão null. Ignora "#main", "#invite=..." etc. */
export function parseSectionHash(hash, ids) {
  const raw = String(hash ?? "").replace(/^#/, "");
  if (!raw) return null;
  let id = raw;
  try { id = decodeURIComponent(raw); } catch { /* fragmento malformado: usa o texto cru */ }
  return ids.includes(id) ? id : null;
}

/** Seção padrão: deslogado -> entrar; logado -> primeira de trabalho. Cai para a primeira disponível. */
export function defaultSectionId({ loggedIn, signinId, workId, available }) {
  const pick = loggedIn ? [workId, ...available] : [signinId, ...available];
  return pick.find((id) => id && available.includes(id)) ?? null;
}

/**
 * Decide qual seção fica visível.
 *  - hash conhecido e disponível: ele (a menos que `requireLogin` e deslogado: só a de entrar);
 *  - hash desconhecido (#main, #invite=...) ou indisponível: mantém a atual, se ainda disponível;
 *  - senão: a padrão.
 */
export function resolveSection({ hash, ids, available, loggedIn, signinId, workId, current = null, requireLogin = false }) {
  const avail = ids.filter((id) => available.includes(id));
  const locked = requireLogin && !loggedIn && avail.includes(signinId);
  const fromHash = parseSectionHash(hash, ids);
  if (locked) return signinId;
  if (fromHash && avail.includes(fromHash)) return fromHash;
  if (current && avail.includes(current)) return current;
  return defaultSectionId({ loggedIn, signinId, workId, available: avail });
}

/** Sobe pelos pais de `node` até achar um elemento que seja uma seção; devolve o id da seção do menu ou null. */
export function sectionOf(node, ownerById) {
  for (let n = node; n; n = n.parentElement) {
    if (n.id && Object.prototype.hasOwnProperty.call(ownerById, n.id)) return ownerById[n.id];
    if (n.dataset?.secGroup && Object.prototype.hasOwnProperty.call(ownerById, n.dataset.secGroup)) return ownerById[n.dataset.secGroup];
  }
  return null;
}

// ---------- grupos (abas da barra fixa do celular) ----------

/** Grupo que contém a seção `id` (ou null). */
export function groupOfSection(groups, id) {
  return groups.find((g) => g.sections.some((s) => s.id === id)) ?? null;
}

/** Seção que a aba abre: a última visitada do grupo, se ainda disponível; senão a primeira disponível. null se nenhuma. */
export function tabTarget(group, lastVisited, availableIds) {
  const ok = (id) => id && group.sections.some((s) => s.id === id) && availableIds.includes(id);
  if (ok(lastVisited)) return lastVisited;
  return group.sections.find((s) => availableIds.includes(s.id))?.id ?? null;
}

/** A aba aparece se o grupo tem alguma seção disponível (ou é um link externo). */
export function groupAvailable(group, availableIds) {
  return group.href ? true : group.sections.some((s) => availableIds.includes(s.id));
}

/** Próxima seção dentro do mesmo grupo (ou null no fim do grupo). */
export function nextInGroup(group, id) {
  const i = group.sections.findIndex((s) => s.id === id);
  return i >= 0 ? group.sections[i + 1] ?? null : null;
}

/** ?secoes=todas liga o modo de compatibilidade (todas as seções visíveis). */
export function isCompatMode(search) {
  return new URLSearchParams(String(search ?? "")).get("secoes") === "todas";
}

// ---------- barra de abas (DOM) ----------

const fallbackTranslate = (_key, _params, fallback) => fallback;
const fmt = (text, params = {}) => String(text).replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m));

function tr(translate, key, fallback, params) {
  const v = key ? translate(key, params, fallback) : undefined;
  return v && v !== key ? v : fmt(fallback, params);
}

/**
 * Monta a barra fixa de abas. Devolve { nav, relabel(), update({activeId, hrefs, visible}) }.
 * `hrefOf(group)` decide o destino de cada aba (hash da seção ou página externa).
 */
export function buildTabbar({ groups, translate = fallbackTranslate, ariaKey = "tab.aria", ariaFallback = "Abas", doc = document }) {
  const nav = doc.createElement("nav");
  nav.className = "ds-tabbar";
  const items = new Map();
  for (const g of groups) {
    const a = doc.createElement("a");
    a.className = "ds-tab target";
    a.dataset.tab = g.id;
    const ico = doc.createElement("span");
    ico.className = "ds-tab-ico";
    const svg = eloIcon(g.icon, { size: "md" });
    if (svg) ico.append(svg);
    const text = doc.createElement("span");
    text.className = "ds-tab-label";
    a.append(ico, text);
    nav.append(a);
    items.set(g.id, { a, text });
  }
  function relabel() {
    nav.setAttribute("aria-label", tr(translate, ariaKey, ariaFallback));
    for (const g of groups) {
      const { a, text } = items.get(g.id);
      text.textContent = tr(translate, g.labelKey, g.label);
      if (g.ariaKey) a.setAttribute("aria-label", tr(translate, g.ariaKey, g.ariaLabel)); else a.removeAttribute("aria-label");
    }
  }
  function update({ activeId = null, hrefs = {}, visible = {} } = {}) {
    for (const g of groups) {
      const { a } = items.get(g.id);
      a.hidden = visible[g.id] === false;
      if (hrefs[g.id]) {
        const h = hrefs[g.id];
        if (h.startsWith("#")) a.setAttribute("href", h);
        else { a.setAttribute("href", withPid(h, readActivePid())); a.dataset.pidLink = ""; a.dataset.href0 = h; } // other pages carry the selected patient
      }
      if (g.id === activeId) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
  }
  relabel();
  return { nav, relabel, update };
}

/** Páginas fora do menu em abas (ex.: entre-sessoes.html): mostra a mesma barra, com `activeId` marcada. */
export function mountStaticTabbar({ groups, activeId, hrefOf, translate, ariaKey, ariaFallback, loggedIn = true }) {
  const bar = buildTabbar({ groups, translate, ariaKey, ariaFallback });
  const hrefs = {};
  for (const g of groups) hrefs[g.id] = hrefOf(g);
  bar.update({ activeId, hrefs });
  document.body.append(bar.nav);
  document.documentElement.dataset.secNav = "tabs";
  document.documentElement.dataset.tabbar = loggedIn ? "on" : "off";
  return bar;
}

// ---------- DOM ----------

let instance = null;

export function initSectionNav(options) {
  const {
    nav,
    isLoggedIn = () => false,
    signinId,
    workId,
    requireLogin = false,
    root = document,
    hideWhenLoggedIn = [], // ids de itens do menu que somem depois de entrar (ex.: "Entrar")
    groups = null, // abas da barra fixa do celular (ver nav_groups.mjs); sem isto não há barra
    translate = fallbackTranslate,
    ariaKey,
    ariaFallback,
  } = options;
  const navEl = typeof nav === "string" ? root.querySelector(nav) : nav;
  const compat = isCompatMode(window.location.search);
  document.documentElement.dataset.secNav = compat ? "all" : "tabs";

  const links = navEl ? [...navEl.querySelectorAll('a[href^="#"]')].filter((a) => root.getElementById(a.getAttribute("href").slice(1))) : [];
  const linkById = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const ids = [...linkById.keys()];
  const sections = new Map(); // id do menu -> elementos que aparecem/somem juntos
  const ownerById = {};
  for (const id of ids) {
    const el = root.getElementById(id);
    sections.set(id, [el]);
    ownerById[id] = id;
  }
  for (const el of root.querySelectorAll("[data-sec-group]")) {
    const owner = el.dataset.secGroup;
    if (!sections.has(owner)) continue;
    sections.get(owner).push(el);
    if (el.id) ownerById[el.id] = owner;
  }
  let current = null;
  const lastVisited = {};

  function syncAuthLinks() {
    const on = !!isLoggedIn();
    for (const id of hideWhenLoggedIn) { const a = linkById.get(id); if (a) a.hidden = on; }
  }
  const available = () => { syncAuthLinks(); return ids.filter((id) => !linkById.get(id).hidden); };

  // --- barra de abas, seletor segmentado e "Próximo" (só aparecem no celular, por CSS) ---
  const useBar = !!groups && !compat;
  const bar = useBar ? buildTabbar({ groups, translate, ariaKey, ariaFallback }) : null;
  let seg = null;
  if (bar) {
    document.body.append(bar.nav);
    navEl?.classList.add("ds-nav-replaced");
  }
  const sectionTitle = (s) => tr(translate, s.labelKey, s.label);

  function buildNext() {
    for (const g of groups ?? []) {
      for (const sc of g.sections) {
        const el = sections.get(sc.id)?.[0];
        if (!el) continue;
        el.querySelector(":scope > .ds-next")?.remove();
        const nx = nextInGroup(g, sc.id);
        if (!nx) continue;
        const p = document.createElement("p");
        p.className = "ds-next";
        const a = document.createElement("a");
        a.className = "target";
        a.setAttribute("href", `#${nx.id}`);
        a.textContent = tr(translate, "tab.next", "Próximo: {name} →", { name: sectionTitle(nx) });
        p.append(a);
        el.append(p);
      }
    }
  }

  function renderSeg(id) {
    seg?.remove();
    seg = null;
    const g = groups && groupOfSection(groups, id);
    if (!g || g.sections.length < 2) return;
    seg = document.createElement("div");
    seg.className = "ds-seg";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", tr(translate, "tab.seg.aria", "Seções de {name}", { name: tr(translate, g.segKey ?? g.labelKey, g.segLabel ?? g.label) }));
    for (const sc of g.sections) {
      const a = document.createElement("a");
      a.className = "ds-seg-item target";
      a.setAttribute("href", `#${sc.id}`);
      a.textContent = sectionTitle(sc);
      if (sc.id === id) a.setAttribute("aria-current", "page");
      seg.append(a);
    }
    sections.get(id)[0].before(seg);
  }

  function updateBar() {
    if (!bar) return;
    const avail = available();
    const active = current && groupOfSection(groups, current);
    const hrefs = {}, visible = {};
    for (const g of groups) {
      if (g.href) { hrefs[g.id] = g.href; continue; }
      const target = tabTarget(g, lastVisited[g.id], avail);
      visible[g.id] = target !== null;
      if (target) hrefs[g.id] = `#${target}`;
    }
    bar.update({ activeId: active?.id ?? null, hrefs, visible });
    document.documentElement.dataset.tabbar = isLoggedIn() ? "on" : "off";
    renderSeg(current);
  }
  buildNext();
  if (bar) {
    document.addEventListener("elo:lang", () => { bar.relabel(); buildNext(); updateBar(); });
  }

  function paint(id) {
    for (const [sid, els] of sections) for (const el of els) el.hidden = sid !== id;
    for (const [sid, a] of linkById) {
      if (sid === id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    current = id;
    const g = groups && groupOfSection(groups, id);
    if (g) lastVisited[g.id] = id;
    updateBar();
  }

  function headingOf(id) {
    return sections.get(id)?.[0]?.querySelector("h2") ?? null;
  }

  // Barra de abas rolável (celular): garante que o item ativo fique inteiro na área visível da barra.
  function keepInView(a) {
    const bar = a?.parentElement;
    if (!bar || bar.scrollWidth <= bar.clientWidth) return;
    const ar = a.getBoundingClientRect(), br = bar.getBoundingClientRect();
    if (ar.left >= br.left && ar.right <= br.right) return;
    // O ajuste "nearest" pode ser desfeito pelo scroll-snap da barra (alinha no início do item): alinha o item no início da barra.
    bar.scrollLeft += ar.left - br.left;
  }

  function present(id, { focus, scroll }) {
    if (scroll) {
      linkById.get(id)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      window.scrollTo(0, 0);
      keepInView(linkById.get(id));
    }
    if (focus) {
      const h = headingOf(id);
      if (h) {
        if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
        h.focus({ preventScroll: true });
      }
    }
  }

  function setHash(id, mode) {
    const want = `#${id}`;
    if (mode === "none" || window.location.hash === want) return;
    if (mode === "replace") window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${want}`);
    else window.location.hash = want;
  }

  /** Mostra só a seção `id`. Devolve false se ela não existe ou não está disponível no menu. */
  function showSection(id, { focus = true, scroll = true, hash = "push" } = {}) {
    if (compat) { setHash(id, "replace"); return sections.has(id); }
    if (!sections.has(id) || !available().includes(id)) return false;
    const changed = current !== id;
    paint(id);
    setHash(id, hash);
    if (changed || focus) present(id, { focus, scroll });
    return true;
  }

  /** Mostra a seção que contém `el` (se houver) e então dá o foco nele. */
  function revealAndFocus(el, focusOptions) {
    if (!el) return false;
    const owner = sectionOf(el, ownerById);
    if (owner && owner !== current) showSection(owner, { focus: false, scroll: false, hash: "replace" });
    el.focus?.(focusOptions);
    return true;
  }

  function resolve(hash) {
    return resolveSection({ hash, ids, available: available(), loggedIn: !!isLoggedIn(), signinId, workId, current, requireLogin });
  }

  /** Reaplica a regra (ex.: depois que a lógica do app mostrou/escondeu itens do menu). */
  function refresh({ focus = false } = {}) {
    if (compat) return;
    const id = resolve(window.location.hash);
    if (id) showSection(id, { focus, scroll: false, hash: "none" });
  }

  if (!compat) {
    const initial = resolve(window.location.hash);
    if (initial) { paint(initial); present(initial, { focus: false, scroll: false }); }
    window.addEventListener("hashchange", () => {
      const id = resolve(window.location.hash);
      if (id && id !== current) {
        paint(id);
        present(id, { focus: true, scroll: true });
      }
    });
  }

  instance = { showSection, revealAndFocus, refresh, current: () => current, compat };
  return instance;
}

// Atalhos para os apps: funcionam mesmo antes do init (caem em foco/rolagem normais).
export function showSection(id, opts) {
  return instance ? instance.showSection(id, opts) : false;
}
export function revealAndFocus(el, opts) {
  if (instance) return instance.revealAndFocus(el, opts);
  el?.focus?.(opts);
  return !!el;
}
export function currentSection() {
  return instance ? instance.current() : null;
}
export function refreshSections(opts) {
  instance?.refresh(opts);
}
