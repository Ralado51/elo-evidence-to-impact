# Fundamentação científica

## Dimensão do problema

O PRD *Elo Between Sessions* (22/11/2026, p. 1) registra, com atribuição à Organização Mundial da Saúde (OMS), que aproximadamente **2,4 bilhões de pessoas** poderiam se beneficiar de serviços de reabilitação. O número contextualiza a necessidade global de reabilitação; não corresponde à população elegível para o Elo, a pacientes sem atendimento ou a uma estimativa de mercado. Referência institucional: [OMS — Rehabilitation](https://www.who.int/news-room/fact-sheets/detail/rehabilitation). A publicação original e o ano-base da estimativa não foram auditados nesta consolidação.

## Problema delimitado

A questão investigada pelo Elo é como registrar atividades realizadas fora do atendimento presencial, distinguir observações de relatos e disponibilizar informações revisáveis pelo terapeuta. Uma observação feita na clínica não comprova execução independente em casa. A ausência de registro não comprova que uma atividade deixou de ser realizada.

O PRD distingue o escopo inicial de adultos realizando exercícios de mão e membro superior em casa (p. 2) da proposta anterior de documentação pediátrica (README histórico deste repositório). Resultados não devem ser transferidos automaticamente entre essas populações.

## Modelo de evidência proposto

O PRD (p. 3) especifica quatro níveis como modelo de projeto, não como escala clínica validada:

| Nível | Conteúdo | Fonte proposta |
|---|---|---|
| 1 | Movimento registrado | Sensor |
| 2 | Execução do exercício prescrito | Sensor e correspondência com o plano |
| 3 | Independência na atividade | Relato explicitamente identificado ou observação profissional |
| 4 | Evolução funcional | Julgamento do terapeuta; não gerado automaticamente |

O verificador determinístico é uma hipótese de engenharia para impedir afirmações que excedam a informação disponível. O reconhecimento de movimento não equivale a medida de funcionalidade, qualidade terapêutica ou melhora clínica.

## Questões em aberto

- A captura opcional por câmera registra movimentos de forma suficientemente consistente nas condições previstas?
- A verificação reduz a emissão de afirmações sem suporte em cenários independentes?
- A distinção entre sensor, relato e observação profissional é compreensível e útil para terapeutas?
- Quais limitações de acesso, consentimento, acessibilidade e uso domiciliar afetam a proposta?

Os demais indicadores citados no PRD (adesão, disponibilidade profissional, abandono de dispositivos e qualidade de documentação por IA) permanecem como pistas bibliográficas; não são reproduzidos como fatos confirmados sem auditoria dos estudos originais. Consulte [REFERENCES.md](REFERENCES.md).

**Limite:** protótipo de pesquisa; nenhuma eficácia clínica, diagnóstico, prognóstico, prescrição automática ou economia assistencial demonstrados.
