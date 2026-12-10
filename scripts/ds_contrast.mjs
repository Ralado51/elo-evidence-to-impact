// Design System contrast check (WCAG 2.2 AA): text >= 4.5:1 (large >= 3:1), UI components / focus >= 3:1. Pure, no deps.
const lum = (hex) => { const c = hex.replace("#", ""); const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const PAIRS = [
  // [name, fg, bg, min] — look of the public home: off-white page, white cards, sage accent, tint #E3EFE9, no dark bars
  ["text on page", "#1C242B", "#F8F9FA", 4.5], ["text on surface", "#1C242B", "#FFFFFF", 4.5], ["text on sand band", "#1C242B", "#EFECE6", 4.5],
  ["muted text on surface", "#4B5661", "#FFFFFF", 4.5], ["muted text on page", "#4B5661", "#F8F9FA", 4.5], ["muted text on sand", "#4B5661", "#EFECE6", 4.5],
  ["text on tint (status/session bar, banners)", "#1C242B", "#E3EFE9", 4.5], ["muted text on tint (session bar)", "#4B5661", "#E3EFE9", 4.5],
  ["dark sage text on tint (active nav, badges, pill)", "#2C5C4A", "#E3EFE9", 4.5], ["hover sage text on tint", "#326351", "#E3EFE9", 4.5],
  ["dark sage text on white (kpi, eyebrow)", "#2C5C4A", "#FFFFFF", 4.5],
  ["primary button text (white on sage)", "#FFFFFF", "#3F7A63", 4.5], ["primary hover (white on dark sage)", "#FFFFFF", "#326351", 4.5],
  ["language switch active (white on sage)", "#FFFFFF", "#3F7A63", 4.5],
  ["sage text on surface", "#3F7A63", "#FFFFFF", 4.5], ["sage text on page", "#3F7A63", "#F8F9FA", 4.5],
  ["step number dot (ink on light sage)", "#1C242B", "#9FD3BC", 4.5], ["selected chip (ink on tint)", "#1C242B", "#E3EFE9", 4.5],
  ["secondary button (ink on white)", "#1C242B", "#FFFFFF", 4.5], ["link on surface", "#1C242B", "#FFFFFF", 4.5],
  ["success text (badge)", "#2C5C4A", "#E3EFE9", 4.5], ["error text (coral)", "#9A3B22", "#FBEDE8", 4.5], ["attention text on sand", "#9A3B22", "#EFECE6", 4.5],
  ["stop button text on white", "#9A3B22", "#FFFFFF", 4.5], ["info text", "#1C242B", "#E3EFE9", 4.5],
  ["camera message text (light on dark video surface)", "#C9D1D8", "#1C242B", 4.5],
  ["disabled text (informational, exempt) on surface", "#6B6B66", "#FFFFFF", 3.0],
  // non-text (>= 3:1)
  ["input / secondary button border on surface", "#7C8893", "#FFFFFF", 3.0], ["input / secondary button border on page", "#7C8893", "#F8F9FA", 3.0],
  ["language switch border on surface", "#7C8893", "#FFFFFF", 3.0],
  ["primary button edge on page", "#3F7A63", "#F8F9FA", 3.0], ["selected chip border (sage on tint)", "#3F7A63", "#E3EFE9", 3.0],
  ["sage icon on tint", "#3F7A63", "#E3EFE9", 3.0], ["active nav indicator (sage on white)", "#3F7A63", "#FFFFFF", 3.0],
  ["focus ring sage on white", "#3F7A63", "#FFFFFF", 3.0], ["focus ring sage on page", "#3F7A63", "#F8F9FA", 3.0], ["focus ring sage on tint", "#3F7A63", "#E3EFE9", 3.0],
  ["focus ring sage on its white halo", "#3F7A63", "#FFFFFF", 3.0], ["focus ring light sage on camera surface", "#9FD3BC", "#1C242B", 3.0],
  ["success border (sage on tint)", "#3F7A63", "#E3EFE9", 3.0], ["error border (coral on light coral)", "#C4583A", "#FBEDE8", 3.0], ["error border on white", "#C4583A", "#FFFFFF", 3.0],
  ["attention border on sand", "#C4583A", "#EFECE6", 3.0],
  // painel da paciente (entre-sessoes): rótulo da faixa de pausa, "!" do alerta, texto sobre areia, marcador da linha
  ["muted text on pause band (light coral)", "#4B5661", "#FBEDE8", 4.5], ["alert mark text (ink on coral)", "#1C242B", "#E27D60", 4.5],
  ["alert chip text on light coral", "#9A3B22", "#FBEDE8", 4.5], ["neutral chip text on sand", "#1C242B", "#EFECE6", 4.5],
  ["pain line / wrist bars (dark sage on white)", "#2C5C4A", "#FFFFFF", 3.0], ["camera bars (sage on white)", "#3F7A63", "#FFFFFF", 3.0],
  ["reference line (muted on white)", "#4B5661", "#FFFFFF", 3.0], ["alert mark outline (dark coral on white)", "#9A3B22", "#FFFFFF", 3.0],
  // barra de abas do celular (ds-tabbar.css) e seletor segmentado
  ["tabbar inactive label/icon (muted on white)", "#4B5661", "#FFFFFF", 4.5], ["tabbar active label (dark sage on white)", "#2C5C4A", "#FFFFFF", 4.5],
  ["tabbar active icon (dark sage on tint pill)", "#2C5C4A", "#E3EFE9", 3.0],
  ["segmented control item (dark sage on tint)", "#2C5C4A", "#E3EFE9", 4.5], ["segmented control active (dark sage on white)", "#2C5C4A", "#FFFFFF", 4.5],
  ["segmented control active bar (sage on white)", "#3F7A63", "#FFFFFF", 3.0], ["tabbar focus ring (sage on white)", "#3F7A63", "#FFFFFF", 3.0],
  ["next-section link (dark sage on page)", "#2C5C4A", "#F8F9FA", 4.5],
];
if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0;
  for (const [n, f, b, min] of PAIRS) { const r = ratio(f, b); const ok = r >= min; if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${n}  ${f} on ${b}`); }
  console.log(bad ? `\n${bad} failing pair(s)` : "\nall pairs pass"); process.exit(bad ? 1 : 0);
}
