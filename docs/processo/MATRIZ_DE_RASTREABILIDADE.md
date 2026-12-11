# Matriz inicial de rastreabilidade — Elo Next

Esta matriz seleciona critérios relevantes à demonstração e aos riscos do Next, **não é uma matriz de homologação dos 599 CA**. O catálogo completo permanece em [HISTORIAS_E_CRITERIOS.md](HISTORIAS_E_CRITERIOS.md). Os vínculos US/CA abaixo foram conferidos nessa cópia; associação de cada rota, teste e proposta é uma hipótese de refinamento. A situação R01 deve ser consultada por ID no catálogo (baseline histórico `ed50993`).

## 1. Jornadas, requisitos e evidência disponível

Em todas as linhas, o estado da execução sobre o Next é **não executado nesta revisão documental**, salvo o ensaio de integração Git local reportado. Isso não contradiz testes que terceiros tenham realizado em outras revisões; eles precisam ser anexados para novo resultado técnico.

| ID de teste proposto | Jornada / operação | CA de referência | Artefato ou evidência disponível | Proposta associada | Próxima prova |
|---|---|---|---|---|---|
| NX-T01 | Entrada por perfil; autorização em qualquer rota | US-002-CA04, US-004-CA04, US-005-CA02 | Rotas informadas; histórico de correção `266ba7b` | PROP-19, 22 | Login/logout, perfil errado, API direta, paciente não vinculado |
| NX-T02 | Cadastro, vínculo, objetivo e prescrição versionada | US-017-CA05, US-018-CA02, US-019-CA01, US-019-CA05 | CA históricos; duas reprovações em R01 (avaliação e objetivo) | PROP-16 | Registros válidos/inválidos; versão e autorização; repetir casos reprovados |
| NX-T03 | Minha rotina e participante: orientação e dose | US-028-CA01, US-029-CA01, US-060-CA01, US-060-CA02 | Rotas informadas, histórico Next | PROP-16, 18 | Caso sintético com prescrição válida, inválida e lado incompatível |
| NX-T04 | Organizar a mesa: contagem e retorno à rotina | US-031-CA04, US-047-CA02, US-068-CA02, US-072-CA01, US-080-CA01 | Histórico `5bd9491`, `266ba7b`, rota `/s2/contador.html?return=rotina` informada | PROP-02, 16, 17 | Testar origem, dose, ajuste, lado divergente e retorno repetido |
| NX-T05 | Modo manual, câmera e simulação | US-030-CA02, US-030-CA03, US-038-CA03, US-059-CA03 | Fluxos e parâmetros informados | PROP-18 | Consentimento, recusa, falha, demo e modo normal sem mistura |
| NX-T06 | Pausa, retomada, falha e reenvio | US-034-CA02, US-037-CA03, US-013-CA03 | Relatório histórico citado | PROP-02, 03, 04, 06 | Pausa, rede, idempotência, rejeição definitiva, expiração |
| NX-T07 | Entre sessões: painel, período e séries comparáveis | US-036-CA01, US-087-CA02, US-088-CA01, US-093-CA01, US-094-CA01 | Achados registrados no patch de docs, telas e histórico | PROP-12, 13, 14, 20 | Dados de dois pacientes e períodos; série sem dados/incompatível; rótulos |
| NX-T08 | Agentes: preparar sugestão e revisão humana | US-074-CA02, US-078-CA03, US-079-CA01, US-082-CA02, US-106-CA04 | Requisitos e descrição do Next; patch de navegação | PROP-20, 22 | Forçar falta de evidência, hash alterado, acesso indevido e publicação automática |
| NX-T09 | Consulta de evolução e origem das evidências | US-072-CA04, US-077-CA01, US-087-CA03, US-094-CA02 | Rotas e requisitos informados | PROP-17, 20 | Distinguir medidas/relatos, ausência/zero, revisão, fonte e versão |
| NX-T10 | Login e contexto compartilhado entre abas | US-003-CA03, US-004-CA04, US-005-CA04 | Commit `266ba7b` menciona correção; R01 tem lacuna em logout | PROP-01, 19 | Duas abas, troca de paciente, logout, token antigo e expiração |
| NX-T11 | Navegação, idioma, impressão e acessibilidade | US-113-CA01, US-113-CA02, US-114-CA02, US-113-CA04 | Patch HTML/CSS/JS inspecionado; aplicação Git local reportada | PROP-08 a 11, 15, 21 | Desktop/mobile, leitor de tela, teclado, inglês e links com parâmetros |
| NX-T12 | Relógio e acompanhamento | US-068-CA03, US-072-CA01 | Rota informada; sem evidência física nesta revisão | PROP-23 | Ensaios controlados com dispositivo e dados sintéticos/autorizados; origem e integridade |
| NX-T13 | Indisponibilidade da IA e operação manual | US-108-CA01, US-108-CA02, US-108-CA04, US-106-CA02 | Requisitos e descrição do Next | PROP-20, 22 | Provedor ausente, timeout, saída inválida e registro manual autorizado |

Referências de código informadas: `web/v3/entre-sessoes.html`, `web/v3/entre-sessoes.css`, `web/v3/entre-sessoes.mjs` e `web/v3/nav_groups.mjs` (diff anterior). Demais módulos e arquivos de teste devem ser identificados diretamente no clone; não inventar caminhos ou nomes de testes.

## 2. Registro por execução (template, não resultado)

| Campo | Preenchimento exigido |
|---|---|
| ID teste / CA | Ex.: NX-T04, IDs exatos dos CA exercitados |
| Revisão | SHA executado e build-info, base da fixture, navegador/dispositivo |
| Ação e resultado | Pré-condições, passos, esperado, obtido e status técnico |
| Prova | Log, relatório, arquivo de teste, evento ou sequência de tela saneados |
| Limites | Dados sintéticos, escopo, caminho não exercitado, bloqueios |
| Responsáveis | Executor, verificador, revisão alvo e decisão do PO separada |

Ao efetivamente testar, preencher uma ficha por execução, anexar artefatos e limitar aprovação aos CA exercitados. Relacionar cada reprovação a item de defeito e a seu reteste. Se o requisito mudar, registrar decisão do PO; manter a rodada R01 preservada. Consulte [LIMITACOES_E_VALIDACOES.md](LIMITACOES_E_VALIDACOES.md).
