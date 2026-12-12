# Elo Functional Intelligence — Manual do sistema

*Versão da final · Hack Brasil 2026 · documento de 11/12/2026 · versão `v1.1.0-next`*

> **Protótipo de pesquisa com dados sintéticos.** Não é dispositivo médico, não tem validação clínica e não deve ser usado com dados reais de pacientes.

Neste arquivo, as figuras ficam em `img/`.

## Sumário

- 1. O que é o Elo
- 2. Como acessar
- 3. Manual da paciente
- 4. Manual da terapeuta
- 5. Agentes e segurança
- 6. Roteiro de demonstração de 5 minutos
- 7. Perguntas frequentes e problemas comuns
- 8. Glossário


## 1. O que é o Elo

O **Elo Functional Intelligence** acompanha a reabilitação nos dias **entre** as sessões de terapia ocupacional. A terapeuta monta o plano; a paciente pratica em casa e conta como foi; a terapeuta chega à próxima sessão com tudo organizado e **decide**. Os agentes de software só observam, organizam e preparam rascunhos. Nenhuma decisão clínica é automática.

> **Atenção.** **Protótipo de pesquisa (Hack Brasil 2026, trilha Saúde).** Todos os dados deste manual e da demonstração são **sintéticos**. O Elo não é dispositivo médico, não tem validação clínica e não deve ser usado com dados reais de pacientes.


### 1.1 Quem usa e para quê

| Perfil | O que faz no Elo | Onde |
|---|---|---|
| Paciente (participante) | Vê o plano e as atividades do dia, pratica, conta como foi (check-in), pode conectar um relógio | Minha rotina, Acompanhamento, Relógio, Contador |
| Terapeuta | Cadastra a paciente, registra avaliação e meta, publica o plano, gera o convite, revisa as evidências e prepara a sessão | Área da terapeuta, Entre sessões, Painel |
| Agentes (software) | Observam registros, comparam semanas, apontam alertas e preparam rascunhos com evidência. Só a terapeuta aprova | Entre sessões → Agentes |


### 1.2 O caminho dos dados

**Terapeuta** (avaliação, meta, plano e convite) → **Paciente** (rotina, contador, check-in e relógio) → **Agentes + portão de segurança** (observam, comparam, apontam alertas e preparam rascunhos com evidência) → **Terapeuta** (revisa, aprova e decide).


### 1.3 O que é real e o que é simulado

| Parte | Situação nesta versão |
|---|---|
| Plano, convite, check-in, revisão humana, trilha de auditoria | Real, sobre dados sintéticos |
| Relógio | Pareamento e API reais (consentimento, código, recebimento de lotes). **Não há app de relógio no repositório**: os dados de relógio da demonstração são sintéticos |
| Agentes | 9 agentes no código; 7 funcionam por regras. Companion e Clinical Insight podem usar um modelo de linguagem **opcional** (na final: Gemini 3.5 Flash-Lite, do Google). Sem chave, rodam com texto determinístico |
| Câmera | Contagem **experimental**, feita no navegador (MediaPipe local). Nenhuma imagem é enviada nem gravada na demonstração |
| Fotos e vídeo da página inicial | Ilustrativos, gerados por IA; pessoas fictícias |


## 2. Como acessar

| O que | Endereço (versão da final) | Login |
|---|---|---|
| Página inicial | next.eloterapia.com.br | não precisa |
| Índice de todas as telas | /v3/index.html | não precisa |
| Minha rotina, demonstração | /v3/rotina.html?demo=1 | não precisa (nada é enviado nem guardado) |
| Minha rotina, com convite | /v3/rotina.html | código de convite da terapeuta |
| Contador "Organizar a mesa" | /s2/contador.html | não precisa |
| Área da terapeuta | /v3/therapist.html | usuário e senha sintéticos da demonstração |
| Entre sessões | /v3/entre-sessoes.html | mesmo login da terapeuta |
| Painel | /v3/painel.html | mesmo login da terapeuta |

- **Idioma:** português e inglês, pelo botão PT/EN no canto da página.
- **Celular:** todas as telas funcionam no celular. Na área da terapeuta aparece uma **barra de abas** na parte de baixo da tela (veja a seção 4.12).
- **Câmera:** só funciona em endereço seguro (HTTPS) e em navegador compatível. Sem câmera, o contador tem um modo de demonstração.
- **Login da terapeuta:** na versão publicada para a banca, o formulário já vem preenchido com as credenciais sintéticas da demonstração. Em uma instalação local, use `terapeuta_demo` / `senha-sintetica-demo`.


## 3. Manual da paciente

Como ler as figuras: o **quadro laranja** marca o elemento e o **número** na bolinha corresponde à legenda abaixo da figura. As **setas** apontam para o botão ou o campo da ação principal.


