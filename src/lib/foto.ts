// Fotos que a pessoa escolhe (do aparelho ou da câmera) viram data URL JPEG pequena, pra caber no estado,
// no aparelho e na tabela perfis do Supabase:
// - foto do perfil: recorte quadrado no centro (um pouco acima, onde fica o rosto), 256 × 256;
// - capa da vitrine: até 1080 px de largura, qualidade ajustada até ~80 KB.
// Use com <input type="file" accept="image/*"> (e capture="user" ou "environment" pra abrir a câmera).

function carregar(arquivo: File | Blob): Promise<HTMLImageElement> {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      ok(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      erro(new Error('imagem'))
    }
    img.src = url
  })
}

/** Tamanho aproximado (bytes) de uma data URL base64. */
export const bytesDe = (dataUrl: string) => Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4)

/** Foto do perfil: recorte quadrado e 256 px (JPEG em data URL). */
export async function fotoDePerfil(arquivo: File | Blob, lado = 256): Promise<string> {
  const img = await carregar(arquivo)
  const q = Math.min(img.naturalWidth, img.naturalHeight)
  if (!q) throw new Error('imagem')
  const sx = (img.naturalWidth - q) / 2
  // em foto em pé, o rosto costuma ficar no terço de cima
  const sy = img.naturalHeight > img.naturalWidth ? Math.max(0, (img.naturalHeight - q) * 0.3) : (img.naturalHeight - q) / 2
  const c = document.createElement('canvas')
  c.width = lado
  c.height = lado
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, q, q, 0, 0, lado, lado)
  return c.toDataURL('image/jpeg', 0.85)
}

/** Capa: até `largura` px de largura, baixando a qualidade (e, se precisar, o tamanho) até ~`alvoKB`. */
export async function fotoDeCapa(arquivo: File | Blob, largura = 1080, alvoKB = 80): Promise<string> {
  const img = await carregar(arquivo)
  if (!img.naturalWidth) throw new Error('imagem')
  let w = Math.min(largura, img.naturalWidth)
  let melhor = ''
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    const h = Math.round((img.naturalHeight * w) / img.naturalWidth)
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')
    if (!ctx) throw new Error('canvas')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, w, h)
    for (const q of [0.8, 0.7, 0.6, 0.5, 0.42]) {
      melhor = c.toDataURL('image/jpeg', q)
      if (bytesDe(melhor) <= alvoKB * 1024) return melhor
    }
    w = Math.round(w * 0.8)
  }
  return melhor
}
