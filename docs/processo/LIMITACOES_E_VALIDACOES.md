# Limitações, evidências e validações

Corte documental: 11/12/2026. Esta revisão não executou a aplicação, a suíte de testes, testes com dispositivos ou homologação clínica e não aplicou o patch ao repositório.

## 1. Estado formal e triagem histórica

A cópia do Product Backlog contém 10 épicos, 145 histórias e 599 critérios, com IDs distintos. Todos os 599 resultados oficiais são “Não executado”; não há história homologada pelo PO. A triagem R01 refere-se ao baseline `ed50993`:

| Triagem histórica | CA |
|---|---:|
| Aprovado técnico | 63 |
| Reprovado técnico | 2 |
| Lacuna por inspeção | 2 |
| Evidência parcial | 161 |
| Bloqueado | 15 |
| Fora da fatia | 198 |
| A validar | 158 |
| **Total** | **599** |

Os valores foram conferidos por contagem da cópia de leitura, não por reexecução de cada teste ou inspeção da planilha original. Os 63 critérios representam aprovações técnicas históricas delimitadas. Não há percentual de homologação do Next inferível a partir dessa rodada. Os dois critérios reprovados em R01 (US-017-CA05, US-018-CA02) requerem investigação de sua situação na versão candidata; não presumir que continuem reprovados.

## 2. Categorias de evidência

| Registro | Interpretação permitida |
|---|---|
| Especificação / backlog | Requisito ou intenção, não implementação. |
| Código ou diff inspecionado | Mudança observável estaticamente; não prova comportamento em execução. |
| Log de aplicação de patch | Aplicabilidade à base usada no ensaio; não prova regressão nem publicação. |
| Teste aprovado sobre SHA identificado | Evidência técnica restrita ao caso, ambiente e revisão. |
| Veredito da fábrica | Aceite técnico dentro do mandato; não homologação integral do produto. |
| Aceite do PO | Decisão formal sobre critérios e escopo; não validação clínica. |
| Validação clínica | Requer protocolo, participantes e avaliação profissional apropriados; não demonstrada neste material. |

## 3. Limites do produto e da demonstração

- Dados sintéticos: nenhum critério foi verificado com paciente real, segundo a cópia do backlog. Não se demonstrou eficácia, recuperação, precisão diagnóstica ou segurança clínica. A demonstração não autoriza uso clínico real.
- Contagem, relato, imagem e janela de sensor não são intercambiáveis. Comparabilidade, origem, lateralidade, versão, limitações e eventuais correções devem permanecer explícitas.
- Câmera e relógio em hardware real: não há evidência primária disponível aqui para confirmar precisão, aquisição real, calibração ou associação confiável à paciente. Não apresentar dados simulados como medições físicas.
- Agentes: ausência de prova nesta revisão de execução autônoma completa, desempenho do provedor LLM, confiabilidade sob falha, ou publicação segura ponta a ponta.
- Segurança e privacidade: controles registrados em requisitos ou testes históricos não constituem auditoria abrangente nem aprovação para processar dados reais.
- Acessibilidade: inspeção ou meta de alvos/contraste não substitui testes de teclado, leitor de tela, zoom, toque e usabilidade com público representativo em protocolo autorizado.

## 4. Prioridades de validação propostas

| Ordem | Validação | Evidência mínima a anexar |
|---|---|---|
| 1 | Isolamento de paciente/perfil, logout, consentimento e acesso direto às operações restritas; evitar dados reais | Casos negativos e positivos na API e UI, SHA, logs saneados. |
| 2 | Lateralidade e dose, contagem original e ajuste, retorno único do contador, separar modos real/manual/demo | Vídeo ou sequência reproduzível com fixture sintética, eventos, fonte, versão e casos negativos. |
| 3 | Entre sessões: contexto, períodos, comparabilidade, rascunhos e revisão/publicação por terapeuta autorizada; falha do agente | Casos com revisão vencida, paciente diferente, evidência insuficiente e serviço indisponível. |
| 4 | Navegação e acessibilidade desktop/mobile, inglês e impressão | Roteiro completo com resolução, navegador, teclado/leitor de tela e resultados por rota. |
| 5 | Câmera e relógio físico em ambiente controlado autorizado | Modelo do dispositivo, método, autorização, distinção entre simulação e sensor, integridade/retorno. |
| 6 | Preparação para uso real | Revisão de ameaças, política de dados, critérios clínicos e aprovação documentada por responsáveis; sem começar por pacientes reais. |

Ordem proposta, não ratificada; ver [backlog de propostas](NOVAS_HISTORIAS_PROPOSTAS.md) e [matriz](MATRIZ_DE_RASTREABILIDADE.md).

## 5. Ficha de resultado para futuras rodadas

Registrar: ID do teste e dos CA, SHA/ref, build implantado, execução local ou ambiente, data e fuso, perfil (sintético), fixture/versão, passos, resultado esperado e obtido, status (aprovado técnico/reprovado/bloqueado/não executado), artefato/log saneado, responsável e decisão do PO (campo separado). Quando houver falha, vincular defeito e revisão de correção. Nunca promover evidência R01 automaticamente para R02 ou Next.
