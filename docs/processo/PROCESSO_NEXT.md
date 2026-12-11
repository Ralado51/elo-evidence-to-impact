# Elo Next: evolução do produto e processo de desenvolvimento

## 1. Propósito e autoria

O Next evolui a experiência de acompanhamento, sobretudo a execução da rotina pela paciente e a leitura do que ocorreu entre sessões pela terapeuta. IA e agentes são meios de organização, síntese e apoio à revisão; não substituem a decisão profissional.

Conforme histórico de trabalho discutido com o responsável pelo produto, o Next foi desenvolvido com apoio direto do Claude Code, com planejamento, refinamento de UX e revisão assistidos pelo ChatGPT. O patch documental original identifica Claude como coautor de seu commit, mas isso não comprova autoria exclusiva de toda a evolução. Atribuir mudanças a ferramentas, pessoas e revisões somente quando houver logs, commits e evidências correlacionáveis. Não apresentar esse processo como uma nova execução da Dark Factory.

## 2. Baselines e mudanças identificáveis

O responsável compartilhou o resultado local da verificação e importação de `elo-next-final.bundle` e a saída do histórico:

| Ref ou hash informado | Conteúdo resumido do commit / limite |
|---|---|
| `2e859d12d4d605cc0886157135549437e4908232` | Base requerida pelo bundle, commit de 27/11 (licenciamento do modelo MediaPipe e proveniência da release). |
| `5bd9491` | 10/12: visão agentic, agentes e enxame, Minha rotina, contador, dashboards, navegação em abas e QA. |
| `266ba7b` | 10/12: correções de UX, origem da contagem, contexto de paciente/login compartilhados, datas, home com duas portas e ponto de atenção. |
| `3b03c874b4e7cf19dc952530057bc3aceba00f48` | 10/12: ponta de `next/visao-agentic` importada, release e documentação. O log mostra 181 commits na ancestralidade dessa ref; não são 181 commits novos do Next. |
| `v1.1.0-next` | Tag mostrada pelo log no commit `3b03c87`. |
| `5ed24ab` | Commit aplicado localmente em `teste-patch`: cartão Agentes e link de navegação. Patch original: `3459c97d2e7a880edb23aa697be670a6cb4aaa3d`. |
| `046f57d` | Commit aplicado localmente em `teste-patch`: Entre sessões com abas, uma seção por vez e navegação móvel. Patch original: `27a68198adf4a9501adc223f0be856fee883a0c6`. |

Fonte: saída de terminal compartilhada pelo responsável; conteúdo dos dois patches de UX inspecionado. A saída registra aplicação sem conflito dos dois commits em `teste-patch`; isso demonstra integração local do patch naquele ensaio, não execução funcional, autorização do evento, publicação remota ou deploy. Os hashes após `git am` não são os hashes do patch original. O histórico da submissão e a correspondência de cada deploy ainda exigem prova por ref/hash.

## 3. Fluxo de produto a conferir

Escopo informado das telas (links públicos de demonstração, sem nova navegação nesta revisão documental):

| Jornada | Rotas e comportamento esperado |
|---|---|
| Entrada | `/`: duas portas (paciente e terapeuta); `/v3/index.html`: índice de telas. |
| Prática da paciente | `/v3/rotina.html`: ponto principal; `/v3/participant.html`: modo completo; `/s2/contador.html?return=rotina`: Organizar a mesa e retorno de resultado. `/v3/contador.html`: redirecionamento informado. |
| Continuidade | `/v3/relogio.html` e `/v3/acompanhamento.html`: registros e acompanhamento; origem, modalidade e limitações visíveis. |
| Terapeuta | `/v3/therapist.html`: paciente, plano, revisão e histórico; `/v3/entre-sessoes.html`: pacientes, painel, preparo, semana, agentes e conferência; `/v3/painel.html`: painel. |
| Demonstração / impressão | `participant.html?demo=1`: bloco de simulação; `?secoes=todas`: todas as seções em therapist, participant e painel, conforme escopo informado. Confirmar suporte adicional e regressão no Entre sessões. |
| Versão | `/v3/build-info.json`: conferir versão implantada contra o SHA de referência antes de emitir laudo de UX. |

O segundo patch de UX inclui alterações em `web/v3/entre-sessoes.css`, `entre-sessoes.html`, `entre-sessoes.mjs` e `nav_groups.mjs`. As seções incluem `sec-pacientes`, `sec-hoje`, `sec-sessao`, `sec-semana`, `sec-agentes` e `sec-conferencia`. O patch importa as funções de navegação compartilhadas de `section_nav.mjs`. Isso é observação estática, não validação de acessibilidade, estado de autenticação ou interação no navegador.

## 4. Agentes do produto: fronteira de segurança

A documentação anterior descreve um orquestrador, nove agentes, Evidence & Safety Engine e telas v3 (ver [ENXAME.md](../ENXAME.md) e [NEXT.md](../NEXT.md)). O número, catálogo de agentes, gatilhos, mecanismo de execução e modo de coordenação devem ser conferidos no código e em evidências da revisão escolhida. No código (`api/src/elo/agentic/`), apenas Companion e Clinical Insight chamam modelo de linguagem, e só quando configurado; os demais sete são determinísticos, e sem o modelo o sistema usa regras. Não se presume que todo agente utilize LLM, que o processamento seja paralelo, ou que exista um enxame plenamente autônomo.

Direção arquitetural a verificar: agentes podem observar, preparar ou sugerir; o núcleo de verificação deve controlar o uso de evidências e a terapeuta autorizada deve controlar aprovação e publicação. Alterações de prescrição, decisões clínicas e publicação não devem ocorrer de forma autônoma. Referências normativas no backlog: US-074, US-078, US-079, US-082, US-106 e US-108. A camada de IA não substitui a origem do registro, a revisão humana nem a autorização no servidor.

## 5. Validação específica do Next

As correções descritas pelos commits não são equivalentes a casos de teste executados. Revalidar a jornada completa, acesso entre telas, lateralidade, proveniência da contagem, isolamento entre pacientes, saída de agentes, idioma, acessibilidade, câmera e relógio. Usar dados sintéticos, versão identificada e [matriz de rastreabilidade](MATRIZ_DE_RASTREABILIDADE.md). Registrar separadamente versão submetida, versão candidata, teste local, publicação e deploy; não inferir permissão para alterar projeto congelado.
