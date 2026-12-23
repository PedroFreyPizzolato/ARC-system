# Ficha do jogador em React + TypeScript (etapa 2)

Data: 2026-12-21 · Branch: `feat/ficha-react`

## Intenção

A ficha do jogador (`ARC_System_V3.html`, ~5.900 linhas num arquivo: ~2.400 de CSS, ~850 de HTML,
~2.600 de JS com 146 funções) já está hospedada em https://intitulations.web.app com login Google e
salvamento na nuvem (etapa 1). O objetivo da etapa 2 é **manutenção**: trocar o arquivo único por uma
base em React + TypeScript, onde mudar uma regra ou uma tela seja localizado e seguro. Os jogadores
não devem perceber diferença, exceto se algo ficar melhor.

## Objetivos

- Reescrever a ficha em React + TypeScript (Vite), publicada no mesmo link.
- Paridade de comportamento com a V3 nas 7 abas: FICHA, PERSONAGEM, TÍTULOS, CLASSES, ARSENAL, REGRAS, NOTAS.
- Mesmo visual: o CSS atual é reaproveitado (variáveis, classes, fontes, temas de Rank/Evolução).
- Lógica pura em módulos TypeScript importados **tanto pela ficha quanto pelos testes**, acabando com
  as cópias espelhadas (hoje `tools/rank-up/rankup.js` e o `cloudDecide` existem em dobro).
- Estado da ficha num único lugar (o objeto `S`), com a tela derivada dele — nada de ler valores dos
  campos do DOM (`collectState`/`gv`).

## Fora do escopo

- Painel do mestre (`ARC_GM_Screen_V2.html`) e catálogo de NPCs: continuam arquivos locais, intocados.
- Login no painel do mestre / endurecer `arc_campaigns` (fica para depois).
- Redesenho visual, funcionalidades novas, layout de celular (ninguém joga no celular).

## Anti-objetivos (falha mesmo que "funcione")

- Qualquer ficha existente perder dados ao abrir na versão nova.
- Mudar o formato de algo que outro programa lê: `arc_v1`, `arc_cloud_meta`, `arc_sheets/{uid}`,
  o resumo em `arc_campaigns/{room}/players/{pid}` (lido pelo painel), o JSON exportado/importado.
- Mudar `database.rules.json` ou exigir qualquer passo dos jogadores na troca.

## Restrições (contratos que não mudam)

- **Objeto da ficha `S`**: mesmas chaves, tipos e valores padrão da V3 (ver `let S = {...}` e os
  `defaults` de `importChar`). Ficha antiga carrega como `{ ...defaults, ...salvo }`; chaves
  desconhecidas são preservadas.
- **localStorage**: `arc_v1` (JSON de `S`), `arc_cloud_meta` `{uid, rev, dirty}`, `arc_rules_cache`,
  `arc_sync_room`, `arc_sync_name`, `arc_pid_{ROOM}`, `arc_fb_config`. Mesmo domínio → a versão nova
  lê o que a V3 gravou.
- **Nuvem**: `arc_sheets/{uid} = { rev, json, at }`, `json` como texto; gravação por transação em
  `rev`; mesmas regras de `cloudDecide` e mesmo diálogo de conflito (a versão perdedora é baixada).
- **Resumo da campanha**: mesmo objeto de `buildGMPayload` (incluindo `grace: {}`, `sin: {}`,
  `notes: ''` e `attrs`), enviado a cada 30 s e no salvar. `ca` hoje é lido do DOM; passa a ser
  calculado pela mesma fórmula.
- **Regras**: `arc_rules` do Firebase (timeout 4 s) → cache → embutido, com a mesma mesclagem de
  `loadRules` (classes, subatributos, naturezas, sanidade, sistemas/efeitos, ações, arsenal).
- **Hospedagem**: Firebase Hosting, plano gratuito, `Cache-Control: no-cache`; `firebase deploy`
  continua publicando só a ficha.
- Fotos: mesma redução (`shrinkPhoto`, 600 px webp acima de 400k caracteres).

## Abordagens consideradas

