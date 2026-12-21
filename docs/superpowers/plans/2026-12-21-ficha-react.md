# Ficha do jogador em React + TypeScript: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reescrever `ARC_System_V3.html` como app React + TypeScript em `app/`, com paridade nas 7 abas, e publicá-lo no mesmo link, mantendo a V3 em `/v3.html` como reserva.

**Architecture:** A lógica pura (regras, rank-up, nuvem, resumo do mestre) fica em módulos TS testados com Vitest. Um único estado `Sheet`, num contexto React, alimenta componentes por aba. Salvamento local, nuvem e campanha observam o estado; nenhum código lê valores do DOM. O CSS da V3 é importado como está.

**Tech Stack:** Vite 6 · React 19 · TypeScript (strict) · Vitest + @testing-library/react + jsdom · firebase (npm, API modular) · playwright (captura de referência e e2e).

**Spec:** `docs/superpowers/specs/2026-12-21-ficha-react-design.md`

**Referência de comportamento:** `ARC_System_V3.html` (congelada). Cada task diz que trecho portar. "Portar" é reproduzir o comportamento, não traduzir linha a linha: o estado vem de `Sheet`, nunca do DOM.

## Global Constraints

- O formato de `S` não muda: mesmas chaves, tipos e padrões de `let S = {...}` (V3 :3674) e dos `defaults` de `importChar` (V3 :3955). Chaves desconhecidas são preservadas.
- Chaves do localStorage, idênticas à V3: `arc_v1`, `arc_cloud_meta`, `arc_rules_cache`, `arc_sync_room`, `arc_sync_name`, `arc_pid_{ROOM}`, `arc_fb_config`.
- Nuvem: `arc_sheets/{uid} = { rev, json, at }`, com `json` como texto e gravação por transação em `rev`. `database.rules.json` não muda.
- O resumo da campanha mantém o objeto de `buildGMPayload` (V3 :5793), incluindo `grace: {}`, `sin: {}`, `notes: ''`. É enviado a cada 30 s e ao salvar.
- Regras: `arc_rules` com timeout de 4 s, depois o cache, depois os dados embutidos, com a mesclagem de `loadRules` (V3 :3717).
- Hospedagem: `Cache-Control: no-cache`. O `firebase deploy` publica só a ficha (app + `v3.html`).
- Fotos: `shrinkPhoto` reduz a 600 px webp quando passa de 400k caracteres (V3 :5415).
- Toda diferença de comportamento ou de saída em relação à V3 entra em `docs/superpowers/specs/2026-12-21-ficha-react-diferencas.md`.
- Fichas reais nunca entram no git (o repositório é público). Elas ficam em `fixtures-local/`, que já está no `.gitignore`.
- Textos da interface em pt-BR, idênticos aos da V3.

## Review Focus

1. **Ficha antiga com chaves estranhas** (`armors`, `implSUP`, `null` em `mentePicks`, 4 multiclasses): abre sem erro, e salvar sem editar não perde nenhuma chave. Testado na Task 2.
2. **Zeros válidos** (`hpCur` 0, `staCur` 0, `sanCur` 0, CA 0): continuam 0 ao salvar, recarregar e no resumo do mestre. Testado nas Tasks 2 e 3.
3. **Digitar não perde o foco nem o cursor**: a V3 evitava re-render com campo em foco. No React, campos controlados não podem ser recriados com `key` instável. Testado na Task 8 (digitar num item de lista mantém o foco).
4. **Texto com aspas, `<` e `&`** (`Espada "Rubra"`, `<img onerror>`): aparece literal e nunca vira HTML. Não usar `dangerouslySetInnerHTML` com dados da ficha. Testado na Task 8.
5. **Fechar a aba logo depois de editar**: a ficha local já foi gravada e a nuvem envia ao esconder a página (`visibilitychange`). Testado no e2e da Task 6.

---

## Estrutura de arquivos

