'use client'
// Cartões pequenos dos prêmios Premium (CPremium e CPremiumConfirmar): arte inteira, selo do nível e o cadeado pequeno.
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import type { DB, Reward } from '@/lib/types'
import { R } from '@/lib/routes'
import { SvgBone, SvgCadeado, SvgEstrela, SvgPulseiraDourada } from './arte'
import { figurinhaDoPremio, ref } from '../_lib/premio'

const fundoOuro: CSSProperties = { position: 'absolute', inset: 0, display: 'flex', background: 'radial-gradient(80% 85% at 50% 55%, var(--c-card2) 0%, var(--c-frame) 100%)' }

/** A arte de 54 px de um grupo de prêmios Premium. */
export function ArteTile({ db, grupo, h = 54 }: { db: DB; grupo: Reward[]; h?: number }) {
  const r = grupo[0]
  const eu = db.people.find((p) => p.id === db.meId)
  if (r.tipo === 'fisico')
    return (
      <span className="c-scope t-brasa a-laranja c-ctr" style={fundoOuro}>
        {r.refs.includes('fisico:bone') ? <SvgBone w={Math.round(h * 1.3)} h={Math.round(h * 0.85)} mt={Math.round(h * 0.26)} /> : <SvgPulseiraDourada w={Math.round(h * 1.3)} h={Math.round(h * 0.85)} mt={Math.round(h * 0.26)} />}
      </span>
    )
  if (r.tipo === 'servico')
    return (
      <>
        <img src="/fotos/academia.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '38% 45%', display: 'block' }} />
        <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,13,18,.45) 0%, rgba(5,13,18,0) 50%)' }} />
      </>
    )
  if (r.tipo === 'tema') {
    const t = ref(r, 'theme') ?? 'brasa'
    if (t === 'dourada')
      return (
        <span className="c-scope t-petroleo a-laranja" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span className="c-scope t-brasa a-laranja c-row" style={{ background: 'none', gap: 5, color: 'var(--c-grp)', marginLeft: 14 }}>
            <span className="c-d" style={{ fontSize: 24, color: 'var(--c-grp)' }}>
              Aa
            </span>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
            </svg>
          </span>
          <i style={{ position: 'absolute', right: 18, top: 10, width: 3, height: 3, borderRadius: '50%', background: 'var(--c-text)', opacity: 0.7 }} />
          <i style={{ position: 'absolute', right: 30, bottom: 10, width: 2, height: 2, borderRadius: '50%', background: 'var(--c-text)', opacity: 0.6 }} />
          <i style={{ position: 'absolute', left: 36, bottom: 8, width: 2, height: 2, borderRadius: '50%', background: 'var(--c-text)', opacity: 0.5 }} />
        </span>
      )
    return (
      <span className={`c-tprev c-scope t-${t} a-${t === 'brasa' ? 'rosa' : 'laranja'}`} style={{ position: 'absolute', inset: 0, width: 'auto', height: 'auto', border: 0, borderRadius: 0, padding: 8, justifyContent: 'flex-end' }}>
        <span className="c-row" style={{ gap: 6 }}>
          <span className="c-d" style={{ fontSize: 22 }}>
            Aa
          </span>
          <i className="c-tbtn" style={{ width: 24 }} />
        </span>
      </span>
    )
  }
  if (r.tipo === 'figurinha-ouro') {
    const nums = grupo.map((x) => figurinhaDoPremio(db, x)?.numero ?? 0)
    const mostra = nums.length > 2 ? [nums[0], nums[1], nums[nums.length - 1]] : nums
    const pos = [
      { left: 'calc(50% - 46px)', top: 25, s: 28, rot: -12 },
      { left: 'calc(50% - 24px)', top: 22, s: 30, rot: 4 },
      { left: 'calc(50% - 2px)', top: 25, s: 28, rot: 14 },
    ]
    return (
      <span className="c-scope t-brasa a-laranja" style={{ ...fundoOuro, display: 'block' }}>
        {mostra.map((n, i) => (
          <span key={i} className="c-fig g" style={{ position: 'absolute', left: pos[i].left, top: pos[i].top * (h / 54), width: pos[i].s, height: pos[i].s, borderWidth: 2, borderRadius: 9, padding: 0, transform: `rotate(${pos[i].rot}deg)` }}>
            <span className="c-num" style={{ fontSize: 13 }}>
              {n}
            </span>
          </span>
        ))}
      </span>
    )
  }
  if (r.tipo === 'moldura') {
    const fundador = r.refs.some((v) => v.includes('fundador'))
    if (fundador)
      return (
        <span className="c-scope t-brasa a-laranja c-ctr" style={{ ...fundoOuro, flexDirection: 'column' }}>
          <img className="c-av" src={eu?.foto ?? '/fotos/av4.jpg'} alt="" style={{ width: 34, height: 34, marginLeft: 12, border: '3px solid var(--c-grp)', boxShadow: '0 0 0 2px var(--c-frame), 0 0 0 3.5px var(--c-grp3)' }} />
          <span style={{ height: 12, padding: '0 6px', margin: '-7px 0 0 12px', position: 'relative', borderRadius: 3, background: 'var(--c-grp)', display: 'flex', alignItems: 'center' }}>
            <i style={{ display: 'block', width: 26, height: 3, borderRadius: 2, background: 'var(--c-grp-ink)', opacity: 0.7 }} />
          </span>
        </span>
      )
    return (
      <span className="c-scope t-brasa a-laranja c-ctr" style={fundoOuro}>
        <img className="c-av" src={eu?.foto ?? '/fotos/av4.jpg'} alt="" style={{ width: 38, height: 38, marginTop: 10, border: '3px solid var(--c-grp)', boxShadow: '0 0 0 2px var(--c-frame), 0 0 0 4px var(--c-fire), 0 0 14px var(--c-grp)' }} />
      </span>
    )
  }
  if (r.tipo === 'fechamento' || r.tipo === 'cartao')
    return (
      <span className="c-scope t-brasa a-laranja c-ctr" style={fundoOuro}>
        <span style={{ position: 'relative', width: 28, height: 46, marginLeft: 12, borderRadius: 6, overflow: 'hidden', boxShadow: '0 0 0 2px var(--c-grp), 0 6px 14px rgba(0,0,0,.4)', transform: 'rotate(-6deg)' }}>
          <img src={r.tipo === 'fechamento' ? '/fotos/grupo.jpg' : '/fotos/hero.jpg'} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 40%', display: 'block' }} />
          <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 13, background: 'var(--c-grp)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--c-grp-ink)' }}>
            <SvgEstrela size={9} />
          </span>
        </span>
      </span>
    )
  return (
    <span className="c-scope t-brasa a-laranja c-ctr" style={{ ...fundoOuro, color: 'var(--c-grp)', alignItems: 'center', justifyContent: 'center' }}>
      <SvgEstrela size={22} />
    </span>
  )
}

