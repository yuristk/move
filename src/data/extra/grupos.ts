// Dados extras do pacote "grupos" (só este pacote edita este arquivo).
// Use para ACRESCENTAR conteúdo ao seed que as suas telas precisam e que ainda não existe.
// Não altere dados que já existem; não use Math.random nem Date.now.
//
// O que entra aqui:
// - "Grupos perto": 4 grupos abertos da Baixada (quem não está neles pode entrar direto), com o
//   próximo treino marcado e um recado no mural;
// - a Corrida da Praça ganha a marca de grupo aberto (aparece em "grupos perto" pra quem não foi convidado);
// - o "Boa!" (chama) da Ana e do Yuri no recado do Roger no mural do Trio (desenho CGrupo).
import type { DB, Group, GroupMember, Modalidade, PersonaId, Post, Session, SessionParticipant } from '@/lib/types'

const semanas = (fechadas: number[], de = 1): Group['semanas'] => {
  const out: Group['semanas'] = []
  for (let s = de; s <= 12; s++) out.push({ semana: s, status: fechadas.includes(s) ? 'fechada' : s === 8 ? 'aberta' : s < 8 ? 'quebrou' : 'futura' })
  return out
}

interface Perto {
  id: string
  nome: string
  descricao: string
  criadorId: string
  capa: string
  cor: string
  emblema: Group['emblema']
  emblemaNome: string
  desde: string
  agenda: string
  totalPessoas: number
  placeId: string
  modalidades: Modalidade[]
  fechadas: number[]
  recorde: number
  membros: string[]
  sessao: { id: string; titulo: string; modalidade: Modalidade; inicio: string; duracaoMin: number; metaKm: number | null; vao: string[] }
  recado: { em: string; autorId: string; texto: string }
}

const PERTO: Perto[] = [
  {
    id: 'vila-caminha',
    nome: 'Caminha na Vila',
    descricao: 'Caminhada no fim da tarde',
    criadorId: 'leticia',
    capa: '/fotos/amigas.jpg',
    cor: 'verde',
    emblema: 'folha',
    emblemaNome: 'folha, verde',
    desde: '2026-10-12',
    agenda: 'seg, qua e sex, 18h',
    totalPessoas: 9,
    placeId: 'vila-olimpica',
    modalidades: ['caminhada'],
    fechadas: [3, 4, 5, 6, 7],
    recorde: 5,
    membros: ['leticia', 'vanessa', 'joao', 'priscila'],
    sessao: { id: 's-vila-1130', titulo: 'Caminhada das 18h', modalidade: 'caminhada', inicio: '2026-11-30T18:00:00-03:00', duracaoMin: 45, metaKm: 4, vao: ['leticia', 'joao', 'priscila'] },
    recado: { em: '2026-11-27T19:30:00-03:00', autorId: 'leticia', texto: 'Segunda tem volta na pista nova. Quem chegar primeiro guarda lugar!' },
  },
  {
    id: 'corre-meriti',
    nome: 'Corre Meriti',
    descricao: 'Corrida pra quem tá nos 5 km',
    criadorId: 'thais',
    capa: '/fotos/rua.jpg',
    cor: 'laranja',
    emblema: 'raio',
    emblemaNome: 'raio, laranja',
    desde: '2026-10-05',
    agenda: 'ter e qui, 19h',
    totalPessoas: 11,
    placeId: 'praca-meriti',
    modalidades: ['corrida'],
    fechadas: [1, 2, 4, 5, 6, 7],
    recorde: 4,
    membros: ['thais', 'jessica', 'caio', 'diego'],
    sessao: { id: 's-meriti-1201', titulo: 'Corrida das 19h', modalidade: 'corrida', inicio: '2026-12-01T19:00:00-03:00', duracaoMin: 40, metaKm: 5, vao: ['thais', 'jessica', 'caio'] },
    recado: { em: '2026-11-26T21:10:00-03:00', autorId: 'thais', texto: 'Terça a gente faz 5 km leve, ninguém fica pra trás.' },
  },
  {
    id: 'raia-das-7',
    nome: 'Raia das 7h',
    descricao: 'Natação pra adulto, na parte rasa',
    criadorId: 'aline',
    capa: '/fotos/movimento.jpg',
    cor: 'ciano',
    emblema: 'onda',
    emblemaNome: 'onda, ciano',
    desde: '2026-11-02',
    agenda: 'ter e sáb, 7h',
    totalPessoas: 6,
    placeId: 'raia-mansa',
    modalidades: ['natacao'],
    fechadas: [5, 6, 7],
    recorde: 3,
    membros: ['aline', 'kelly'],
    sessao: { id: 's-raia-1201', titulo: 'Natação das 7h', modalidade: 'natacao', inicio: '2026-12-01T07:00:00-03:00', duracaoMin: 45, metaKm: null, vao: ['aline', 'kelly'] },
    recado: { em: '2026-11-28T05:30:00-03:00', autorId: 'aline', texto: 'Piscina com guarda-vidas o tempo todo. Pode vir mesmo sem saber nadar bem.' },
  },
  {
    id: 'ferro-cedo',
    nome: 'Ferro Cedo',
    descricao: 'Academia antes do trampo',
    criadorId: 'wesley',
    capa: '/fotos/academia.jpg',
    cor: 'vermelha',
    emblema: 'chama',
    emblemaNome: 'chama, vermelha',
    desde: '2026-10-19',
    agenda: 'seg a sex, 6h',
    totalPessoas: 7,
    placeId: 'academia-bairro',
    modalidades: ['academia'],
    fechadas: [3, 4, 6, 7],
    recorde: 2,
    membros: ['wesley', 'renan', 'bruno'],
    sessao: { id: 's-ferro-1130', titulo: 'Academia das 6h', modalidade: 'academia', inicio: '2026-11-30T06:00:00-03:00', duracaoMin: 50, metaKm: null, vao: ['wesley', 'renan'] },
    recado: { em: '2026-11-27T06:55:00-03:00', autorId: 'wesley', texto: 'Segunda é peito e costas. 6h em ponto na recepção.' },
  },
]

