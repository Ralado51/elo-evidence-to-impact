# Histórias de usuário e critérios de aceite

Origem: planilha *Elo — Product Backlog* (Google Drive), exportada em 11/12/2026. Este arquivo é uma **cópia de leitura**: o texto das histórias e dos critérios vem da planilha, sem edição. A planilha continua sendo o registro de trabalho.

## Como ler os números (sem exagero)

- **145 histórias, 599 critérios de aceite (CA), 10 épicos.** Todos cadastrados e triados.
- **Nenhuma história está homologada e nenhum CA tem aceite oficial do PO.** O campo "Resultado" oficial dos 599 CA continua *Não executado*.
- A coluna **R01** abaixo é a triagem técnica da rodada R01 (baseline de produto `ed50993`): *Aprovado técnico* significa prova técnica direta no escopo indicado, **não** aceite do PO. Nesta rodada: 63 aprovados técnicos, 2 reprovados técnicos, 2 lacunas por inspeção, 161 com evidência parcial, 15 bloqueados, 198 fora da fatia atual (P1 ou escopo não liberado) e 158 a validar.
- Os dados do produto são **sintéticos**; nenhum critério foi verificado com paciente real. Não é ferramenta clínica.

## Épicos

| Épico | Nome | Escopo | Fatia |
|---|---|---|---|
| EP-01 | Platform | Autenticação, autorização, consentimento, segurança e fundação | S0 |
| EP-02 | Clinical | Cadastro, avaliação, objetivos, prescrição e atendimentos | S1a |
| EP-03 | Between Sessions | Atividades domiciliares | S1 |
| EP-04 | Motion | Captura e análise de movimentos (motor interno) | S2 |
| EP-05 | Play | Atividades terapêuticas interativas | S1/S2 |
| EP-06 | Evidence | Verificação, rastreabilidade e revisão de evidências (motor interno) | S1b |
| EP-07 | Progress | Histórico e evolução funcional | S1/S3 |
| EP-08 | Intelligence | IA, transcrição e documentação assistida (motor interno) | S4 |
| EP-09 | Access | Acessibilidade transversal | S0–S6 |
| EP-10 | Remote | Registro de atendimentos remotos | S1a/S3 |


## EP-01 — Platform

Autenticação, autorização, consentimento, segurança e fundação. Fatia S0.

### US-002 — Autenticação de usuários

- **Feature:** FT-01.01 Identidade e autenticação · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma Elo, quero realizar minha autenticação para acessar minhas funcionalidades de maneira segura.
- **Pendências registradas:** Provedor de identidade
- **Dependências:** US-004

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-002-CA01 | Permitir acesso mediante credenciais válidas | Não executado | Aprovado técnico |
| US-002-CA02 | Rejeitar credenciais inválidas | Não executado | Aprovado técnico |
| US-002-CA03 | Identificar individualmente o usuário autenticado | Não executado | Aprovado técnico |
| US-002-CA04 | Direcionar o usuário à jornada do perfil | Não executado | Bloqueado |

### US-003 — Gerenciamento de sessão

- **Feature:** FT-01.01 Identidade e autenticação · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário, quero encerrar minha sessão com segurança para impedir o acesso indevido às minhas informações.
- **Pendências registradas:** Duração das sessões
- **Dependências:** US-002

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-003-CA01 | Permitir encerramento voluntário | Não executado | Evidência parcial |
| US-003-CA02 | Encerrar sessões expiradas | Não executado | Aprovado técnico |
| US-003-CA03 | Impedir acesso protegido após encerramento | Não executado | Lacuna por inspeção |
| US-003-CA04 | Redirecionar à autenticação quando necessário | Não executado | Bloqueado |

### US-004 — Gerenciamento de perfis de acesso

- **Feature:** FT-01.02 Autorização e controle de acesso · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário, quero acessar somente as funcionalidades permitidas ao meu perfil para garantir a segurança das operações.
- **Dependências:** US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-004-CA01 | Disponibilizar exclusivamente Terapeuta e Paciente | Não executado | Aprovado técnico |
| US-004-CA02 | Restringir funções conforme perfil | Não executado | Evidência parcial |
| US-004-CA03 | Impedir elevação indevida de privilégios | Não executado | Aprovado técnico |
| US-004-CA04 | Validar permissões independentemente da interface | Não executado | Aprovado técnico |

### US-005 — Autorização por vínculo terapêutico

- **Feature:** FT-01.02 Autorização e controle de acesso · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero acessar exclusivamente pacientes com vínculo autorizado para garantir a confidencialidade das informações clínicas.
- **Dependências:** US-002,US-004,US-009

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-005-CA01 | Permitir acesso somente mediante vínculo válido | Não executado | Aprovado técnico |
| US-005-CA02 | Impedir acesso a pacientes não vinculados | Não executado | Aprovado técnico |
| US-005-CA03 | Bloquear acesso quando vínculo deixar de autorizar a operação | Não executado | Aprovado técnico |
| US-005-CA04 | Aplicar autorização em todas as operações protegidas | Não executado | Evidência parcial |

### US-006 — Gerenciamento de consentimento

- **Feature:** FT-01.03 Consentimento e privacidade · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero conceder ou revogar meu consentimento para controlar a utilização dos meus dados e dispositivos.
- **Dependências:** US-002,US-009,US-010

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-006-CA01 | Registrar consentimento por finalidade | Não executado | Aprovado técnico |
| US-006-CA02 | Permitir revogação | Não executado | Aprovado técnico |
| US-006-CA03 | Impedir operações que exijam consentimento ausente ou revogado | Não executado | Evidência parcial |
| US-006-CA04 | Preservar histórico | Não executado | Aprovado técnico |

### US-007 — Privacidade e pseudonimização

- **Feature:** FT-01.03 Consentimento e privacidade · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ter minhas informações pessoais protegidas para preservar minha privacidade durante o acompanhamento.
- **Dependências:** US-004,US-005

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-007-CA01 | Utilizar identificadores pseudonimizados no núcleo | Não executado | Evidência parcial |
| US-007-CA02 | Impedir exposição indevida de informações pessoais | Não executado | Evidência parcial |
| US-007-CA03 | Não registrar conteúdo clínico em logs técnicos | Não executado | A validar |
| US-007-CA04 | Restringir acesso aos dados identificáveis | Não executado | Evidência parcial |

### US-008 — Controle da origem e utilização dos dados

- **Feature:** FT-01.03 Consentimento e privacidade · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como responsável pela plataforma, quero controlar a origem dos dados processados para impedir utilização de informações clínicas reais em ambientes não autorizados.
- **Pendências registradas:** Base legal, retenção e controles para dados reais; origem declarada não comprova origem real
- **Dependências:** US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-008-CA01 | Identificar explicitamente origem dos dados | Não executado | Aprovado técnico |
| US-008-CA02 | Utilizar exclusivamente dados sintéticos no desenvolvimento e demonstração | Não executado | Evidência parcial |
| US-008-CA03 | Diferenciar origem e modalidade de execução | Não executado | Aprovado técnico |
| US-008-CA04 | Impedir dados clínicos reais antes da aprovação de segurança e privacidade | Não executado | Aprovado técnico |

### US-009 — Persistência de dados

- **Feature:** FT-01.04 Persistência e auditoria · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário, quero ter minhas informações armazenadas corretamente para garantir a continuidade do acompanhamento.
- **Pendências registradas:** Banco definitivo
- **Dependências:** US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-009-CA01 | Preservar registros após encerramento da sessão | Não executado | A validar |
| US-009-CA02 | Recuperar registros persistidos | Não executado | A validar |
| US-009-CA03 | Garantir integridade referencial | Não executado | Evidência parcial |
| US-009-CA04 | Não apresentar falha como operação concluída | Não executado | Evidência parcial |

### US-010 — Auditoria e versionamento de registros

- **Feature:** FT-01.04 Persistência e auditoria · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero ter alterações nos registros rastreáveis para garantir a integridade do histórico terapêutico.
- **Pendências registradas:** Política de retenção
- **Dependências:** US-002,US-009,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-010-CA01 | Registrar autoria, data e operação | Não executado | Evidência parcial |
| US-010-CA02 | Criar nova versão ao alterar registro | Não executado | Evidência parcial |
| US-010-CA03 | Preservar versões anteriores conforme retenção | Não executado | Evidência parcial |
| US-010-CA04 | Permitir verificação de integridade | Não executado | Aprovado técnico |

### US-011 — Padronização dos contratos de dados

- **Feature:** FT-01.05 Contratos e integridade de dados · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como arquiteto técnico, quero contratos padronizados e independentes de linguagem para garantir interoperabilidade entre componentes.
- **Pendências registradas:** Liberação formal do pacote e gates de aprovação

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-011-CA01 | Disponibilizar pacote CL06.3 | Não executado | Aprovado técnico |
| US-011-CA02 | Preservar CL06.1 | Não executado | Evidência parcial |
| US-011-CA03 | Validar estruturas conforme esquemas | Não executado | Aprovado técnico |
| US-011-CA04 | Reproduzir vetores de canonicalização e hash em Python e JavaScript | Não executado | Aprovado técnico |
| US-011-CA05 | Manter uma única versão normativa ativa | Não executado | Evidência parcial |

### US-012 — Migração e compatibilidade de dados

- **Feature:** FT-01.05 Contratos e integridade de dados · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como arquiteto técnico, quero garantir compatibilidade entre versões dos contratos para preservar registros existentes durante evolução.
- **Dependências:** US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-012-CA01 | Migrar fixtures sintéticas à versão vigente | Não executado | Evidência parcial |
| US-012-CA02 | Gerar relatório das alterações | Não executado | Evidência parcial |
| US-012-CA03 | Preservar leitura histórica | Não executado | Aprovado técnico |
| US-012-CA04 | Não reescrever cadeias de hash | Não executado | Evidência parcial |
| US-012-CA05 | Permitir novos eventos somente na versão normativa vigente | Não executado | Evidência parcial |

### US-013 — Sincronização e recuperação de operações

- **Feature:** FT-01.06 Resiliência e sincronização · **Fatia:** S0/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ter atividades preservadas durante falhas de conexão para evitar perda de registros terapêuticos.
- **Pendências registradas:** Integração S1
- **Dependências:** US-009,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-013-CA01 | Preservar localmente registros pendentes | Não executado | A validar |
| US-013-CA02 | Sincronizar após reconexão | Não executado | A validar |
| US-013-CA03 | Impedir duplicidade no reenvio | Não executado | Evidência parcial |
| US-013-CA04 | Identificar conflitos | Não executado | Aprovado técnico |
| US-013-CA05 | Informar estado da sincronização | Não executado | A validar |

### US-014 — Fundação acessível da interface

- **Feature:** FT-01.07 Fundação da interface · **Fatia:** S0 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma Elo, quero uma interface acessível e consistente para utilizar funcionalidades independentemente das minhas limitações funcionais.
- **Pendências registradas:** Framework frontend

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-014-CA01 | Permitir navegação por teclado | Não executado | Evidência parcial |
| US-014-CA02 | Disponibilizar rótulos para leitores de tela | Não executado | Evidência parcial |
| US-014-CA03 | Garantir contraste adequado | Não executado | Evidência parcial |
| US-014-CA04 | Suportar zoom de 200% | Não executado | Evidência parcial |
| US-014-CA05 | Disponibilizar controles ampliados e responsivos | Não executado | Evidência parcial |
| US-014-CA06 | Não utilizar apenas cor para comunicar informações | Não executado | Evidência parcial |


## EP-02 — Clinical

Cadastro, avaliação, objetivos, prescrição e atendimentos. Fatia S1a.

### US-001 — Cadastro de paciente

- **Feature:** FT-02.01 Cadastro de paciente · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero cadastrar um paciente na plataforma Elo para iniciar seu acompanhamento funcional individualizado.
- **Pendências registradas:** Campos obrigatórios
- **Dependências:** US-002,US-005,US-009,US-010,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-001-CA01 | Permitir cadastro mediante campos obrigatórios | Não executado | Aprovado técnico |
| US-001-CA02 | Gerar identificador único | Não executado | Aprovado técnico |
| US-001-CA03 | Validar dados antes da gravação | Não executado | Evidência parcial |
| US-001-CA04 | Permitir consulta e edição mediante autorização | Não executado | Evidência parcial |
| US-001-CA05 | Impedir acesso por terapeuta sem vínculo autorizado | Não executado | Evidência parcial |
| US-001-CA06 | Registrar autoria, data e histórico de alterações | Não executado | Evidência parcial |
| US-001-CA07 | Permitir navegação por teclado e leitor de tela | Não executado | Bloqueado |

### US-015 — Estabelecer e encerrar vínculo terapêutico

- **Feature:** FT-02.02 Vínculo e perfil funcional · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero vincular um paciente mediante autorização e encerrar o vínculo quando necessário para controlar o acesso ao acompanhamento.
- **Pendências registradas:** Mecanismo de concessão da autorização e política de acesso após encerramento.
- **Dependências:** US-001,US-005,US-006,US-010

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-015-CA01 | Criar vínculo somente entre terapeuta e paciente identificados, com autorização registrada. | Não executado | Evidência parcial |
| US-015-CA02 | Recusar vínculo sem autorização válida ou duplicação de vínculo ativo. | Não executado | Evidência parcial |
| US-015-CA03 | Encerrar vínculo sem apagar o histórico e impedir acesso posterior conforme política de autorização. | Não executado | Aprovado técnico |
| US-015-CA04 | Impedir acesso cruzado e registrar autoria, período e consentimento. | Não executado | Evidência parcial |

### US-016 — Registrar perfil funcional

- **Feature:** FT-02.02 Vínculo e perfil funcional · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar o perfil funcional do paciente para contextualizar a avaliação e o planejamento terapêutico.
- **Pendências registradas:** Campos e entidade definitiva do perfil funcional.
- **Dependências:** US-015,US-009,US-010,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-016-CA01 | Consultar e editar perfil somente com vínculo autorizado. | Não executado | A validar |
| US-016-CA02 | Registrar informações funcionais relevantes ao escopo adulto de mão e punho. | Não executado | A validar |
| US-016-CA03 | Distinguir informações declaradas, desconhecidas e não avaliadas; não preencher lacunas automaticamente. | Não executado | A validar |
| US-016-CA04 | Preservar autoria, data e versões anteriores. | Não executado | A validar |

### US-017 — Registrar avaliação funcional inicial