### 3.1 Página inicial

A página inicial tem duas portas: **Sou paciente**, que abre a rotina em modo de demonstração (sem login), e **Sou terapeuta**, que abre a área da terapeuta.

![Figura 1. Página inicial](img/fig01-h01-home.png)

**Figura 1.** Página inicial

1. **Como funciona**: o menu leva às seções da própria página (Para terapeutas, Segurança, Demonstração).
2. **English**: troca o idioma da página.
3. **Sou paciente**: abre *Minha rotina* em modo de demonstração, sem login.
4. **Sou terapeuta**: abre a área da terapeuta.


### 3.2 Índice das telas

Se você quiser ir direto a uma tela, o índice lista todas, cada uma com uma linha dizendo para que serve.

![Figura 2. Índice das telas (/v3/index.html)](img/fig02-h02-indice.png)

**Figura 2.** Índice das telas (/v3/index.html)

1. **Paciente**: Minha rotina (demonstração e com convite), Minha prática (modo completo), Relógio e Acompanhamento.
2. **Terapeuta**: Área da terapeuta, Entre sessões e Painel.
3. **Sem login**: o contador "Organizar a mesa".


### 3.3 Experimentar sem login (demonstração)

Em *Minha rotina* com `?demo=1` aparece uma faixa verde no topo avisando que **nada é enviado nem guardado**. O botão **Recomeçar** apaga o que você fez na demonstração e volta ao início.

![Figura 3. Minha rotina em modo demonstração](img/fig03-d01-rotina-demo.png)

**Figura 3.** Minha rotina em modo demonstração

1. **Recomeçar**: reinicia a demonstração.
2. **Abrir atividade**: abre a atividade do dia.


### 3.4 Entrar com o código da terapeuta

Quando a terapeuta gera um convite, a paciente recebe um **código** (ou um link já preenchido). Ele vale por tempo limitado e **só pode ser usado uma vez**.

1. Abra *Minha rotina* (`/v3/rotina.html`).
2. Digite ou cole o código no campo.
3. Toque em **Entrar**.

![Figura 4. Entrar em Minha rotina](img/fig04-p01-rotina-entrar.png)

**Figura 4.** Entrar em Minha rotina

1. **Código da sua terapeuta**: cole aqui o código recebido.
2. **Entrar**: confirma o código.
3. **Experimentar a demonstração, sem login**: atalho para quem só quer conhecer.

> **Nota.** O código mostrado na figura é de uma instalação local descartável, com dados sintéticos, e já foi usado.


### 3.5 Minha rotina

É a tela principal da paciente: o dia de hoje do começo ao fim, com letras grandes e poucos botões.

![Figura 5. Minha rotina (tela inicial)](img/fig05-p02-rotina-inicio.png)

**Figura 5.** Minha rotina (tela inicial)

1. **Atividades de hoje**: cada cartão mostra o combinado (séries × repetições, vezes por semana) e a situação (*A fazer*).
2. **Abrir atividade**: abre as instruções e o registro.
3. **Meu plano**: resumo do que foi combinado; *Ver meu plano* abre o detalhe.
4. **Seus últimos 3 dias**: mostra em quais dias há registro. *Dias sem registro não significam que você não fez.*
5. **Atalhos**: Acompanhamento (check-in), Relógio, Meu plano, Minha evolução e Modo completo.


### 3.6 Abrir uma atividade

![Figura 6. Atividade "Organizar a mesa"](img/fig06-p03-atividade.png)

**Figura 6.** Atividade "Organizar a mesa"

1. **Combinado com sua terapeuta**: séries, repetições e frequência definidos no plano.
2. **Orientação da sua terapeuta**: o recado escrito pela terapeuta.
3. **Como fazer**: passos curtos, numerados. O último passo lembra de parar se houver dor ou desconforto forte.
4. **Contar com a câmera**: abre o contador (próxima seção).
5. **Fiz sem a câmera**: vai direto ao registro manual (seção 3.8).

> **Nota.** A câmera é lida só neste aparelho. Nenhuma imagem é guardada nem enviada.


### 3.7 Contar com a câmera (contador "Organizar a mesa")

O contador conta, no próprio navegador, cada vez que a mão **abre e fecha** enquanto a pessoa pega e solta um objeto. A contagem é **experimental**: ela ajuda a registrar, mas quem decide o que vale é a terapeuta.

1. Apoie o braço e deixe a **palma virada para a câmera**.
2. Toque em **Ligar a câmera** e autorize o navegador.
3. Toque em **Calibrar (10 s)** e abra e feche a mão devagar, para o sistema aprender o seu movimento.
4. Pegue e solte o objeto abrindo e fechando a mão devagar. O número grande sobe a cada repetição e a seção **Resultado** mostra repetições, duração e amplitude de cada uma.
5. Toque em **Parar** quando terminar.

