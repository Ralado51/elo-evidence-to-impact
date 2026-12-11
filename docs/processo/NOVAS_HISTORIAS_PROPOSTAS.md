# Propostas de backlog e pendências de validação

Lista de refinamento, separada de [HISTORIAS_E_CRITERIOS.md](HISTORIAS_E_CRITERIOS.md). Os IDs PROP-01 a PROP-15 preservam o vínculo às propostas originais; PROP-16 a PROP-23 ampliam a revisão. **Nenhuma proposta foi ratificada pelo PO.** Os CA oficiais continuam inalterados. Não contabilizar esta lista como histórias novas cadastradas nem somar seus critérios aos 599.

- **Tipo:** história (capacidade nova), defeito (comportamento divergente a reproduzir), segurança, qualidade/teste, dívida técnica ou governança.
- **Prioridade sugerida:** P0 = risco à integridade, segurança ou fluxo crítico; P1 = relevância para uso/demonstração; P2 = manutenção/melhoria. Não é classificação oficial.
- **Estado:** todos pendentes de triagem e decisão do PO. Achados históricos não são defeitos abertos confirmados na versão mais recente. Onde o log descreve correção, executar regressão antes de reabrir ou encerrar.
- **Tratamento:** verificar o CA já existente primeiro. Vincular defeitos e testes aos CA; criar nova história ou ampliar escopo apenas se o PO confirmar lacuna de requisito.

## A. Integração final da fatia S1

Fonte indicada no original: [S1_INTEGRATION_FINAL_REPORT.md](../arch/S1_INTEGRATION_FINAL_REPORT.md), seção “Backlog pós-entrega”. Pendências históricas, situação atual a confirmar.

| ID | Tipo / prioridade sugerida | Necessidade | Condição verificável proposta | Vínculo |
|---|---|---|---|---|
| PROP-01 | Segurança / P0 | Invalidar acesso no servidor ao encerrar sessão. | Após logout, token anterior é recusado pela API; acesso protegido em outra aba também falha. | US-003-CA03; PROP-19 |
| PROP-02 | Defeito / P0 | Coordenar reenvios entre abas para evitar duplicidade. | Duas abas tentam enviar o mesmo registro; apenas um evento lógico é aceito e o segundo envio é tratado como duplicado sem perda de dados. | US-013-CA03, US-037-CA03 |
| PROP-03 | História / P1 | Permitir descarte explícito de registro definitivamente rejeitado. | Exibir motivo; exigir confirmação e deixar rastro; não descartar registros válidos automaticamente. | US-037; refinamento necessário |
| PROP-04 | Qualidade/teste / P1 | Validar retenção local de 7 dias com relógio controlado no navegador. | Avançar relógio de teste e verificar expiração conforme política vigente, sem remover dados que devam ser preservados; registrar resultado. O original menciona teste unitário; conferir. | US-009, US-037 |
| PROP-05 | Dívida técnica / P2 | Reduzir tempo da suíte integrada. | Suíte completa termina sem pausas forçadas por rate limit, mantendo cobertura; registrar tempo e baseline. | Processo de qualidade |
| PROP-06 | História / P1 | Pausar e retomar sessão de atividade. | Pausa preserva estado e suspende contagem/captura; retomada explícita continua o mesmo registro. | US-034-CA02, US-066-CA02; decisão D-ARQ5-14 a conferir |
| PROP-07 | Governança / P0 antes de uso real | Homologação clínica e revisão de ameaças. | Parecer documentado da terapeuta, revisão de ameaças, autorização e protocolo adequados antes de qualquer dado real; sem presumir suficiência desses documentos. | US-006, US-024, US-053; pré-requisito de uso real |

## B. Acessibilidade e home

Fonte indicada no original: backlog de acessibilidade do Design System v0.1. Metas são as do projeto, não declaração de conformidade geral nem de resultado de teste.

| ID | Tipo / prioridade sugerida | Necessidade | Condição verificável proposta | Vínculo |
|---|---|---|---|---|
| PROP-08 | Qualidade/teste / P1 | Verificar as telas v3 com leitor de tela. | Executar roteiro principal; conferir nomes, ordem de leitura, foco, estados e feedback de erro; documentar achados. | US-121, US-114 |
| PROP-09 | Qualidade/teste / P1 | Verificar zoom, alto contraste e toque. | Testar zoom de 200% e 400%, alto contraste e dispositivo de toque; registrar falhas por resolução. | US-122, US-115 |
| PROP-10 | Qualidade/teste / P1 | Validar alvos grandes com pessoas representativas, em protocolo autorizado. | Registrar dificuldade de navegação e interação com alvos, sem dados clínicos desnecessários. | US-113-CA04, US-115 |
| PROP-11 | Defeito / P1 | Legibilidade do aviso da home e alvos de navegação. | Medir contraste mínimo de 4,5:1 e alvos de 48 px definidos na política do projeto; registrar medição e exceções. | US-113, US-115, US-122 |

## C. Revisão Next registrada em 11/12/2026

Fonte: revisão de campo do PO e do assistente citada no patch original. Reproduzir na revisão candidata; não se afirma que continuem sem correção.

