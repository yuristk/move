// Dados extras do pacote "conteudo" (só este pacote edita este arquivo).
// Use para ACRESCENTAR conteúdo ao seed que as suas telas precisam e que ainda não existe.
// Não altere dados que já existem; não use Math.random nem Date.now.
//
// O que entra aqui:
// - os treinos de todas as semanas das rotinas guiadas (o seed só trazia a semana atual), pra que o
//   player de passos e o "Treino N hoje" funcionem em qualquer momento da história;
// - mais avaliações de quem fez aula pelo app (a Carla tem 23; o "ver as 23" mostra as mais recentes).
import type { DB, PersonaId, RoutineTreino } from '@/lib/types'

type Bloco = RoutineTreino['blocos'][number]

const aquece = (min = 3): Bloco => ({ tipo: 'aquece', min })
const corre = (min: number, vezes?: number): Bloco => (vezes ? { tipo: 'corre', min, vezes } : { tipo: 'corre', min })
const anda = (min: number, vezes?: number): Bloco => (vezes ? { tipo: 'anda', min, vezes } : { tipo: 'anda', min })
const solta = (min = 3): Bloco => ({ tipo: 'solta', min })

function total(blocos: Bloco[]) {
  return blocos.reduce((s, b) => s + b.min * (b.vezes ?? 1), 0)
}

function t(semana: number, n: number, titulo: string, blocos: Bloco[]): RoutineTreino {
  return { semana, n, titulo, blocos, totalMin: total(blocos) }
}

/** "Da caminhada aos 5 km": 8 semanas, 3 treinos por semana (a semana 3 já vem do seed). */
const CAMINHADA_AOS_5KM: RoutineTreino[] = [
  t(1, 1, 'Anda firme 25 min · aquece 3', [aquece(), anda(25)]),
  t(1, 2, 'Anda firme 25 min · aquece 3', [aquece(), anda(25)]),
  t(1, 3, '6 vezes: corre 1, anda 3 · aquece 3', [aquece(), corre(1, 6), anda(3, 6)]),
  t(2, 1, '6 vezes: corre 1, anda 2 · aquece 3', [aquece(), corre(1, 6), anda(2, 6)]),
  t(2, 2, '6 vezes: corre 2, anda 2 · aquece 3', [aquece(), corre(2, 6), anda(2, 6)]),
  t(2, 3, '5 vezes: corre 2, anda 2 · aquece 3', [aquece(), corre(2, 5), anda(2, 5)]),
  t(4, 2, '4 vezes: corre 5, anda 2 · aquece 3', [aquece(), corre(5, 4), anda(2, 4)]),
  t(4, 3, '3 vezes: corre 6, anda 2 · aquece 3', [aquece(), corre(6, 3), anda(2, 3)]),
  t(5, 1, '3 vezes: corre 7, anda 2 · aquece 3', [aquece(), corre(7, 3), anda(2, 3)]),
  t(5, 2, '3 vezes: corre 8, anda 2 · aquece 3', [aquece(), corre(8, 3), anda(2, 3)]),
  t(5, 3, '2 vezes: corre 10, anda 2 · aquece 3', [aquece(), corre(10, 2), anda(2, 2)]),
  t(6, 1, 'Corre 12, anda 2, corre 10 · aquece 3', [aquece(), corre(12), anda(2), corre(10)]),
  t(6, 2, 'Corre 15, anda 2, corre 10 · aquece 3', [aquece(), corre(15), anda(2), corre(10)]),
  t(6, 3, 'Corre 20 sem parar · aquece 3', [aquece(), corre(20), solta()]),
  t(7, 1, 'Corre 22 sem parar · aquece 3', [aquece(), corre(22), solta()]),
  t(7, 2, 'Corre 25 sem parar · aquece 3', [aquece(), corre(25), solta()]),
  t(7, 3, 'Corre 25 sem parar · aquece 3', [aquece(), corre(25), solta()]),
  t(8, 1, 'Corre 28 sem parar · aquece 3', [aquece(), corre(28), solta()]),
  t(8, 2, 'Corre 30 sem parar · aquece 3', [aquece(), corre(30), solta()]),
  t(8, 3, 'Os 5 km no seu ritmo · aquece 3', [aquece(), corre(32), solta()]),
]