![Figura 7. Contador antes de ligar a câmera](img/fig07-k01-contador.png)

**Figura 7.** Contador antes de ligar a câmera

1. **Sua imagem não sai daqui**: explica a privacidade (toque para abrir).
2. **Ligar a câmera**: pede permissão e inicia a leitura.
3. **Ver como funciona (sem câmera)**: simulação com sinal sintético, sem usar a câmera.
4. **Resultado**: aparece aqui depois da contagem.

![Figura 8. Contador em funcionamento (modo sem câmera)](img/fig08-k02-contador-sim.png)

**Figura 8.** Contador em funcionamento (modo sem câmera)

1. **Calibrar (10 s)**: ajusta o contador à sua mão.
2. **Zerar**: volta a contagem a 0.
3. **Parar**: encerra a leitura.
4. **Resultado**: repetições, duração média, amplitude e repetições "atípicas" (muito diferentes das outras, que continuam sendo contadas).

> **Nota.** Os números do contador ficam só nesta tela. Para que a terapeuta os veja, é preciso concluir a atividade em *Minha rotina*.


### 3.8 Concluir a atividade (registrar o que fez)

Depois da prática, a paciente confere e ajusta os números. Os valores sugeridos são os do plano, e o sistema limita o máximo ao **dobro do combinado**.

![Figura 9. Concluir atividade](img/fig09-p04-concluir.png)

**Figura 9.** Concluir atividade

1. **Séries**: use + e − para ajustar.
2. **Repetições por série**: idem.
3. **Com o que você praticou?** (opcional): bola, colher, copo ou outro. Serve para comparar o desempenho por objeto na tela da terapeuta.
4. **Quer contar mais alguma coisa?** (opcional): até 280 caracteres.
5. **Salvar**: envia o registro à terapeuta.

- Abaixo de *Com o que você praticou?* há a escala **Qual foi o seu desconforto?** de 0 (sem dor) a 10 (a pior), com a opção **Prefiro não informar**.
- Depois de salvar aparece a tela *Atividade registrada*, com o resumo e o convite para autorizar o acompanhamento, se ainda não foi feito.


### 3.9 Acompanhamento (check-in)

O Acompanhamento é o diário curto entre as sessões. Ele só funciona depois que a paciente **autoriza**, e ela pode **revogar quando quiser**.

![Figura 10. Acompanhamento: autorização](img/fig10-p06-acomp-autorizar.png)

**Figura 10.** Acompanhamento: autorização

1. **Autorizar acompanhamento**: liga os lembretes e check-ins.

![Figura 11. Acompanhamento: como foi hoje?](img/fig11-p07-acomp-checkin.png)

**Figura 11.** Acompanhamento: como foi hoje?

1. **Como foi hoje?**: o formulário do check-in.
2. **Você fez a atividade?**: Sim, Em parte ou Não.
3. **Cansaço**: Nenhum, Leve, Moderado ou Intenso. Há também **Dor agora** (0 a 10, ou *Prefiro não informar*) e a opção *Precisei de ajuda de outra pessoa*.
4. **Enviar check-in**: grava o registro.

> **Nota.** O Acompanhamento não substitui a terapeuta nem o atendimento de urgência. Se a paciente relatar dor alta ou várias respostas seguidas sem fazer a atividade, o sistema abre um **encaminhamento** para a terapeuta (seção 4.10).


### 3.10 Relógio (opcional)

A paciente pode conectar um relógio para registrar o movimento do punho e a frequência cardíaca durante as atividades. **Usar o Elo sem relógio é totalmente possível.**

![Figura 12. Relógio: autorização](img/fig12-p09-relogio-autorizar.png)

**Figura 12.** Relógio: autorização

1. **Autorizar o relógio**: dá o consentimento para coletar os dados do relógio.

![Figura 13. Relógio: pareamento e leitura ao vivo](img/fig13-p10-relogio-parear.png)

**Figura 13.** Relógio: pareamento e leitura ao vivo

1. **Gerar código de pareamento**: gera um código de uso único, com prazo. No relógio, abra o app *Elo Relógio* e digite o código.
2. **Ao vivo**: os últimos 90 segundos enviados pelo relógio (horário, movimento do punho, frequência cardíaca e qualidade).
3. **Revogar autorização**: interrompe novas coletas e desconecta o relógio.

> **Atenção.** **Limite desta versão:** não há app de relógio no repositório. O pareamento e a API são reais, mas os dados de relógio mostrados na demonstração são sintéticos. O relógio no punho **não mede a abertura e o fechamento dos dedos**: picos de aceleração não são repetições do exercício.


### 3.11 Modo completo (Minha prática)

