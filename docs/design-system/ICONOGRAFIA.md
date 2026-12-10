# Iconografia do Elo (Lucide) — v0.2.1, 09/12/2026

Todos os ícones de interface vêm do **Lucide 1.89.0** (licença ISC), por um único componente e um único catálogo semântico. Objetivo: padronizar e simplificar, sem redesenhar telas nem criar funções novas.

## 1. Inventário antes da mudança

| Onde | O que havia | Problema |
|---|---|---|
| `web/v3/index.html` (base acessível) | 11 glifos Unicode em `<span class="elo-icon">` (⚙ ⓘ ✎ ▶ ■ ↓ ℹ ✓ ⚠ ✕) | desenho varia por fonte e sistema; ✓ usado tanto para "salvar" quanto para "concluído" |
| `ds/ds-components.css` | `content: "✓" / "✕" / "⏳"` em seleção (`.choice-btn`), banners e selos | ⏳ é emoji (colorido, fora da paleta); glifos com peso e alinhamento diferentes |
| `ds/ds-components.css` `.chip-good::before` | ✓ em "relatou menos ajuda" e em "sem ajuda" | sinal de aprovação sobre um relato: sugere melhora clínica |
| `ds/ds-shell.css` | 🔊 no botão de áudio da instrução | emoji |
| `agentic.css` | ✓ no chip marcado do check-in | glifo |
| `ds/ds-mobile.mjs` | SVG desenhado à mão (chevron do acordeão) | fora de qualquer biblioteca |
| `painel_app.mjs` | "↓ / ↑ / =" no texto das transições de ajuda | seta como texto, lida pelo leitor de tela |
| `i18n_pt/en` | "✔ Aceita…" / "✖ Bloqueada…" no verificador | glifo dentro da tradução |
| `relogio`, `acompanhamento`, `entre-sessoes` | "← Voltar" como texto | glifo |
| `s2/contador` | cadeado desenhado em CSS; "+" / "–" no resumo de privacidade | formas e glifos próprios |
| `landing/index.html` | pausar/reproduzir em SVG próprio | fora da biblioteca |

Mantidos de propósito: setas tipográficas dentro de frases traduzidas ("de A → B"), o símbolo dos dois elos (marca, não ícone) e os números das etapas.

## 2. Arquitetura

A interface é JavaScript nativo, sem React e sem bundler. Por isso não se usa `lucide-react` nem se carrega a biblioteca no navegador:

- `tools/icons/package.json` fixa `lucide` em **1.89.0** (versão exata, com `package-lock.json`).
- `tools/icons/build.mjs` lê o catálogo, confere que cada ícone existe nessa versão e gera:
  - `web/v3/ds/icons.data.mjs`: só os 120 desenhos usados (23 KB), nunca a biblioteca inteira;
  - `web/v3/ds/ds-icons.css`: a classe `.ds-icon`, tamanhos, estados e máscaras CSS para pseudo-elementos.
- `npm run check` falha se os arquivos gerados estiverem desatualizados.

| Arquivo | Papel |
|---|---|
| `ds/icon-catalog.mjs` | **catálogo semântico** (chave → desenho Lucide + significado), fonte única |
| `ds/icons.mjs` | **EloIcon**: `iconSvg(chave, opções)`, `eloIcon(...)` (elemento), `hydrateIcons()` para `data-icon` no HTML |
| `ds/ds-tokens.css` | tokens `--ds-icon-size-xs…xl` (16/20/24/32/48), `--ds-icon-stroke` (2), `-strong` (2,5), `-thin` (1,75), cores de estado ligadas às cores semânticas existentes |
| `ds/ds-icons.css` | gerado; importado por `ds-components.css` e `agentic.css` |

Uso:

```html
<!-- HTML estático: decorativo, o texto ao lado é o nome -->
<a class="back" href="participant.html"><span class="elo-icon" aria-hidden="true" data-icon="action.back"></span>Voltar ao meu plano</a>
```

```js
import { iconSvg, eloIcon } from "./ds/icons.mjs";
iconSvg("agent.wearable", { size: "xs" });                 // decorativo
eloIcon("status.error", { label: "Erro", state: "error" }); // com nome acessível próprio
```