```
app/
  index.html                 fontes Google (V3 :8-10), <div id="root">
  package.json, vite.config.ts, tsconfig.json
  src/
    main.tsx                 monta <App/>
    App.tsx                  cabeçalho, abas, rodapé da campanha, diálogo
    styles/arc.css           CSS da V3 (:12-2415) sem alterações
    sheet/
      types.ts               type Sheet e subtipos
      defaults.ts            DEFAULT_SHEET, loadSheet, validRank
      store.tsx              SheetProvider, useSheet
      persist.ts             gravação em arc_v1 + aviso à nuvem
    rules/
      embedded.ts            constantes *_EMBEDDED e tabelas fixas (V3 :3264-3668)
      merge.ts               mergeRules (portado de loadRules)
      RulesContext.tsx       carrega as regras e expõe useRules()
    logic/
      attrs.ts               pontos, bônus, CA, perícias
      durability.ts          durPenaltyInfo
      rankup.ts              portado de tools/rank-up/rankup.js
      gmPayload.ts           buildGMPayload puro
      photo.ts               shrinkPhoto
      download.ts            downloadChar
    cloud/
      decide.ts              cloudDecide
      cloud.ts               login, reconciliação, transação (V3 :5495-5680)
      firebase.ts            initializeApp + emuladores quando VITE_EMULATORS=1
    campaign/campaign.ts     syncConnect/doConnect/push (V3 :5682-5870)
    ui/
      Panel.tsx              painel colapsável (substitui makePanelsCollapsible)
      Dialog.tsx             arcDialog(opts): Promise<boolean|null>
      tabs/Ficha*.tsx, Personagem.tsx, Titulos.tsx, Classes.tsx, Arsenal.tsx, Regras.tsx, Notas.tsx
    test/fixtures/*.json     fichas sintéticas + *.v3.json (referência da V3)
tools/parity/capture-v3.mjs  gera os *.v3.json abrindo a V3 no Chromium
tools/cloud/e2e.mjs          os 19 cenários de nuvem, apontados ao app novo
tools/cloud/build.js         passa a gerar o app e copiar a V3 como v3.html
```

`tools/rank-up/` é removida na Task 3, porque os testes passam para `app/src/logic/rankup.test.ts`. `tools/cloud/decide.test.js` continua testando a V3 congelada.

---

### Task 1: Esqueleto do app e publicação

**Files:**
- Create: `app/` (package.json, vite.config.ts, tsconfig.json, index.html, src/main.tsx, src/App.tsx, src/styles/arc.css, src/App.test.tsx)
- Modify: `tools/cloud/build.js`, `.gitignore` (`app/node_modules/`)

**Interfaces:**
- Produces: `npm --prefix app run build` gera `public/index.html` + `public/assets/`; `npm --prefix app test` roda o Vitest.

- [ ] **Step 1:** Criar o projeto com Vite (`react-ts`) em `app/`. Adicionar vitest, @testing-library/react, @testing-library/user-event, jsdom, firebase e playwright. Em `vite.config.ts`: `build.outDir: '../public'`, `emptyOutDir: true`, `test.environment: 'jsdom'`.
- [ ] **Step 2:** Copiar o CSS da V3 (conteúdo entre `<style>` e `</style>`, :13-2414) para `src/styles/arc.css`. Copiar o `<head>` (fontes) e os quatro divs de fundo (`bg-grid`, `bg-glow`, `scanline`, `evo-embers`). `App.tsx` renderiza `.wrap` com `<header>` (logo `ARC V3`, `hdrName` "NOVO PERSONAGEM") e a barra de abas com os 7 botões.
- [ ] **Step 3: Teste com falha:** `App.test.tsx`: `render(<App/>)`; espera os 7 botões, nesta ordem: `FICHA, PERSONAGEM, TÍTULOS, CLASSES, ARSENAL, REGRAS, NOTAS`; clicar em TÍTULOS adiciona `active` a esse botão e ao conteúdo `#tab-titulos`.
- [ ] **Step 4:** Implementar a troca de abas com `useState<'ficha'|...>`. Rodar `npm --prefix app test` e confirmar que passa.
- [ ] **Step 5:** `tools/cloud/build.js` passa a rodar `npm --prefix app run build` (via `execSync`, com `stdio: 'inherit'`) e depois copiar `ARC_System_V3.html` para `public/v3.html`. Verificar com `node tools/cloud/build.js` e conferir se existem `public/index.html` e `public/v3.html`.
- [ ] **Step 6:** Commit `feat(app): esqueleto React + TS com o visual da V3`.

### Task 2: Captura de referência da V3, tipo `Sheet` e carregamento

**Files:**
- Create: `tools/parity/capture-v3.mjs`, `app/src/test/fixtures/{vazia,completa,zeros,aspas,legado}.json`, `app/src/sheet/types.ts`, `app/src/sheet/defaults.ts`, `app/src/sheet/defaults.test.ts`