O **Modo completo** reúne, em uma tela com menu lateral, tudo o que a paciente pode fazer: ver o plano, praticar, enviar o relato e ver a evolução. A rotina simples (*Minha rotina*) é o caminho recomendado; o modo completo é para quem quer todos os passos.

![Figura 14. Minha prática (modo completo)](img/fig14-m01-modo-completo.png)

**Figura 14.** Minha prática (modo completo)

1. **Menu lateral**: Meu plano, Praticar, Relato e Evolução. Em *Mais*: Relógio e Acompanhamento.
2. **Atualizar plano**: recarrega o plano e as metas.
3. **Ir para Minha rotina**: volta à versão simples.


### 3.12 No celular

No celular, *Minha rotina* usa botões grandes, uma coluna e letras maiores.

![Figura 15. Minha rotina no celular](img/fig15-x01-rotina-mobile.png)

**Figura 15.** Minha rotina no celular

1. **Modo completo** e **Sair** ficam no alto.
2. **Abrir atividade**: botão largo, fácil de tocar.


## 4. Manual da terapeuta

A **Área da terapeuta** conduz a jornada em oito etapas, de cima para baixo, pelo menu lateral (no celular, pela barra de abas). A tela mostra **uma seção por vez**, para não confundir.


### 4.1 Entrar (etapa 1)

![Figura 16. Etapa 1: Entrar como terapeuta](img/fig16-t01-entrar.png)

**Figura 16.** Etapa 1: Entrar como terapeuta

1. **Usuário do terapeuta**.
2. **Senha**.
3. **Entrar**.
4. **Menu lateral**: as etapas 2 a 8 e os atalhos *Entre sessões* e *Painel*.

Depois de entrar, a faixa verde no alto mostra quem está conectada e qual é a **paciente ativa**. O login vale também para *Entre sessões* e *Painel*.


### 4.2 Cadastrar a paciente (etapa 2)

Use apenas **apelidos sintéticos**. Nunca digite nome, documento ou dado real de uma pessoa.

![Figura 17. Etapa 2: cadastrar participante](img/fig17-t02-participante.png)

**Figura 17.** Etapa 2: cadastrar participante

1. **Apelido sintético do participante**.
2. **Lado acompanhado**: direito ou esquerdo.
3. **Cadastrar e vincular participante**: cria a paciente e a vincula à terapeuta.

![Figura 18. Participante criado, com o código interno e o atalho do convite](img/fig18-t02b-participante-criado.png)

**Figura 18.** Participante criado, com o código interno e o atalho do convite

1. **Participante ativo**: o identificador interno aparece no campo. Em *Meus participantes* use **Selecionar** para trocar de paciente.
2. **Gerar convite**: veja a seção 4.6.


### 4.3 Registrar a avaliação (etapa 3)

![Figura 19. Etapa 3: avaliação funcional](img/fig19-t03-avaliacao.png)

**Figura 19.** Etapa 3: avaliação funcional

1. **Data da avaliação**.
2. **Segmento corporal**: mão ou punho.
3. **Ajuda observada**: sem ajuda, com alguma ajuda, com ajuda total ou não avaliado.
4. **Nota clínica da avaliação**.
5. **Registrar avaliação funcional**.

![Figura 20. Avaliação registrada](img/fig20-t03b-avaliacao-ok.png)

**Figura 20.** Avaliação registrada

1. **Resultado**: a faixa confirma o registro e mostra a data. Mais abaixo há o campo para registrar um *Atendimento remoto externo*.

> **Nota.** O instrumento padrão é "personalizado não validado". O Elo não reproduz itens nem pontuações de instrumentos proprietários.


### 4.4 Definir a meta (etapa 4)

![Figura 21. Etapa 4: meta funcional](img/fig21-t04-meta.png)

**Figura 21.** Etapa 4: meta funcional

1. **Descrição da meta**.
2. **Tipo de alvo**: número de sessões, repetições ou texto descritivo.
3. **Valor do alvo** (e a unidade, ao lado).
4. **Salvar meta funcional**.


### 4.5 Publicar o plano (etapa 5, "Prescrição")

Na área da terapeuta o termo técnico é **Prescrição**; para a paciente o mesmo conteúdo aparece como **Plano** e **Combinado**. O plano define o exercício, as séries, as repetições, a frequência e a vigência.

![Figura 22. Etapa 5: publicar o plano](img/fig22-t05-prescricao.png)

**Figura 22.** Etapa 5: publicar o plano

1. **Exercício prescrito**: "Organizar a mesa", com o movimento *abrir e fechar a mão* e o lado.
2. **Séries** (1 a 10), **repetições** (1 a 100) e **sessões por semana** (1 a 14).
3. **Válida a partir de** (e **até**, ao lado) e o fuso horário.
4. **Instruções ao participante**: o texto que a paciente verá em *Orientação da sua terapeuta*.
5. **Publicar prescrição**.


