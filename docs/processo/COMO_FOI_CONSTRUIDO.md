# Como o Elo Functional Intelligence foi construído

Registro de processo e proveniência, com corte documental em 11/12/2026. O objetivo é distinguir **como o software foi desenvolvido**, **o que o software demonstra** e **o que foi efetivamente validado**. Não constitui certificação clínica nem homologação de produto.

## 1. Da necessidade ao software

O Elo organiza o acompanhamento de atividades funcionais prescritas, registra informações sobre sua execução e permite a revisão profissional. A evolução funcional é o benefício que se pretende investigar; a demonstração com dados sintéticos não estabelece eficácia terapêutica.

| Camada | Entrega ou método registrado | Evidência e limite |
|---|---|---|
| Produto | 10 épicos, 145 histórias e 599 critérios de aceite | Exportação do backlog em 11/12, reproduzida em [HISTORIAS_E_CRITERIOS.md](HISTORIAS_E_CRITERIOS.md). Contagem conferida na cópia; planilha original não reconferida nesta revisão. |
| Fundação (S0, S1a, S1b, S1) | Desenvolvimento do backend em fatias por uma fábrica de agentes, com mandatos e vereditos | [DARK_FACTORY.md](DARK_FACTORY.md). Aceites, revisões e resultados registrados na documentação anterior; 20 tarefas aceitas, 27 commits e 18 merges conferidos no Git e no repositório de controle. |
| Arquitetura (ARQ-01 a ARQ-06) | Diagnóstico, decisões do PO, planos, implementação, rastreabilidade e revisão externa | [docs/arch/](../arch/); a documentação anterior cita o aceite do ARQ-03 na revisão `2cf4bab`, conforme [STATUS.md](../arch/STATUS.md). Não equivale a aceite clínico. |
| Next | Evolução assistida por IA da experiência do paciente e da terapeuta, instrumentação de agentes e telas v3 | [PROCESSO_NEXT.md](PROCESSO_NEXT.md), [NEXT.md](../NEXT.md) e [ENXAME.md](../ENXAME.md). Histórico fornecido pelo responsável e patch de interface; execução ponta a ponta não repetida nesta revisão documental. |

## 2. Três processos que não devem ser confundidos

- **Dark Factory do Elo:** método de engenharia usado na fundação, com tarefas delimitadas, separação de responsabilidades e verificação de entregas. Executada em 24 e 25/11/2026 com a sala do BAND como transporte e mandatos por papel; modelos configurados nos mandatos, não registrados nos logs (ver [DARK_FACTORY.md](DARK_FACTORY.md)).
- **BAND Dark Factory Buildathon:** ensaio separado da metodologia de desenvolvimento por agentes, em outro repositório. Suas métricas não medem a construção do Elo. Há registro do ensaio em [DARK_FACTORY.md](DARK_FACTORY.md).
- **Next:** evolução orientada pelo responsável pelo produto e assistida diretamente por Claude Code, conforme relato de trabalho, com apoio de planejamento e revisão pelo ChatGPT. A participação exclusiva de qualquer ferramenta em todo o código não foi demonstrada. A autoria, revisão e testes precisam ser rastreados por mudança. O enxame do **produto** não é a fábrica que desenvolveu o software.

## 3. Linha do tempo e grau de evidência

| Data | Marco | Fonte informada / grau de evidência |
|---|---|---|
| 24/11/2026 | Desenho e início da fábrica do Elo (R00-00 às 18:22 no controle) | `factory/` Git de controle, primeiro commit; PO-F1 a PO-F5. |
| 25/11/2026, 23:04 | Aceite final do S1, `development/elo-v2` = `6b3a90f` | `STATE.md`, merge S1-05 no Git do produto. |
| 09/11/2026 | Primeiro commit do repositório | Histórico Git citado no documento anterior; conferir no clone. |
| 13/11/2026 | Início da participação no BAND Buildathon | Registro do projeto citado anteriormente; conferir inscrição e relatório. |
| 17/11/2026 | Run BAND no repositório de ensaio | Relatório da run citado; conferir log exportado. |
| 26/11/2026 | Aceite ARQ-03 e congelamento A2 3.2.0 | [STATUS.md](../arch/STATUS.md), citado anteriormente; conferir versão e veredito. |
| 30/11/2026, 23:46 | Submissão ao Hack Brasil (revisão 4) | Planilha, aba *Baseline VPS Hack Brasil*, citada anteriormente; confrontar com recibo e SHA da submissão. |
| 10/12/2026 | Três commits da evolução Next até `3b03c87` | Log Git compartilhado pelo responsável, reproduzido em [PROCESSO_NEXT.md](PROCESSO_NEXT.md). |
| Até 11/12/2026 | Dois commits adicionais de UX preparados e testados em branch local isolada | Patch de interface e saída de `git am --3way` compartilhados; não constituem autorização de integração. |
| 11/12/2026 | Organização e revisão do registro de processo | Patch documental original `5c575c3` e presente proposta de revisão; não aplicada ao repositório durante esta revisão. |

## 4. O que se pode concluir

Há backlog estruturado, registros de desenvolvimento e verificação histórica, além de uma evolução demonstrável por artefatos de software. Na cópia oficial do backlog, **0 histórias homologadas e 0 critérios com aceite oficial do PO**; a rodada R01 registra 63 critérios aprovados tecnicamente no baseline histórico `ed50993`. Nenhum deles é promovido automaticamente a aprovado no Next.

O processo documentado não prova cobertura integral, autonomia integral de desenvolvimento, segurança para uso real, validação clínica, precisão de sensores ou melhora funcional. Consulte [LIMITACOES_E_VALIDACOES.md](LIMITACOES_E_VALIDACOES.md) e a [matriz de rastreabilidade](MATRIZ_DE_RASTREABILIDADE.md).

## 5. Como manter este registro

Atualizar por revisão exata, preservando baseline e fonte. A [matriz](MATRIZ_DE_RASTREABILIDADE.md) relaciona critérios históricos às jornadas prioritárias. O [playbook](PLAYBOOK_DESENVOLVIMENTO.md) define uma proposta para novas mudanças, e as [propostas de backlog](NOVAS_HISTORIAS_PROPOSTAS.md) permanecem fora do backlog oficial até ratificação do PO.