/** O cartão com a arte, o selo de cima (nível) e o cadeado pequeno; com href vira link. */
export function TilePremium({ db, grupo, selo, nome, aria, href, aberto, extra }: { db: DB; grupo: Reward[]; selo: ReactNode; nome: ReactNode; aria: string; href?: string; aberto?: boolean; extra?: ReactNode }) {
  const corpo = (
    <>
      <span aria-hidden="true" style={{ position: 'relative', display: 'block', height: 54, borderRadius: 'var(--c-r2)', overflow: 'hidden', border: 'var(--c-bw) solid var(--c-line)' }}>
        <ArteTile db={db} grupo={grupo} />
        {selo}
        <span className="c-ctr" style={{ position: 'absolute', right: 5, bottom: 5, width: 20, height: 20, borderRadius: '50%', background: aberto ? 'var(--c-sel)' : 'var(--c-inv)', color: aberto ? 'var(--c-sel-ink)' : 'var(--c-inv-text)', display: 'flex' }}>
          <SvgCadeado size={10} aberto={aberto} />
        </span>
      </span>
      <span className="c-xs c-b" style={{ lineHeight: 1.25 }}>
        {nome}
      </span>
      {extra}
    </>
  )
  if (href)
    return (
      <li style={{ display: 'flex' }}>
        <Link href={href} className="c-col" aria-label={aria} style={{ flex: 1, gap: 5, minHeight: 44, textDecoration: 'none', color: 'inherit' }}>
          {corpo}
        </Link>
      </li>
    )
  return (
    <li className="c-col" style={{ gap: 5 }} aria-label={aria}>
      {corpo}
    </li>
  )
}