### 4.6 Gerar o convite

O convite é um **código de uso único**, com prazo (15 minutos, 1 hora ou 24 horas). Envie o link à paciente: ela abre a tela de prática já com o código preenchido.

![Figura 23. Convite gerado](img/fig23-t06-convite.png)

**Figura 23.** Convite gerado

1. **Gerar convite**: mostra o link e o botão **Copiar link**, com o prazo de validade.


### 4.7 Revisar as evidências (etapa 6)

Cada evidência mostra **a origem do dado** (relato da paciente, câmera, relógio) e **como a prática foi feita**. Só o que a terapeuta **aprova** pode ser publicado no resumo.

![Figura 24. Etapa 6: evidências e revisão](img/fig24-t07-evidencias.png)

**Figura 24.** Etapa 6: evidências e revisão

1. **Consultar evidências**: carrega as evidências do participante ativo.
2. **Cartão de evidência**: texto, origem, modo (prática por autorrelato) e detalhes de auditoria.
3. **Aprovar evidência**. Há também *Rejeitar* e *Anotar*, e um campo de nota de revisão.


### 4.8 Resumo e evolução (etapa 7)

![Figura 25. Etapa 7: publicar resumo e evolução](img/fig25-t08-resumo.png)

**Figura 25.** Etapa 7: publicar resumo e evolução

1. **Período do resumo**: escolha as datas que cobrem as sessões.
2. **Publicar resumo**: só habilita com evidências aprovadas.
3. **Consultar séries comparáveis**: habilita a *Publicação da evolução funcional*.

> **Atenção.** **Atenção às datas.** Nesta versão, os períodos padrão de *resumo* e *evolução* vêm como **01/10/2026 a 31/10/2026**. Ajuste para incluir as datas das sessões antes de publicar, senão o resumo sai com o período de outubro.


### 4.9 Linha do tempo (etapa 8)

![Figura 26. Etapa 8: linha do tempo](img/fig26-t09-linha.png)

**Figura 26.** Etapa 8: linha do tempo

1. **Carregar linha do tempo**: lista, em ordem, avaliação, meta, plano, resumo e evolução publicados, com a referência de auditoria de cada um.


### 4.10 Entre sessões

É a tela que a terapeuta abre **antes do atendimento**: o que aconteceu desde a última sessão, com os registros da paciente, o relógio, os alertas e o trabalho dos agentes. Dados sintéticos; a decisão clínica é sempre da terapeuta.

Ela segue o mesmo molde do Painel e do Portal: um **menu lateral** com seis seções, que aparecem **uma de cada vez**, e uma barra de abas no celular. A paciente escolhida fica sempre visível no topo.

![Figura 27. Entre sessões: menu lateral, paciente escolhida e lista de pacientes](img/fig27-n01-pacientes.png)

**Figura 27.** Entre sessões: menu lateral, paciente escolhida e lista de pacientes

1. **Menu lateral**: Pacientes, Painel, Preparo e síntese, Semana e alertas, Agentes e Conferência. No alto, os links para o Portal da terapeuta e o Painel do caso, e o botão **Sair**.
2. **Paciente escolhida**: use **Trocar de paciente** para mudar. Ela vale para todas as seções.
3. **Seus pacientes**: últimos 14 dias de cada paciente, por ordem de atenção (alerta aberto primeiro, depois mais dias sem registro). Toque para abrir.


### Painel (últimos 7 e 14 dias)

![Figura 28. Entre sessões: seção Painel](img/fig28-n02-painel.png)

**Figura 28.** Entre sessões: seção Painel

1. **Painel da paciente**: a origem dos números é a rotina e os check-ins, a câmera e o relógio. O gráfico mostra o que aconteceu; quem interpreta é a terapeuta.
2. **Últimos 7 dias**: dias com prática (comparados ao combinado), total de repetições e o desconforto mais alto.
3. **Repetições por dia**: barras cheias vêm da câmera; barras hachuradas são anotadas pela paciente. A linha tracejada é a meta por sessão e o círculo com ! marca um alerta.
4. **Desconforto relatado (0 a 10)**: a faixa rosada indica o nível de pausa (7 ou mais). A linha se interrompe nos dias sem check-in.
5. **Por objeto**: compara bola e colher (média de repetições e quantos registros vieram da câmera). Menos repetições com um objeto pode ser graduação combinada com a terapeuta.

> **Nota.** Os gráficos têm texto de apoio: *mais repetições não indica melhora clínica*, *o objeto é informado pela paciente* e *dia sem registro é ausência de dado, não ausência de atividade*. Há também *Movimento do punho por dia*, que vem do relógio.