**Interfaces:**
- Produces: `type Sheet` (todas as chaves de `S`, mais `[k: string]: unknown` para chaves desconhecidas); `DEFAULT_SHEET: Sheet`; `validRank(r: unknown): Rank`; `loadSheet(json: string | null): Sheet`; e, por fixture, `X.v3.json = { saved: Sheet, payload: object }`.

- [ ] **Step 1:** Escrever as fixtures sintéticas. `legado.json` imita a ficha de testes do Pedro (chaves `armors`/`implSUP`/`implINF`/`implINT`, `null` em `mentePicks`, 4 entradas em `multiclass`, `titles[0].evo`/`evoNames`, `rank` "S", `hpCur` 0), com textos neutros. `zeros.json`: `hpCur`, `staCur` e `sanCur` em 0, e `caArmadura` levando a CA total a 0. `aspas.json`: `Espada "Rubra"` e `<img src=x onerror=alert(1)>` em nome, inventário, relações e notas. `completa.json` preenche todas as listas.
- [ ] **Step 2:** `capture-v3.mjs [pasta]`: para cada `*.json` (exceto `*.v3.json`), abre `ARC_System_V3.html` via `file://` no Chromium do playwright, grava a ficha em `arc_v1`, recarrega, espera `ready === true` e grava ao lado `X.v3.json` com `{ saved: JSON.parse(JSON.stringify(S)), payload: buildGMPayload('Teste') }`, com `_lastSync` removido. Rodar para `app/src/test/fixtures` e `fixtures-local`.
- [ ] **Step 3: Teste com falha** em `defaults.test.ts`, para cada fixture:
  ```ts
  expect(normalizeLikeV3(loadSheet(raw))).toEqual(v3.saved)   // salvo sem editar == V3
  expect(loadSheet(JSON.stringify(loadSheet(raw)))).toEqual(loadSheet(raw)) // ida e volta estável
  ```
  Também `loadSheet(null)` igual a `DEFAULT_SHEET`, `loadSheet('lixo')` igual a `DEFAULT_SHEET` e `validRank('X')` igual a `'C'`. A ficha `legado` mantém `armors`, `implSUP` e o `null` em `mentePicks`.
- [ ] **Step 4:** Implementar `types.ts`, `defaults.ts` e `normalizeLikeV3(s: Sheet): Sheet`, que reproduz o que `collectState` da V3 (:3845) faz ao abrir (`hpMax || 10`, `sanCur` vazio → 100, `multiclass[i].sk` etc.). `loadSheet` aplica `{...DEFAULT_SHEET, ...salvo}`, `validRank` e `normalizeLikeV3`. Cada normalização da V3 que for bug (ex.: `sk` -1 → 0) é corrigida e anotada no arquivo de diferenças, e o teste passa a comparar com a exceção explícita.
- [ ] **Step 5:** Rodar `npm --prefix app test` e confirmar que passa. Commit `feat(app): tipo Sheet, carregamento e referência da V3`.

### Task 3: Lógica pura (atributos, durabilidade, rank-up, resumo do mestre)

**Files:**
- Create: `app/src/logic/{attrs,durability,rankup,gmPayload}.ts` + `*.test.ts`
- Delete: `tools/rank-up/` (os testes migram para cá)

**Interfaces:**
- Consumes: `Sheet` (Task 2).
- Produces:
  - `attrs.ts`: `computeAttrCost(v)`, `getAttrPoints(s)`, `getSubCount(s, sub)`, `attrBonus(s, attr)`, `fmtBonus(n)`, `bonus(val)`, `caTotal(s): number` (fórmula de `updateCA`, V3 :4060), `periciaBonus(s, pericia)` (V3 :4203).
  - `durability.ts`: `durPenaltyInfo(kind, cur, max): { text: string; broken: boolean }` (V3 :4615, com `DUR_PENALTY`/`DUR_BROKEN`).
  - `rankup.ts`: `NEXT_RANK`, `isTitleComplete`, `rankUpStatus`, `applyRankUp` (cópia tipada de `tools/rank-up/rankup.js`), mais `titleEvo(t)` e `currentEvo(s)` (V3 :5078).
  - `gmPayload.ts`: `buildGMPayload(s: Sheet, playerName: string, now: number)`.

