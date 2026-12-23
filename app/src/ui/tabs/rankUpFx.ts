// Animação de Rank Up e de Evolução (V3 playRankUp :4940). Imperativa como na V3: monta uma camada
// em tela cheia no <body>, estilizada por `.ru*` em arc.css, e a remove sozinha. O HTML vem só de textos
// fixos; o nome do Título (texto da ficha) entra por textContent, nunca como HTML.
import type { Rank } from '../../sheet/types'

const RU_RGB: Record<Rank, string> = { C: '80,136,241', B: '227,59,245', A: '246,81,81', S: '201,123,16', Z: '9,164,58' }
const RU_TIER: Partial<Record<Rank, number>> = { B: 1, A: 2, S: 3 }
const RU_SUB: Partial<Record<Rank, string>> = {
  B: '3 TÍTULOS · 2 SKILLS POR TÍTULO',
  A: '2 TÍTULOS · 3 SKILLS POR TÍTULO',
  S: 'RANK MÁXIMO · 1 TÍTULO · 5 SKILLS',
  Z: 'O TÍTULO FOI RENEGADO',
}

export interface RankUpFxOptions {
  evo?: number // 1 (Evolução) ou 2 (Super Evolução) de um Título de Rank S
  title?: string // nome do Título
}

let active: (() => void) | null = null

// Encerra já a animação que estiver na tela (o impacto, se ainda não veio, acontece agora).
export function stopRankUp(): void {
  active?.()
  document.querySelectorAll('.ru').forEach((e) => e.remove())
}

