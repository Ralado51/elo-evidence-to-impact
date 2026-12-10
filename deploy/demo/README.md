# Demo pública (dados sintéticos) — VPS + Portainer + Traefik

**Domínios.** O domínio sempre vem de variável (`DEMO_DOMAIN` aqui, `NEXT_DOMAIN` em `deploy/next/compose.next.yml`). Na prática: `functional.eloterapia.com.br` é a stack da versão submetida (tag `v1.0.1-mvp`, este compose) e `next.eloterapia.com.br` é a stack da versão da final (branch `next/visao-agentic`, `deploy/next/compose.next.yml`). As duas são independentes (volumes e roteadores com nomes próprios).

1. DNS: registro A do domínio escolhido (valor de `DEMO_DOMAIN`, sem padrão no compose) para o IP da VPS.
2. Portainer → Stacks → Add stack → Repository: este repositório, **fixe a tag/commit da release** (sem auto-update), compose path `deploy/demo/compose.demo.yml`.
3. Variáveis do stack: `DEMO_DOMAIN`, `DEMO_PASSWORD` (obrigatória, forte), opcionais `DEMO_USER`, `CERT_RESOLVER`, `TRAEFIK_ENTRYPOINT`, `TRAEFIK_NETWORK`.
4. Deploy; confira `https://<domínio>/api/v3/health` e `https://<domínio>/v3/build-info.json`.
5. Caso demonstrativo (opcional, de qualquer máquina com Playwright): `ELO_PLAYWRIGHT_DIR=... node web/tests/browser/seed_demo.mjs --origin https://<domínio>` (usa o login do terapeuta; ajuste usuário/senha se o script pedir).
6. Câmera: exige HTTPS (já via Traefik). O MediaPipe e o modelo saem do próprio domínio; nenhuma imagem sai do navegador.
7. Encerramento: após o evento, `Stop` no stack e remova o volume `elo_demo_data` (dados são sintéticos, mas apague mesmo assim).

Segurança: só `web` entra na rede do Traefik; `api` fica interna. Rate limit por IP real (`--proxy-headers`). Sem chaves de outros projetos neste stack. Demo sem validação clínica.

Login pré-preenchido (somente demo sintética): o `web` publica `/v3/demo-login.json` com `DEMO_USER`/`DEMO_PASSWORD` e as telas do terapeuta (`/v3/therapist.html`, `/v3/painel.html`) já abrem com usuário e senha preenchidos. Quem abrir a página consegue entrar; use uma senha só desta demo e remova as variáveis `ELO_DEMO_PREFILL_*` para desligar.
