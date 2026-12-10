// Celular (≤ 720 px) e, na área do participante (body[data-ds="guided"]), em qualquer largura: o banner de SUCESSO some sozinho depois de ~6 s. Banner de ERRO nunca some sozinho.
// Só esconde o elemento; quem decide o conteúdo e o anúncio (aria-live) continua sendo feedback.mjs.
const DELAY_MS = 6000;

if (typeof document !== "undefined" && typeof window.matchMedia === "function") {
  const start = () => {
    const banner = document.getElementById("success-banner");
    if (!banner) return;
    const mobile = window.matchMedia("(max-width: 720px)");
    let timer = null;
    const sync = () => {
      clearTimeout(timer);
      if (banner.hidden || !(mobile.matches || document.body.dataset.ds === "guided")) return;
      const seen = banner.textContent;
      timer = setTimeout(() => { if (!banner.hidden && banner.textContent === seen) banner.hidden = true; }, DELAY_MS);
    };
    new MutationObserver(sync).observe(banner, { attributes: true, attributeFilter: ["hidden"], childList: true, characterData: true, subtree: true });
    sync();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
}