- [ ] **Step 1: Testes com falha:** portar `tools/rank-up/rankup.test.js` para Vitest, sem mudar as asserções. `attrs.test.ts`: `computeAttrCost(7)===7`, `computeAttrCost(10)===13`, `getAttrPoints` de nível 3 com corpo 2 dá 2, `attrBonus` de corpo 8 com o 8º pick preenchido dá 5, `caTotal` de Brutamontes sem nada dá 8. `gmPayload.test.ts`: para cada fixture, `buildGMPayload(loadSheet(raw), 'Teste', 0)` sem `_lastSync` é igual a `v3.payload`, exceto em `zeros`, onde `ca` é `0` (V3 manda 10; diferença aceita nº 1).
- [ ] **Step 2:** Rodar e confirmar que falha. Implementar. Rodar e confirmar que passa.
- [ ] **Step 3:** Registrar a diferença da CA em `2026-12-21-ficha-react-diferencas.md`. Apagar `tools/rank-up/`. Confirmar que `node --test "tools/**/*.test.js"` continua passando.
- [ ] **Step 4:** Commit `feat(app): lógica pura tipada; rank-up sem cópia espelhada`.

### Task 4: Regras (embutidas + Firebase + cache)

**Files:**
- Create: `app/src/rules/{embedded.ts,merge.ts,merge.test.ts,RulesContext.tsx}`

**Interfaces:**
- Produces: `type Rules = { CLASS_DATA, SUBATTR_SKILLS, SUBATTR_SKILLS_ALMA, SYSTEMS, ACTIONS, SAN_TIERS, ARSENAL, NATURE_DATA, STATUS_NEG, STATUS_POS, STATUS_DESC, STATUS_DURATIONS, PERICIAS_DATA_1, PERICIAS_DATA_2, ... }`; `EMBEDDED_RULES: Rules`; `mergeRules(base: Rules, data: unknown): Rules` (puro, sem mutar `base`); `loadRules(): Promise<Rules>` (fetch com 4 s, depois `arc_rules_cache`, depois embutido); `useRules(): Rules`.

- [ ] **Step 1:** Mover as constantes da V3 (:3264-3668, mais `NATURE_DATA`, `DUR_*` e as tabelas de status) para `embedded.ts` como estão, tipadas.
- [ ] **Step 2: Testes com falha** em `merge.test.ts`: `mergeRules(E, {})` igual a `E`; `classes` vazio mantém `E.CLASS_DATA`; `subattrs` com só `forca` troca `SUBATTR_SKILLS` e mantém o de alma; `status.natures.Humano.hp` só troca `hp`; `systems.efeitosNegativos.items` vira `STATUS_NEG` e preenche `STATUS_DESC`; `items` define `ARSENAL`; `E` não é mutado (`Object.freeze` no teste). Usar `tools/rules-parser/fixtures.js` quando servir.
- [ ] **Step 3:** Implementar e rodar até passar. `RulesContext` carrega uma vez e só monta a ficha depois. Enquanto isso, mostra o fundo vazio, como a V3 durante `init()`.
- [ ] **Step 4:** Commit `feat(app): regras do Doc com cache e fallback embutido`.

### Task 5: Estado, salvamento local, exportar/importar e foto

**Files:**
- Create: `app/src/sheet/{store.tsx,persist.ts,store.test.tsx}`, `app/src/logic/{photo,download}.ts`
- Modify: `app/src/App.tsx` (cabeçalho: nome/meta, EXPORTAR, IMPORTAR, SALVAR)

**Interfaces:**
- Consumes: `loadSheet`, `Sheet`.
- Produces: `<SheetProvider>`; `useSheet(): { s: Sheet; update(fn: (draft: Sheet) => Sheet): void; replace(s: Sheet): void }`; `onPersist(cb: (ok: boolean, json: string) => void)` para a nuvem; `downloadChar(json, suffix?)`; `shrinkPhoto(dataUrl): Promise<string>`.

- [ ] **Step 1: Testes com falha:** `update` grava `arc_v1` uma vez por mudança real (o mesmo JSON não grava de novo, como `lastJson` em V3 :3806). Nada grava antes do provider montar. `localStorage.setItem` lançando exceção chama o callback com `ok=false`. Importar `legado.json` substitui o estado com o mesmo resultado de `loadSheet`. O cabeçalho mostra `NV.20 · Brutamontes · RANK S` (formato de `updateHeader`, V3 :4036).
- [ ] **Step 2:** Implementar e rodar até passar. SALVAR faz a gravação e a mudança `[ SALVO ✓ ]` por 2 s. Importar arquivo inválido abre o diálogo "Arquivo inválido" (Task 8 entrega o `Dialog`; até lá, use `alert` e um TODO apontando para a Task 8).
- [ ] **Step 3:** Commit `feat(app): estado único, salvamento local, exportar/importar`.

