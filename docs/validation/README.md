# Validação — evidências, limites e protocolo

## Resultados históricos da linha Evidence-to-Impact

O [README público no snapshot de origem](https://github.com/Ralado51/elo-evidence-to-impact/blob/29180ad395725dd295ee47370e71e332bd26dea4/README.md) reporta benchmark sintético de 95 casos e 17 verificações de metas, incluindo falhas de classificação. Consulte [benchmark/README.md](../../benchmark/README.md) para critérios, conjuntos e resultados originais. Esses números não foram reexecutados nesta consolidação nem são atribuíveis automaticamente à linha domiciliar.

## Plano de avaliação Between Sessions

Base: PRD, p. 7.

| Medida | Protocolo proposto | Estado documental |
|---|---|---|
| Erro de contagem | Comparar contagem do sensor com referência manual em condições variadas | Proposta; teste preliminar limitado registrado no PRD |
| Afirmações acima da evidência | Cenários sintéticos; comparar template, LLM, verificação e referência sem verificação | Critérios a fixar antes da rodada |
| Concordância profissional | Rotulagem independente e comparação com decisões do verificador | Pendente no PRD |

O PRD registra um ensaio preliminar com 17 frases elaboradas pelo mesmo autor das regras. A circularidade impede seu uso como prova independente; não se anuncia taxa de eficácia a partir desse ensaio.

## Evidência exigida por versão

Registrar commit, ambiente, caso, entrada sintética, resultado esperado, resultado observado, evidência, severidade, reprodutibilidade, responsável e limites. Separar testes unitários, integração, navegação, segurança, desempenho e avaliação profissional. Uma aprovação em teste de software não prova benefício clínico.

Nenhum teste foi executado neste commit exclusivamente documental. Os resultados de homologação do laboratório e da implantação atual não foram recuperados integralmente.