function codigo(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return String(100000 + (h % 900000))
}

export default function extra(db: DB, persona: PersonaId): void {
  // a Corrida da Praça é aberta (sábado, 6h, na praça): quem não foi convidado também pode entrar
  const praca = db.groups.find((g) => g.id === 'corrida-praca')
  if (praca && praca.aberto === undefined) {
    praca.aberto = true
    praca.placeId = 'pacificador'
    praca.modalidades = ['corrida']
  }
  for (const g of db.groups) {
    if (g.id === 'trio' && g.placeId === undefined) g.placeId = 'pacificador'
    if (g.id === 'caminhada-ju' && g.placeId === undefined) g.placeId = 'pacificador'
  }

  for (const x of PERTO) {
    if (db.groups.some((g) => g.id === x.id)) continue
    db.groups.push({
      id: x.id,
      nome: x.nome,
      descricao: x.descricao,
      criadorId: x.criadorId,
      capa: x.capa,
      cor: x.cor,
      emblema: x.emblema,
      emblemaLabel: x.emblemaNome,
      desde: x.desde,
      agenda: x.agenda,
      totalPessoas: x.totalPessoas,
      metaSemanaMin: null,
      semanas: semanas(x.fechadas),
      recorde: x.recorde,
      selos: [],
      regras: 'Cada um no seu ritmo. A semana fecha quando todo mundo treina 2 vezes.',
      aberto: true,
      placeId: x.placeId,
      modalidades: x.modalidades,
    })
    for (const pid of x.membros) {
      const m: GroupMember = { id: `gm-${x.id}-${pid}`, grupoId: x.id, personId: pid, papel: pid === x.criadorId ? 'criador' : 'membro', desde: x.desde, status: 'ativo', metaPessoal: 3 }
      db.groupMembers.push(m)
    }
    const place = db.places.find((p) => p.id === x.placeId)
    const s: Session = {
      id: x.sessao.id,
      grupoId: x.id,
      criadorId: x.criadorId,
      modalidade: x.sessao.modalidade,
      titulo: x.sessao.titulo,
      tipo: 'treino',
      inicio: x.sessao.inicio,
      duracaoMin: x.sessao.duracaoMin,
      placeId: x.placeId,
      localTexto: place?.nome ?? '',
      metaKm: x.sessao.metaKm,
      codigo: codigo(x.sessao.id),
      status: 'agendada',
      abertaEm: null,
      encerradaEm: null,
      responsavel: null,
      repetir: 'semanal',
      quemVe: 'grupo',
      vozAviso: 'nenhuma',
      semana: x.sessao.inicio < '2026-11-30' ? 8 : 9,
    }
    if (!db.sessions.some((y) => y.id === s.id)) db.sessions.push(s)
    for (const pid of x.membros) {
      const vai = x.sessao.vao.includes(pid)
      const sp: SessionParticipant = { id: `sp-${s.id}-${pid}`, sessionId: s.id, personId: pid, rsvp: vai ? 'vou' : null, rsvpEm: vai ? '2026-11-27T20:00:00-03:00' : null, xpEuVou: vai, presente: false, entrouEm: null, status: null, statusTipo: null }
      if (!db.sessionParticipants.some((y) => y.id === sp.id)) db.sessionParticipants.push(sp)
    }
    const post: Post = { id: `mural-${x.id}-1`, autorId: x.recado.autorId, comIds: [], em: x.recado.em, tipo: 'recado', activityId: null, grupoId: x.id, titulo: null, texto: x.recado.texto, foto: null, xp: null, passe: null, visibilidade: 'grupo', escondido: { mapa: false, foto: false, numeros: false } }
    if (!db.posts.some((p) => p.id === post.id)) db.posts.push(post)
  }

  // o lembrete que o Yuri costuma usar (véspera às 20h e 1 hora antes, com aviso): desenho CAgenda
  if (persona === 'yuri' && db.settings.lembreteUltimo === undefined) db.settings.lembreteUltimo = { ligado: true, quando: ['vespera', '1h'], como: 'aviso' }

  // "Boa!" no recado do Roger: Ana e você (desenho CGrupo)
  if (db.posts.some((p) => p.id === 'mural-trio-1')) {
    for (const [pid, em] of [
      ['ana', '2026-11-27T21:12:00-03:00'],
      ['yuri', '2026-11-27T21:30:00-03:00'],
    ] as const) {
      const id = `r-mural-trio-1-${pid}`
      if (!db.reactions.some((r) => r.id === id)) db.reactions.push({ id, postId: 'mural-trio-1', personId: pid, tipo: 'boa', em, texto: null })
    }
  }
}
