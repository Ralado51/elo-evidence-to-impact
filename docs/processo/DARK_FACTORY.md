# Dark Factory do Elo: execução, evidências e fronteiras

Este documento descreve a fábrica que construiu a fundação do backend (R00, S0 e S1, 24 e 25/11/2026), com base nas **fontes primárias** do repositório de controle da fábrica (`factory/`, Git local próprio, 251 commits) e dos logs de sala exportados. Não é o ensaio BAND (seção 8), nem o Factory Lab, nem o Next. Legenda de evidência: **[P]** fonte primária lida e conferida; **[M]** várias fontes concordantes; **[R]** registrada em relatório, não reproduzida; **[I]** inferência; **[N]** não verificada.

## 1. Resumo verificado

| Item | Valor | Evid. | Fonte |
|---|---|---|---|
| Tarefas aceitas | 20: 2 preparatórias (R00-00, R00) e 18 de produto (6 em S0, 12 em S1) | [P] | `STATE.md` (20 linhas ACCEPTED); 20 arquivos `ACCEPTANCE.md` |
| Commits de produto não merge | 27, todos com `Factory-Seat: implementer` e `Task: <id>` | [P] | Git do produto, `29180ad..6b3a90f` |
| Merges por tarefa | 18 (`Merge task/<id>`), sem squash | [P] | Git do produto; `S1_REPORT.md` |
| BLOCKs | 7 no total: R00 (1), S0-02, S0-04, S0-05, S1a-01, S1b-03, S1-03. Seis em tarefas de produto; nenhuma chegou ao 3º | [P] | coluna `block_rounds` de `STATE.md` |
| INCONCLUSIVE | 1: S1-04, VERDICT-1, só no escopo da linha 11; resolvido no VERDICT-2 | [P] | `STATE.md` |
| Decisões numeradas do PO | 31 (PO-F1 a PO-F31) | [P] | `PO_DECISIONS.md` |
| Escalações | 3: E-1 (licença MediaPipe), E-2 (contrato de fatos), E-3 (contrato de evolução) | [P] | `escalations/` |
| Incidente de processo | I-1 (25/11, execução parou após aceite do S1-01; retomada às 18:50) | [P] | `incidents/I-1.md` |
| Interrupções por cota | 3 em S1 (Verifier 08:56 a 11:08; Implementer das 15:33 às 16:13; Verifier no S1-04, sem hora registrada) | [R] | `S1_REPORT.md` §4; `PO_DECISIONS.md` PO-F24 |
| Regressão final | 432 passed e 1 skip conhecido (sem LLM), 3 rodadas; 59 testes web; 11 do contador; pacote `PKG`: 37 Python e 18 JS, manifesto 96 OK | [P] | `tasks/S1-FINAL/REGRESSION.md`; `S1_REPORT.md` §3 |
| Baseline do controle | `cf7b638` é o último commit do repositório de controle (25/11 23:12, "S1 complete"); a planilha o cita como baseline da fábrica, com 20 arquivos de aceite (conferidos: 20) | [P] | Git de controle |
| Revisão final | `6b3a90fa9c262580243e896faeb8a3b3dac1665f`, 25/11/2026 23:04:02 (-03) | [M] | `STATE.md`, merge no Git do produto |
| Tempo | Cerca de 15 h de relógio, do congelamento do S1a-01 (07:56) ao aceite do S1-05 (23:04). Inclui esperas, cotas e parada I-1 | [R]+[P] | `S1_REPORT.md`; commits de controle |

Os 432 testes incluem 395 da API e 37 de contrato; **não somar** os 37 novamente. Os 18 testes JS do pacote são contagem distinta dos 59 do web. Testes adversariais e de mutação do Verifier (por exemplo, 300 sequências semeadas no S1b-03; 384 sequências, 32 células HTTP e 24 corridas no S1-01) são sondas próprias, não incluídas nos 432 e não repetidas aqui.

Tempo decorrido não é tempo de execução do agente nem de intervenção humana: o relatório não os separa, e tarefas S1-02 e S1a-02/03 se sobrepõem em parte. Não somar durações por tarefa.

## 2. Papéis e modelos: planejado, configurado e observado

| Papel | Harness e modelo nos mandatos | Fonte |
|---|---|---|
| Architect | Claude Code, `claude-opus-5-5`, esforço baixo (PO-F26) | `mandates/architect.md`; `S1_REPORT.md` |
| Implementer | Antigravity, `gemini-4-neon-high`, esforço alto | `mandates/implementer.md` |
| Verifier (de registro) | Codex, `gpt-6.1-sol`, esforço médio | `mandates/verifier.md` |
| Verifier-b | Antigravity, `claude-opus-5-5-low`; criado 25/11 07:19; **sem veredito** (declarado fora de serviço em PO-F24) | `mandates/verifier-b.md` |
| PO | Decisões PO-F1 a PO-F31; 6 commits de controle com trailer `po` | `PO_DECISIONS.md` |