1. **Reescrever ao lado e trocar de uma vez** — app novo numa branch, troca única quando estiver em
   paridade, V3 mantida num endereço reserva. *Escolhida pelo Pedro.* Risco concentrado num dia, mas
   sem período híbrido.
2. **Aba por aba, publicando cada uma** — risco menor por troca, porém semanas com React e código
   antigo dividindo os mesmos dados e DOM (que hoje é parte do estado). Mais trabalho no total.
3. **Modularizar com Vite primeiro, React depois** — o mais seguro e o mais longo; parte do passo 1
   seria descartada.

Também decidido: **TypeScript** (o formato da ficha é o contrato com nuvem e painel; tipá-lo pega
desvios em tempo de edição).

## Como (decidido)

- Projeto Vite + React + TypeScript em `app/`. `npm run build` gera `public/`; o `predeploy` do
  `firebase.json` passa a rodar esse build.
- A V3 continua no repositório e é publicada também como `/v3.html` por algumas semanas, como reserva.
  Ela lê/grava o mesmo `arc_v1` e a mesma nuvem.
- O CSS da V3 vira um arquivo global importado pelo app (sem CSS-in-JS, sem biblioteca de UI).
- Firebase pelo pacote `firebase` do npm (API modular) no lugar do SDK compat carregado por `<script>`.
- Estado: um `useReducer` (ou equivalente nativo do React) com o objeto `S` tipado, num contexto.
  Salvamento local + nuvem reagem a mudanças de `S` com a mesma pausa de digitação de hoje.
- Testes: Vitest para a lógica pura (portar os testes existentes de rank-up e `cloudDecide`);
  um teste de ida e volta (fichas JSON reais/realistas → carregar → salvar sem editar → JSON igual);
  um teste que compara `buildGMPayload` da V3 e da nova para as mesmas fichas.
- Verificação antes da troca: os 19 cenários de nuvem nos emuladores locais rodando contra o app novo,
  e comparação visual aba por aba (V3 × nova) com as mesmas fichas.

## Decisões do Pedro (após revisão)

- **A V3 fica congelada** durante a reescrita. Só recebe correção urgente, que é levada também ao app novo.
- **Bugs da V3 são corrigidos na versão nova**, não copiados. Cada diferença de comportamento ou de
  saída em relação à V3 entra numa lista de "diferenças aceitas" (neste documento ou num arquivo ao
  lado), que o Pedro confere antes da troca. Exemplo conhecido: o resumo envia CA 0 como 10
  (`parseFloat(...) || 10`). A V3 reserva em `/v3.html` fica como está.
- O Pedro forneceu a ficha de testes dele (`arc_personagem_mt_foda.json`). Ela fica fora do git e é
  usada nos testes locais. Traz casos que as fixtures sintéticas devem imitar: chaves antigas que
  não existem em `S` (`armors`, `implSUP`, `implINF`, `implINT`), `null` dentro de `mentePicks`,
  4 entradas em `multiclass` (o padrão tem 2), `titles[].evo`/`evoNames`, `hpCur` 0 e `rank` S.

## Decisões do implementador (após revisão)

- O CA do resumo usa a fórmula de `updateCA` (lê de `S`); `calcCA` lê do DOM e some na versão nova.
- Os 19 cenários de nuvem estão num roteiro Playwright fora do git (`.playwright-mcp/cloud-e2e.js`).
  Ele entra no repositório (`tools/cloud/`) e passa a rodar contra o app novo nos emuladores.
- O repositório é **público**: fichas reais de jogadores nunca são versionadas. Fixtures sintéticas
  (cobrindo chaves antigas, campos vazios, zeros, aspas e HTML) ficam no repo; fichas reais, se houver,
  ficam numa pasta ignorada pelo git e só rodam localmente.
- A comparação V3 × nova usa saídas de referência geradas uma vez da V3 no navegador (Playwright) e
  gravadas junto das fixtures, para os testes do app rodarem só com Vitest.

## Deixado para quem implementar

- Divisão em componentes e arquivos; nomes.
- Como estruturar a animação de Rank Up / Evolução (hoje DOM imperativo) — pode continuar imperativa
  dentro de um componente.
- Detalhes de acessibilidade além do que a V3 já faz.
