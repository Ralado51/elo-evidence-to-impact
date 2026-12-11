# Playbook de desenvolvimento, verificação e entrega

**Proposta operacional**, não comprovação retrospectiva de que cada passo foi seguido nas entregas anteriores. O objetivo é reaproveitar a disciplina da fábrica na evolução do Next sem confundir os processos.

## 1. Antes da mudança

1. Confirmar escopo aprovado pelo PO, regras da competição, restrições de congelamento e baseline (ref, SHA e build). Não integrar, enviar ou implantar alterações sem autorização. Desafio futuro ainda não divulgado não deve ser tratado como requisito conhecido.
2. Relacionar tarefa a uma história/CA existente ou proposta; classificar como história, defeito, segurança, qualidade, dívida técnica ou governança. Registrar critérios objetivos, casos negativos e riscos a usuários.
3. Nomear responsáveis de arquitetura, implementação, verificação e aceite do PO. Se houver uma única IA implementando e revisando, declarar a limitação e buscar revisão independente; não declarar execução multiagente sem evidência.

## 2. Construção em escopo delimitado

- Trabalhar sobre base identificada em branch/cópia autorizada e isolada. Preservar a baseline submetida e separar alterações documentais de funcionais.
- Reutilizar contratos, componentes e design system; manter fluxo de paciente e terapeuta coerente entre telas; excluir mudanças não relacionadas.
- Preservar a origem dos dados, controle de acesso, decisão humana e rastreabilidade. Tratar exceções, falhas de dispositivo/rede/modelo, estados vazios e erros sem expor segredos.
- Implementar testes de regressão pertinentes. Registrar diff, revisão candidata, comandos, ambiente, saídas e limitações. Não inventar resultado quando um teste não for executado.

## 3. Verificação e decisão

| Portão | Responsável | Condição de passagem |
|---|---|---|
| Revisão de escopo | PO + arquitetura | Critérios, risco e baseline definidos. |
| Integridade da entrega | Implementação | Diff delimitado; testes executados e resultados registrados; autorização respeitada. |
| Verificação independente | Verificador designado | Revisão exata conferida; evidência por CA; falhas retornadas ou bloqueios declarados. |
| Aceite de produto | PO | Decisão explícita e ligada à revisão, sem transformar aprovação técnica em homologação. |
| Liberação | Responsável autorizado | Regras da competição e permissões confirmadas; plano de rollback e ambiente identificados. Uso real exige validações adicionais. |

Uma correção que muda o conteúdo exige nova verificação dos casos afetados. Não reaproveitar PASS de outro SHA sem análise de impacto e nova evidência. Documentar comandos de verificação e hashes efetivamente obtidos, sem expor credenciais, tokens ou sessões privadas.

## 4. Roteiro mínimo da demo

Com perfil sintético limpo e SHA conferido: entrar pela home, selecionar/criar contexto autorizado conforme o cenário, consultar a prescrição, praticar pela rotina, registrar resultado com origem, retornar ao acompanhamento, entrar como terapeuta, localizar a mesma paciente, conferir evidências e revisar/publicar somente conforme autorização. Exercitar também falha de câmera/rede, mudança de paciente e demonstração versus uso normal. Em smartphone, conferir navegação, retorno, scroll, foco e toque.

Não depender de mudança manual em banco nem esconder passo indispensável em modo de teste. Se um trecho depender de fixture, deixar isso visível. Registrar o que não foi testado. Demonstrar evolução descritiva do caso sintético, sem alegar melhora clínica.

## 5. Entrega e rastreabilidade

Antes de qualquer aplicação de patch, conferir origem, base, escopo e regras do evento; preferir `git apply --stat` e `git apply --check` em ambiente autorizado, sem modificar arquivos. Confirmar a revisão candidata, testar e guardar o resultado. A existência de um patch ou um teste em branch isolada não é autorização de `git am`, merge, push ou deploy.

Modelo mínimo de registro por tarefa:

- Tarefa, US/CA e classificação; decisão de escopo.
- SHA de base e de candidato, autorias declaradas e fontes de proveniência.
- Arquivos alterados e razão; testes, ambiente e resultados observáveis.
- Veredito, revisão alvo e limitações; aceite do PO separado.
- Autorização de liberação, tag/build, riscos e forma de rollback.

Atualizar [matriz](MATRIZ_DE_RASTREABILIDADE.md) e [limitações](LIMITACOES_E_VALIDACOES.md) após cada rodada verificável. O backlog oficial só muda após decisão do PO.