- **Feature:** FT-02.03 Avaliação inicial · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar a avaliação funcional inicial para estabelecer a referência do acompanhamento.
- **Pendências registradas:** Instrumentos, itens, escalas e campos obrigatórios a validar com terapeutas.
- **Dependências:** US-016,US-010,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-017-CA01 | Registrar data, instrumento, itens e autoria profissional. | Não executado | Evidência parcial |
| US-017-CA02 | Identificar método e unidade das medidas instrumentais, distinguindo-as de medidas automáticas. | Não executado | Evidência parcial |
| US-017-CA03 | Permitir item desconhecido ou não avaliado sem convertê-lo em zero. | Não executado | Aprovado técnico |
| US-017-CA04 | Salvar referência inicial versionada e impedir alteração retroativa de versões. | Não executado | Aprovado técnico |
| US-017-CA05 | Bloquear gravação sem autorização ou estrutura válida. | Não executado | Reprovado técnico |

### US-018 — Definir objetivos terapêuticos

- **Feature:** FT-02.04 Objetivos e prescrição · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar objetivos funcionais individualizados para orientar a intervenção e acompanhar resultados.
- **Pendências registradas:** Vocabulário de status e obrigatoriedade de prazo.
- **Dependências:** US-017,US-010,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-018-CA01 | Associar objetivo ao paciente autorizado. | Não executado | Aprovado técnico |
| US-018-CA02 | Registrar tarefa, critério de alcance, descrição, prazo quando definido e status. | Não executado | Reprovado técnico |
| US-018-CA03 | Permitir atualização por nova versão, sem apagar a anterior. | Não executado | Aprovado técnico |
| US-018-CA04 | Confirmar alcance somente por ação do terapeuta; não inferir automaticamente. | Não executado | Aprovado técnico |

### US-019 — Criar e revisar prescrição terapêutica

- **Feature:** FT-02.04 Objetivos e prescrição · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero prescrever atividades com dose e lateralidade definidas para orientar a execução domiciliar.
- **Pendências registradas:** Catálogo de exercícios, lateralidades e regra de vigência conforme contrato aprovado.
- **Dependências:** US-015,US-018,US-010,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-019-CA01 | Registrar exercício, séries, repetições, lateralidade e versão dos limites. | Não executado | Aprovado técnico |
| US-019-CA02 | Aceitar somente inteiros positivos dentro dos limites técnicos: séries até 10, repetições até 100, produto até 100. | Não executado | Aprovado técnico |
| US-019-CA03 | Rejeitar valores fora dos limites, ausentes ou inválidos sem ajustar dose automaticamente. | Não executado | Aprovado técnico |
| US-019-CA04 | Permitir alteração somente pelo terapeuta autorizado, criando nova versão. | Não executado | Aprovado técnico |
| US-019-CA05 | Preservar referência à versão usada em cada execução; disponibilizar prescrição vigente ao paciente autorizado. | Não executado | Aprovado técnico |

### US-020 — Registrar atendimento clínico

- **Feature:** FT-02.05 Atendimento e observações · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar um atendimento com sua modalidade para manter o histórico clínico organizado.
- **Pendências registradas:** Enum de modalidades e campos obrigatórios conforme contrato.
- **Dependências:** US-015,US-010,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-020-CA01 | Registrar data, profissional, modalidade e notas estruturadas quando aplicável. | Não executado | Evidência parcial |
| US-020-CA02 | Associar atendimento ao paciente vinculado e identificar autoria. | Não executado | Evidência parcial |
| US-020-CA03 | Validar modalidade e dados obrigatórios antes de salvar. | Não executado | Evidência parcial |
| US-020-CA04 | Preservar versões e permitir consulta contextual sem exigir videoconferência integrada. | Não executado | Evidência parcial |

### US-021 — Registrar observações profissionais

- **Feature:** FT-02.05 Atendimento e observações · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar observações durante o atendimento para documentar informações funcionais relevantes.
- **Pendências registradas:** Campos e vocabulário de observações a validar.
- **Dependências:** US-020,US-010

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-021-CA01 | Associar observação ao atendimento e ao profissional autor. | Não executado | A validar |
| US-021-CA02 | Distinguir relato do paciente, observação profissional e medida instrumental. | Não executado | A validar |
| US-021-CA03 | Preservar informação ausente e não produzir diagnóstico ou inferência automatizada. | Não executado | A validar |
| US-021-CA04 | Permitir correção por nova versão com rastreabilidade. | Não executado | A validar |

### US-022 — Consultar histórico clínico do paciente

- **Feature:** FT-02.06 Histórico e reavaliação · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar o histórico clínico de um paciente para acompanhar registros e decisões anteriores.
- **Pendências registradas:** Integração com EP-06 e EP-07; sem duplicar a evolução longitudinal.
- **Dependências:** US-017,US-018,US-019,US-020,US-021

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-022-CA01 | Exibir registros declarados autorizados com data, autoria e origem. | Não executado | A validar |
| US-022-CA02 | Permitir localizar avaliação, objetivos, prescrição e atendimentos, incluindo versões anteriores. | Não executado | A validar |
| US-022-CA03 | Separar fatos derivados de registros declarados; exibir fatos publicados somente após revisão autorizada. | Não executado | A validar |
| US-022-CA04 | Não transformar ausência de dados em ausência de atividade. | Não executado | A validar |
| US-022-CA05 | Bloquear acesso cruzado e preservar contexto da informação. | Não executado | A validar |

### US-023 — Registrar reavaliação funcional

- **Feature:** FT-02.06 Histórico e reavaliação · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar reavaliações e relacioná-las à avaliação anterior para descrever mudanças funcionais observadas.
- **Pendências registradas:** Dependência de EP-07 para comparação completa; instrumento a ratificar.
- **Dependências:** US-017,US-022,US-010

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-023-CA01 | Referenciar avaliação anterior e registrar data, instrumento, itens e autoria. | Não executado | Evidência parcial |
| US-023-CA02 | Comparar somente itens e observações compatíveis segundo a chave aplicável. | Não executado | A validar |
| US-023-CA03 | Separar observações incompatíveis e sinalizar a limitação, sem percentual de recuperação ou inferência clínica. | Não executado | A validar |
| US-023-CA04 | Preservar a avaliação original e versionar correções. | Não executado | Evidência parcial |

### US-024 — Registrar evidência visual clínica

- **Feature:** FT-02.05 Atendimento e observações · **Fatia:** S1a/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar evidência visual pontual autorizada para contextualizar uma observação clínica.
- **Pendências registradas:** Tipo de registro visual, retenção e armazenamento a aprovar; não presumir gravação de vídeo.
- **Dependências:** US-020,US-006,US-007,US-008

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-024-CA01 | Solicitar autorização específica antes de qualquer captura visual. | Não executado | Fora da fatia |
| US-024-CA02 | Permitir registro visual pontual vinculado ao atendimento com fonte e autoria; alternativa sem câmera permanece funcional. | Não executado | Fora da fatia |
| US-024-CA03 | Impedir gravação integral ou monitoramento contínuo e uso de dados reais em ambiente não autorizado. | Não executado | Fora da fatia |
| US-024-CA04 | Restringir consulta ao vínculo autorizado e preservar rastreabilidade. | Não executado | Fora da fatia |

### US-025 — Ditar registro clínico experimental

- **Feature:** FT-02.07 Ditado clínico experimental · **Fatia:** S4 · **Prioridade:** P0 experimental · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero ditar observações para reduzir a digitação sem perder controle sobre o registro clínico.
- **Pendências registradas:** Motor compartilhado com EP-08; provedor, retenção da transcrição e base legal indefinidos.
- **Dependências:** US-021,US-006,US-007,US-008

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-025-CA01 | Solicitar consentimento explícito de microfone antes da captura. | Não executado | Fora da fatia |
| US-025-CA02 | Gerar transcrição/estruturação como rascunho; permitir editar ou rejeitar. | Não executado | Fora da fatia |
| US-025-CA03 | Salvar como registro somente após confirmação explícita do terapeuta. | Não executado | Fora da fatia |
| US-025-CA04 | Oferecer entrada manual funcional sem voz e sem LLM, inclusive em falha de transcrição. | Não executado | Fora da fatia |
| US-025-CA05 | Não reter áudio bruto por padrão nem enviar dado clínico real a serviço externo antes das aprovações exigidas. | Não executado | Fora da fatia |

### US-026 — Consultar e gerenciar agenda integrada

- **Feature:** FT-02.08 Agenda e documentação avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero organizar meus atendimentos em uma agenda integrada para planejar o acompanhamento dos pacientes.
- **Pendências registradas:** P1 fora do MVP; integração, fuso, recorrência e notificações a definir antes de Ready.
- **Dependências:** US-015,US-020

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-026-CA01 | Consultar compromissos associados ao terapeuta e pacientes autorizados. | Não executado | Fora da fatia |
| US-026-CA02 | Criar, editar e cancelar compromissos sem alterar registros clínicos históricos. | Não executado | Fora da fatia |
| US-026-CA03 | Validar data, horário e conflitos conforme regras de agenda aprovadas. | Não executado | Fora da fatia |
| US-026-CA04 | Restringir acesso aos compromissos autorizados. | Não executado | Fora da fatia |

### US-027 — Gerar documentação clínica assistida avançada

- **Feature:** FT-02.08 Agenda e documentação avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero obter rascunhos de documentação clínica a partir dos registros autorizados para reduzir retrabalho de redação.
- **Pendências registradas:** P1 fora do MVP; formatos, tipos documentais, escopo e provedor a ratificar.
- **Dependências:** US-022,US-025

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-027-CA01 | Gerar rascunho apenas de registros autorizados, com referências à origem. | Não executado | Fora da fatia |
| US-027-CA02 | Sinalizar informação ausente, ambígua ou incompatível sem inventar conteúdo. | Não executado | Fora da fatia |
| US-027-CA03 | Permitir revisão, correção e rejeição; exigir confirmação profissional antes de salvar ou publicar. | Não executado | Fora da fatia |
| US-027-CA04 | Manter alternativa manual sem LLM e rastrear autoria e versão do documento. | Não executado | Fora da fatia |


## EP-03 — Between Sessions

Atividades domiciliares. Fatia S1.

### US-028 — Consultar atividades prescritas

- **Feature:** FT-03.01 Atividades prescritas e orientação · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero consultar minhas atividades prescritas para saber o que devo executar entre os atendimentos.
- **Pendências registradas:** Regra de disponibilidade/validade da prescrição a ratificar.
- **Dependências:** US-005,US-019,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-028-CA01 | Exibir apenas prescrições autorizadas e vigentes do próprio paciente, com atividade, lateralidade, séries e repetições. | Não executado | Evidência parcial |
| US-028-CA02 | Identificar a versão da prescrição e impedir início de uma versão não vigente. | Não executado | Evidência parcial |
| US-028-CA03 | Exibir estado vazio quando não houver atividade disponível, sem gerar atividade automaticamente. | Não executado | A validar |
| US-028-CA04 | Impedir consulta ou alteração de prescrições de outros pacientes. | Não executado | Aprovado técnico |

### US-029 — Receber orientação da atividade

- **Feature:** FT-03.01 Atividades prescritas e orientação · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero receber instruções visuais e sonoras para compreender como realizar a atividade prescrita.
- **Pendências registradas:** Conteúdo e demonstrações das atividades devem ser validados pelo terapeuta.
- **Dependências:** US-028,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-029-CA01 | Apresentar instrução visual clara, lateralidade e dose prescrita antes de iniciar. | Não executado | A validar |
| US-029-CA02 | Oferecer instrução sonora opcional com alternativa visual/textual. | Não executado | A validar |
| US-029-CA03 | Permitir rever instruções sem iniciar contagem nem alterar a prescrição. | Não executado | A validar |
| US-029-CA04 | Permitir navegação por teclado e leitor de tela. | Não executado | A validar |

### US-030 — Escolher execução com ou sem câmera

- **Feature:** FT-03.02 Modalidades e controle de sessão · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero escolher se utilizarei a câmera durante a atividade para executar a prescrição respeitando minha privacidade.
- **Pendências registradas:** Transição de modalidade durante sessão deve preservar segmentos/origens conforme contrato; integração Motion em EP-04.
- **Dependências:** US-006,US-008,US-028

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-030-CA01 | Permitir escolher câmera ou só-relato antes de iniciar; não exigir câmera. | Não executado | Evidência parcial |
| US-030-CA02 | Solicitar consentimento explícito e permissão do dispositivo antes de ativar a câmera. | Não executado | A validar |
| US-030-CA03 | Se houver recusa, revogação ou falha, oferecer alternativa só-relato sem simular medições. | Não executado | Evidência parcial |
| US-030-CA04 | Processar vídeo localmente; parar captura ao encerrar ou revogar autorização. | Não executado | A validar |
| US-030-CA05 | Registrar modalidade e origem de dados como campos independentes. | Não executado | Aprovado técnico |

### US-031 — Executar e finalizar atividade parcial ou integral

- **Feature:** FT-03.02 Modalidades e controle de sessão · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero iniciar e finalizar uma atividade mesmo quando não conseguir completá-la para registrar fielmente o que consegui executar.
- **Pendências registradas:** Estados e nomes exatos dos eventos conforme CL06.3; integração EP-04/05/06 necessária para contagem verificada.
- **Dependências:** US-028,US-029,US-030,US-011,US-009

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-031-CA01 | Vincular a sessão à versão da prescrição vigente no início, sem modificar a dose. | Não executado | Evidência parcial |
| US-031-CA02 | Registrar início e finalização com autoria, horário e modalidade. | Não executado | Evidência parcial |
| US-031-CA03 | Permitir finalizar parcialmente ou integralmente, preservando eventos válidos e relatos. | Não executado | Evidência parcial |
| US-031-CA04 | Não contabilizar ciclos inválidos, duplicados, divergentes de lateralidade ou acima da dose; só usar contagem validada pelo núcleo de confiança. | Não executado | Evidência parcial |
| US-031-CA05 | Não converter ausência de observação em não execução ou zero. | Não executado | A validar |
| US-031-CA06 | Se a prescrição mudar durante a sessão, preservar a versão original e exigir tratamento explícito do conflito; não migrar silenciosamente. | Não executado | Evidência parcial |

### US-032 — Registrar assistência durante atividade

- **Feature:** FT-03.03 Autorrelato, assistência e segurança · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero informar se recebi ajuda durante a atividade para contextualizar minha execução ao terapeuta.
- **Pendências registradas:** Categorias e vocabulário de assistência a validar com TO; acompanhante sem conta no P0.
- **Dependências:** US-031,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-032-CA01 | Permitir indicar assistência recebida ou ausência de assistência por escolha acessível. | Não executado | A validar |
| US-032-CA02 | Permitir deixar a informação desconhecida ou não informada, sem presumir independência. | Não executado | Aprovado técnico |
| US-032-CA03 | Vincular o relato à sessão com autoria, data e origem de autorrelato. | Não executado | Evidência parcial |
| US-032-CA04 | Não inferir autonomia a partir da contagem de movimentos; encaminhar informação à revisão contextual. | Não executado | Evidência parcial |

### US-033 — Comunicar dor e fadiga

