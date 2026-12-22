// V3 :5415. Foto original de celular estoura o limite do localStorage (~5 MB) e trava todo salvamento.
export const PHOTO_LIMIT = 400000

export function shrinkPhoto(src: string): Promise<string> {
  if (!src || src.length < PHOTO_LIMIT) return Promise.resolve(src)
  return new Promise((res) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, 600 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      const out = c.toDataURL('image/webp', 0.85)
      res(out.length < src.length ? out : src)
    }
    img.onerror = () => res(src)
    img.src = src
  })
}