### Task 6: Nuvem (login Google + reconciliação) e e2e nos emuladores

**Files:**
- Create: `app/src/cloud/{decide.ts,decide.test.ts,firebase.ts,cloud.ts}`, `tools/cloud/e2e.mjs`
- Modify: `app/src/App.tsx` (ponto, rótulo e botão da nuvem)

**Interfaces:**
- Consumes: `onPersist`, `replace`, `downloadChar`, `arcDialog`.
- Produces: `cloudDecide(uid, meta, hasLocal, remoteRev): 'none'|'push'|'load'|'ask'|'askNew'`; `useCloud(): { state: 'off'|'connecting'|'on'|'err'; label: string; button: string; click(): void }`. Com `VITE_EMULATORS=1`, `firebase.ts` conecta nos emuladores (auth 9099, database 9000) e expõe `window.__arc = { ready, sheet(), signIn(sub) }`, só nesse modo.

- [ ] **Step 1:** Portar `tools/cloud/decide.test.js` para `decide.test.ts`, com as mesmas asserções, e implementar `decide.ts`. Rodar e confirmar que passa.
- [ ] **Step 2:** Portar `cloudInit/cloudOnUser/cloudChanged/cloudReconcile/cloudLoad/cloudPush/cloudSetMeta/visibilitychange` (V3 :5495-5680) para a API modular (`onAuthStateChanged`, `onValue`, `runTransaction`, `serverTimestamp`, `.info/connected`). Mantém os mesmos textos de status e diálogos. Diferença: `cloudLoad` troca o estado com `replace()` em vez de `location.reload()`, e isso entra no arquivo de diferenças.
- [ ] **Step 3:** Mover `.playwright-mcp/cloud-e2e.js` para `tools/cloud/e2e.mjs` como script Node independente (`chromium.launch()`), apontado para `http://127.0.0.1:5000/` servido pelo emulador de hosting com build `VITE_EMULATORS=1`. Trocar os globais `ready`, `S` e `firebase.auth()` por `window.__arc`. Acrescentar o cenário do Review Focus 5: editar, disparar `visibilitychange` com a página escondida e ver a nuvem com a edição.
- [ ] **Step 4:** Gerar o build de teste com `VITE_EMULATORS=1 npm --prefix app run build` (o emulador não roda o `predeploy`) e rodar `firebase emulators:exec --only auth,database,hosting "node tools/cloud/e2e.mjs"`. Esperado: todos os cenários `OK` e nenhum `FALHA`.
- [ ] **Step 5:** Commit `feat(app): ficha na nuvem com login Google e e2e nos emuladores`.

### Task 7: Campanha (rodapé de sincronização com o mestre)

**Files:**
- Create: `app/src/campaign/{campaign.ts,campaign.test.ts}`, `app/src/ui/CampaignBar.tsx`

**Interfaces:**
- Consumes: `buildGMPayload`, `firebase.ts`.
- Produces: `<CampaignBar/>` com o mesmo markup de `#syncBar` e do modal `#fbSetupModal` (V3 :3226-3262).

- [ ] **Step 1: Teste com falha:** com um `db.set` falso, conectar com sala `abc` e nome `Pedro` grava `arc_sync_room`=`ABC`, `arc_sync_name` e `arc_pid_ABC`, e faz um envio imediato para `arc_campaigns/ABC/players/{pid}`. Com timers falsos, envia de novo após 30 s. Desconectar para o envio e apaga `arc_sync_room`. SALVAR, quando conectado, também envia.
- [ ] **Step 2:** Implementar e rodar até passar. A reconexão automática ao abrir usa `arc_sync_room` + `arc_sync_name` (V3 :5850).
- [ ] **Step 3:** Commit `feat(app): sincronização da campanha com o painel do mestre`.

### Task 8: Componentes base e aba FICHA, parte 1 (resumo, atributos, perícias, combate)