/** Junta os prêmios Premium em cartões: físicos, serviço, tema, figurinhas Ouro e molduras; o resto vira "E mais N". */
export function agruparPremium(lista: Reward[], max = 6) {
  const fisicos = lista.filter((r) => r.tipo === 'fisico')
  const servicos = lista.filter((r) => r.tipo === 'servico')
  const temas = lista.filter((r) => r.tipo === 'tema')
  const ouro = lista.filter((r) => r.tipo === 'figurinha-ouro')
  const molduras = lista.filter((r) => r.tipo === 'moldura')
  const grupos: Reward[][] = [...fisicos.map((r) => [r]), ...servicos.map((r) => [r]), ...temas.map((r) => [r]), ...(ouro.length ? [ouro] : []), ...(molduras.length ? [molduras] : [])]
  const mostra = grupos.slice(0, max)
  const usados = new Set(mostra.flat().map((r) => r.id))
  const resto = lista.filter((r) => !usados.has(r.id))
  return { grupos: mostra, resto }
}

/** "ícone e paleta dourados, título Largada de Ouro, adesivos animados e cartão do treino dourado" */
export function fraseResto(db: DB, resto: Reward[]) {
  const partes: string[] = []
  const ordem = ['icone', 'paleta', 'titulo', 'adesivos', 'cartao']
  const pos = (t: string) => (ordem.indexOf(t) < 0 ? 99 : ordem.indexOf(t))
  for (const r of [...resto].sort((a, b) => pos(a.tipo) - pos(b.tipo) || a.nivel - b.nivel)) {
    if (r.tipo === 'icone') partes.push('ícone e paleta dourados')
    else if (r.tipo === 'titulo') partes.push(`título ${db.titles.find((t) => t.id === ref(r, 'title'))?.nome ?? ''}`)
    else if (r.tipo === 'adesivos') partes.push('adesivos animados')
    else if (r.tipo === 'cartao') partes.push('cartão do treino dourado')
    else if (r.tipo === 'figurinha-ouro') partes.push(`figurinha Ouro ${figurinhaDoPremio(db, r)?.nome ?? ''}`)
    else if (r.tipo === 'moldura') partes.push(`moldura ${db.frames.find((f) => f.id === ref(r, 'frame'))?.nome ?? ''}`)
    else if (r.tipo === 'tema') partes.push(`tema ${db.themes.find((t) => t.id === ref(r, 'theme'))?.nome ?? ''}`)
    else partes.push(r.rotulo.toLowerCase())
  }
  return partes.length <= 1 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`
}

/** Nome curto do cartão e o selo ("Nível 15", "Álbum 8/10", "Nível 1 e 5"). */
export function rotuloTile(db: DB, grupo: Reward[]) {
  const r = grupo[0]
  const niveis = grupo.map((x) => x.nivel)
  const nivelTxt = niveis.length === 1 ? `Nível ${niveis[0]}` : niveis.length === 2 ? `Nível ${niveis[0]} e ${niveis[1]}` : `Níveis ${niveis[0]} a ${niveis[niveis.length - 1]}`
  if (r.tipo === 'fisico') return { selo: nivelTxt, nome: r.refs.includes('fisico:bone') ? 'Boné TB3' : 'Pulseira dourada' }
  if (r.tipo === 'servico') return { selo: nivelTxt, nome: 'Academia 1 mês' }
  if (r.tipo === 'tema') return { selo: nivelTxt, nome: `Tema ${db.themes.find((t) => t.id === ref(r, 'theme'))?.nome ?? ''}` }
  if (r.tipo === 'figurinha-ouro') {
    const max = Math.max(...grupo.map((x) => figurinhaDoPremio(db, x)?.numero ?? 0))
    return { selo: `Álbum ${max}/10`, nome: 'Figurinhas Ouro' }
  }
  if (r.tipo === 'moldura') return { selo: nivelTxt, nome: grupo.length > 1 ? `${grupo.length} molduras` : 'Moldura dourada' }
  return { selo: nivelTxt, nome: r.rotulo }
}

export const linkDoTile = (grupo: Reward[]) => (grupo[0].tipo === 'tema' ? R.temas : undefined)
