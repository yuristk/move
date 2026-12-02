// Dados extras do pacote "social" (só este pacote edita este arquivo).
// Use para ACRESCENTAR conteúdo ao seed que as suas telas precisam e que ainda não existe.
// Não altere dados que já existem; não use Math.random nem Date.now.
import type { DB, PersonaId } from '@/lib/types'

export default function extra(db: DB, persona: PersonaId): void {
  const s = db.settings
  // CEvolucao: período, tipo de gráfico (barras ou linha) e quais números aparecem (a escolha fica salva).
  if (!s.evolucao) s.evolucao = { periodo: 'mes', grafico: 'barras', numeros: ['km', 'tempo', 'grupo', 'sequencia'] }
  void persona
}