**Files:**
- Create: `app/src/ui/{Panel.tsx,Dialog.tsx}`, `app/src/ui/tabs/FichaAtributos.tsx`, `FichaCombate.tsx`, `ficha1.test.tsx`
- Reference: V3 markup :2465-2700 (aprox.) e as funções `updateAttrPicks`, `setPick`, `changeMainAttr`, `changeAlma`, `changeLevel`, `buildPericiasTable`, `updatePericiaBonuses`, `updateBars`, `updateCA`, `updatePI`, `changePI`, `changeCombo`, `changeCobertura`, `changeFala`, `changeCoringa`, `updateNatureza`, `updateNaturezaPanel`, `updateSanTier`.

**Interfaces:**
- Produces: `<Panel title>` (colapsa no título com `▾`, classes `pt-collapsible`/`collapsed`/`panel-body`); `arcDialog({tag,title,sub,ok,cancel}): Promise<boolean|null>` (OK `true`, cancelar `false`, Esc ou clique fora `null`, igual a V3 :5208).

- [ ] **Step 1: Testes com falha:** aumentar Corpo com 1 ponto livre faz `corpo` ir de 0 para 1 e os pontos livres caírem 1; escolher `vigor` no pick 1 atualiza o bônus de Resistência; `hpCur` 0 aparece "0" no campo e na barra; digitar em `hpCur` mantém o foco; clicar no título de um painel o colapsa; nome com `<img onerror>` aparece como texto literal no cabeçalho; `arcDialog` resolve `null` com Esc.
- [ ] **Step 2:** Implementar e rodar até passar. Abrir `npm --prefix app run dev` e comparar visualmente com a V3, com `fixtures-local/arc_personagem_mt_foda.json` importada nas duas.
- [ ] **Step 3:** Commit `feat(app): aba Ficha — atributos, perícias e combate`.

### Task 9: Aba FICHA, parte 2 (status, DoTs, degradação, morte, ações)

**Files:**
- Create: `app/src/ui/tabs/FichaStatus.tsx`, `ficha2.test.tsx`
- Reference: V3 markup restante de `#tab-ficha` (até :2960) e `updateDotUI`, `renderDotStacks`, `toggleStack`, `toggleDot`, `addDotExtra`, `renderDotExtras`, `extraTypeChange`, `extraEffectChange`, `toggleExtraOn`, `removeExtra`, `renderDotDescs`, `updateDegradacao`, `toggleDeg`, `updateDeathSaves`, `changeDeath`, `selectActCol`, `renderActions`.

- [ ] **Step 1: Testes com falha:** ativar Sangramento e clicar no 3º stack grava `dotSang = {on:true, stacks:3, ...}`; adicionar um efeito extra e escolher um status negativo mostra a descrição de `STATUS_DESC`; `deathSuc` não passa de 3; clicar em degradação alterna `degradacao[i]`; a tabela de ações troca de coluna.
- [ ] **Step 2:** Implementar e rodar até passar. Comparar visualmente com a V3.
- [ ] **Step 3:** Commit `feat(app): aba Ficha — status, DoTs, degradação, morte e ações`.

### Task 10: Abas PERSONAGEM, NOTAS e REGRAS

**Files:**
- Create: `app/src/ui/tabs/{Personagem,Notas,Regras}.tsx`, `abas-simples.test.tsx`
- Reference: markup :2961-3049, :3142-3172, :3219-3225; `handlePhoto`, `addInventory`/`renderInventory`, `addRelation`/`renderRelations`, `setupNotesFormat`, `buildRegras`/`toggleReg`.

- [ ] **Step 1: Testes com falha:** um item de inventário com `Espada "Rubra"` mostra o texto inteiro; Enter numa linha `- algo` das notas insere `\n- `, e Enter numa linha `- ` vazia remove o marcador (V3 :5453); uma foto acima de 400k caracteres é reduzida antes de gravar; Regras lista as seções de `REGRAS_ORDER`, colapsáveis.
- [ ] **Step 2:** Implementar e rodar até passar. Comparar visualmente com a V3.
- [ ] **Step 3:** Commit `feat(app): abas Personagem, Notas e Regras`.

### Task 11: Abas CLASSES e ARSENAL