### Preparo e síntese

![Figura 29. Entre sessões: seção Preparo e síntese](img/fig29-n03-preparo.png)

**Figura 29.** Entre sessões: seção Preparo e síntese

1. **Preparo para a sessão**: resumo de até 8 itens montado pelo agente de preparo. É só para a terapeuta e não vai para a paciente.
2. **Síntese entre sessões** (rascunho N1): junta câmera, relógio e relato, **cita a evidência de cada frase** e nunca publica nada. Cada frase vem marcada como *observado*, *medido*, *relatado pela paciente* ou *desconhecido*.
3. **Preparar rascunho**: gera um novo rascunho. Com a chave do modelo ligada, a linha do método mostra `(llm)`; sem ela, `(regras)`.
4. **Aprovar**, ao lado de **Corrigir** e **Rejeitar**: a decisão é da terapeuta. O que o Safety Engine bloqueia aparece riscado, com o motivo.


### Semana e alertas

![Figura 30. Entre sessões: seção Semana e alertas](img/fig30-n04-semana.png)

**Figura 30.** Entre sessões: seção Semana e alertas

1. **Semana a semana**: compara a semana atual com a anterior, com as datas exatas. "Mais ou menos" não quer dizer melhor ou pior.
2. **Encaminhamentos do acompanhamento**: alertas abertos pelo agente sentinela, com a gravidade e os sinais.


### Agentes

Os agentes têm um cartão e uma seção próprios, no menu lateral.

![Figura 31. Entre sessões: seção Agentes (nove agentes, cadeias e quadro)](img/fig31-n05-agentes.png)

**Figura 31.** Entre sessões: seção Agentes (nove agentes, cadeias e quadro)

1. **Agentes**: um cartão para cada agente, com o que ele faz, o que escuta, o que emite e quantas vezes rodou na última hora.
2. **Nível**: N0 (só observa), N1 (rascunhos) ou N2 (abre encaminhamento ou responde dentro de limites fixos).
3. **Desligar**: desliga o agente para a organização da terapeuta. O sistema continua funcionando sem ele.
4. **Cadeias recentes**: a árvore de eventos (quem acordou quem). Aparece depois que há registros da paciente.
5. **Quadro**: os achados publicados, cada um com a quantidade de evidências.


### Conferência

A seção **Conferência** reúne o material de conferência, já aberto: câmera, relógio, check-ins brutos, a **trilha dos agentes** (toda execução fica registrada, com agente, versão, ação, nível e decisão do Safety Engine), o **teste do Safety Engine** (escreva uma frase como se fosse de um agente e veja se ela é bloqueada) e a **política de autonomia (N0 a N3)**. A decisão clínica não depende de abrir esta seção.


### 4.11 Painel

O Painel resume o caso e mostra a evolução da **ajuda relatada**. O menu lateral tem cinco seções: Paciente, Resumo, Evolução, Verificador e Linha do tempo. Aparece uma de cada vez.

![Figura 32. Painel: resumo do caso](img/fig32-c01-painel-resumo.png)

**Figura 32.** Painel: resumo do caso

1. **Resumo do caso**: meta, plano e quatro indicadores (sessões relatadas, atividades completas, ajuda na 1ª e na última sessão).
2. **Sessões aprovadas para o resumo**: cada sessão com o modo (parcial ou completa) e a ajuda relatada.
3. **Ver os textos aprovados, com as limitações de cada um**.
4. **Evolução**: próxima seção.

![Figura 33. Painel: evolução da ajuda relatada](img/fig33-c02-painel-evolucao.png)

**Figura 33.** Painel: evolução da ajuda relatada

1. **Evolução da ajuda relatada**: mostra as mudanças entre as sessões (mais ajuda ou menos ajuda).
2. **Série**: o gráfico por sessão. Quanto mais baixo, menos ajuda foi relatada. É relato da própria pessoa; não prova causa.

![Figura 34. Painel: Verificador ("Como o Elo impede exageros")](img/fig34-c03-painel-verificador.png)

**Figura 34.** Painel: Verificador ("Como o Elo impede exageros")

1. **Como o Elo impede exageros**: todo texto sobre a paciente é conferido por código determinístico contra as evidências registradas.
2. **Verificar afirmação fiel**: mostra um texto que bate com a evidência.
3. **Verificar afirmação exagerada**: mostra um texto que **não** bate; o sistema o bloqueia.

![Figura 35. Resultado da afirmação exagerada: bloqueada pelo verificador (código RECOMPUTE_MISMATCH)](img/fig35-c03b-verificador-resultado.png)

**Figura 35.** Resultado da afirmação exagerada: bloqueada pelo verificador (código RECOMPUTE_MISMATCH)

![Figura 36. Painel: linha do tempo](img/fig36-c04-painel-linha.png)