Os papéis foram uma decisão do PO (PO-F5, 24/11), com critério de reversão. O que os logs provam: o **transporte** foi a sala do BAND (aplicativo `jam`). Os logs `elo-*` (sala `796ac40e…`, de 24/11 22:02 e 25/11) mostram os seats `elo-architect`, `elo-implementer`, `elo-verifier`, `elo-verifier-b` (5 mensagens recebidas, 25/11 10:16 a 12:55) e `elo-architect-agy` (standby, iniciado 25/11 18:24, 2 mensagens). Os logs **não registram o modelo** de cada seat. Portanto, a atribuição de modelo é **[R]**: vem dos mandatos e dos commits de controle, não dos logs; identidade Git do PO também não identifica modelo. Os logs `factory-*` (17/11) são do ensaio BAND, outra execução. Todos os logs continuam até 11/12/2026 (reconexões das salas), então a data final do arquivo não marca o fim da run.

## 3. Fluxo operacional

```mermaid
flowchart LR
  PO[PO: decisões PO-F] --> A[Architect: congela TASK, ACCEPTANCE, CONTEXT]
  A -->|hash do ACCEPTANCE em STATE| I[Implementer: worktree task/id]
  I -->|SHA candidato| V[Verifier: clone limpo no SHA exato]
  V -->|PASS| A2[Architect: ACCEPTED + merge no-ff em development/elo-v2]
  V -->|BLOCK| I
  V -->|INCONCLUSIVE| V
  A -->|3 BLOCKs, licença, contrato, dado real, main/push/deploy| PO
```

- Controle separado do produto: `factory/` é um repositório Git local sem remoto; o produto fica em `workspace/elo-evidence-to-impact`, com `wt/impl` (Implementer) e `verify/<tarefa>-<sha8>` (clones descartáveis do Verifier) [P: `WORKSPACE_STRATEGY.md`].
- Congelamento: `TASK`, `ACCEPTANCE` e `CONTEXT` congelados e registrados por hash antes da implementação (`acceptance_sha256` em `STATE.md`). Houve exceção registrada: linha 4 do ACCEPTANCE do R00-00 corrigida após o congelamento, em sentido mais restritivo, erro do Architect (D-R00-00-3) [P].
- PASS vale só para o SHA verificado; novo commit invalida o PASS; no máximo 3 BLOCKs por tarefa; só o Architect marca ACCEPTED [P: `FACTORY_WORKFLOW.md`].
- Paradas obrigatórias (PO-F16): bloqueio por aprovação, terceiro BLOCK, mudança em contrato, schema, fixture ou manifesto CL06.3, licença ou origem, afirmação clínica ou dado real ou pediátrico, `main`, push, deploy, segredos [P].
- Integração: merge no-ff sem squash em `development/elo-v2` após PASS no SHA exato; `main` (`29180ad`) intocada; push desabilitado [P: `S1_REPORT.md` §1].

## 4. Classificação de autonomia

**Autonomia operacional supervisionada.** O PO decidiu 31 pontos, resolveu 3 escalações, destravou cotas, detectou a parada I-1 e liberou cada fatia; a fábrica executou, verificou e integrou dentro dos limites autorizados. Não é execução totalmente autônoma. Não houve aprovação de push nem deploy.

## 5. Correções após BLOCK e falhas do processo

| Tarefa | BLOCK (classe de falha) |
|---|---|
| R00 | F1 a F3 (fase 1), PASS nas fases 1 e 2 (VERDICT-2 e 3) |
| S0-02 | Participante desconhecido: 403 em vez de 404 |
| S0-04 | Verificações por item sem proteção a entrada ausente (escopo) |
| S0-05 | `a11y.announce` aceitava região arbitrária |
| S1a-01 | `InterfaceError` do SQLite sob concorrência |
| S1b-03 | Período contraditório aceito em revisões e resumos |
| S1-03 | Séries desatualizadas publicáveis |

Falhas do próprio processo: I-1 (turno do Architect terminou sem despachar o S1-03; correção: congelar e despachar no mesmo turno do aceite); a terceira pausa de cota não foi registrada em `STATE` na hora; identidade Git do PO com dois nomes ("Airton Ralado" e "Airton Justino"), sem reescrita; leituras finais de cota de R00-00 e R00 ficaram pendentes (`QUOTA.md`).

## 6. Rastreabilidade Git e incorporação ao produto