Para adicionar um ícone, crie uma linha no catálogo (chave, desenho do Lucide, significado) e rode `cd tools/icons && npm ci && npm run build`.

## 3. Catálogo semântico

O catálogo completo está em `ds/icon-catalog.mjs`, com 140 chaves e 120 desenhos. A prévia viva fica no styleguide, em **Iconografia**, com nome técnico, desenho do Lucide, significado, tamanhos e estados. Ele cobre:

- os pilares;
- a navegação;
- a terapia ocupacional;
- a evolução, sempre descritiva;
- os dispositivos;
- a comunicação com o paciente;
- a segurança;
- os agentes:
  - Wearable: Watch;
  - Movement: ScanLine;
  - Progress: ChartNoAxesCombined;
  - Clinical Insight: Brain;
  - Companion: HeartHandshake;
  - Safety: ShieldCheck;
  - Orquestrador: Workflow;
  - Decisão humana: UserRoundCheck;
- as evidências, as ações e os estados.

Também há três chaves para a direção da ajuda *relatada* (`report.less_help`, `report.more_help`, `report.same_help`).

## 4. Telas alteradas

| Tela | Mudança |
|---|---|
| Portais da terapeuta e do paciente | ícone de seleção, banners de sucesso e erro, selos aprovado/aguardando/rejeitado e áudio da instrução agora usam o Lucide em máscara CSS (sem JS); o chevron do acordeão no celular vem do catálogo |
| Painel | transições de ajuda com ícone de direção + texto; verificador com `CircleCheck` / `ShieldAlert` ao lado do texto; o ✓ do `.chip-good` saiu, porque relatar menos ajuda não é aprovação |
| Entre sessões | link de volta com `ArrowLeft`; ícone do agente/fonte em cada cartão; ícone do agente na trilha de execuções |
| Relógio e Acompanhamento | link de volta; ícones nos títulos das etapas, sempre com o texto |
| Contador | `EyeOff` no aviso "Sua imagem não sai daqui"; chevron no resumo de privacidade |
| Base acessível (`v3/index.html`) | os 11 glifos viram ícones do catálogo; "Salvar" passa a usar `Save` (antes ✓) |
| Landing | pausar/reproduzir do vídeo com os desenhos do Lucide |
| Styleguide | nova seção Iconografia; demo do acordeão com chevrons do catálogo |

Nada mudou em contratos, APIs, agentes ou regras clínicas. Não foram criados ícones para funções inexistentes, e as navegações sem ícone continuaram sem ícone, para não redesenhar.

## 5. Acessibilidade

- Decorativo por padrão: `aria-hidden="true"` e `focusable="false"`; com rótulo, vira `role="img"` + `aria-label` (escapado).
- Estado nunca só por cor: todo ícone de estado tem texto ao lado; cores = semânticas existentes (`--ds-ok-text`, `--ds-wait-text`, `--ds-bad-text`, `--ds-info-text`).
- Botão só com ícone exige `aria-label` (teste estático).
- Máscaras CSS respeitam `forced-colors` (alto contraste) e herdam a cor do texto; giro desativado com `prefers-reduced-motion`.
- `trend.up` / `trend.down` existem só no catálogo, com significado "contagem maior/menor, não indica melhora/piora", e um teste impede seu uso nas telas.

## 6. Testes

- `web/tests/icons.test.mjs` (8 testes):
  - versão fixada igual à gerada;
  - subconjunto = catálogo;
  - agentes e pilares pedidos;
  - EloIcon decorativo e rotulado;
  - máscaras e tokens;
  - nenhum glifo ou emoji solto nas telas;
  - todo `data-icon` do catálogo e acessível;
  - botão só com ícone com nome;
  - tendência fora das telas.
- Suíte web: 155 passam; a única falha é a pré-existente (Row 4/5/8/10/12, `getUserMedia` estático).
- Regressão visual (antes × depois, 1280 px e 390 px, 10 páginas): portais da terapeuta e do paciente e painel sem diferença além dos chevrons (≤ 0,02% dos pixels); mudanças concentradas nos cabeçalhos das páginas agênticas, na base acessível, no contador e no styleguide.
- Varredura no navegador: 0 ícones sem `aria-hidden` nem nome, nenhum controle visível novo sem nome acessível.