**Figura 36.** Painel: linha do tempo

1. **Linha do tempo**: eventos clínicos publicados, em ordem, no horário de Brasília.


### 4.12 No celular: a barra de abas

No celular, o menu lateral vira uma **barra de abas fixa na parte de baixo**. Na área da terapeuta são cinco grupos: **Paciente**, **Plano**, **Revisão**, **Histórico** e **Sessões**. Em *Entre sessões* a barra tem seis abas, uma para cada seção.

![Figura 37. Área da terapeuta no celular](img/fig37-x02-terapeuta-mobile.png)

**Figura 37.** Área da terapeuta no celular

1. **Barra de abas**: Paciente, Plano, Revisão, Histórico e Sessões.
2. **Sessões**: abre *Entre sessões*.

![Figura 38. Entre sessões no celular](img/fig38-n07-entre-mobile.png)

**Figura 38.** Entre sessões no celular

1. **Barra de abas**: Pacientes, Painel, Preparo, Semana, Agentes e Conferir.
2. **Sair**: encerra a sessão da terapeuta.


## 5. Agentes e segurança


### 5.1 Os nove agentes

**Muitos agentes, um só portão.** Cada agente acorda com um evento, publica achados com evidência num quadro compartilhado e pode acordar outros. Todos passam pelo **Evidence & Safety Engine**. Na apresentação, os nove agentes aparecem como sete papéis.

| Agente | Nível | Escuta | Emite |
|---|---|---|---|
| Wearable | N0 | relógio enviou dados | sessão do relógio resumida |
| Movement | N0 | novas sessões de câmera | — |
| Qualidade de dados | N0 | sessão do relógio resumida, novas sessões de câmera | problema de qualidade |
| Progress (com rotina) | N1 | sessão do relógio, check-in, câmera | comparação semanal atualizada |
| Sentinela | N2 | check-in recebido | encaminhamento aberto |
| Crítico | N1 | rascunho do Insight criado | rascunho revisado pelo crítico |
| Preparo de sessão | N1 | comparação, qualidade, encaminhamento, crítica | preparo atualizado |
| Companion | N2 | pedido da paciente | check-in recebido |
| Clinical Insight | N1 | pedido da terapeuta | rascunho criado |

- **Sentinela:** olha a **sequência** de check-ins. Encaminha quando a dor relatada sobe em 3 check-ins seguidos, quando há 3 relatos seguidos sem a atividade ou quando o cansaço moderado ou intenso se repete 3 vezes.
- **Crítico:** procura evidência contrária no rascunho do Insight (por exemplo, uma frase apoiada em sessão de relógio de má qualidade). Cada conflito vira pergunta para a terapeuta; ele nunca apaga frases.
- **Preparo de sessão:** monta, a partir do quadro, o resumo de até 8 itens que a terapeuta abre antes do atendimento.


### 5.2 Níveis de autonomia

| Nível | O que o agente pode fazer |
|---|---|
| N0 | Só observar e resumir dados |
| N1 | Comparar e preparar **rascunhos**, sempre com evidência |
| N2 | Abrir um **encaminhamento** ou responder o check-in da paciente dentro de limites fixos |
| N3 | **Decisão clínica: nunca é de agente.** É sempre da terapeuta, com aprovação humana registrada |


### 5.3 Os freios

- **Portão de segurança** (determinístico): confere cada achado (frases proibidas, evidência obrigatória e existente) antes de ele aparecer.
- **Limites:** profundidade máxima de 4 eventos em cadeia; nenhum agente acorda a si mesmo; orçamento por hora e intervalo mínimo por agente; cada agente só emite o que declarou.
- **Botão de desligar** por agente, no cartão Agentes de *Entre sessões*. Se um agente falhar, a rota continua funcionando.
- **Consentimento por finalidade** da paciente, com revogação a qualquer momento.


### 5.4 Limites do protótipo

- **Somente dados sintéticos.** Nenhum dado real de paciente.
- Sem diagnóstico, prescrição de tratamento ou previsão clínica automáticos. Nenhuma dose é alterada automaticamente.
- A aprovação de uma profissional é obrigatória antes de finalizar qualquer documentação.
- Não é dispositivo médico nem prontuário em produção, e não alegamos conformidade com norma regulatória ou de proteção de dados.
- Pseudonimização reduz risco, mas não é anonimização infalível.
- A contagem por câmera é **experimental** e não substitui a avaliação da terapeuta.
- O modelo de linguagem (Gemini 3.5 Flash-Lite, na final) é **opcional**: sem chave, o sistema roda com um modo determinístico, e a demonstração roda sem chave.


### 5.5 Modelo de linguagem: opcional