Matriz dos 27 commits em [evidencias/darkfactory-rastreabilidade-git.csv](evidencias/darkfactory-rastreabilidade-git.csv): SHA original completo, data, trailers e merge da tarefa [P]; SHA incorporado em forma curta, como informado pela auditoria externa (os SHAs completos incorporados não estão disponíveis e não foram inventados).

**Auditoria externa [R].** Os comandos abaixo foram executados pelo PO em ambiente local e suas saídas foram analisadas pelo ChatGPT. **Não houve reprodução independente pelo Claude**; os resultados são registrados como relatados:

| Verificação | Resultado relatado |
|---|---|
| `git cherry` contra `v1.0.1-mvp` | 74 patches equivalentes, 0 sem equivalência |
| `git cherry` contra `v1.1.0-next` | 74 equivalentes, 0 sem equivalência |
| `git cherry` contra `origin/main` | 0 equivalentes, 27 sem equivalência |
| Composição dos 74 | 47 anteriores à fábrica e 27 não merge de S0 e S1 |
| `git range-diff` | 27 de 27 commits da fábrica com correspondência individual (matriz no CSV) |
| Ancestralidade | `v1.0.1-mvp` é ancestral de `v1.1.0-next` |
| Referências | baseline `29180ad`; fábrica `6b3a90f`; último equivalente `c2601f7`; MVP v1.0.0 `068820f`; v1.0.1 `2e859d1`; Next `3b03c87`; `origin/main` local `0247409` |

Verificado pelo Claude de forma independente [P]: nos bundles `elo-v2`, `mvp-final` e `mvp-rc03-contador`, os 27 commits e os 18 merges existem com os SHAs originais. Os bundles das releases não foram analisados pelo Claude.

Fronteiras: a equivalência de patches mostra a incorporação histórica das alterações; não prova identidade integral dos arquivos atuais, preservação de todos os comportamentos nem equivalência funcional. O mecanismo pelo qual os SHAs mudaram não está demonstrado. A referência `origin/main` não é a release submetida ao Hack Brasil; o SHA submetido continua **[N]**.

## 7. O que a fábrica não é

- **Aceite técnico não é homologação funcional nem validação clínica.** PASS vale para o SHA e os critérios da tarefa. No backlog de 145 histórias e 599 critérios, o resultado oficial é "Não executado" para todos.
- Testes sintéticos não substituem validação clínica; nenhum dado real foi usado.
- 20 casos de conformidade do pacote permaneceram pendentes (`NOT_IMPLEMENTED`), conforme `REGRESSION.md`.
- O produto posterior (ARQ, S2 a S4, câmera, RC03) e o Next foram desenvolvidos **depois**, fora da fábrica; a autoria operacional dos 68 a 71 commits que seguem `6b3a90f` nos bundles MVP não foi investigada [N].

## 8. Frentes que não se confundem

| Frente | Natureza | Não atribuir |
|---|---|---|
| Evidence to Impact | Pesquisa, benchmarks, arquitetura e verificadores anteriores à fábrica | Mérito da fábrica |
| Experimento BAND (17/11, `dossier-oficial-ensaio`) | Outro repositório; 4 estágios aceitos, 3 h 17 min 44 s e 1 mensagem humana, segundo o relatório [R]; limitações: 5 comandos em segundo plano pelo verificador, serviço de pesquisa em mock | Métricas ao Elo |
| Factory Lab (F01/F02, 24/11) | Estudo de arquitetura de fábrica futura (GO WITH CONDITIONS para PoC "C-lite") | Entregas de produto |
| Dark Factory do Elo (R00, S0, S1) | Esta documentação | — |
| MVP posterior e Next | Claude Code com planejamento e revisão pelo ChatGPT, conforme relato; trailers não conferidos | Autoria exclusiva a uma ferramenta |
| Agentes do produto | 9 agentes e Safety Engine; só Companion e Clinical Insight usam LLM no código | Confundir com os seats da fábrica |

A fábrica do Elo usou a sala do BAND como transporte, mas foi uma operação distinta do ensaio de 17/11, com outro repositório, outra sala e outros mandatos.

## 9. Lacunas

Modelo efetivo de cada seat (só mandatos); tempo de espera e de intervenção humana separados; leituras finais de cota; conteúdo integral de cada `VERDICT` (lidos STATE, REGRESSION, S1_REPORT, mandatos, incidente, escalações, `PO_DECISIONS`); SHAs completos incorporados (só curtos disponíveis); reprodução independente do range-diff pelo Claude; autoria do pós-fábrica; SHA submetido ao Hack Brasil. Logs brutos não são incluídos neste patch por conterem identificadores de sessão e diálogos.
