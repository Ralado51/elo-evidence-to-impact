# Elo Functional Intelligence

**Continuidade entre sessões de reabilitação, com a terapeuta no comando.**

**In short (English):** Elo Functional Intelligence keeps rehabilitation going between therapy sessions. The patient has a daily routine ("Minha rotina") and an experimental in-browser hand counter for the "Tidy the table" activity; the therapist sees what happened since the last session, and small agents prepare drafts and alerts that **only a human can approve**. Everything runs on **synthetic data**. It is a Hack Brasil 2026 research prototype (health track): not a medical device, not clinically validated, and it never diagnoses, prescribes or changes a dose automatically. The watch pairing and API are real; there is no watch app in this repository and the watch data shown in the demo is synthetic. The language model is optional (needs a key; without it a deterministic fallback runs, and the demo runs without any key). Brazilian Portuguese below.

Hack Brasil 2026 · Trilha Saúde e bem-estar · **Status: protótipo funcional, sem validação clínica**

- Versão da final: https://next.eloterapia.com.br (branch `main`, tag `v1.1.0-next`)
- Slides do pitch: [LINK_DOS_SLIDES]
- Manual do sistema (paciente, terapeuta e roteiro da demo): [`docs/manual/MANUAL.md`](docs/manual/MANUAL.md) · no site: https://next.eloterapia.com.br/v3/manual.html
- Processo, histórias de usuário e Dark Factory: [`docs/processo/`](docs/processo/README.md)
- Versão submetida: tag `v1.0.1-mvp` (stack em https://functional.eloterapia.com.br)
- Landing da versão anterior (Evidence-to-Impact): https://evidence.eloterapia.com.br

---

## O que é

O Elo Functional Intelligence é um produto para os dias **entre** as sessões de terapia ocupacional. A terapeuta monta o plano; a pessoa pratica em casa e conta como foi; a terapeuta chega à próxima sessão com tudo organizado, e decide.

Peças principais:

- **Minha rotina** (`/v3/rotina.html`): o dia da paciente do começo ao fim, com as atividades combinadas e um check-in simples.
- **Contador "Organizar a mesa"** (`/s2/contador.html`): conta, no navegador, o abrir e fechar da mão enquanto a pessoa pega e solta objetos. Contagem **experimental**, também funciona sem câmera (simulação).
- **Painel da terapeuta** (`/v3/painel.html`, `/v3/therapist.html`): cadastro do participante, avaliação, meta, plano, convite, revisão das evidências e resumo do caso com conferência das afirmações.
- **Entre sessões** (`/v3/entre-sessoes.html`): o que aconteceu desde a última sessão (registros, relógio, alertas) e a trilha dos agentes. Os agentes observam, organizam e preparam rascunhos; passam por um portão de segurança determinístico; **qualquer decisão clínica é da terapeuta**, com aprovação humana registrada.

## Como experimentar

Sem login:

- Minha rotina, demonstração: `/v3/rotina.html?demo=1` (nada é enviado nem guardado).
- Contador: `/s2/contador.html`.
- Índice de todas as telas: `/v3/index.html`.

Como terapeuta: abra `/v3/painel.html` ou `/v3/therapist.html`. Na versão publicada para a banca o formulário já vem preenchido com as **credenciais sintéticas da demo**. Em uma instância local (veja abaixo) use `terapeuta_demo` / `senha-sintetica-demo`, que existem só nessa instância.

## O que é real e o que é simulado

| Parte | Situação |
|---|---|
| Plano, convite, check-in, revisão humana, trilha de auditoria | Real, rodando sobre dados sintéticos. |
| Relógio | O **pareamento e a API são reais** (consentimento, código de pareamento, recebimento de lotes). **Não há app de relógio neste repositório.** Os dados de relógio da demo são **sintéticos**. |
| Agentes (qualidade, sentinela, progresso, insight, preparo, etc.) | Reais, com limites (profundidade, orçamento por hora, botão de desligar). Nenhum age em nível de decisão clínica. |
| Modelo de linguagem (LLM) | **Opcional**, só com chave (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`). Sem chave, há um fallback determinístico; **a demo roda sem chave**. Toda frase proposta pelo modelo passa pelo portão de segurança. |
| Câmera | Contagem **experimental** feita no navegador (MediaPipe local). Depende de câmera e navegador compatíveis. Na demonstração nenhuma imagem é enviada nem gravada. |
| Fotos e vídeo da landing | Imagens ilustrativas geradas por IA; pessoas fictícias. |

## Segurança e limites

- **Somente dados sintéticos** em desenvolvimento, demonstração e submissão. Nenhum dado real de paciente.
- Sem diagnóstico, prescrição de tratamento ou previsão clínica automáticos. Nenhuma alteração de dose é feita automaticamente.
- A aprovação de uma profissional é obrigatória antes de finalizar qualquer documentação.
- Protótipo de pesquisa: não é dispositivo médico, nem prontuário em produção, e não alegamos conformidade com norma regulatória ou de proteção de dados.
- Pseudonimização reduz risco, mas não é anonimização infalível.
- Nenhum item ou pontuação de instrumento proprietário é reproduzido.
- **Câmera:** a imagem é lida no próprio navegador; nesta demonstração nenhuma imagem é enviada nem gravada. Há consentimento e revogação. A contagem é experimental e não substitui a avaliação da terapeuta.
- **Relógio:** exige consentimento explícito e pode ser revogado. Os dados da demo são sintéticos. Dados de relógio descrevem movimento, não condição clínica.
- **Agentes:** só observam, organizam e preparam rascunhos (níveis N0 a N2). Decisão clínica (N3) nunca é de agente. Todo achado precisa de evidência e passa pelo Evidence & Safety Engine antes de aparecer.

## Como rodar localmente

Requisitos: Python 3.11+, Node.js 22+, Bash (Linux, macOS ou WSL), curl.

```bash
cd api && pip install -e ".[dev]" && cd ..
export PYTHON="$(command -v python3)"
bash scripts/demo_up.sh up      # API em :8000, gateway em :8080
# abra http://127.0.0.1:8080/  (landing)  e  http://127.0.0.1:8080/v3/index.html  (índice das telas)
bash scripts/demo_up.sh down
```

O script cria uma instância descartável com dados sintéticos em `$TMPDIR/elo-demo` (use `PORT_WEB` e `PORT_API` para trocar as portas). Para a pilha com Docker e Traefik veja `deploy/next/compose.next.yml` e `deploy/demo/README.md`.

## Testes

- API: `cd api && python -m pytest -q`
- Web: `node --test web/tests/*.test.mjs`
- Contraste do design system: `node scripts/ds_contrast.mjs`

Um teste de paridade com a fixture externa CL06.1 (`streams.json`) é ignorado quando o arquivo não existe no checkout (defina `ELO_CL06_1_STREAMS_PATH` para rodá-lo). Os testes de navegador (`web/tests/browser/`) exigem Playwright instalado à parte (`ELO_PLAYWRIGHT_DIR`).

## Mapa do repositório

| Pasta | Conteúdo |
|---|---|
| `web/v3/` | Telas atuais (rotina, paciente, terapeuta, painel, entre sessões, relógio, design system em `ds/`, fontes em `fonts/`). |
| `web/s2/` | Contador "Organizar a mesa" e o MediaPipe local (`vendor/`). |
| `web/` (raiz) | App legado do Evidence-to-Impact (JS puro). |
| `api/src/elo/v3/` | API v3, regras e ledger, baseados nos contratos CL06.3. |
| `api/src/elo/agentic/` | Camada agentic: orquestrador, agentes, enxame, Evidence & Safety Engine (`/api/agentic/v1`). |
| `contracts/` | Contratos CL06.3 e manifestos de integridade. |
| `landing/` | Página inicial (pt/en) e mídia ilustrativa. |
| `deploy/next/`, `deploy/demo/` | Stacks Docker/Traefik: `next` (versão da final) e `demo` (versão submetida). |
| `docs/` | Documentação. Comece por `docs/NEXT.md`. Histórias, critérios de aceite e processo em `docs/processo/`. |

## Origem do código

Escrito durante o Hack Brasil 2026, exceto os contratos CL06.3 e as referências listadas em [docs/ORIGIN_REGISTER.md](docs/ORIGIN_REGISTER.md). Material de terceiros (MediaPipe, Lucide, Inter, Plus Jakarta Sans) está no [NOTICE](NOTICE).

## Histórico

O **Evidence-to-Impact pediátrico** (documentação baseada em evidências para reabilitação infantil, benchmark sintético, Privacy Gate e verificador) vive no branch `main` deste repositório. Este branch evolui a partir da versão submetida (`v1.0.1-mvp`); para ver o que mudou, leia [docs/NEXT.md](docs/NEXT.md).

## Equipe

- Airton Justino de Oliveira Junior: produto e engenharia (PO)
- Raquel Cristina Delazari: terapeuta ocupacional, domínio clínico
- Tiago Jeronimo Alves: martech
- Eliseu Sobral Santos: arquiteto

- Airton Justino de Oliveira Junior: produto e engenharia
- Raquel Cristina Delazari: terapeuta ocupacional, domínio clínico

## Licença

Apache License 2.0. Veja [LICENSE](LICENSE) e [NOTICE](NOTICE).