**Files:**
- Create: `app/src/ui/tabs/{Classes,Arsenal}.tsx`, `SkillCard.tsx`, `classes-arsenal.test.tsx`
- Reference: markup :3098-3141, :3173-3218; `updateClasses`, `renderClasseGeral`, `renderClasseEsp`, `renderSkillCard`, `toggleSkillAcquired`, `toggleCostField`, `buildMulticlasse`, `mcClassChange`, `mcSkillChange`, `updateAttrSkillDetail`, `renderWeapons`, `addWeapon`/`removeWeapon`, `renderImplants`/`addImplant`/`removeImplant`, `renderArtifacts`, `updateImplantDetail`, `buildArsenal`, `durInputs`/`updateDurPen`.

- [ ] **Step 1: Testes com falha:** a ficha `legado` mostra as 4 multiclasses; trocar a classe de uma multiclasse zera a skill escolhida; marcar uma skill adquirida grava `classSkillAcquired['Classe:Skill']`; arma com durabilidade 0/2 mostra o texto de quebrada (`DUR_BROKEN`); sem `ARSENAL`, o catálogo mostra "Catálogo ainda não publicado (Doc → Ponte ARC → Publicar)."
- [ ] **Step 2:** Implementar e rodar até passar. Comparar visualmente com a V3.
- [ ] **Step 3:** Commit `feat(app): abas Classes e Arsenal`.

### Task 12: Aba TÍTULOS, Rank Up e Evolução

**Files:**
- Create: `app/src/ui/tabs/Titulos.tsx`, `RankUp.tsx`, `rankUpFx.ts`, `titulos.test.tsx`
- Reference: markup :3050-3097; :4918-5360 (`updateTitlesUI`, `playRankUp`, `releaseRankTheme`, `applyEvoTheme`, `setTitleEvo`, `gmSetRank`, `renderRankUp`, `openRankUp`, `confirmRankUp`, `undoRankUp`, `toggleEvoTools` em Ctrl+Alt+E, `addTitle`, `titleSkillsHtml`, `renderArtifactTitles`, `addArtifactTitle`, `renderTitles`).

**Interfaces:**
- Consumes: `rankUpStatus`, `applyRankUp`, `titleEvo`, `currentEvo`, `arcDialog`.
- Produces: `playRankUp(from, to, onImpact, forceReduce?, opts?)` em `rankUpFx.ts`, imperativa como na V3 e chamada de um efeito. `document.documentElement.dataset.rank`/`evo` seguem `s.rank` e `currentEvo(s)`.

- [ ] **Step 1: Testes com falha:** a ficha `legado` (Rank S, `evo` 0) põe `data-rank="S"` e nenhum `data-evo`; com `prefers-reduced-motion`, confirmar um rank-up C→B pronto aplica `applyRankUp` e troca `data-rank` para B; Ctrl+Alt+E mostra o seletor de evolução; evoluir um título pede o nome da forma sem nome e grava `evoNames`; desfazer o rank-up volta ao estado anterior.
- [ ] **Step 2:** Implementar e rodar até passar. Comparar visualmente com a V3, incluindo a animação em C→B e em S com evolução.
- [ ] **Step 3:** Commit `feat(app): aba Títulos, Rank Up e Evolução`.

### Task 13: Verificação de paridade e troca

**Files:**
- Create: `tools/parity/compare.mjs`
- Modify: `docs/superpowers/specs/2026-12-21-ficha-react-diferencas.md`

- [ ] **Step 1:** `compare.mjs`: para cada fixture (sintéticas + `fixtures-local`), abre a V3 (`public/v3.html`) e o app (`public/index.html`) no emulador de hosting, aba por aba, e salva capturas lado a lado em `.playwright-mcp/parity/` (ignorado pelo git). Também compara `arc_v1` após abrir sem editar. Esperado: JSON igual, exceto pelas diferenças listadas.
- [ ] **Step 2:** Rodar `npm --prefix app test`, `node --test "tools/**/*.test.js"`, o e2e da Task 6 e `compare.mjs`. Revisar as capturas e corrigir divergências não listadas.
- [ ] **Step 3:** Revisão final da branch inteira (code review). Abrir o PR para `master` com a lista de diferenças no corpo.
- [ ] **Step 4:** **Só com a aprovação do Pedro:** `firebase deploy --only hosting --project intitulations`. Conferir no ar: `/` é o app, `/v3.html` responde 200, header `no-cache`, login Google abre e a ficha da nuvem aparece igual nas duas versões.
- [ ] **Step 5:** Commit final e atualização da memória `arc-hospedagem-etapas` (etapa 2 publicada, V3 reserva até a data combinada).
