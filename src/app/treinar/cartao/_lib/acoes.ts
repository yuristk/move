'use client'
// Ações do cartão: postar nos stories (compartilhar do celular), salvar a imagem e mandar no grupo.
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useToast } from '@/components'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { postToWall } from '@/lib/economy'
import type { CartaoAjustes, DB, Group } from '@/lib/types'
import { baixarImagem, compartilharImagem, prepararImagem } from '@/app/treinar/resumo/_lib/imagem'
import type { TreinoAtual, TreinoResumo } from '@/app/treinar/resumo/_lib/treino'
import { nomeArquivo, recadoDoCartao } from './cartao'

/** "Trio" (de "Trio das 6h"), com o artigo: "no Trio", "na Caminhada". */
export function apelidoGrupo(g: Group | null | undefined) {
  if (!g) return { nome: 'grupo', no: 'no grupo' }
  const nome = g.nome.split(' ')[0]
  return { nome, no: `${/a$/i.test(nome) ? 'na' : 'no'} ${nome}` }
}

export function grupoDoCartao(db: DB, r: TreinoResumo): Group | null {
  return r.grupo ?? S.grupoPrincipal(db) ?? null
}

export function useAcoesCartao(t: TreinoAtual, cartao: CartaoAjustes | null) {
  const toast = useToast()
  const router = useRouter()
  const [ocupado, setOcupado] = useState<null | 'postar' | 'salvar'>(null)
  useEffect(() => {
    const id = setTimeout(prepararImagem, 1500)
    return () => clearTimeout(id)
  }, [])
  const r = t.r
  const zen = t.view.settings.modoJogo === 'zen'

  const marcarPostado = () =>
    t.write((d: DB) => {
      const a = d.activities.find((x) => x.id === r?.act.id)
      if (a) a.storyEm = d.clock
    })

  async function postar(el: HTMLElement | null) {
    if (!r || !cartao || ocupado) return
    setOcupado('postar')
    const res = await compartilharImagem(el, nomeArquivo(r), recadoDoCartao(r, cartao, zen))
    setOcupado(null)
    if (res === 'compartilhou') {
      marcarPostado()
      toast('Cartão postado. Assim o grupo vê!')
    } else if (res === 'baixou') {
      marcarPostado()
      toast('Imagem baixada: é só postar nos stories pela galeria.')
    } else if (res === 'erro') toast('Não deu pra gerar a imagem agora. Tenta de novo?')
  }

  async function salvar(el: HTMLElement | null) {
    if (!r || ocupado) return
    setOcupado('salvar')
    const res = await baixarImagem(el, nomeArquivo(r))
    setOcupado(null)
    toast(res === 'baixou' ? 'Imagem salva no aparelho' : 'Não deu pra salvar a imagem agora. Tenta de novo?')
  }

  function mandar() {
    if (!r) return
    const g = grupoDoCartao(t.view, r)
    if (!g) {
      router.push(R.grupos)
      return
    }
    const texto = recadoDoCartao(r, cartao ?? t.view.settings.cartao, zen)
    if (t.preview) {
      toast(`Prévia: depois da corrida, o cartão vai pro mural ${apelidoGrupo(g).no}.`)
    } else {
      t.update((d: DB) => {
        const p = postToWall(d, g.id, texto)
        if (p) p.foto = cartao?.foto ?? r.act.foto
      })
      toast(`Mandado ${apelidoGrupo(g).no}: tá no mural do grupo`)
    }
    router.push(R.grupo(g.id))
  }

  return { postar, salvar, mandar, ocupado }
}
