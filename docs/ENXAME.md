# Enxame de agentes do Elo (next, 09/12/2026)

**Muitos agentes, um só portão.** Agentes pequenos e especializados acordam com eventos, publicam achados com evidência num quadro compartilhado e podem acordar outros agentes. Tudo passa pelo Evidence & Safety Engine, e nenhuma decisão clínica (N3) sai da terapeuta.

## Como funciona

| Peça | Onde | O que faz |
|---|---|---|
| Barramento de eventos | `swarm.py`, tabela `ag_events` | cada evento guarda origem, pai, raiz e profundidade (rastreio em grafo) e o que cada agente fez com ele |
| Quadro (blackboard) | tabela `ag_findings` | achados tipados (observado, medido, relatado, desconhecido, limitação), com referência de evidência; o mais novo de cada agente e tema substitui o anterior |
| Manifesto | `MANIFEST` em `swarm.py` | por agente: eventos que escuta, eventos que pode emitir, ação, nível (N0 a N2), orçamento por hora e intervalo mínimo |
| Portão | `safety.py` | a política autoriza a ação; o Safety confere cada achado (frases proibidas, evidência obrigatória e existente) antes do quadro |
| Freios | `swarm.py` | profundidade máxima de 4; nenhum agente acorda a si mesmo; orçamento por hora; intervalo mínimo; agente só emite o que declarou; botão de desligar por agente e organização; falha de um agente não derruba a rota |

O despacho é síncrono, em largura e dentro da API: suficiente para a demo e um piloto. Para escalar, a tabela de eventos vira fila (Postgres ou Redis Streams) com workers, sem mudar os manifestos.

## Os agentes

São 9 agentes no código. No pitch, eles viram 7 papéis:

1. sensores (Wearable + Movement);
2. qualidade;
3. Companion;
4. sentinela;
5. Progress;
6. Insight com crítico;
7. preparo.

A rotina, que era um agente à parte, virou parte do Progress, para não repetir a comparação.

| Agente | Nível | Escuta | Emite |
|---|---|---|---|
| Wearable | N0 | relógio enviou dados | sessão do relógio resumida |
| Movement | N0 | novas sessões de câmera | — |
| Qualidade de dados *(novo)* | N0 | sessão do relógio resumida, novas sessões de câmera | problema de qualidade |
| Progress (com rotina) | N1 | sessão do relógio, check-in, câmera | comparação semanal atualizada |
| Sentinela *(novo)* | N2 | check-in recebido | encaminhamento aberto |
| Crítico *(novo)* | N1 | rascunho do Insight criado | rascunho revisado pelo crítico |
| Preparo de sessão *(novo)* | N1 | comparação, qualidade, encaminhamento, crítica | preparo atualizado |
| Companion | N2 | pedido da paciente | check-in recebido |
| Clinical Insight | N1 | pedido da terapeuta | rascunho criado |

Os agentes novos têm estes papéis:

- **Sentinela:** olha a sequência de check-ins, e não um só. Encaminha quando a dor relatada sobe em 3 check-ins seguidos, quando há 3 relatos seguidos sem a atividade ou quando o cansaço moderado ou intenso se repete 3 vezes. A dor alta isolada continua com o Companion.
- **Crítico:** procura evidência contrária no rascunho. Exemplos: uma frase apoiada em sessão do relógio de qualidade ruim, ou mais relatos de atividade do que sessões registradas. Cada conflito vira pergunta para a terapeuta, e ele nunca apaga frases.
- **Preparo de sessão:** monta, a partir do quadro, um resumo de até 8 itens para a terapeuta abrir antes do atendimento.

## Rotas (`/api/agentic/v1`)

- `GET /swarm/manifest`: manifesto e regra.
- `GET /participants/{pid}/swarm`: agentes (ligado, execuções na hora, orçamento), eventos, quadro e preparo. Só a terapeuta vinculada pode acessar.
- `GET /participants/{pid}/swarm/chains/{raiz}`: cadeia de eventos de uma raiz.
- `POST /swarm/agents/{agente}/switch` com `{"enabled": false}`: botão de desligar. Só a terapeuta pode usar, e ele vale para a organização dela.

## Na tela

Em "Entre sessões" aparecem:

- **Preparo para a sessão**, no topo.
- **Enxame de agentes**, com os cartões dos agentes e o botão de ligar/desligar, as cadeias recentes em árvore e o quadro.
- Na **Síntese**, a revisão do crítico.

## Bancada

`api/tests/test_agentic_swarm.py` testa pacientes sintéticos, um por cenário:

- dor em subida;
- rotina dentro do Progress;
- 3 relatos sem a atividade;
- paciente estável;
- relógio com frequência cardíaca implausível.

Também cobre:

- o crítico;
- o botão de desligar e as permissões;
- o orçamento e a profundidade;
- que um agente não acorda a si mesmo;
- o bloqueio de alegação clínica antes do quadro;
- a coerência entre manifesto e política.