- **Feature:** FT-03.03 Autorrelato, assistência e segurança · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero comunicar dor ou fadiga durante a atividade para interromper a execução e informar meu terapeuta.
- **Pendências registradas:** Escala clínica, se necessária, deve ser validada pelo PO/TO; nenhuma recomendação automática.
- **Dependências:** US-031,US-034,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-033-CA01 | Disponibilizar opções acessíveis de dor e fadiga durante a execução. | Não executado | Evidência parcial |
| US-033-CA02 | Ao comunicar dor ou fadiga durante execução, interromper a atividade imediatamente, sem exigir preenchimento adicional. | Não executado | Evidência parcial |
| US-033-CA03 | Preservar o realizado e o motivo relatado, sem diagnóstico automático. | Não executado | Evidência parcial |
| US-033-CA04 | Não converter informação ausente em ausência de dor ou fadiga. | Não executado | A validar |

### US-034 — Pausar e interromper atividade

- **Feature:** FT-03.02 Modalidades e controle de sessão · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero pausar ou interromper a atividade a qualquer momento para manter o controle da minha execução.
- **Pendências registradas:** Retomada após interrupção definitiva inicia nova sessão conforme regra a ratificar; não retomar automaticamente após dor/fadiga.
- **Dependências:** US-031,US-014,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-034-CA01 | Permitir pausa e interrupção em uma ação acessível. | Não executado | Evidência parcial |
| US-034-CA02 | Suspender contagem e avanço enquanto pausado; retomar apenas mediante ação explícita quando aplicável. | Não executado | Evidência parcial |
| US-034-CA03 | Encerrar captura/contagem imediatamente na interrupção, preservando os registros anteriores. | Não executado | Evidência parcial |
| US-034-CA04 | Não registrar atividade interrompida como integralmente concluída. | Não executado | Evidência parcial |

### US-035 — Consultar histórico de atividades domiciliares

- **Feature:** FT-03.04 Histórico e acompanhamento profissional · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero consultar meu histórico de atividades para acompanhar meus registros e a evolução publicada pelo terapeuta.
- **Pendências registradas:** Integração com EP-07 para evolução; exibição do registro próprio não equivale à publicação clínica.
- **Dependências:** US-031,US-032,US-033,US-022

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-035-CA01 | Exibir apenas registros próprios autorizados, com atividade, data, modalidade e estado da execução. | Não executado | A validar |
| US-035-CA02 | Distinguir registro parcial, interrompido e integral sem confundir autorrelato com medida automática. | Não executado | A validar |
| US-035-CA03 | Exibir evolução clínica somente quando publicada e autorizada; não apresentar fatos não revisados como conclusão clínica. | Não executado | A validar |
| US-035-CA04 | Exibir estado vazio ou informação indisponível sem inferir falha ou falta de adesão. | Não executado | A validar |

### US-036 — Acompanhar atividades entre sessões

- **Feature:** FT-03.04 Histórico e acompanhamento profissional · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar as atividades domiciliares e suas evidências para revisar o que foi registrado fora da clínica.
- **Pendências registradas:** EP-06 implementará verificação/revisão e EP-07 evolução, sem motor paralelo em BTS.
- **Dependências:** US-005,US-019,US-031,US-032,US-033

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-036-CA01 | Listar sessões apenas dos pacientes com vínculo autorizado, com prescrição e versão, modalidade e estado. | Não executado | A validar |
| US-036-CA02 | Distinguir relato, observação e medida, apresentando assistência, dor/fadiga e limitações disponíveis. | Não executado | A validar |
| US-036-CA03 | Não interpretar ausência de registro como não execução ou independência. | Não executado | A validar |
| US-036-CA04 | Encaminhar fatos derivados à revisão contextual do núcleo de confiança; bloquear publicação sem revisão. | Não executado | A validar |
| US-036-CA05 | Preservar autoria e referências às evidências sem oferecer alteração retroativa da prescrição. | Não executado | A validar |

### US-037 — Preservar sessão durante falha de conexão

- **Feature:** FT-03.05 Resiliência da jornada · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero preservar os registros da atividade mesmo sem conexão para continuar o acompanhamento sem perder informações.
- **Pendências registradas:** Política de retenção local, segurança offline e autorização expirada a ratificar; não duplicar infraestrutura Platform.
- **Dependências:** US-013,US-031,US-005

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-037-CA01 | Persistir localmente os eventos pendentes e restaurá-los após recarregar a interface conforme política de segurança. | Não executado | Evidência parcial |
| US-037-CA02 | Identificar visualmente registros pendentes, sincronizados ou em conflito. | Não executado | Evidência parcial |
| US-037-CA03 | Reenviar ao restabelecer conexão usando a infraestrutura idempotente de Platform; não duplicar registros. | Não executado | Evidência parcial |
| US-037-CA04 | Preservar os dados em caso de conflito e exigir tratamento explícito, sem sobrescrita silenciosa. | Não executado | Evidência parcial |
| US-037-CA05 | Não burlar autorização ou consentimento no reenvio; sinalizar bloqueio quando aplicável. | Não executado | Evidência parcial |

### US-038 — Registrar atividade por autorrelato sem câmera

- **Feature:** FT-03.03 Autorrelato, assistência e segurança · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero relatar a atividade sem utilizar câmera para registrar minha participação quando não houver captura de movimento.
- **Pendências registradas:** Vocabulário de dificuldades e status explícitos conforme contratos e validação com TO.
- **Dependências:** US-030,US-031,US-032,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-038-CA01 | Permitir registrar execução integral, parcial ou não realizada conforme declaração explícita do paciente. | Não executado | Evidência parcial |
| US-038-CA02 | Permitir relato de dificuldade e assistência sem digitação obrigatória. | Não executado | Evidência parcial |
| US-038-CA03 | Identificar a fonte como autorrelato, sem gerar contagem, ângulo ou qualidade de movimento de sensor. | Não executado | Evidência parcial |
| US-038-CA04 | Preservar informação desconhecida e permitir revisão do relato pelo terapeuta. | Não executado | Evidência parcial |
| US-038-CA05 | Manter o fluxo funcional sem voz ou LLM. | Não executado | Evidência parcial |

### US-039 — Relatar atividade por voz experimental

- **Feature:** FT-03.06 Voz experimental · **Fatia:** S4 · **Prioridade:** P0 experimental · **Status oficial:** A validar
- **História:** Eu, como paciente, quero relatar minha atividade por voz para reduzir a dificuldade de preenchimento manual.
- **Pendências registradas:** Provedor, retenção de transcrição e integração EP-08 condicionados à aprovação; somente dados sintéticos.
- **Dependências:** US-006,US-038,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-039-CA01 | Solicitar consentimento e permissão do microfone antes de captar áudio. | Não executado | Fora da fatia |
| US-039-CA02 | Apresentar transcrição/estruturação como rascunho, permitindo correção ou descarte. | Não executado | Fora da fatia |
| US-039-CA03 | Preservar negação, lateralidade, autoria e informação desconhecida; não inventar dados. | Não executado | Fora da fatia |
| US-039-CA04 | Exigir confirmação profissional para converter saída assistida em registro clínico/fato publicado, conforme contrato. | Não executado | Fora da fatia |
| US-039-CA05 | Oferecer alternativa manual sem voz ou LLM e não reter áudio bruto por padrão. | Não executado | Fora da fatia |

### US-040 — Receber lembretes de atividades

