'use client'
// Cabeçalho do Início: foto (→ Perfil), data e saudação, paleta (→ Personalizar) com o balão de
// primeira vez (fecha e não volta) e o sino com o número de avisos não lidos.
import Link from 'next/link'
import { Icon } from '@/components'
import { useDB, useMe } from '@/lib/store'
import { now, fmtDiaLongo } from '@/lib/clock'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { deArt } from '@/lib/pessoa'

export function InicioHeader({ preview }: { preview?: boolean }) {
  const { db, update } = useDB()
  const me = useMe()
  const nome = me?.apelido || me?.nome?.split(' ')[0] || 'você'
  const naoLidos = S.avisosNaoLidos(db)
  const mostraNumero = db.settings.notificacoes?.numeroNoIcone !== false
  const balao = !preview && !db.settings.dicaPersonalizarVista
  // com texto grande o cabeçalho fica alto: os botões descem pra linha do "Fala" e o balão não cobre o nome
  const baixo = db.settings.texto !== 'normal' ? ({ alignSelf: 'flex-end' } as const) : undefined
  const fecharBalao = () =>
    update((d) => {
      d.settings.dicaPersonalizarVista = true
    })
  return (
    <div className="c-row" style={{ gap: 12 }}>
      <Link href={R.perfil} aria-label="Seu perfil" style={{ flex: 'none', display: 'flex', borderRadius: '50%' }}>
        <img className="c-av me" src={me?.foto || '/fotos/av1.jpg'} alt={`Foto ${deArt(me)} ${nome}`} style={{ width: 52, height: 52 }} />
      </Link>
      <div className="c-col c-f1">
        <span className="c-mute c-xs">{fmtDiaLongo(now(db))}</span>
        <h1 className="c-d c-h1">Fala, {nome}!</h1>
      </div>
      <div style={{ position: 'relative', flex: 'none', ...baixo }}>
        <Link
          className="c-icobtn sm"
          href={R.personalizar}
          aria-label="Personalizar o app: tema, cores e o que aparece no Início"
          style={{ background: 'transparent' }}
          onClick={() => {
            if (balao) fecharBalao()
          }}
        >
          <Icon name="paleta" size={22} />
        </Link>
        {balao && (
          <div className="c-tip" role="note" style={{ top: 'calc(100% + 8px)', right: -60, ['--tip-x' as string]: '75px', width: 176 }}>
            <span>
              <b>Novo:</b> deixa o app do seu jeito
            </span>
            <button type="button" aria-label="Fechar aviso" onClick={fecharBalao}>
              <Icon name="fechar" size={18} />
            </button>
          </div>
        )}
      </div>
      <Link className="c-icobtn" href={R.avisos} style={baixo} aria-label={naoLidos ? `Avisos, ${naoLidos} ${naoLidos === 1 ? 'novo' : 'novos'}` : 'Avisos, nada novo'}>
        <Icon name="sino" size={22} />
        {naoLidos > 0 &&
          (mostraNumero ? (
            <span className="c-ping">{naoLidos > 99 ? '99+' : naoLidos}</span>
          ) : (
            <span className="c-ping" aria-hidden="true" style={{ minWidth: 12, width: 12, height: 12, padding: 0, top: 0, right: 0 }} />
          ))}
      </Link>
    </div>
  )
}