/** "Caminhada do zero" (a do Léo): de 25 a 40 minutos em 8 semanas (a semana 1 já vem do seed). */
function caminhadaDoZero(): RoutineTreino[] {
  const minutos = [25, 28, 30, 32, 35, 38, 40]
  const lista: RoutineTreino[] = []
  for (let s = 2; s <= 8; s++) {
    const m = minutos[s - 2]
    for (let n = 1; n <= 3; n++) lista.push(t(s, n, `${m} min no seu ritmo`, [anda(m)]))
  }
  return lista
}

/** As outras rotinas: completa a 1ª semana (o player começa por ela). */
const OUTROS: Record<string, RoutineTreino[]> = {
  'dos-5-aos-10': [t(1, 2, '4 vezes: corre 6 forte, anda 2 · aquece 5', [aquece(5), corre(6, 4), anda(2, 4)]), t(1, 3, 'Longão: corre 40 leve · aquece 5', [aquece(5), corre(40), solta()])],
  'natacao-do-zero': [t(1, 2, 'Respiração na borda e flutuação · 30 min', [aquece(5), { tipo: 'nada', min: 20 }, solta(5)])],
  'academia-primeiro-mes': [t(1, 2, 'Corpo inteiro · 40 min', [aquece(5), { tipo: 'forca', min: 30 }, solta(5)]), t(1, 3, 'Corpo inteiro · 40 min', [aquece(5), { tipo: 'forca', min: 30 }, solta(5)])],
}

/** Avaliações de quem fez aula pelo app (somadas às do seed; nunca de Roger e Ana). */
const AVALIACOES: Record<string, { personId: string; contexto: string; estrelas: number; texto: string }[]> = {
  carla: [
    { personId: 'bia', contexto: '4 aulas', estrelas: 5, texto: 'Fui pela aula aberta e fiquei. A parte rasa me deu coragem.' },
    { personId: 'thais', contexto: 'aula aberta', estrelas: 5, texto: 'Turma pequena, ela olha cada um. Saí boiando!' },
    { personId: 'kelly', contexto: '8 aulas', estrelas: 4, texto: 'Horário das 7h salva minha semana. Só queria mais vaga no sábado.' },
    { personId: 'aline', contexto: '2 aulas', estrelas: 5, texto: 'Nunca tinha entrado numa piscina. Ela explica tudo antes.' },
  ],
  thiago: [
    { personId: 'carol', contexto: 'aula aberta', estrelas: 5, texto: 'Saí da aula aberta com o plano dos 5 km na mão.' },
    { personId: 'diego', contexto: '6 aulas', estrelas: 4, texto: 'Treino em dupla com meu irmão. Puxa, mas respeita o limite.' },
  ],
  fabio: [{ personId: 'rafa', contexto: 'aula aberta', estrelas: 5, texto: 'Aprendi a não sair rápido demais. Fechei 8 km sem parar.' }],
  renata: [{ personId: 'vanessa', contexto: '5 aulas', estrelas: 5, texto: 'Funcional na praça, sem aparelho nenhum. Dá pra fazer em casa depois.' }],
}

export default function extra(db: DB, persona: PersonaId): void {
  void persona
  for (const r of db.routines) {
    const novos = r.id === 'caminhada-aos-5km' ? CAMINHADA_AOS_5KM : r.id === 'caminhada-do-zero' ? caminhadaDoZero() : OUTROS[r.id] ?? []
    for (const x of novos) if (!r.treinos.some((y) => y.semana === x.semana && y.n === x.n)) r.treinos.push(x)
    r.treinos.sort((a, b) => a.semana - b.semana || a.n - b.n)
  }
  for (const p of db.professionals) {
    for (const a of AVALIACOES[p.id] ?? []) {
      if (!db.people.some((x) => x.id === a.personId)) continue
      if (!p.avaliacoesLista.some((x) => x.personId === a.personId)) p.avaliacoesLista.push(a)
    }
  }
}
