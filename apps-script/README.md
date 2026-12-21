# Ponte ARC — instalação e uso

Liga o Doc **"Sistema Intitulados"** ao **ARC** (ficha do player). Você edita as **Classes** e as
**Habilidades de subatributo** (Corpo/Mente/Alma) no Doc e publica; o `ARC_System_V2.html` passa a
ler dessas regras (via Firebase), com fallback offline para os dados embutidos.

## 1. Instalar o script no Doc (uma vez)

1. Abra o Doc **"Sistema Intitulados"**.
2. Menu **Extensões → Apps Script**.
3. Apague o conteúdo de `Code.gs`, **cole todo o `Ponte.gs`** e salve (💾).
4. Volte ao Doc e **recarregue a página**. Vai surgir o menu **Ponte ARC** no topo.
5. Na 1ª vez que clicar em **Publicar**, o Google pede autorização (acesso ao Documento +
   requisição externa para o Firebase). Em conta pessoal pode aparecer
   *"O Google não verificou este app"* → **Avançado → Acessar (não seguro)**. É normal para
   um script pessoal seu.

## 2. Chave de escrita e regras do Firebase (uma vez) — OBRIGATÓRIO

As regras do banco ficam em [`database.rules.json`](../database.rules.json). Todos podem ler
`arc_rules`, mas só a Ponte escreve, usando uma chave secreta. Faça nesta ordem:

1. No [console do Firebase](https://console.firebase.google.com/) → projeto **intitulations** →
   **Configurações do projeto → Contas de serviço → Chaves secretas do banco de dados**, copie a chave.
2. No Apps Script do Doc: **Configurações do projeto → Propriedades do script → Adicionar** a
   propriedade `FB_SECRET` com essa chave. Nunca coloque a chave no código nem no GitHub.
3. Cole o `Ponte.gs` atualizado no editor e salve.
4. Publique as regras: `firebase deploy --only database`.

Se **Publicar no Firebase** der erro 401, a propriedade `FB_SECRET` está faltando ou errada.

> `arc_campaigns` (o resumo que o painel do mestre lê) não exige login: quem souber o código da
> campanha lê e altera os resumos dela, mas não lista nem apaga campanhas. As
> fichas completas ficam em `arc_sheets/{uid}`, que só o dono acessa.

## 3. Antes da 1ª publicação: padronizar algumas linhas

Veja **`CORRECOES-DOC.md`** — há 7 linhas de classes (Batedor Cinético/Predador) e 1 de
subatributo (Grande Artífice) fora do padrão. Depois, **Pré-visualizar** deve mostrar
**14 classes**, **8 subatributos** e **0 avisos**.

## 4. Uso diário

1. Edite as Classes no Doc (mantendo o padrão `Nome (ação) [custo]: descrição`).
2. Menu **Ponte ARC → Pré-visualizar** — confere a contagem (14) e os avisos.
3. Menu **Ponte ARC → Publicar no Firebase** — confirma e envia.
4. Os ARCs pegam as novas regras na **próxima vez que abrirem**.

> Lembrete: as funções de parsing no `Ponte.gs` são cópia de `tools/rules-parser/parser.js`
> (a versão testada). Se ajustar o parser, atualize os dois.