// onImpact(to) é chamado no instante do impacto: é ali que o tema do ARC troca de cor.
// Devolve a função que encerra a animação na hora (para o componente que a tocou ser desmontado).
export function playRankUp(
  from: Rank | null,
  to: Rank,
  onImpact?: (to: Rank) => void,
  forceReduce?: boolean,
  opts: RankUpFxOptions = {},
): () => void {
  stopRankUp()
  const z = to === 'Z'
  const evo = opts.evo || 0
  const tier = z ? 0 : evo ? 3 + evo : RU_TIER[to] || 1
  const reduce = !!forceReduce || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const hit = reduce ? 0 : z ? 1300 : [0, 1300, 1400, 1600, 1750, 1900][tier]
  const total = reduce ? 1800 : z ? 4800 : [0, 3300, 3900, 4900, 5400, 6000][tier]
  const rnd = (a: number, b: number) => a + Math.random() * (b - a)
  const old = from ? `<div class="ru-old">${from}</div>` : ''
  const plus = evo === 2 ? '<span class="ru-plus l">+</span>' : ''
  const plusR = evo ? '<span class="ru-plus r">+</span>' : ''
  let letter = `<div class="ru-lw">${old}<div class="ru-letter">${plus}${to}${plusR}</div></div>`

  const el = document.createElement('div')
  el.className = 'ru'
  el.dataset.tier = String(tier)
  if (z) el.dataset.z = ''
  if (reduce) el.dataset.reduce = ''
  el.style.setProperty('--c-rgb', RU_RGB[to])
  el.style.setProperty('--o-rgb', RU_RGB[from ?? to])
  el.style.setProperty('--hit', hit + 'ms')

  let fx = ''
  if (z) {
    const glyphs = 'ΖΩ†‡ØÆ01アカサタナᚱᚦᛟ#%$'
    for (let i = 0; i < 26; i++) {
      const col = Array.from({ length: Math.round(rnd(10, 22)) }, () => glyphs[Math.floor(Math.random() * glyphs.length)]).join('\n')
      fx += `<div class="ru-rain" style="left:${rnd(0, 98)}%;font-size:${Math.round(rnd(13, 24))}px;--o:${rnd(0.2, 0.55).toFixed(2)};--dur:${Math.round(rnd(1800, 3400))}ms;--d:${Math.round(rnd(-1500, hit + 1000))}ms">${col}</div>`
    }
    fx += '<div class="ru-band"></div><div class="ru-scan"></div>'
    for (let i = 0; i < 30; i++)
      fx += `<div class="ru-slice" style="top:${rnd(3, 97)}%;height:${rnd(2, 22)}px;--d:${Math.round(rnd(0, hit + 1200))}ms"></div>`
    fx += `<div class="ru-ring"></div><div class="ru-ring"></div><div class="ru-ring" style="animation-delay:calc(var(--hit) + 320ms)"></div>`
    // rachaduras: passeio aleatório do centro para fora (viewBox centrado na tela)
    let cracks = ''
    for (let i = 0; i < 9; i++) {
      let a = (i / 9) * Math.PI * 2 + rnd(-0.3, 0.3)
      let r = rnd(150, 190)
      const pts: string[] = []
      while (r < 900) {
        pts.push(`${(Math.cos(a) * r).toFixed(0)},${(Math.sin(a) * r).toFixed(0)}`)
        r += rnd(50, 110)
        a += rnd(-0.28, 0.28)
      }
      cracks += `<polyline points="${pts.join(' ')}" style="animation-delay:calc(var(--hit) + ${Math.round(rnd(0, 120))}ms)"/>`
    }
    fx += `<svg class="ru-cracks" viewBox="-500 -500 1000 1000" preserveAspectRatio="xMidYMid slice">${cracks}</svg>`
    letter = `<div class="ru-lw">${old}<div class="ru-ghost r">Z</div><div class="ru-ghost c">Z</div><div class="ru-letter">Z</div></div>`
  } else {
    fx += '<div class="ru-band"></div>'
    if (tier >= 5) fx += '<div class="ru-pillar"></div>'
    if (tier >= 4) fx += '<div class="ru-rays rev"></div><div class="ru-ring" style="animation-delay:calc(var(--hit) + 300ms)"></div>'
    if (tier >= 3) {
      fx += '<div class="ru-rays"></div>'
      for (let i = 0; i < [0, 0, 0, 28, 44, 60][tier]; i++) {
        const a = rnd(0, Math.PI * 2)
        const d = rnd(180, 460)
        fx += `<div class="ru-spark" style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--s:${rnd(3, 7)}px;--col:${i % 3 ? 'rgb(var(--c-rgb))' : '#fff'}"></div>`
      }
    }
    if (tier >= 2) {
      fx += '<div class="ru-ring"></div><div class="ru-ring"></div><div class="ru-chev l"></div><div class="ru-chev r"></div>'
      for (let i = 0; i < (tier >= 5 ? 24 : 14); i++)
        fx += `<div class="ru-streak" style="left:${rnd(2, 98)}%;height:${rnd(80, 220)}px;--dur:${Math.round(rnd(700, 1200))}ms;--d:${Math.round(hit + rnd(0, 450))}ms"></div>`
    }
  }

  const sub = evo
    ? `<b data-ru-title></b><br>${evo === 2 ? 'O TÍTULO ATINGIU SUA FORMA FINAL' : 'O TÍTULO EVOLUIU'}`
    : (z ? `${from ? `${from} ▸ ` : ''}<b>AMALDIÇOADO</b>` : `${from} ▸ <b>${to}</b>`) + '<br>' + (RU_SUB[to] || '')
  el.innerHTML = `<div class="ru-bg"></div>
        <div class="ru-shake">${fx}
          <div class="ru-stage">
            <div class="ru-kicker">${z ? 'TÍTULO ABDICADO' : evo === 2 ? '✦✦ SUPER EVOLUÇÃO ✦✦' : evo ? '✦ EVOLUÇÃO ✦' : 'RANK UP'}</div>
            ${letter}
            <div class="ru-sub">${sub}</div>
          </div>
        </div>
        ${z ? '' : '<div class="ru-wipe"></div>'}<div class="ru-flash"></div>`
  const titleEl = el.querySelector('[data-ru-title]')
  if (titleEl) titleEl.textContent = opts.title ?? ''
  document.body.appendChild(el)

  let impacted = false
  const impact = () => {
    if (!impacted) {
      impacted = true
      onImpact?.(to)
    }
  }
  let tFade: ReturnType<typeof setTimeout> | undefined
  const tHit = setTimeout(impact, hit)
  const tEnd = setTimeout(() => close(), total)
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close()
  }
  // some com um desvanecer de 400 ms; `now` remove na hora
  const close = (now = false) => {
    if (!now && el.classList.contains('ru-out')) return
    impact()
    clearTimeout(tHit)
    clearTimeout(tEnd)
    removeEventListener('keydown', onKey)
    if (active === stop) active = null
    if (now) {
      clearTimeout(tFade)
      el.remove()
      return
    }
    el.classList.add('ru-out')
    tFade = setTimeout(() => el.remove(), 400)
  }
  const stop = () => close(true)
  el.addEventListener('click', () => close())
  addEventListener('keydown', onKey)
  active = stop
  return stop
}
