// Dados extras do pacote "premium" (só este pacote edita este arquivo).
// Use para ACRESCENTAR conteúdo ao seed que as suas telas precisam e que ainda não existe.
// Não altere dados que já existem; não use Math.random nem Date.now.
import type { DB, PersonaId } from '@/lib/types'

export default function extra(db: DB, persona: PersonaId): void {
  if (persona !== 'yuri') return
  // CResgate: o Yuri ligou "Me lembrar hoje, 20h" pra separar o documento da pulseira (encontro de domingo).
  // O aviso só aparece quando o relógio passa das 20h de sábado; a chave da tela lê se ele existe.
  if (!db.notifications.some((n) => n.id === 'n-lembrete-g15')) {
    db.notifications.push({
      id: 'n-lembrete-g15',
      tipo: 'sistema',
      em: '2026-11-28T20:00:00-03:00',
      titulo: 'Separa o documento',
      texto: 'Pulseira TB3: leva RG ou CNH. Tenda TB3 das 6h30 às 9h30.',
      lido: false,
      href: '/passe/resgate?premio=g15',
      xp: null,
      refs: { rewardId: 'g15', eventId: 'encontro-29nov' },
      respondido: false,
    })
  }
}
