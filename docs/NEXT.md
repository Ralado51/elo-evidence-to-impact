# Next (versão da final) em relação à v1.0.1-mvp

Este documento resume o que mudou entre a **versão submetida** (tag `v1.0.1-mvp`) e a **versão da final** (branch `next/visao-agentic`, publicada em `next.eloterapia.com.br`). Dados sintéticos em tudo. Nada aqui é validação clínica.

## O que mudou, por área

**Paciente**
- Nova tela **Minha rotina** (`web/v3/rotina.html`), com modo de demonstração sem login (`?demo=1`), atividades vindas do plano, quantidades combinadas e check-in simples.
- Telas **Relógio** (pareamento e leitura do que o relógio registrou) e **Acompanhamento** (dor, cansaço, orientação simples).
- Linguagem da tela da paciente: "Plano" e "Combinado" no lugar de "Prescrição" e "dose prescrita" (a área da terapeuta mantém o vocabulário técnico).
- Origem da contagem visível (câmera, simulação, revisada), datas de hoje por padrão e login compartilhado entre telas.

**Terapeuta**
- Nova tela **Entre sessões**: o que aconteceu desde a última sessão, alertas, ponto de atenção e transparência técnica (trilha dos agentes).
- Painel, área da terapeuta e sessão da terapeuta reorganizados (navegação por seções, datas padrão, login pré-preenchido só quando o operador liga a variável da demo).

**Agentes (`api/src/elo/agentic/`, rotas `/api/agentic/v1`)**
- Camada aditiva: não altera os contratos CL06.3 nem `api/src/elo/v3/`.
- Orquestrador, 9 agentes no código (sensores de relógio e movimento, qualidade, Companion, sentinela, Progress, Insight com crítico, preparo), enxame com barramento de eventos, quadro de achados, manifesto e freios (ver `docs/ENXAME.md`).
- Evidence & Safety Engine determinístico: autonomia por tipo de ação (N0 a N2; decisão clínica N3 nunca é de agente), evidência obrigatória, frases proibidas, consentimento por finalidade.

**Contador "Organizar a mesa" (`web/s2/`)**
- Ajustes de interface e de modelo do contador; continua experimental.

**Design system e acessibilidade**
- Ícones Lucide (ISC), barra de abas e ajustes para celular, componentes em `web/v3/componentes.html`, `web/v3/index.html` virou índice de telas.
- Fontes Inter e Plus Jakarta Sans **auto-hospedadas** em `web/v3/fonts/` (OFL em `web/v3/fonts/OFL.txt`). Nenhuma página faz request a host externo.

**Landing (`landing/`)**
- Nova página em pt e en, com mídia ilustrativa gerada por IA (pessoas fictícias) e texto alinhado ao que existe de fato: câmera lida no navegador, contagem experimental, relógio opcional (integração em desenvolvimento).

**Implantação**
- `deploy/next/` (stack separada da versão submetida), `scripts/write_build_info.mjs` (carimbo de revisão em `build-info.json`, ignorado pelo git) e gateway com tipos MIME de fontes.

## Real e simulado

| Parte | Situação |
|---|---|
| Fluxo plano, convite, prática, check-in, revisão humana | Real, sobre dados sintéticos |
| Relógio | Pareamento e API reais; **sem app de relógio no repositório**; dados da demo sintéticos |
| LLM | Opcional, só com chave; fallback determinístico; a demo roda sem chave |
| Câmera | Contagem experimental no navegador; sem envio nem gravação de imagem na demonstração |
| Mídia da landing | Ilustrativa, gerada por IA; pessoas fictícias |

## Como comparar com a versão submetida

```bash
git diff v1.0.1-mvp..next/visao-agentic --stat
```

Os contratos (`contracts/`) e `api/src/elo/v3/` não mudam entre as duas versões.

## Limites conhecidos

- O teste `test_cl06_1_streams_fixtures_exact_parity` depende de um arquivo externo (fixture CL06.1 `streams.json`). Sem ele, o teste é **ignorado com motivo explícito**; a lógica do teste não foi alterada. Defina `ELO_CL06_1_STREAMS_PATH` para rodá-lo.
- Os testes de navegador (`web/tests/browser/`) exigem Playwright instalado à parte e não rodam no `node --test web/tests/*.test.mjs`.
- A contagem por câmera continua experimental e depende de câmera e navegador compatíveis. Não substitui a avaliação da terapeuta.
- Não há app de relógio: os dados de relógio mostrados na demonstração são sintéticos.
- A imagem Docker da landing legada (`landing/Dockerfile`, nginx, stack `evidence`) copia só `index.html`; a landing atual precisa do gateway (`deploy/demo/Dockerfile.gateway`), que serve `/media` e `/v3/fonts`.
- Créditos da equipe na landing e no README aguardam decisão do PO.