- **Feature:** FT-03.07 Lembretes e acompanhante (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como paciente, quero receber lembretes das atividades prescritas para organizar minha rotina terapêutica.
- **Pendências registradas:** P1 fora do MVP; canal, periodicidade, permissões e infraestrutura a ratificar.
- **Dependências:** US-028,US-006

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-040-CA01 | Permitir lembretes configuráveis apenas para atividades vigentes e autorizadas. | Não executado | Fora da fatia |
| US-040-CA02 | Permitir desativar lembretes, sem impedir execução. | Não executado | Fora da fatia |
| US-040-CA03 | Não incluir dados clínicos sensíveis em notificações externas. | Não executado | Fora da fatia |
| US-040-CA04 | Não alterar dose, gerar punição ou concluir atividade automaticamente. | Não executado | Fora da fatia |

### US-041 — Registrar participação de acompanhante autorizado

- **Feature:** FT-03.07 Lembretes e acompanhante (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como paciente, quero poder registrar o auxílio de um acompanhante autorizado para contextualizar minha atividade sem compartilhar minhas credenciais.
- **Pendências registradas:** P1 condicionado a refinamento PO: qualquer acesso próprio de acompanhante exigirá nova decisão arquitetural; não ampliar os dois perfis.
- **Dependências:** US-032,US-006,US-004

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-041-CA01 | Permitir registrar auxílio de terceiro mediante autorização conforme política aprovada. | Não executado | Fora da fatia |
| US-041-CA02 | Não criar terceiro perfil, credencial de acompanhante ou acesso independente no escopo atual. | Não executado | Fora da fatia |
| US-041-CA03 | Preservar autoria do relato do paciente e separar auxílio de observação profissional. | Não executado | Fora da fatia |
| US-041-CA04 | Permitir revogar autorização conforme política, sem apagar registros históricos fora das regras de retenção. | Não executado | Fora da fatia |


## EP-04 — Motion

Captura e análise de movimentos (motor interno). Fatia S2.

### US-042 — Capturar vídeo localmente

- **Feature:** FT-04.01 Captura local e detecção · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero usar a câmera de forma opcional e local para executar a atividade sem transmitir vídeo bruto.
- **Pendências registradas:** Dispositivos de referência e política de permissões.
- **Dependências:** US-006,US-030,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-042-CA01 | Solicitar consentimento explícito antes de ativar câmera. | Não executado | A validar |
| US-042-CA02 | Processar quadros no dispositivo sem transmissão ou gravação integral. | Não executado | A validar |
| US-042-CA03 | Encerrar a captura ao parar a sessão ou revogar consentimento. | Não executado | A validar |
| US-042-CA04 | Oferecer autorrelato quando câmera indisponível ou recusada. | Não executado | A validar |

### US-043 — Identificar landmarks da mão

- **Feature:** FT-04.01 Captura local e detecção · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ter os pontos de referência da mão identificados durante a atividade para permitir análise do movimento sem inferir resultados clínicos.
- **Pendências registradas:** Biblioteca e limiares de confiança a validar.
- **Dependências:** US-042,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-043-CA01 | Detectar landmarks da mão em quadros válidos. | Não executado | A validar |
| US-043-CA02 | Sinalizar mão ausente ou oclusão sem fabricar coordenadas. | Não executado | A validar |
| US-043-CA03 | Não emitir medida quando a detecção for insuficiente. | Não executado | A validar |
| US-043-CA04 | Registrar versão do algoritmo e qualidade para a evidência derivada. | Não executado | A validar |

### US-044 — Identificar e validar lateralidade

- **Feature:** FT-04.02 Lateralidade e calibração · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero distinguir a mão observada da mão prescrita para evitar contabilização incorreta.
- **Pendências registradas:** Critérios de confiança da classificação.
- **Dependências:** US-019,US-043

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-044-CA01 | Identificar lateralidade observada ou desconhecida. | Não executado | A validar |
| US-044-CA02 | Comparar com a lateralidade da versão da prescrição. | Não executado | Evidência parcial |
| US-044-CA03 | Preservar e sinalizar divergência sem contar como cumprimento. | Não executado | Evidência parcial |
| US-044-CA04 | Testar espelhamento da câmera, mão divergente e lateralidade indeterminada. | Não executado | A validar |

### US-045 — Calibrar captura de movimento

- **Feature:** FT-04.02 Lateralidade e calibração · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero calibrar a captura antes da execução para obter observações tecnicamente válidas.
- **Pendências registradas:** Protocolo e limiares experimentais a validar.
- **Dependências:** US-043,US-044,US-029

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-045-CA01 | Orientar calibração de modo acessível. | Não executado | A validar |
| US-045-CA02 | Registrar resultado, método e versão da calibração. | Não executado | A validar |
| US-045-CA03 | Bloquear contagem com calibração inválida ou ausente. | Não executado | Evidência parcial |
| US-045-CA04 | Permitir nova tentativa ou autorrelato sem criar medida artificial. | Não executado | A validar |

### US-046 — Detectar abertura e fechamento da mão

- **Feature:** FT-04.03 Movimentos, ciclos e índice · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ter abertura e fechamento identificados durante a atividade para receber retorno sobre movimentos observados.
- **Pendências registradas:** Limiar e janela temporal do algoritmo a validar.
- **Dependências:** US-043,US-045

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-046-CA01 | Identificar estados aberto e fechado conforme protocolo versionado. | Não executado | Evidência parcial |
| US-046-CA02 | Tratar transições ambíguas como desconhecidas. | Não executado | A validar |
| US-046-CA03 | Não classificar quadros de baixa qualidade como movimento válido. | Não executado | A validar |
| US-046-CA04 | Emitir somente observações rastreáveis com referência à calibração. | Não executado | A validar |

### US-047 — Contabilizar ciclos válidos de movimento

- **Feature:** FT-04.03 Movimentos, ciclos e índice · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ter somente ciclos completos e válidos contabilizados para acompanhar a execução da prescrição.
- **Pendências registradas:** Semântica exata dos eventos no CL06.3.
- **Dependências:** US-019,US-044,US-045,US-046

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-047-CA01 | Contar um ciclo completo aceito uma única vez. | Não executado | Evidência parcial |
| US-047-CA02 | Não contar ciclo incompleto, duplicado, divergente ou sem calibração válida. | Não executado | Evidência parcial |
| US-047-CA03 | Limitar contagem à dose prescrita e aos limites técnicos versionados. | Não executado | Evidência parcial |
| US-047-CA04 | Preservar observações descartadas com motivo sem convertê-las em cumprimento. | Não executado | A validar |

### US-048 — Calcular índice adimensional de abertura

- **Feature:** FT-04.03 Movimentos, ciclos e índice · **Fatia:** S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar um índice experimental de abertura da mão para acompanhar a medida sem confundi-la com ângulo ou recuperação.
- **Pendências registradas:** Fórmula, escala e protocolo a definir e validar; índice experimental apesar da prioridade P0 do requisito.
- **Dependências:** US-043,US-045,US-049

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-048-CA01 | Calcular índice somente com entradas válidas pelo método versionado. | Não executado | A validar |
| US-048-CA02 | Identificar unidade como adimensional e natureza experimental. | Não executado | A validar |
| US-048-CA03 | Apresentar qualidade, limitações e incerteza conforme calibração. | Não executado | A validar |
| US-048-CA04 | Não converter índice em graus ou percentual de recuperação. | Não executado | A validar |

### US-049 — Avaliar qualidade da observação

- **Feature:** FT-04.04 Qualidade, métricas e comparabilidade · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero conhecer a qualidade das observações capturadas para interpretar corretamente as limitações da sessão.
- **Pendências registradas:** Categorias e critérios quantitativos a validar.
- **Dependências:** US-043,US-045

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-049-CA01 | Classificar qualidade conforme categorias e regras versionadas. | Não executado | A validar |
| US-049-CA02 | Identificar ausência de mão, oclusão ou captura insuficiente. | Não executado | A validar |
| US-049-CA03 | Não transformar baixa qualidade em valor zero ou não execução. | Não executado | A validar |
| US-049-CA04 | Registrar limitações e manter incerteza nula quando não calibrada. | Não executado | A validar |

### US-050 — Consolidar métricas por sessão

- **Feature:** FT-04.04 Qualidade, métricas e comparabilidade · **Fatia:** S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar métricas motoras separadas por sessão para examinar o desempenho observado com contexto.
- **Pendências registradas:** Catálogo e pré-condições de fatos no CL06.3.
- **Dependências:** US-047,US-049,US-048,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-050-CA01 | Vincular métricas à sessão, paciente e versão da prescrição. | Não executado | A validar |
| US-050-CA02 | Separar contagem, amplitude, índice e ângulo por unidade e método. | Não executado | A validar |
| US-050-CA03 | Incluir qualidade, limitações e origem sem misturar relato com medida. | Não executado | A validar |
| US-050-CA04 | Não publicar automaticamente nem substituir valores ausentes por zero. | Não executado | A validar |

### US-051 — Garantir comparabilidade das medidas motoras

- **Feature:** FT-04.04 Qualidade, métricas e comparabilidade · **Fatia:** S2/S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero comparar somente medidas metodologicamente compatíveis para evitar interpretações indevidas da evolução.
- **Pendências registradas:** Representação de dados desconhecidos e protocolos comparáveis.
- **Dependências:** US-050,US-017

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-051-CA01 | Registrar as dez dimensões de compatibilidade. | Não executado | Evidência parcial |
| US-051-CA02 | Comparar somente medidas com todas as dimensões compatíveis. | Não executado | Evidência parcial |
| US-051-CA03 | Separar séries incompatíveis e explicar a diferença. | Não executado | Evidência parcial |
| US-051-CA04 | Não calcular diferença clínica a partir de medidas incompatíveis. | Não executado | Evidência parcial |

### US-052 — Registrar medida instrumental manual

- **Feature:** FT-04.05 Medidas instrumentais e ângulo experimental · **Fatia:** S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar uma medida obtida com instrumento manual para preservar a fonte profissional distinta do sensor.
- **Pendências registradas:** Instrumentos e unidades aceitos a confirmar com terapeutas.
- **Dependências:** US-017,US-010,US-005

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-052-CA01 | Registrar valor, unidade, instrumento/método, lateralidade, data e autoria. | Não executado | Evidência parcial |
| US-052-CA02 | Vincular medida à avaliação e paciente autorizados. | Não executado | Evidência parcial |
| US-052-CA03 | Não confundir medida declarada com medida automática. | Não executado | Evidência parcial |
| US-052-CA04 | Criar nova versão ao corrigir e impedir comparação incompatível. | Não executado | A validar |

### US-053 — Estimar ângulo de movimento experimental

- **Feature:** FT-04.05 Medidas instrumentais e ângulo experimental · **Fatia:** S5 · **Prioridade:** P0 experimental · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar estimativas angulares experimentais identificadas para avaliar a viabilidade técnica sem alegação clínica.
- **Pendências registradas:** Método angular, referência instrumental e critérios de erro a definir no protocolo.
- **Dependências:** US-045,US-049,US-052

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-053-CA01 | Identificar método, unidade em graus, algoritmo, qualidade e limitações. | Não executado | Fora da fatia |
| US-053-CA02 | Não apresentar estimativa sem entradas/calibração válidas. | Não executado | Fora da fatia |
| US-053-CA03 | Separar ângulo automático do índice adimensional e da medida instrumental. | Não executado | Fora da fatia |
| US-053-CA04 | Restringir ensaios a dados sintéticos ou voluntários saudáveis autorizados e registrar resultado do protocolo. | Não executado | Fora da fatia |

### US-054 — Reconstruir visualmente movimento observado

- **Feature:** FT-04.06 Análise e visualização avançadas (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero visualizar uma reconstrução de movimentos disponíveis para examinar a sequência observada com suas limitações.
- **Pendências registradas:** Representação, retenção e utilidade a validar em P1.
- **Dependências:** US-043,US-049,US-050

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-054-CA01 | Reconstruir somente dados de movimento autorizados e disponíveis. | Não executado | Fora da fatia |
| US-054-CA02 | Indicar lacunas e qualidade sem completar movimento desconhecido. | Não executado | Fora da fatia |
| US-054-CA03 | Não depender de gravação integral. | Não executado | Fora da fatia |
| US-054-CA04 | Preservar versão e origem da reconstrução. | Não executado | Fora da fatia |

### US-055 — Sobrepor referências visuais do movimento

- **Feature:** FT-04.06 Análise e visualização avançadas (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como paciente, quero visualizar referências sobre o movimento detectado para compreender a orientação da atividade.
- **Pendências registradas:** Tipo de referência e usabilidade a validar.
- **Dependências:** US-042,US-043,US-029

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-055-CA01 | Exibir sobreposição apenas quando captura disponível e autorizada. | Não executado | Fora da fatia |
| US-055-CA02 | Distinguir referência de observação real. | Não executado | Fora da fatia |
| US-055-CA03 | Permitir desativar a sobreposição sem alterar dose. | Não executado | Fora da fatia |
| US-055-CA04 | Oferecer alternativa acessível sem câmera. | Não executado | Fora da fatia |

### US-056 — Calcular velocidade e regularidade experimental

- **Feature:** FT-04.06 Análise e visualização avançadas (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero consultar medidas de velocidade e regularidade para examinar características adicionais do movimento.
- **Pendências registradas:** Definições, unidades e validação experimental pendentes.
- **Dependências:** US-047,US-049,US-051

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-056-CA01 | Calcular somente a partir de dados temporais válidos. | Não executado | Fora da fatia |
| US-056-CA02 | Registrar método, unidade, qualidade e algoritmo. | Não executado | Fora da fatia |
| US-056-CA03 | Identificar lacunas e não inventar medidas. | Não executado | Fora da fatia |
| US-056-CA04 | Separar métricas de indicadores clínicos e respeitar compatibilidade. | Não executado | Fora da fatia |

### US-057 — Registrar mensuração remota de movimento

- **Feature:** FT-04.06 Análise e visualização avançadas (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero consultar medidas de movimento em contexto remoto para acompanhar observações autorizadas à distância.
- **Pendências registradas:** Arquitetura de captura remota e política de transmissão a aprovar em P1.
- **Dependências:** US-050,US-051,US-020

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-057-CA01 | Identificar modalidade, origem e método de mensuração. | Não executado | Fora da fatia |
| US-057-CA02 | Preservar qualidade e limitações da captura remota. | Não executado | Fora da fatia |
| US-057-CA03 | Impedir mistura com medidas incompatíveis. | Não executado | Fora da fatia |
| US-057-CA04 | Restringir acesso e não exigir gravação integral ou transmissão sem autorização. | Não executado | Fora da fatia |


## EP-05 — Play

Atividades terapêuticas interativas. Fatia S1/S2.

### US-058 — Executar atividade Organizar a mesa

- **Feature:** FT-05.01 Atividade, integração e prescrição · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero realizar a atividade interativa Organizar a mesa para praticar a tarefa prescrita em ambiente acessível.
- **Pendências registradas:** Elementos visuais e instruções a validar com terapeutas.
- **Dependências:** US-028,US-029,US-030,US-031

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-058-CA01 | Disponibilizar a atividade somente quando prescrita. | Não executado | Evidência parcial |
| US-058-CA02 | Permitir execução com câmera ou alternativa sem câmera. | Não executado | Evidência parcial |
| US-058-CA03 | Apresentar objetivo e instruções sem competição, punição ou ranking. | Não executado | Evidência parcial |
| US-058-CA04 | Preservar execução parcial, pausa e finalização. | Não executado | Evidência parcial |

### US-059 — Integrar atividade com ciclos de Motion

- **Feature:** FT-05.01 Atividade, integração e prescrição · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ver o avanço da atividade a partir de ciclos válidos para receber retorno coerente com o movimento observado.
- **Pendências registradas:** Contrato de eventos de integração a congelar no CL06.3.
- **Dependências:** US-058,US-047

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-059-CA01 | Avançar uma vez por ciclo aceito. | Não executado | A validar |
| US-059-CA02 | Não avançar por duplicatas ou ciclos inválidos. | Não executado | A validar |
| US-059-CA03 | Não simular captura automática em modo manual. | Não executado | Evidência parcial |
| US-059-CA04 | Preservar referência do ciclo à sessão e versão da prescrição. | Não executado | Evidência parcial |

### US-060 — Respeitar a dose prescrita na atividade

- **Feature:** FT-05.01 Atividade, integração e prescrição · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero garantir que a atividade respeite a prescrição para manter controle profissional da dose.
- **Pendências registradas:** Política de retomada após mudança de prescrição a confirmar.
- **Dependências:** US-019,US-058,US-047

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-060-CA01 | Carregar exercício, lateralidade, séries, repetições e versão da prescrição. | Não executado | Evidência parcial |
| US-060-CA02 | Impedir avanço além da dose e limites técnicos ≤10 séries, ≤100 repetições e produto ≤100. | Não executado | Evidência parcial |
| US-060-CA03 | Não alterar dose por adaptação visual, dificuldade ou ação do paciente. | Não executado | Evidência parcial |
| US-060-CA04 | Preservar a versão usada na sessão quando a prescrição mudar. | Não executado | Evidência parcial |

### US-061 — Demonstrar visualmente a atividade

- **Feature:** FT-05.02 Demonstração e instrução multimodal · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ver uma demonstração visual antes e durante a atividade para compreender como realizar a tarefa.
- **Pendências registradas:** Conteúdo demonstrativo e licença a validar.
- **Dependências:** US-058,US-029,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-061-CA01 | Exibir demonstração coerente com atividade prescrita. | Não executado | A validar |
| US-061-CA02 | Permitir repetir ou consultar instrução sem iniciar contagem. | Não executado | A validar |
| US-061-CA03 | Disponibilizar alternativa textual acessível. | Não executado | A validar |
| US-061-CA04 | Distinguir demonstração de desempenho observado. | Não executado | A validar |

### US-062 — Receber instruções sonoras da atividade

- **Feature:** FT-05.02 Demonstração e instrução multimodal · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ouvir instruções da atividade quando desejar para compreender a tarefa sem depender exclusivamente de leitura.
- **Pendências registradas:** Locução, conteúdo e mecanismo de áudio a definir.
- **Dependências:** US-061,US-029

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-062-CA01 | Disponibilizar instruções sonoras coerentes com as visuais. | Não executado | Fora da fatia |
| US-062-CA02 | Permitir ativar, desativar e repetir áudio. | Não executado | Fora da fatia |
| US-062-CA03 | Manter alternativa visual/textual quando áudio indisponível. | Não executado | Fora da fatia |
| US-062-CA04 | Não impedir execução sem som. | Não executado | Fora da fatia |

### US-063 — Receber feedback visual da execução

- **Feature:** FT-05.03 Feedback e progresso · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero receber retorno visual sobre o andamento da atividade para entender o resultado da interação sem punição.
- **Pendências registradas:** Símbolos e mensagens a validar com usuários.
- **Dependências:** US-058,US-059,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-063-CA01 | Exibir retorno de progresso coerente com eventos aceitos. | Não executado | A validar |
| US-063-CA02 | Distinguir estado incerto ou sem observação de erro do paciente. | Não executado | A validar |
| US-063-CA03 | Não usar somente cor nem competição ou punição. | Não executado | A validar |
| US-063-CA04 | Manter feedback manual claramente separado do automático. | Não executado | A validar |

### US-064 — Receber feedback sonoro opcional

- **Feature:** FT-05.03 Feedback e progresso · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero ativar ou desativar retorno sonoro para adequar a experiência às minhas preferências.
- **Pendências registradas:** Sons e preferência padrão a validar.
- **Dependências:** US-062,US-063

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-064-CA01 | Emitir feedback sonoro somente quando ativado. | Não executado | Fora da fatia |
| US-064-CA02 | Manter equivalente visual e acessível. | Não executado | Fora da fatia |
| US-064-CA03 | Não reproduzir feedback de sucesso para ciclo inválido ou duplicado. | Não executado | Fora da fatia |
| US-064-CA04 | Não alterar dose ou bloquear a tarefa por indisponibilidade de áudio. | Não executado | Fora da fatia |

### US-065 — Acompanhar progresso dentro da atividade

- **Feature:** FT-05.03 Feedback e progresso · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero acompanhar quanto da atividade foi realizado para entender o andamento da tarefa prescrita.
- **Pendências registradas:** Apresentação de séries e repetições a validar com usuários.
- **Dependências:** US-059,US-060,US-063

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-065-CA01 | Exibir progresso da atividade sem escore de recuperação. | Não executado | A validar |
| US-065-CA02 | Atualizar somente uma vez por ciclo aceito no modo câmera. | Não executado | A validar |
| US-065-CA03 | Identificar progresso manual/relatado como tal. | Não executado | A validar |
| US-065-CA04 | Preservar progresso parcial sem contabilizar o que não foi observado. | Não executado | A validar |

### US-066 — Pausar e parar a atividade interativa

- **Feature:** FT-05.04 Controle e acessibilidade · **Fatia:** S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero pausar ou parar a atividade com uma ação para interromper esforço quando necessário.
- **Pendências registradas:** Política de retomada após interrupção a ratificar.
- **Dependências:** US-034,US-033,US-058

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-066-CA01 | Disponibilizar parada imediata acessível em uma ação. | Não executado | A validar |
| US-066-CA02 | Interromper captura e contagem durante pausa/parada. | Não executado | A validar |
| US-066-CA03 | Preservar eventos e progresso parcial. | Não executado | A validar |
| US-066-CA04 | Respeitar interrupção por dor ou fadiga sem punição. | Não executado | A validar |

### US-067 — Adaptar interação às necessidades de acesso

- **Feature:** FT-05.04 Controle e acessibilidade · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero utilizar controles e orientações adaptados para executar a atividade com autonomia possível.
- **Pendências registradas:** Validar pictogramas e compreensão com usuários.
- **Dependências:** US-014,US-058,US-066

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-067-CA01 | Disponibilizar teclado, leitor de tela, contraste e alvos ampliados. | Não executado | A validar |
| US-067-CA02 | Permitir reduzir animações e utilizar alternativas sem voz/câmera. | Não executado | A validar |
| US-067-CA03 | Garantir parada em uma ação e zoom 200%. | Não executado | A validar |
| US-067-CA04 | Não modificar dose por preferências de acessibilidade. | Não executado | A validar |

### US-068 — Emitir eventos rastreáveis da atividade

- **Feature:** FT-05.05 Eventos rastreáveis · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como arquiteto técnico, quero registrar eventos estruturados de Play para permitir verificação independente da execução.
- **Pendências registradas:** Tipos de eventos e pré-condições no CL06.3.
- **Dependências:** US-011,US-058,US-013

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-068-CA01 | Emitir eventos conformes ao contrato vigente, com id determinístico e contexto. | Não executado | Evidência parcial |
| US-068-CA02 | Separar execution_mode e data_origin. | Não executado | Evidência parcial |
| US-068-CA03 | Referenciar paciente, sessão e versão da prescrição. | Não executado | Evidência parcial |
| US-068-CA04 | Não produzir fatos diretamente nem sobrescrever histórico. | Não executado | Evidência parcial |

### US-069 — Disponibilizar biblioteca de atividades

- **Feature:** FT-05.06 Biblioteca e personalização (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero consultar uma biblioteca de atividades terapêuticas para selecionar tarefas adequadas ao acompanhamento.
- **Pendências registradas:** Conteúdo, curadoria e escopo a aprovar em P1.
- **Dependências:** US-019,US-058

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-069-CA01 | Listar atividades com descrição e versão. | Não executado | Fora da fatia |
| US-069-CA02 | Permitir seleção pelo terapeuta autorizado. | Não executado | Fora da fatia |
| US-069-CA03 | Respeitar escopo aprovado e não alterar prescrição automaticamente. | Não executado | Fora da fatia |
| US-069-CA04 | Manter rastreabilidade da atividade selecionada. | Não executado | Fora da fatia |

### US-070 — Personalizar apresentação das atividades

- **Feature:** FT-05.06 Biblioteca e personalização (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero personalizar aspectos de apresentação da atividade para adequar a experiência às necessidades do paciente.
- **Pendências registradas:** Parâmetros e permissões a definir em P1.
- **Dependências:** US-067,US-069,US-019

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-070-CA01 | Permitir ajustes de apresentação autorizados e versionados. | Não executado | Fora da fatia |
| US-070-CA02 | Preservar dose, limites e regras da prescrição. | Não executado | Fora da fatia |
| US-070-CA03 | Manter alternativas acessíveis. | Não executado | Fora da fatia |
| US-070-CA04 | Registrar alterações sem modificar sessões anteriores. | Não executado | Fora da fatia |


## EP-06 — Evidence

Verificação, rastreabilidade e revisão de evidências (motor interno). Fatia S1b.

### US-071 — Registrar evidências estruturadas

- **Feature:** FT-06.01 Registro, origem e autoria · **Fatia:** S1b · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como arquiteto técnico, quero registrar eventos estruturados em um ledger único para permitir derivação verificável de fatos.
- **Pendências registradas:** Detalhes de tipos de eventos e catálogo CL06.3; banco definitivo aberto.
- **Dependências:** US-011,US-009,US-013

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-071-CA01 | Validar eventos pelo esquema normativo vigente. | Não executado | Aprovado técnico |
| US-071-CA02 | Registrar eventos append-only e encadeados por hash. | Não executado | Aprovado técnico |
| US-071-CA03 | Rejeitar estruturas inválidas sem criar fato. | Não executado | Evidência parcial |
| US-071-CA04 | Tratar reenvios idempotentes e conflitos explicitamente. | Não executado | Aprovado técnico |

### US-072 — Preservar origem das evidências

- **Feature:** FT-06.01 Registro, origem e autoria · **Fatia:** S1b · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero identificar a origem de cada evidência para distinguir observação, medida, relato e simulação.
- **Pendências registradas:** Enumerações e fontes permitidas no contrato.
- **Dependências:** US-071,US-008

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-072-CA01 | Preservar fonte e modalidade sem confundir execution_mode e data_origin. | Não executado | Aprovado técnico |
| US-072-CA02 | Separar relato, observação e medida por tipo e origem. | Não executado | Evidência parcial |
| US-072-CA03 | Rejeitar origem inválida ou ausente quando obrigatória. | Não executado | Aprovado técnico |
| US-072-CA04 | Exibir origem e limitações no contexto da revisão. | Não executado | Evidência parcial |

### US-073 — Registrar autoria e tempo das evidências

- **Feature:** FT-06.01 Registro, origem e autoria · **Fatia:** S1b · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero identificar autoria e temporalidade dos registros para rastrear a responsabilidade sobre a evidência.
- **Pendências registradas:** Semântica temporal e tolerância de relógio no contrato.
- **Dependências:** US-071,US-002,US-010

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-073-CA01 | Vincular evento à identidade ou produtor autorizado e tempo conforme contrato. | Não executado | Evidência parcial |
| US-073-CA02 | Preservar autoria original em sincronização e correção. | Não executado | A validar |
| US-073-CA03 | Distinguir tempo de ocorrência e recebimento quando previsto. | Não executado | A validar |
| US-073-CA04 | Rejeitar metadados ausentes ou inválidos sem inventar autoria. | Não executado | Evidência parcial |

### US-074 — Verificar fatos deterministicamente

- **Feature:** FT-06.02 Verificação, divergências e incerteza · **Fatia:** S1b · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como arquiteto técnico, quero recomputar fatos tipados por um único verificador normativo para impedir aceitação de fatos sem respaldo.
- **Pendências registradas:** Pré-condições dos novos fatos e inventário dos probes no CL06.3.
- **Dependências:** US-071,US-072,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-074-CA01 | Recomputar resultado pelo catálogo fechado vigente e conjunto exato de evidências. | Não executado | Aprovado técnico |
| US-074-CA02 | Rejeitar tipo, valor, referência ou evidência incompatível. | Não executado | Aprovado técnico |
| US-074-CA03 | Rejeitar os 16 probes A05 e reproduzir regressões P5/P6 (falha antes, aprovação dos testes após correção). | Não executado | Evidência parcial |
| US-074-CA04 | Recusar relato superado e evitar implementação normativa concorrente. | Não executado | Aprovado técnico |

### US-075 — Identificar divergências de evidência

- **Feature:** FT-06.02 Verificação, divergências e incerteza · **Fatia:** S1b · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero conhecer divergências entre observações e prescrição para avaliar situações sem ocultar registros.
- **Pendências registradas:** Tipos de divergência e precedência por contrato.
- **Dependências:** US-074,US-072

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-075-CA01 | Preservar observação divergente com motivo e referência. | Não executado | Evidência parcial |
| US-075-CA02 | Não contabilizar lateralidade divergente como cumprimento. | Não executado | Evidência parcial |
| US-075-CA03 | Sinalizar conflito entre relatos ou fontes sem resolver por inferência clínica. | Não executado | Evidência parcial |
| US-075-CA04 | Exibir divergência na revisão contextual. | Não executado | Evidência parcial |

### US-076 — Representar limitações e incerteza

- **Feature:** FT-06.02 Verificação, divergências e incerteza · **Fatia:** S1b · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero visualizar limitações e insuficiência de evidência para evitar interpretar ausência de observação como ausência de execução.
- **Pendências registradas:** Categorias e representação de incerteza no catálogo.
- **Dependências:** US-074,US-072

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-076-CA01 | Retornar insuficiência quando evidência necessária estiver ausente. | Não executado | Evidência parcial |
| US-076-CA02 | Não converter desconhecido em zero ou não execução. | Não executado | Evidência parcial |
| US-076-CA03 | Preservar qualidade, método e limitações da fonte. | Não executado | Evidência parcial |
| US-076-CA04 | Não atribuir incerteza quantitativa sem calibração validada. | Não executado | Evidência parcial |

### US-077 — Rastrear fatos até evidências e registros

- **Feature:** FT-06.03 Rastreabilidade contextual · **Fatia:** S1b · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar a origem de cada fato no contexto clínico para verificar como foi obtido sem acessar painéis técnicos.
- **Pendências registradas:** Detalhe de UX da rastreabilidade a validar.
- **Dependências:** US-074,US-073,US-005

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-077-CA01 | Referenciar evidências exatas e versões das entidades utilizadas. | Não executado | Evidência parcial |
| US-077-CA02 | Permitir navegação contextual para fontes autorizadas. | Não executado | Evidência parcial |
| US-077-CA03 | Mostrar tipo, método e origem sem expor dados de terceiros. | Não executado | Evidência parcial |
| US-077-CA04 | Impedir publicação de indicador sem rastreabilidade. | Não executado | Evidência parcial |

### US-078 — Revisar fatos individualmente em contexto

- **Feature:** FT-06.04 Revisão, decisão e correção · **Fatia:** S1b/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero revisar cada fato com suas evidências no contexto do paciente para decidir se é apropriado para publicação.
- **Pendências registradas:** Tempo de revisão ≤3 min semanal é hipótese a validar, não garantia.
- **Dependências:** US-077,US-076,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-078-CA01 | Exibir fato, fonte, limitações, divergências e contexto autorizados. | Não executado | Bloqueado |
| US-078-CA02 | Vincular revisão individual ao content_hash exato do fato. | Não executado | Aprovado técnico |
| US-078-CA03 | Não aceitar revisão desatualizada após alteração do conteúdo. | Não executado | Aprovado técnico |
| US-078-CA04 | Oferecer interface acessível sem painel técnico obrigatório. | Não executado | Bloqueado |

### US-079 — Aprovar ou rejeitar fatos revisados

- **Feature:** FT-06.04 Revisão, decisão e correção · **Fatia:** S1b/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero aprovar ou rejeitar individualmente fatos verificados para controlar quais informações podem integrar a evolução.
- **Pendências registradas:** Motivos de rejeição e fluxo de correção a confirmar.
- **Dependências:** US-078,US-010

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-079-CA01 | Permitir decisão apenas ao terapeuta autorizado. | Não executado | Aprovado técnico |
| US-079-CA02 | Registrar decisão, autoria, tempo e hash do conteúdo. | Não executado | Aprovado técnico |
| US-079-CA03 | Impedir publicação automatizada do fato rejeitado ou não revisado. | Não executado | Aprovado técnico |
| US-079-CA04 | Preservar decisões anteriores e exigir nova revisão quando conteúdo mudar. | Não executado | Aprovado técnico |

### US-080 — Corrigir evidências e fatos com rastreabilidade

- **Feature:** FT-06.04 Revisão, decisão e correção · **Fatia:** S1b/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero corrigir registros ou relatos inconsistentes para manter histórico íntegro e evitar publicação desatualizada.
- **Pendências registradas:** Política de retenção e tipos de correção no CL06.3.
- **Dependências:** US-079,US-074,US-010

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-080-CA01 | Registrar correção como novo evento ou versão com referência ao anterior. | Não executado | Evidência parcial |
| US-080-CA02 | Preservar original conforme retenção. | Não executado | Evidência parcial |
| US-080-CA03 | Recomputar fato afetado e invalidar aprovação de conteúdo alterado. | Não executado | Evidência parcial |
| US-080-CA04 | Recusar relato superado como evidência vigente. | Não executado | Aprovado técnico |

### US-081 — Verificar integridade do ledger e dos fatos

- **Feature:** FT-06.05 Integridade e publicação controlada · **Fatia:** S1b · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como arquiteto técnico, quero verificar integridade dos registros e referências para detectar adulteração e inconsistência sem alegar autenticidade.
- **Pendências registradas:** Regras de canonicalização e versões conforme pacote aprovado.
- **Dependências:** US-071,US-011,US-012

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-081-CA01 | Validar cadeia de hash por stream, event_id e content_hash conforme vetores. | Não executado | Aprovado técnico |
| US-081-CA02 | Detectar quebra de cadeia, alteração ou referência inválida. | Não executado | Aprovado técnico |
| US-081-CA03 | Preservar cadeia histórica sem reescrita. | Não executado | Evidência parcial |
| US-081-CA04 | Distinguir integridade criptográfica de autenticidade da fonte. | Não executado | A validar |

### US-082 — Controlar publicação de fatos verificados e revisados

- **Feature:** FT-06.05 Integridade e publicação controlada · **Fatia:** S1b/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero publicar somente fatos autorizados e revisados para garantir que a evolução apresentada seja confiável.
- **Pendências registradas:** Templates e catálogo de fatos a ratificar; sem publicação automática por LLM.
- **Dependências:** US-074,US-079,US-081,US-005

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-082-CA01 | Exigir verificação válida, aprovação individual vigente e autorização por vínculo. | Não executado | Aprovado técnico |
| US-082-CA02 | Bloquear fato rejeitado, não revisado ou hash divergente. | Não executado | Aprovado técnico |
| US-082-CA03 | Gerar saída descritiva por template sem inferência clínica automática. | Não executado | Aprovado técnico |
| US-082-CA04 | Manter registro da publicação e referências para Progress. | Não executado | Evidência parcial |

### US-083 — Consolidar evidência longitudinal avançada

- **Feature:** FT-06.06 Evidência longitudinal e exportação (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero consultar relações longitudinais entre evidências autorizadas para investigar o contexto da evolução sem inferência automática.
- **Pendências registradas:** Escopo adicional e formatos a definir em P1.
- **Dependências:** US-077,US-082,US-051

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-083-CA01 | Selecionar somente evidências autorizadas e fatos publicados quando aplicável. | Não executado | Fora da fatia |
| US-083-CA02 | Separar séries incompatíveis conforme dez dimensões. | Não executado | Fora da fatia |
| US-083-CA03 | Preservar referências, versões e limitações. | Não executado | Fora da fatia |
| US-083-CA04 | Não produzir diagnóstico, escore global ou conclusão clínica automática. | Não executado | Fora da fatia |

### US-084 — Exportar evidências autorizadas

- **Feature:** FT-06.06 Evidência longitudinal e exportação (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero exportar registros e evidências autorizados para utilizar informações rastreáveis em documentação profissional.
- **Pendências registradas:** Formatos, conteúdo permitido e retenção a aprovar em P1.
- **Dependências:** US-077,US-082,US-007

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-084-CA01 | Restringir exportação ao vínculo e permissões vigentes. | Não executado | Fora da fatia |
| US-084-CA02 | Identificar origem, autoria, versões e limitações. | Não executado | Fora da fatia |
| US-084-CA03 | Não incluir dados de terceiros, conteúdo rejeitado como publicado ou dados sem autorização. | Não executado | Fora da fatia |
| US-084-CA04 | Registrar exportação e respeitar política de privacidade e retenção. | Não executado | Fora da fatia |


## EP-07 — Progress

Histórico e evolução funcional. Fatia S1/S3.

### US-085 — Consultar referência inicial

- **Feature:** FT-07.01 Referência inicial, histórico e reavaliação · **Fatia:** S1/S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar a avaliação inicial para estabelecer a referência da evolução funcional.
- **Pendências registradas:** Instrumentos e campos da avaliação.
- **Dependências:** US-017,US-005

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-085-CA01 | Exibir avaliação e versão de origem. | Não executado | A validar |
| US-085-CA02 | Identificar data, instrumento, fonte e unidade quando aplicável. | Não executado | A validar |
| US-085-CA03 | Sinalizar ausência de referência sem inventar valores. | Não executado | A validar |
| US-085-CA04 | Restringir consulta a vínculo autorizado. | Não executado | A validar |

### US-086 — Consultar histórico de evolução

- **Feature:** FT-07.01 Referência inicial, histórico e reavaliação · **Fatia:** S1/S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar o histórico funcional para acompanhar mudanças ao longo do tempo.
- **Pendências registradas:** Filtros e intervalo padrão.
- **Dependências:** US-022,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-086-CA01 | Ordenar registros por data com fonte identificada. | Não executado | A validar |
| US-086-CA02 | Preservar versões anteriores. | Não executado | A validar |
| US-086-CA03 | Separar fatos publicados de registros declarados. | Não executado | A validar |
| US-086-CA04 | Bloquear acesso cruzado. | Não executado | Aprovado técnico |

### US-087 — Comparar observações compatíveis

- **Feature:** FT-07.02 Comparabilidade e gráficos motores · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero comparar medidas equivalentes para evitar interpretações indevidas.
- **Pendências registradas:** Política de apresentação de divergências.
- **Dependências:** US-051,US-085,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-087-CA01 | Validar as dez dimensões da chave de compatibilidade. | Não executado | Evidência parcial |
| US-087-CA02 | Separar séries com qualquer dimensão divergente e explicar motivo. | Não executado | Evidência parcial |
| US-087-CA03 | Não comparar dados ausentes como zero. | Não executado | Evidência parcial |
| US-087-CA04 | Manter fonte e versão de cada observação. | Não executado | Evidência parcial |

### US-088 — Visualizar gráficos motores

- **Feature:** FT-07.02 Comparabilidade e gráficos motores · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero visualizar medidas motoras ao longo do tempo para acompanhar tendências descritivas.
- **Pendências registradas:** Escolha de gráficos e rótulos.
- **Dependências:** US-087,US-050,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-088-CA01 | Exibir unidade, método e fonte. | Não executado | A validar |
| US-088-CA02 | Separar medidas incompatíveis. | Não executado | A validar |
| US-088-CA03 | Representar ausência ou baixa qualidade sem zero imputado. | Não executado | A validar |
| US-088-CA04 | Não apresentar percentual de recuperação nem inferência clínica. | Não executado | A validar |

### US-089 — Acompanhar assistência relatada e observada

- **Feature:** FT-07.03 Assistência, objetivos, participação e segurança · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar a assistência nas atividades para contextualizar a autonomia funcional.
- **Pendências registradas:** Categorias de assistência.
- **Dependências:** US-032,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-089-CA01 | Separar autorrelato de observação profissional. | Não executado | A validar |
| US-089-CA02 | Exibir contexto e origem. | Não executado | A validar |
| US-089-CA03 | Não inferir independência quando assistência é desconhecida. | Não executado | Aprovado técnico |
| US-089-CA04 | Restringir dados ao vínculo autorizado. | Não executado | A validar |

### US-090 — Acompanhar objetivos terapêuticos

- **Feature:** FT-07.03 Assistência, objetivos, participação e segurança · **Fatia:** S1/S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero acompanhar objetivos definidos para avaliar o progresso em relação às metas.
- **Pendências registradas:** Estados de objetivo.
- **Dependências:** US-018,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-090-CA01 | Exibir tarefa, critério, prazo e status. | Não executado | Lacuna por inspeção |
| US-090-CA02 | Vincular histórico à versão do objetivo. | Não executado | A validar |
| US-090-CA03 | Exigir confirmação profissional para objetivo alcançado. | Não executado | Aprovado técnico |
| US-090-CA04 | Não alterar objetivo automaticamente. | Não executado | A validar |

### US-091 — Acompanhar participação nas atividades

- **Feature:** FT-07.03 Assistência, objetivos, participação e segurança · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar a participação do paciente para entender a continuidade das atividades.
- **Pendências registradas:** Definição de denominadores e períodos.
- **Dependências:** US-031,US-035,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-091-CA01 | Separar sessões integrais, parciais e interrompidas. | Não executado | A validar |
| US-091-CA02 | Distinguir execução relatada de observada. | Não executado | A validar |
| US-091-CA03 | Representar ausência de evidência como desconhecida. | Não executado | A validar |
| US-091-CA04 | Não transformar participação em recuperação clínica. | Não executado | A validar |

### US-092 — Acompanhar dor fadiga e interrupções

- **Feature:** FT-07.03 Assistência, objetivos, participação e segurança · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar relatos de desconforto e interrupção para contextualizar as sessões.
- **Pendências registradas:** Escalas e categorias a validar.
- **Dependências:** US-033,US-034,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-092-CA01 | Exibir registros de dor, fadiga e motivo da parada. | Não executado | A validar |
| US-092-CA02 | Preservar ordem temporal e fonte. | Não executado | A validar |
| US-092-CA03 | Não interpretar relato como diagnóstico. | Não executado | A validar |
| US-092-CA04 | Diferenciar ausência de relato de ausência de sintomas. | Não executado | A validar |

### US-093 — Consultar linha do tempo funcional

- **Feature:** FT-07.04 Linha do tempo, rastreabilidade e visão do paciente · **Fatia:** S1/S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero visualizar a sequência de registros para acompanhar a trajetória terapêutica.
- **Pendências registradas:** Ordenação em empate e filtros.
- **Dependências:** US-086,US-020,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-093-CA01 | Exibir avaliações, objetivos, sessões e atendimentos com data. | Não executado | Evidência parcial |
| US-093-CA02 | Identificar modalidade e tipo do registro. | Não executado | Evidência parcial |
| US-093-CA03 | Permitir abrir a fonte autorizada. | Não executado | Evidência parcial |
| US-093-CA04 | Preservar eventos parciais e versões. | Não executado | Evidência parcial |

### US-094 — Consultar fonte contextual de indicadores

- **Feature:** FT-07.04 Linha do tempo, rastreabilidade e visão do paciente · **Fatia:** S1/S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero abrir a fonte de cada indicador para verificar como a informação foi produzida.
- **Pendências registradas:** Detalhamento visual dos metadados.
- **Dependências:** US-077,US-079,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-094-CA01 | Exibir origem, método e limitações. | Não executado | A validar |
| US-094-CA02 | Referenciar evento/fato e versão. | Não executado | A validar |
| US-094-CA03 | Mostrar decisão profissional quando aplicável. | Não executado | A validar |
| US-094-CA04 | Bloquear fontes não autorizadas. | Não executado | Aprovado técnico |

### US-095 — Consultar evolução simplificada

- **Feature:** FT-07.04 Linha do tempo, rastreabilidade e visão do paciente · **Fatia:** S1/S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero consultar minha evolução publicada para compreender meu acompanhamento.
- **Pendências registradas:** Validação de compreensão com usuários.
- **Dependências:** US-082,US-014,US-085

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-095-CA01 | Exibir somente dados próprios autorizados e publicados. | Não executado | Evidência parcial |
| US-095-CA02 | Usar linguagem e controles acessíveis. | Não executado | Evidência parcial |
| US-095-CA03 | Separar participação, assistência, objetivos e medidas. | Não executado | Evidência parcial |
| US-095-CA04 | Não apresentar escore global de recuperação. | Não executado | Evidência parcial |

### US-096 — Consultar reavaliação e diferenças descritivas

- **Feature:** FT-07.01 Referência inicial, histórico e reavaliação · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero visualizar a reavaliação comparada à referência para acompanhar mudanças registradas.
- **Pendências registradas:** Instrumentos comparáveis.
- **Dependências:** US-023,US-087

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-096-CA01 | Exibir referência anterior e reavaliação versionadas. | Não executado | A validar |
| US-096-CA02 | Comparar somente itens compatíveis. | Não executado | A validar |
| US-096-CA03 | Identificar fonte e limitações. | Não executado | A validar |
| US-096-CA04 | Não inferir melhora clínica automaticamente. | Não executado | A validar |

### US-097 — Visualizar reconstrução longitudinal

- **Feature:** FT-07.05 Visualizações, relatórios e análise avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero consultar reconstruções visuais autorizadas para contextualizar observações ao longo do tempo.
- **Pendências registradas:** Formato e retenção das reconstruções; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-054,US-094

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-097-CA01 | Exibir reconstruções com método e versão. | Não executado | Fora da fatia |
| US-097-CA02 | Identificar limitações e incompatibilidade. | Não executado | Fora da fatia |
| US-097-CA03 | Não representar estimativa como medida clínica validada. | Não executado | Fora da fatia |
| US-097-CA04 | Restringir acesso e respeitar consentimento. | Não executado | Fora da fatia |

### US-098 — Gerar relatórios visuais de evolução

- **Feature:** FT-07.05 Visualizações, relatórios e análise avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero gerar relatório visual autorizado para comunicar informações rastreáveis.
- **Pendências registradas:** Formato e público do relatório; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-088,US-094,US-084

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-098-CA01 | Usar somente registros autorizados. | Não executado | Fora da fatia |
| US-098-CA02 | Incluir fontes, períodos e unidades. | Não executado | Fora da fatia |
| US-098-CA03 | Separar séries incompatíveis e desconhecidos. | Não executado | Fora da fatia |
| US-098-CA04 | Registrar versão e autoria da emissão. | Não executado | Fora da fatia |

### US-099 — Obter análise longitudinal assistida

- **Feature:** FT-07.05 Visualizações, relatórios e análise avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero receber rascunhos sobre o histórico para apoiar revisão sem delegar decisões clínicas.
- **Pendências registradas:** Provedor, política e formato a ratificar; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-094,US-082,US-025

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-099-CA01 | Restringir contexto a registros autorizados. | Não executado | Fora da fatia |
| US-099-CA02 | Identificar lacunas e citar fontes. | Não executado | Fora da fatia |
| US-099-CA03 | Exigir confirmação antes de incorporar ao registro. | Não executado | Fora da fatia |
| US-099-CA04 | Permitir rejeição e alternativa manual sem inferência clínica autônoma. | Não executado | Fora da fatia |


## EP-08 — Intelligence

IA, transcrição e documentação assistida (motor interno). Fatia S4.

### US-100 — Transcrever ditado experimental

- **Feature:** FT-08.01 Transcrição, extração e voz experimental · **Fatia:** S4 · **Prioridade:** P0 experimental · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero transcrever meu ditado autorizado para reduzir digitação sem perder controle.
- **Pendências registradas:** Provedor, retenção e protocolo experimental.
- **Dependências:** US-006,US-007,US-025

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-100-CA01 | Exigir consentimento explícito de microfone. | Não executado | Fora da fatia |
| US-100-CA02 | Identificar resultado como rascunho experimental. | Não executado | Fora da fatia |
| US-100-CA03 | Não reter áudio bruto por padrão. | Não executado | Fora da fatia |
| US-100-CA04 | Permitir cancelar e registrar manualmente se falhar. | Não executado | Fora da fatia |

### US-101 — Extrair dados estruturados de texto

- **Feature:** FT-08.01 Transcrição, extração e voz experimental · **Fatia:** S4 · **Prioridade:** P0 experimental · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero obter campos sugeridos do relato para reduzir trabalho de estruturação.
- **Pendências registradas:** Campos e modelo experimental.
- **Dependências:** US-100,US-011

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-101-CA01 | Validar saída contra esquema. | Não executado | Fora da fatia |
| US-101-CA02 | Preservar negação, lateralidade, fonte e autoria. | Não executado | Fora da fatia |
| US-101-CA03 | Marcar ausências como desconhecidas. | Não executado | Fora da fatia |
| US-101-CA04 | Não gravar entidade ou fato antes da confirmação. | Não executado | Fora da fatia |

### US-102 — Preencher formulários de forma assistida

- **Feature:** FT-08.02 Preenchimento, lacunas, ambiguidades e contexto · **Fatia:** S4 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero receber sugestões em campos do formulário para reduzir retrabalho mantendo autoria.
- **Pendências registradas:** Mapeamento de campos.
- **Dependências:** US-101,US-021

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-102-CA01 | Mostrar campo sugerido e fonte. | Não executado | Fora da fatia |
| US-102-CA02 | Não sobrescrever edição humana sem confirmação. | Não executado | Fora da fatia |
| US-102-CA03 | Validar campos antes de salvar. | Não executado | Fora da fatia |
| US-102-CA04 | Permitir preenchimento inteiramente manual. | Não executado | Fora da fatia |

### US-103 — Identificar informações ausentes

- **Feature:** FT-08.02 Preenchimento, lacunas, ambiguidades e contexto · **Fatia:** S4 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero identificar lacunas no relato para evitar preenchimento inventado.
- **Pendências registradas:** Obrigatoriedade por instrumento.
- **Dependências:** US-011,US-101

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-103-CA01 | Sinalizar campos obrigatórios ausentes. | Não executado | Fora da fatia |
| US-103-CA02 | Manter desconhecido distinto de zero e negativo. | Não executado | Fora da fatia |
| US-103-CA03 | Não completar lacunas sem fonte. | Não executado | Fora da fatia |
| US-103-CA04 | Permitir completar manualmente ou manter ausência quando permitido. | Não executado | Fora da fatia |

### US-104 — Identificar ambiguidades no relato

- **Feature:** FT-08.02 Preenchimento, lacunas, ambiguidades e contexto · **Fatia:** S4 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero receber indicação de ambiguidades para resolver interpretações conflitantes.
- **Pendências registradas:** Taxonomia de ambiguidades.
- **Dependências:** US-101,US-103

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-104-CA01 | Marcar ambiguidades de autoria, lateralidade e negação. | Não executado | Fora da fatia |
| US-104-CA02 | Exibir trecho associado. | Não executado | Fora da fatia |
| US-104-CA03 | Não escolher interpretação silenciosamente. | Não executado | Fora da fatia |
| US-104-CA04 | Permitir correção ou rejeição. | Não executado | Fora da fatia |

### US-105 — Contextualizar informações funcionalmente

- **Feature:** FT-08.02 Preenchimento, lacunas, ambiguidades e contexto · **Fatia:** S4 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero relacionar sugestões ao contexto funcional autorizado para organizar o registro sem diagnóstico automático.
- **Pendências registradas:** Vocabulário funcional e esquema.
- **Dependências:** US-018,US-019,US-101

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-105-CA01 | Usar tarefa, objetivo e registro autorizado como contexto. | Não executado | Fora da fatia |
| US-105-CA02 | Preservar distinção entre fonte relatada e observada. | Não executado | Fora da fatia |
| US-105-CA03 | Não gerar diagnóstico nem alterar prescrição. | Não executado | Fora da fatia |
| US-105-CA04 | Sinalizar ausência de contexto. | Não executado | Fora da fatia |

### US-106 — Confirmar corrigir ou rejeitar sugestões

- **Feature:** FT-08.03 Confirmação humana e operação sem LLM · **Fatia:** S4 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero revisar rascunhos antes de salvar para manter controle sobre o registro clínico.
- **Pendências registradas:** Granularidade de confirmação.
- **Dependências:** US-101,US-010,US-082

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-106-CA01 | Exibir rascunho editável e fonte. | Não executado | Fora da fatia |
| US-106-CA02 | Exigir confirmação explícita do profissional. | Não executado | Fora da fatia |
| US-106-CA03 | Criar versão auditável com autoria da confirmação. | Não executado | Fora da fatia |
| US-106-CA04 | Impedir publicação direta por Intelligence. | Não executado | Fora da fatia |

### US-107 — Registrar relato do paciente por voz

- **Feature:** FT-08.01 Transcrição, extração e voz experimental · **Fatia:** S4 · **Prioridade:** P0 experimental · **Status oficial:** A validar
- **História:** Eu, como paciente, quero relatar atividade por voz opcional para comunicar minha experiência com menor digitação.
- **Pendências registradas:** Fluxo de confirmação e acessibilidade.
- **Dependências:** US-039,US-100,US-106

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-107-CA01 | Solicitar consentimento de microfone. | Não executado | Fora da fatia |
| US-107-CA02 | Apresentar transcrição como rascunho e permitir correção ou descarte. | Não executado | Fora da fatia |
| US-107-CA03 | Preservar origem de autorrelato e não confundir com sensor. | Não executado | Fora da fatia |
| US-107-CA04 | Exigir confirmação profissional para incorporação clínica e oferecer alternativa sem voz. | Não executado | Fora da fatia |

### US-108 — Utilizar funções essenciais sem LLM

- **Feature:** FT-08.03 Confirmação humana e operação sem LLM · **Fatia:** S4 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero realizar tarefas mesmo quando IA estiver indisponível para garantir continuidade do atendimento.
- **Pendências registradas:** Timeout e política de recuperação.
- **Dependências:** US-011,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-108-CA01 | Disponibilizar formulários e relatos manuais. | Não executado | Evidência parcial |
| US-108-CA02 | Não bloquear gravação válida por falha do modelo. | Não executado | Evidência parcial |
| US-108-CA03 | Informar falha sem expor dados sensíveis. | Não executado | A validar |
| US-108-CA04 | Testar indisponibilidade e saída inválida. | Não executado | A validar |

### US-109 — Gerar rascunhos de resumos

- **Feature:** FT-08.04 Documentação e comunicação assistida avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero receber resumos de registros autorizados para reduzir trabalho de documentação.
- **Pendências registradas:** Tipos e templates de resumo; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-106,US-094,US-108

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-109-CA01 | Identificar fontes e período. | Não executado | Fora da fatia |
| US-109-CA02 | Preservar negações e lacunas. | Não executado | Fora da fatia |
| US-109-CA03 | Não adicionar fatos não documentados. | Não executado | Fora da fatia |
| US-109-CA04 | Exigir revisão e permitir alternativa manual. | Não executado | Fora da fatia |

### US-110 — Sugerir perguntas para reavaliação

- **Feature:** FT-08.04 Documentação e comunicação assistida avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero receber perguntas sugeridas para preparar reavaliações com base em lacunas.
- **Pendências registradas:** Escopo e vocabulário das sugestões; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-103,US-105,US-106

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-110-CA01 | Referenciar lacuna ou objetivo registrado. | Não executado | Fora da fatia |
| US-110-CA02 | Identificar sugestões como rascunho. | Não executado | Fora da fatia |
| US-110-CA03 | Não recomendar diagnóstico ou alteração automática. | Não executado | Fora da fatia |
| US-110-CA04 | Permitir editar ou rejeitar. | Não executado | Fora da fatia |

### US-111 — Gerar análise contextual assistida

- **Feature:** FT-08.04 Documentação e comunicação assistida avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero receber análise descritiva preliminar para facilitar revisão de informações clínicas.
- **Pendências registradas:** Método de avaliação de qualidade; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-105,US-106,US-087

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-111-CA01 | Separar observação, relato e medida. | Não executado | Fora da fatia |
| US-111-CA02 | Citar fontes e sinalizar incompatibilidades. | Não executado | Fora da fatia |
| US-111-CA03 | Não concluir recuperação ou diagnóstico. | Não executado | Fora da fatia |
| US-111-CA04 | Exigir confirmação humana antes de uso clínico. | Não executado | Fora da fatia |

### US-112 — Personalizar comunicação assistida

- **Feature:** FT-08.04 Documentação e comunicação assistida avançada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero adaptar rascunhos de comunicação ao paciente para facilitar compreensão sem alterar conteúdo clínico.
- **Pendências registradas:** Preferências e canais autorizados; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-106,US-108,US-029

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-112-CA01 | Preservar dose, significado e fonte. | Não executado | Fora da fatia |
| US-112-CA02 | Usar linguagem acessível sem inventar orientação. | Não executado | Fora da fatia |
| US-112-CA03 | Exigir revisão antes de disponibilizar. | Não executado | Fora da fatia |
| US-112-CA04 | Manter alternativa manual. | Não executado | Fora da fatia |


## EP-09 — Access

Acessibilidade transversal. Fatia S0–S6.

### US-113 — Disponibilizar interface visual simples

- **Feature:** FT-09.01 Interface visual, ícones, controles e símbolos · **Fatia:** S0/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero navegar por uma interface visual consistente para executar tarefas com menor esforço.
- **Pendências registradas:** Validação de usabilidade e navegação.
- **Dependências:** US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-113-CA01 | Aplicar padrão visual aos dois perfis. | Não executado | Evidência parcial |
| US-113-CA02 | Manter funções principais acessíveis em meta de dois toques salvo segurança ou calibração. | Não executado | A validar |
| US-113-CA03 | Exibir instruções claras e não depender apenas de cor. | Não executado | Evidência parcial |
| US-113-CA04 | Testar jornadas principais com usuários. | Não executado | Bloqueado |

### US-114 — Rotular ícones e controles

- **Feature:** FT-09.01 Interface visual, ícones, controles e símbolos · **Fatia:** S0/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero identificar ações por ícones e textos para evitar ambiguidades.
- **Pendências registradas:** Biblioteca e licenças de ícones.
- **Dependências:** US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-114-CA01 | Exibir rótulos visíveis consistentes. | Não executado | Evidência parcial |
| US-114-CA02 | Fornecer nome acessível para cada controle. | Não executado | Evidência parcial |
| US-114-CA03 | Não usar ícone isolado para ação crítica. | Não executado | Evidência parcial |
| US-114-CA04 | Validar compreensão e navegação por leitor de tela. | Não executado | Bloqueado |

### US-115 — Disponibilizar controles ampliados

- **Feature:** FT-09.01 Interface visual, ícones, controles e símbolos · **Fatia:** S0/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero acionar controles com facilidade para reduzir dificuldades motoras.
- **Pendências registradas:** Exceções de layout a validar.
- **Dependências:** US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-115-CA01 | Usar alvos preferencialmente de 48×48 CSS px. | Não executado | Evidência parcial |
| US-115-CA02 | Manter espaçamento para evitar acionamento indevido. | Não executado | A validar |
| US-115-CA03 | Preservar operação em zoom de 200%. | Não executado | Bloqueado |
| US-115-CA04 | Testar interação por toque e teclado. | Não executado | Bloqueado |

### US-116 — Oferecer instruções em áudio

- **Feature:** FT-09.02 Áudio, leitura, voz e alternativa à voz · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero ouvir instruções opcionais para compreender tarefas sem depender da leitura.
- **Pendências registradas:** Vozes, licenças e conteúdo.
- **Dependências:** US-029,US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-116-CA01 | Disponibilizar áudio quando aplicável. | Não executado | Fora da fatia |
| US-116-CA02 | Permitir ativar, pausar e desativar. | Não executado | Fora da fatia |
| US-116-CA03 | Manter equivalente visual/textual. | Não executado | Fora da fatia |
| US-116-CA04 | Não tornar áudio obrigatório para continuar. | Não executado | Fora da fatia |

### US-117 — Disponibilizar leitura em voz alta

- **Feature:** FT-09.02 Áudio, leitura, voz e alternativa à voz · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero ouvir textos da interface para acessar informações com menor esforço de leitura.
- **Pendências registradas:** Tecnologia e política de voz.
- **Dependências:** US-014,US-116

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-117-CA01 | Permitir iniciar e interromper leitura. | Não executado | Fora da fatia |
| US-117-CA02 | Respeitar idioma e ordem do conteúdo. | Não executado | Fora da fatia |
| US-117-CA03 | Não ler dados não autorizados. | Não executado | Fora da fatia |
| US-117-CA04 | Manter texto e navegação disponíveis se síntese falhar. | Não executado | Fora da fatia |

### US-118 — Oferecer entrada por voz experimental

- **Feature:** FT-09.02 Áudio, leitura, voz e alternativa à voz · **Fatia:** S4 · **Prioridade:** P0 experimental · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero preencher informações por voz opcional para reduzir digitação.
- **Pendências registradas:** Suporte de dispositivos e idioma.
- **Dependências:** US-006,US-100,US-107,US-108

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-118-CA01 | Solicitar consentimento. | Não executado | Fora da fatia |
| US-118-CA02 | Identificar voz como experimental. | Não executado | Fora da fatia |
| US-118-CA03 | Permitir revisão, correção e cancelamento. | Não executado | Fora da fatia |
| US-118-CA04 | Manter alternativa sem voz e sem LLM. | Não executado | Fora da fatia |

### US-119 — Garantir alternativa à voz

- **Feature:** FT-09.02 Áudio, leitura, voz e alternativa à voz · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero executar tarefas sem microfone para usar a plataforma quando voz não for desejada.
- **Pendências registradas:** Opções de resposta dos relatos.
- **Dependências:** US-014,US-108

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-119-CA01 | Oferecer entrada por controles acessíveis. | Não executado | Evidência parcial |
| US-119-CA02 | Não exigir digitação em relatos básicos. | Não executado | Evidência parcial |
| US-119-CA03 | Permitir seguir após recusa ou falha de microfone. | Não executado | Evidência parcial |
| US-119-CA04 | Preservar os mesmos resultados funcionais autorizados. | Não executado | Evidência parcial |

### US-120 — Navegar exclusivamente por teclado

- **Feature:** FT-09.03 Teclado, leitor de tela, contraste e ampliação · **Fatia:** S0/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero operar as jornadas por teclado para usar a plataforma sem mouse.
- **Pendências registradas:** Combinações de atalhos a validar.
- **Dependências:** US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-120-CA01 | Permitir acessar todos controles essenciais. | Não executado | Bloqueado |
| US-120-CA02 | Manter ordem lógica de foco e indicador visível. | Não executado | Bloqueado |
| US-120-CA03 | Evitar armadilhas de teclado. | Não executado | Bloqueado |
| US-120-CA04 | Permitir pausa e parada por teclado. | Não executado | Bloqueado |

### US-121 — Utilizar leitor de tela

- **Feature:** FT-09.03 Teclado, leitor de tela, contraste e ampliação · **Fatia:** S0/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero operar a interface com leitor de tela para compreender ações e estados.
- **Pendências registradas:** Leitores e dispositivos de referência.
- **Dependências:** US-014,US-114

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-121-CA01 | Expor nome, função e estado dos controles. | Não executado | Evidência parcial |
| US-121-CA02 | Anunciar mudanças relevantes sem excesso. | Não executado | Evidência parcial |
| US-121-CA03 | Associar erros aos campos. | Não executado | Evidência parcial |
| US-121-CA04 | Testar jornadas com leitores de tela. | Não executado | Bloqueado |

### US-122 — Utilizar contraste e ampliação

- **Feature:** FT-09.03 Teclado, leitor de tela, contraste e ampliação · **Fatia:** S0/S1 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero ler conteúdo ampliado e com contraste adequado para perceber informações e controles.
- **Pendências registradas:** Paleta e casos de exceção.
- **Dependências:** US-014

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-122-CA01 | Garantir contraste textual 4,5:1 ou 3:1 para texto grande. | Não executado | Evidência parcial |
| US-122-CA02 | Garantir 3:1 para controles relevantes. | Não executado | Evidência parcial |
| US-122-CA03 | Permitir zoom de 200% sem perder função. | Não executado | Bloqueado |
| US-122-CA04 | Não usar cor como único sinal. | Não executado | Evidência parcial |

### US-123 — Utilizar símbolos compreensíveis

- **Feature:** FT-09.01 Interface visual, ícones, controles e símbolos · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero identificar informações por símbolos consistentes para compreender instruções e relatos básicos.
- **Pendências registradas:** Seleção e validação dos pictogramas.
- **Dependências:** US-114

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-123-CA01 | Associar símbolo a rótulo textual. | Não executado | A validar |
| US-123-CA02 | Validar compreensão com usuários. | Não executado | A validar |
| US-123-CA03 | Verificar licenças dos pictogramas. | Não executado | A validar |
| US-123-CA04 | Fornecer alternativa textual acessível. | Não executado | A validar |

### US-124 — Dispor de tempo adequado

- **Feature:** FT-09.04 Tempo, alternativa à câmera e feedback acessível · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero realizar tarefas sem pressão indevida para respeitar meu ritmo funcional.
- **Pendências registradas:** Tempos de sessão e retomada.
- **Dependências:** US-003,US-034,US-066

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-124-CA01 | Não punir lentidão na interação. | Não executado | A validar |
| US-124-CA02 | Permitir pausa e retomada quando seguro. | Não executado | A validar |
| US-124-CA03 | Avisar sobre expiração necessária e preservar dados conforme política. | Não executado | A validar |
| US-124-CA04 | Não alterar dose por ajuste de tempo. | Não executado | A validar |

### US-125 — Executar atividades sem câmera

- **Feature:** FT-09.04 Tempo, alternativa à câmera e feedback acessível · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como paciente, quero realizar atividades sem usar câmera para manter alternativa funcional acessível.
- **Pendências registradas:** Validação da jornada sem câmera.
- **Dependências:** US-030,US-038

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-125-CA01 | Oferecer modalidade sem câmera. | Não executado | Evidência parcial |
| US-125-CA02 | Permitir recusa ou indisponibilidade sem bloquear jornada. | Não executado | Evidência parcial |
| US-125-CA03 | Identificar resultado como autorrelato e não sensor. | Não executado | Evidência parcial |
| US-125-CA04 | Preservar prescrição e interrupção imediata. | Não executado | Evidência parcial |

### US-126 — Receber feedback multimodal

- **Feature:** FT-09.04 Tempo, alternativa à câmera e feedback acessível · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero receber retorno por diferentes modalidades para compreender estados e ações.
- **Pendências registradas:** Eventos e mensagens a padronizar.
- **Dependências:** US-063,US-064,US-121

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-126-CA01 | Fornecer feedback visual e alternativa textual ou sonora adequada. | Não executado | A validar |
| US-126-CA02 | Não depender apenas de cor ou áudio. | Não executado | A validar |
| US-126-CA03 | Permitir desativar áudio. | Não executado | A validar |
| US-126-CA04 | Não mudar dose nem inventar resultado por adaptação. | Não executado | A validar |

### US-127 — Reduzir animações

- **Feature:** FT-09.04 Tempo, alternativa à câmera e feedback acessível · **Fatia:** S1/S2 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como usuário da plataforma, quero reduzir movimento visual para utilizar atividades com maior conforto.
- **Pendências registradas:** Animações essenciais a revisar.
- **Dependências:** US-067,US-126

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-127-CA01 | Respeitar preferência de redução de movimento. | Não executado | Evidência parcial |
| US-127-CA02 | Oferecer alternativa estática a animações relevantes. | Não executado | A validar |
| US-127-CA03 | Preservar feedback e estado da atividade. | Não executado | A validar |
| US-127-CA04 | Não alterar contagem ou dose. | Não executado | A validar |

### US-128 — Gerenciar preferências de acessibilidade

- **Feature:** FT-09.05 Preferências, pranchas e comandos de voz (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como usuário da plataforma, quero personalizar minhas preferências de acesso para manter experiência consistente.
- **Pendências registradas:** Conjunto de preferências e sincronização; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-009,US-014,US-127

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-128-CA01 | Permitir ajustar preferências autorizadas. | Não executado | Fora da fatia |
| US-128-CA02 | Persistir e recuperar por usuário. | Não executado | Fora da fatia |
| US-128-CA03 | Permitir restaurar padrões acessíveis. | Não executado | Fora da fatia |
| US-128-CA04 | Não modificar prescrição ou segurança. | Não executado | Fora da fatia |

### US-129 — Utilizar pranchas personalizadas

- **Feature:** FT-09.05 Preferências, pranchas e comandos de voz (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como usuário da plataforma, quero utilizar pranchas de comunicação ajustadas para facilitar comunicação funcional.
- **Pendências registradas:** Autoria da configuração e validação; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-122,US-128

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-129-CA01 | Permitir configurar símbolos autorizados. | Não executado | Fora da fatia |
| US-129-CA02 | Manter rótulos e alternativa textual. | Não executado | Fora da fatia |
| US-129-CA03 | Validar licenças e compreensão. | Não executado | Fora da fatia |
| US-129-CA04 | Não modificar dose nem autoria do relato. | Não executado | Fora da fatia |

### US-130 — Utilizar comandos de voz opcionais

- **Feature:** FT-09.05 Preferências, pranchas e comandos de voz (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como usuário da plataforma, quero acionar comandos por voz para reduzir esforço de interação.
- **Pendências registradas:** Vocabulário e avaliação de segurança; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-118,US-119,US-128

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-130-CA01 | Solicitar consentimento e permitir desativação. | Não executado | Fora da fatia |
| US-130-CA02 | Restringir comandos a lista autorizada. | Não executado | Fora da fatia |
| US-130-CA03 | Exigir confirmação para ações sensíveis. | Não executado | Fora da fatia |
| US-130-CA04 | Manter alternativa manual e impedir alterações autônomas de dose. | Não executado | Fora da fatia |


## EP-10 — Remote

Registro de atendimentos remotos. Fatia S1a/S3.

### US-131 — Identificar modalidade do atendimento

- **Feature:** FT-10.01 Registro remoto externo e modalidade · **Fatia:** S1a · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar a modalidade de atendimento para contextualizar o acompanhamento.
- **Pendências registradas:** Valores e rótulos de modalidade.
- **Dependências:** US-020,US-010

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-131-CA01 | Registrar modalidade como atributo declarado de Encounter. | Não executado | Aprovado técnico |
| US-131-CA02 | Exibir modalidade no histórico. | Não executado | Evidência parcial |
| US-131-CA03 | Não produzir fato automatizado a partir da modalidade. | Não executado | Evidência parcial |
| US-131-CA04 | Preservar autoria e versão. | Não executado | Evidência parcial |

### US-132 — Registrar atendimento remoto externo

- **Feature:** FT-10.01 Registro remoto externo e modalidade · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero registrar atendimento realizado fora do Elo para manter continuidade do prontuário funcional.
- **Pendências registradas:** Campos obrigatórios e origem externa.
- **Dependências:** US-131,US-020,US-013

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-132-CA01 | Permitir registro sem videoconferência integrada. | Não executado | Evidência parcial |
| US-132-CA02 | Identificar data, profissional, modalidade e notas. | Não executado | Evidência parcial |
| US-132-CA03 | Aplicar autorização e auditoria. | Não executado | Evidência parcial |
| US-132-CA04 | Preservar registro em caso de falha e oferecer recuperação. | Não executado | A validar |

### US-133 — Acompanhar atividades domiciliares no contexto remoto

- **Feature:** FT-10.02 Atividades domiciliares, histórico e comparabilidade · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar atividades prescritas e realizadas para contextualizar o atendimento remoto.
- **Pendências registradas:** Relacionamento entre atendimento e sessão.
- **Dependências:** US-036,US-132

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-133-CA01 | Exibir atividades do paciente vinculado. | Não executado | A validar |
| US-133-CA02 | Separar relato e observação. | Não executado | A validar |
| US-133-CA03 | Preservar registros parciais e interrupções. | Não executado | A validar |
| US-133-CA04 | Não exigir monitoramento contínuo ou vídeo integrado. | Não executado | A validar |

### US-134 — Consultar histórico unificado de atendimentos

- **Feature:** FT-10.02 Atividades domiciliares, histórico e comparabilidade · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero consultar atendimentos presenciais e remotos para acompanhar a trajetória em um único histórico.
- **Pendências registradas:** Filtros e agrupamentos.
- **Dependências:** US-093,US-131,US-132

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-134-CA01 | Exibir registros por data e modalidade. | Não executado | A validar |
| US-134-CA02 | Preservar versão e autoria. | Não executado | A validar |
| US-134-CA03 | Vincular atividades e fatos publicados sem duplicar registros. | Não executado | A validar |
| US-134-CA04 | Bloquear acesso cruzado. | Não executado | A validar |

### US-135 — Comparar observações entre modalidades

- **Feature:** FT-10.02 Atividades domiciliares, histórico e comparabilidade · **Fatia:** S3 · **Prioridade:** P0 · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero comparar observações compatíveis de atendimentos para evitar comparações enganosas.
- **Pendências registradas:** Exibição de diferenças de contexto.
- **Dependências:** US-087,US-134

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-135-CA01 | Aplicar chave de compatibilidade de dez dimensões. | Não executado | A validar |
| US-135-CA02 | Separar séries incompatíveis com motivo. | Não executado | A validar |
| US-135-CA03 | Exibir modalidade e fonte. | Não executado | A validar |
| US-135-CA04 | Não inferir equivalência clínica pela modalidade. | Não executado | A validar |

### US-136 — Ditar registro de atendimento remoto

- **Feature:** FT-10.03 Ditado remoto experimental · **Fatia:** S4 · **Prioridade:** P0 experimental · **Status oficial:** A validar
- **História:** Eu, como terapeuta ocupacional, quero ditar notas do atendimento remoto para reduzir digitação mantendo revisão.
- **Pendências registradas:** Política de retenção e campos.
- **Dependências:** US-100,US-106,US-132

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-136-CA01 | Exigir consentimento de microfone. | Não executado | Fora da fatia |
| US-136-CA02 | Identificar rascunho experimental. | Não executado | Fora da fatia |
| US-136-CA03 | Exigir confirmação profissional e registrar autoria. | Não executado | Fora da fatia |
| US-136-CA04 | Não reter áudio bruto por padrão e oferecer alternativa manual. | Não executado | Fora da fatia |

### US-137 — Gerenciar agenda de atendimentos remotos

- **Feature:** FT-10.04 Agenda, videoconferência e recursos de chamada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero organizar compromissos remotos para planejar continuidade do atendimento.
- **Pendências registradas:** Calendário, fusos e regras de conflito; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-026,US-131

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-137-CA01 | Criar ou atualizar agendamento autorizado. | Não executado | Fora da fatia |
| US-137-CA02 | Identificar modalidade e horário. | Não executado | Fora da fatia |
| US-137-CA03 | Evitar duplicidade ou inconsistência de agenda. | Não executado | Fora da fatia |
| US-137-CA04 | Não exigir vídeo integrado para registro P0. | Não executado | Fora da fatia |

### US-138 — Realizar videoconferência integrada

- **Feature:** FT-10.04 Agenda, videoconferência e recursos de chamada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero realizar atendimento remoto por vídeo opcional para interagir com paciente autorizado.
- **Pendências registradas:** Provedor, segurança, retenção e base legal; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-132,US-006,US-137

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-138-CA01 | Validar vínculo e consentimento antes da chamada. | Não executado | Fora da fatia |
| US-138-CA02 | Permitir recusa ou encerramento. | Não executado | Fora da fatia |
| US-138-CA03 | Não gravar integralmente por padrão. | Não executado | Fora da fatia |
| US-138-CA04 | Preservar registro externo/manual se vídeo falhar. | Não executado | Fora da fatia |

### US-139 — Testar dispositivos antes do atendimento

- **Feature:** FT-10.04 Agenda, videoconferência e recursos de chamada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como usuário da plataforma, quero testar câmera e microfone autorizados para identificar problemas antes da chamada.
- **Pendências registradas:** Dispositivos e navegadores suportados; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-138,US-006

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-139-CA01 | Solicitar permissão específica. | Não executado | Fora da fatia |
| US-139-CA02 | Exibir disponibilidade sem gravar conteúdo. | Não executado | Fora da fatia |
| US-139-CA03 | Permitir continuar por alternativa autorizada. | Não executado | Fora da fatia |
| US-139-CA04 | Encerrar captura após teste. | Não executado | Fora da fatia |

### US-140 — Realizar atividade compartilhada remotamente

- **Feature:** FT-10.05 Atividades compartilhadas, comunicação e acompanhamento (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como paciente, quero realizar atividade acompanhada pelo terapeuta para receber orientação no contexto remoto.
- **Pendências registradas:** Modelo de interação compartilhada; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-138,US-058,US-060

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-140-CA01 | Exigir vínculo e prescrição válida. | Não executado | Fora da fatia |
| US-140-CA02 | Manter controle de pausa e parada do paciente. | Não executado | Fora da fatia |
| US-140-CA03 | Não alterar dose por interação remota. | Não executado | Fora da fatia |
| US-140-CA04 | Registrar autoria e origem sem simular observação automatizada. | Não executado | Fora da fatia |

### US-141 — Registrar mensuração remota

- **Feature:** FT-10.05 Atividades compartilhadas, comunicação e acompanhamento (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero registrar medidas remotas contextualizadas para acompanhar observações sem confundir métodos.
- **Pendências registradas:** Protocolo e validação da mensuração; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-057,US-135

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-141-CA01 | Identificar método, unidade, fonte e modalidade. | Não executado | Fora da fatia |
| US-141-CA02 | Preservar limitações e versão. | Não executado | Fora da fatia |
| US-141-CA03 | Comparar apenas quando compatível. | Não executado | Fora da fatia |
| US-141-CA04 | Não tratar medida experimental como clínica validada. | Não executado | Fora da fatia |

### US-142 — Comunicar informações contextuais

- **Feature:** FT-10.05 Atividades compartilhadas, comunicação e acompanhamento (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como terapeuta ocupacional, quero comunicar orientações autorizadas ao paciente para facilitar acompanhamento remoto.
- **Pendências registradas:** Canal, retenção e escopo; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-132,US-019,US-113

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-142-CA01 | Vincular comunicação ao paciente e contexto autorizado. | Não executado | Fora da fatia |
| US-142-CA02 | Preservar autoria e data. | Não executado | Fora da fatia |
| US-142-CA03 | Não alterar prescrição automaticamente. | Não executado | Fora da fatia |
| US-142-CA04 | Respeitar acessibilidade e preferências autorizadas. | Não executado | Fora da fatia |

### US-143 — Disponibilizar legendas opcionais

- **Feature:** FT-10.04 Agenda, videoconferência e recursos de chamada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como usuário da plataforma, quero acompanhar legendas do atendimento para compreender comunicação remota.
- **Pendências registradas:** Provedor, latência e avaliação; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-138,US-100,US-119

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-143-CA01 | Permitir ativar e desativar legendas. | Não executado | Fora da fatia |
| US-143-CA02 | Identificar limitações de transcrição. | Não executado | Fora da fatia |
| US-143-CA03 | Não reter áudio bruto por padrão. | Não executado | Fora da fatia |
| US-143-CA04 | Disponibilizar alternativa de comunicação textual. | Não executado | Fora da fatia |

### US-144 — Recuperar conexão de atendimento remoto

- **Feature:** FT-10.04 Agenda, videoconferência e recursos de chamada (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como usuário da plataforma, quero retomar atendimento após falha de conexão para evitar perda de registros e continuidade indevida.
- **Pendências registradas:** Timeout e política de retomada; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-138,US-013,US-132

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-144-CA01 | Informar desconexão e estado da sessão. | Não executado | Fora da fatia |
| US-144-CA02 | Permitir reconectar somente com autorização válida. | Não executado | Fora da fatia |
| US-144-CA03 | Preservar registros parciais e evitar duplicidade. | Não executado | Fora da fatia |
| US-144-CA04 | Permitir encerramento e registro externo. | Não executado | Fora da fatia |

### US-145 — Registrar assistência de acompanhante remoto

- **Feature:** FT-10.05 Atividades compartilhadas, comunicação e acompanhamento (P1) · **Fatia:** P1 — a planejar · **Prioridade:** P1 · **Status oficial:** Backlog
- **História:** Eu, como paciente, quero registrar auxílio de acompanhante autorizado para contextualizar atendimento sem compartilhar credenciais.
- **Pendências registradas:** Qualquer acesso próprio exige nova decisão do PO; P1 fora do MVP, sujeito a refinamento.
- **Dependências:** US-041,US-132,US-006

| CA | Critério | Resultado oficial | Triagem técnica R01 |
|---|---|---|---|
| US-145-CA01 | Registrar assistência e autorização contextual. | Não executado | Fora da fatia |
| US-145-CA02 | Não criar terceiro perfil. | Não executado | Fora da fatia |
| US-145-CA03 | Preservar autoria dos registros e consentimento. | Não executado | Fora da fatia |
| US-145-CA04 | Permitir revogação conforme política sem acesso indevido. | Não executado | Fora da fatia |