O Elo **funciona sem nenhum modelo de linguagem**. Ele é um complemento, só para deixar mais natural o texto de dois agentes.

| Item | Como é |
|---|---|
| Modelo usado na final | **Gemini 3.5 Flash-Lite** (Google), pela API compatível com o formato OpenAI. Escolhido por ser o mais rápido e barato da linha, suficiente para frases curtas |
| Quem usa | Somente **Companion** e **Clinical Insight**. Os outros sete agentes funcionam por regras fixas |
| Sem o modelo | Os dois agentes caem em um texto **determinístico**, também com evidência. A demonstração roda igual |
| O que o modelo pode fazer | Escrever o rascunho. Ele **não decide**, não publica e não altera o plano |
| O que acontece com o texto dele | Passa pelo **Safety Engine**: frase sem evidência, ou com termo proibido, é bloqueada antes de aparecer. A terapeuta ainda aprova, corrige ou rejeita |
| Dados enviados | Apenas dados **sintéticos** da demonstração. Nada de dados reais de pacientes |
| Chave de acesso | Fica só nas variáveis de ambiente do servidor. Nunca no código nem na tela |

> **Nota.** Em qualquer momento a terapeuta pode **desligar** o Companion ou o Clinical Insight no cartão Agentes.


## 6. Roteiro de demonstração de 5 minutos

| Tempo | Passo | Onde |
|---|---|---|
| 0:00 | Abra a página inicial e toque em **Sou paciente**. Mostre a faixa "nada é enviado nem guardado" | Página inicial → Minha rotina (demonstração) |
| 0:45 | Abra **Organizar a mesa**, toque em **Contar com a câmera** e depois em **Ver como funciona (sem câmera)**. Calibre e mostre a contagem subindo | Atividade → Contador |
| 1:30 | Conclua a atividade: ajuste séries e repetições, escolha **Bola** e salve | Concluir atividade |
| 2:15 | Entre como terapeuta e abra **Entre sessões**: preparo, gráficos e **Por objeto** (bola × colher) | Área da terapeuta → Entre sessões |
| 3:15 | Toque em **Preparar rascunho**: cada frase com a evidência. Mostre o botão **Aprovar** e a decisão que é da terapeuta | Entre sessões → Síntese |
| 4:00 | Abra a seção **Agentes** (menu lateral): os nove agentes, os níveis N0 a N2 e o botão **Desligar** | Entre sessões → Agentes |
| 4:30 | No **Painel**, abra o **Verificador** e mostre a afirmação exagerada sendo bloqueada | Painel → Verificador |

> **Nota.** Em um ambiente que não esteja com o histórico sintético carregado, os gráficos de 14 dias, o relógio e o *Semana a semana* aparecem vazios. A demonstração publicada para a banca já tem esse histórico.


## 7. Perguntas frequentes e problemas comuns

| Situação | O que fazer |
|---|---|
| O código de convite não funciona | Ele vale por tempo limitado e só pode ser usado uma vez. A terapeuta gera outro em *Etapa 2 → Gerar convite* |
| A câmera não liga | Autorize a câmera no navegador e use um endereço seguro (HTTPS) e um navegador compatível. Sem câmera, use **Ver como funciona** ou **Fiz sem a câmera** |
| Não vejo a tela que procuro na área da terapeuta | A tela mostra uma seção por vez: use o menu lateral (ou a barra de abas no celular) |
| O Painel ou Entre sessões não mostra a paciente | Selecione a paciente em *Etapa 2 → Meus participantes → Selecionar* ou use **Trocar de paciente** em Entre sessões |
| Os gráficos estão vazios | Ainda não há registros no período. Dia sem registro é ausência de dado, não ausência de atividade |
| O relógio não mostra dados | Não há app de relógio nesta versão: os dados de relógio da demonstração são sintéticos |
| Quero recomeçar a demonstração | Em *Minha rotina* com `?demo=1`, toque em **Recomeçar** |


## 8. Glossário

| Termo | Significado |
|---|---|
| Participante / paciente | A pessoa em reabilitação. Na demonstração é sempre um caso sintético |
| Plano / Prescrição | O que a terapeuta combinou: exercício, séries, repetições, frequência e vigência. A paciente vê "Plano"; a terapeuta vê "Prescrição" |
| Check-in | Registro curto de como foi o dia (fez ou não, dor, cansaço) |
| Evidência | Dado que sustenta uma frase (relato, câmera, relógio), com origem e limite |
| Rascunho N1 | Texto preparado por agente, ainda sem revisão. Nunca é publicado sozinho |
| Encaminhamento | Alerta aberto pelo agente sentinela para a terapeuta decidir |
| Safety Engine | Código determinístico que confere cada frase contra as evidências antes de ela aparecer |
| Sintético | Inventado para demonstração; não é de uma pessoa real |
