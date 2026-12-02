// Extras de cada pacote de telas, aplicados no fim do seed.
import type { DB, PersonaId } from '@/lib/types'
import x0 from './entrada'
import x1 from './inicio'
import x2 from './social'
import x3 from './treinar-ao-vivo'
import x4 from './treinar-depois'
import x5 from './treinar-outros'
import x6 from './grupos'
import x7 from './conteudo'
import x8 from './perfil'
import x9 from './personalizacao'
import x10 from './passe'
import x11 from './premium'

export const EXTRAS: Array<(db: DB, persona: PersonaId) => void> = [x0, x1, x2, x3, x4, x5, x6, x7, x8, x9, x10, x11]
