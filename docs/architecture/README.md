# Arquitetura — decisões e fronteiras

## Referências existentes

- [Diagrama Mermaid](../architecture.mmd) e [SVG](../architecture.svg) da linha histórica.
- [README do repositório](../../README.md): arquitetura implementada e benchmark histórico.
- PRD Between Sessions, pp. 3–6: proposta de arquitetura domiciliar.

## Arquitetura conceitual da linha domiciliar

```mermaid
flowchart LR
  A[Plano do terapeuta] --> B[Sessão sob demanda]
  B --> C[Eventos de movimento]
  B --> D[Relato do participante]
  C --> E[Classificação de evidências]
  D --> E
  E --> F[Rascunho]
  F --> G[Verificador determinístico]
  E --> G
  G --> H[Revisão profissional]
```

A arquitetura conceitual prevê processamento local de imagem e transmissão de eventos, com separação entre geração de texto e verificação. Essas propriedades devem ser verificadas no código, tráfego e configuração da versão específica antes de serem anunciadas como comprovadas.

O PRD prevê modelo local; a disponibilidade de integração com LLM, modo offline, assinatura e persistência deve ser confirmada por release. Modelos fixos de texto, se usados, devem ser identificados como tais.

## Limites e decisões

- Ausência de evidência deve permanecer explícita.
- Sensor não determina independência ou evolução funcional.
- Revisão humana não pode ser tratada como validação clínica automática.
- Segurança, consentimento, retenção, acessibilidade e enquadramento regulatório exigem avaliação própria.
- Agentes usados no processo de desenvolvimento não são necessariamente componentes da aplicação executável.

Nenhum código ou diagrama anterior foi substituído por esta nota.
