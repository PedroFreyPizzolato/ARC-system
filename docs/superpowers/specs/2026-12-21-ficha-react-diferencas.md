# Ficha em React: diferenças em relação à V3

Cada item diz o que a V3 faz, o que o app novo faz e por quê. Quem aceita uma diferença nova a acrescenta aqui, com o número seguinte.

1. **CA 0 no resumo do Mestre.** A V3 manda `ca: parseFloat(caTotal) || 10`, então uma CA total de 0 chega ao Mestre como 10. O app novo manda 0. Um zero é um valor válido (a ficha `zeros` tem armadura que zera a CA) e não pode virar outro número no caminho. Aparece em `buildGMPayload` (Task 3).
2. **Valores fora das listas ficam.** Ao abrir, a V3 passa a ficha pelos campos da tela. Um `<select>` sem a opção devolve vazio, ou a primeira opção quando não há opção vazia. Assim, em silêncio, `natureza`, `classe`, `qual` e `membro` de implantes, `cat` de artefatos, `type` e `action` do inventário, `rel` das relações e `effect` e `type` dos efeitos extras de um valor que a lista não tem viravam vazio ou a primeira opção, e o próximo salvamento gravava isso por cima. As classes e skills da multiclasse (`cls`, `sk`) também eram conferidas contra as regras. O app novo guarda o valor que veio na ficha: uma ficha de versão antiga, ou regras que mudaram, não perde dados ao abrir. Continua valendo a regra da V3 de que campo vazio (`''`, `null`, ausente) mostra a primeira opção quando a lista não tem opção vazia (`type` do inventário vira `Arma`, `action` vira `Passiva`, `rel` vira `Aliado`, `type` do efeito extra vira `neg`), e de que a skill da multiclasse só vale com uma classe escolhida (senão `-1`).
3. **Rank inválido vira `C`.** A V3 deixa `rank` vazio quando o valor não é um Rank (e o resto da tela trata vazio como `C`). O app novo grava `C` já ao abrir, como o `importChar` da V3 faz.
4. **Ações e falas em 0 ficam 0.** Os campos Padrão, Bônus, Movimento e Reação das ações e a fala máxima têm `min="0"` na tela, mas a V3 trocava 0 por 1 ao ler os campos de volta (`+gv(id) || 1`). O app novo mantém o 0; só campo vazio ou inválido vira 1. Os demais campos numéricos com `|| padrão` (`hpMax` 0 vira 10, `staMax` 0 vira 5, `sanMax` 0 vira 100, `movimento` 0 vira 8, `critMargin` 0 vira 20) continuam como na V3, porque 0 não faz sentido neles. Se algum for um valor válido, é só tirar o `|| padrão` correspondente.
5. **Ficha com tipo errado abre.** A V3 trava na abertura se `name` não for texto ou se uma lista (`weapons`, `inventory`, ...) vier `null`. O app novo converte `name` e os demais campos de texto para texto, e troca lista ou objeto de tipo errado pelo padrão da chave.
6. **DoT incompleto ganha os campos que faltam.** Para um `dotSang`, `dotQueim` ou `dotEnv` salvo sem alguma chave, a V3 só completa `dmg` e `dur` (ou `dmg` e `efeito`). O app novo completa também `on` e `stacks` com os padrões, para o tipo da ficha ser sempre completo. O resultado é o mesmo para quem lê `stacks || 0`.
7. **Linha em branco no começo da descrição.** Na V3, as descrições do inventário, dos implantes e dos artefatos são desenhadas por `innerHTML` dentro de um `<textarea>`, e o navegador descarta a primeira quebra de linha desse texto. Uma descrição que começa em branco perde essa linha a cada abertura. O app novo mantém o texto como foi digitado.

## V3 reproduzida de propósito

Estas normalizações da V3 foram mantidas, porque dão o mesmo resultado que a tela dava e não perdem informação que a pessoa teria digitado.

- Campos de texto de uma linha (`name`, `fullName`, `gender`, `hair`, `eyes`, `skin`, `marks`, DoT, linhas das listas) perdem quebras de linha; `<textarea>` troca `\r\n` por `\n`.
- Idade, altura, peso, durabilidades e quantidade são `<input type=number>`: texto que não é número vira vazio.
- `dotExtras[].on` volta sempre falso (a tela da V3 não tem controle para ele).
- As listas de escolhas de atributo (`corpoPicks`, `mentePicks`, `almaPicks`) são completadas com `null` ou cortadas para ter o tamanho do atributo.
- Os Títulos de Rank S ganham as skills que faltam para a forma atual (5, 4 e 2) e os Títulos de Artefato as do Rank (1, 2, 3, 5, 5).
- As perícias ganham uma entrada (falso, 0) para cada uma das 24, e as de nome desconhecido ficam.
- Só os dois primeiros espaços da multiclasse são reescritos; do terceiro em diante a V3 não toca e o app novo também não.