| ID | Tipo / prioridade sugerida | Necessidade | Condição verificável proposta | Vínculo |
|---|---|---|---|---|
| PROP-12 | Defeito / P1 | Mostrar descrições das séries comparáveis. | Nenhum rótulo “undefined”; cada série tem descrição em português, ou idioma selecionado, e motivo de incompatibilidade quando aplicável. | US-087-CA02, US-094-CA01 |
| PROP-13 | Defeito / P0 | Selecionar período inicial coerente com o caso. | Mostrar datas coerentes com sessões selecionadas e fuso definido; ao mudar paciente ou período, atualizar contexto; bloquear publicação incoerente. | US-093-CA01, US-109-CA01; PROP-20 |
| PROP-14 | Defeito / P1 | Exibir datas legíveis nos insights. | Renderizar datas no idioma/fuso definido sem mudar o conteúdo ou hash que o mecanismo de verificação valida. | US-073-CA01, US-094-CA02 |
| PROP-15 | Defeito/lacuna de UX / P1 | Traduzir Entre sessões para inglês. | Navegação, textos, estados vazios, erros, acessibilidade e textos que pertencem à interface respeitam idioma selecionado. Não traduzir a evidência normativa sem revalidação. | US-113, US-114; idioma a ratificar |

## D. Ampliação da revisão para as jornadas prioritárias

Fonte: riscos e pontos de regressão identificados na revisão documental/UX, funcionalidades informadas pelo responsável e histórico dos commits `266ba7b`, `3b03c87`, `5ed24ab` e `046f57d`. Não confundir riscos com falhas reproduzidas nesta revisão.

| ID | Tipo / prioridade sugerida | Necessidade | Condição verificável proposta | Vínculo / estado de evidência |
|---|---|---|---|---|
| PROP-16 | Defeito ou refinamento / P0 | Garantir coerência entre objetivo, lateralidade da prescrição e mão observada. | Caso sintético com lado divergente/indeterminado gera alerta e mantém o registro separado do cumprimento; testar espelhamento. Se objetivo exigir lado específico, mudança exige nova versão/validação profissional, nunca ajuste silencioso. | US-018, US-019-CA01, US-044-CA02/03/04, US-075-CA02; reproduzir |
| PROP-17 | Segurança/integridade / P0 | Preservar contagem automática original e ajuste manual rastreável. | Valores original e ajustado permanecem distintos; ajuste identifica origem, autoria, tempo e motivo, sem simular medição; revisar dose/lateralidade e retornar resultado à rotina sem duplicar. | US-031-CA04, US-068-CA02, US-072-CA01, US-080-CA01/02; commit `266ba7b` menciona origem |
| PROP-18 | Segurança/integridade / P0 | Separar fluxo normal, prática manual e simulação. | Modo demo identificado antes e durante uso; `?demo=1` e contador sem login não geram evidência real nem publicação clínica; negar envio não autorizado; origem e modo preservados mesmo no retorno. Alternativa manual permanece disponível. | US-008, US-030-CA03, US-038-CA03, US-059-CA03, US-068-CA02; testar |
| PROP-19 | Segurança / P0 | Preservar coerência de login e paciente ativo entre rotas e abas, sem cruzar perfis. | Abrir duas abas, trocar paciente, alternar jornada, expirar/revogar sessão e sair; UI reflete estado autorizado, dados não vazam e servidor rejeita acesso indevido. | US-002-CA04, US-003, US-004-CA04, US-005-CA02; revisão `266ba7b` menciona correção |
| PROP-20 | Segurança/integridade / P0 | Evitar insights obsoletos ou de contexto errado. | Alterar paciente/período ou receber evidência nova; rascunho anterior fica identificado como desatualizado ou segregado, com fonte, data e revisão. Conteúdo alterado exige nova revisão; falhas não viram fatos publicados. | US-077-CA01, US-078-CA03, US-080-CA03, US-082-CA02, US-109-CA01; testar |
| PROP-21 | Defeito ou qualidade / P1 | Manter navegação da terapeuta coerente entre Portal, Painel e Entre sessões. | Em desktop/mobile, abrir itens de navegação, voltar/avançar, testar links diretos, estados de login, aba ativa, paciente selecionado, teclado e modo impressão quando suportado; Agentes permanece acessível ao perfil autorizado. | US-113-CA01/02/03, US-114, US-120; patches `5ed24ab`, `046f57d`, aplicação local reportada |
| PROP-22 | Segurança / P0 | Autorizar operações administrativas dos agentes no servidor. | Perfis não autorizados não conseguem disparar, configurar, inspecionar dados/logs de outro paciente nem aprovar/publicar via UI ou API direta; operações permitidas têm rastro. Se não houver função administrativa, registrar ausência e testar operações existentes. | US-004-CA02/03/04, US-005-CA04, US-010, US-079-CA01; risco a confirmar |
| PROP-23 | Qualidade/teste / P1 demo, P0 antes de alegar medição real | Validar a integração do relógio em dispositivo físico compatível. | Registrar modelo, versões e autorização; capturar janelas controladas, verificar origem, tempo, perda/duplicidade e vínculo; distinguir simulação e dispositivo físico. Se não houver hardware, marcar bloqueado; não alegar precisão clínica. | US-008, US-052-CA01, US-068-CA03, US-072-CA01; hardware ainda não validado neste material |

## E. Execuções ainda necessárias

Revalidar, em build identificado: jornada completa paciente-terapeuta, regressões de segurança, contador/retorno, acessibilidade automatizada e assistiva, câmera real (controlada), idioma inglês, relógio físico e comportamento dos agentes em indisponibilidade. A documentação anterior indicava ausência de testes de acessibilidade automatizados no navegador das novas telas, jornada completa da paciente, câmera real e inglês. Não promover estados até anexar evidências da revisão alvo.

Após triagem: registrar reprodução, risco, responsável, vínculo a CA ou história proposta, decisão do PO, SHA e evidência da correção. Manter IDs originais para rastrear o histórico.
