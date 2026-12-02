// Confere a economia e o seed contra o RECOMPENSAS.md (Anexo A) e as telas.
// Uso: npm run check:economy   (ou: npx tsx scripts/check-economy.ts)
import { produce } from 'immer'
import { seedDB } from '../src/data/seed'
import { applyMoment, setPremium } from '../src/lib/demo'
import * as E from '../src/lib/economy'
import * as S from '../src/lib/selectors'
import type { DB } from '../src/lib/types'

let ok = 0
let falhas = 0
function confere(nome: string, atual: unknown, esperado: unknown) {
  const a = JSON.stringify(atual)
  const e = JSON.stringify(esperado)
  if (a === e) {
    ok++
    console.log(`  ok  ${nome}`)
  } else {
    falhas++
    console.log(`  ERRO ${nome}: veio ${a}, esperava ${e}`)
  }
}
const lp = (db: DB) => E.levelProgress(E.meDe(db).xp)
const mudar = (db: DB, fn: (d: DB) => void) => produce(db, (d) => {
  fn(d as DB)
})

console.log('\nYuri antes da corrida (sáb, 28 nov, 05h50)')
let db = seedDB('yuri')
confere('XP', E.meDe(db).xp, 6620)
confere('nível 39 com 110/190', [lp(db).nivel, lp(db).feito, lp(db).total], [39, 110, 190])
confere('faltam 80 pro 40', lp(db).faltam, 80)
const prox = E.nextFreePrize(db)
confere('próximo grátis = 40 Reta Final', [prox?.nivel, prox?.rotulo, prox?.marco], [40, 'Reta Final', true])
confere('próximo marco = 40', E.nextMilestone(db)?.nivel, 40)
confere('patente', E.patenteForXP(E.meDe(db).xpVida).atual.nome, 'Cria da Praça')
confere('próxima patente', E.patenteForXP(E.meDe(db).xpVida).proxima.nome, 'Brilho do Calçadão')
confere('corrida das 6h15 vale +270', E.previsaoXP(db, 's-trio-1128').total, 270)
confere('treinar sozinho vale +100', E.previsaoXP(db, null).total, 100)
confere('projeção: fecha por volta de 21 dez', E.projecaoFim(db).data, '2026-12-21')
confere('média das últimas 4 semanas: 755', E.mediaSemanal(db).xp, 755)
confere('Leve: faltam uns 10 treinos pro 50', E.treinosParaXP(db, 9000 - 6620), 10)
const passe = S.passe(db)
confere('39 prêmios grátis ganhos', passe.gratisGanhos, 39)
confere('18 Premium alcançados (sem Premium)', passe.premiumAlcancados, 18)
confere('esperando por você: pulseira, aula, academia', S.esperandoPorVoce(db).map((r) => `${r.id}:${r.estado}`), ['g15:retirar', 'g25:escolher', 'g35:ativar'])
confere('turbos 5 e 20 usados', db.inventory.turbos.map((t) => `${t.origem}:${t.estado}`), ['g5:usado', 'g20:usado'])
confere('escudos 12 e 28 guardados', db.inventory.escudos.map((t) => `${t.origem}:${t.estado}`), ['g12:guardado', 'g28:guardado'])
confere('temas ganhos (5 liberados)', db.inventory.temas, ['petroleo', 'simply', 'pb', 'sobrio', 'neon'])
confere('álbum 12/16', [S.album(db).ganhas, S.album(db).total], [12, 16])
confere('figurinha quase ganha: Sol de Dezembro no 41', [S.album(db).proxima?.nome, S.album(db).proxima?.nivel], ['Sol de Dezembro', 41])
confere('"já teria": pulseira dourada, boné, 1 mês na academia e mais 15', S.jaTeria(db).frase, 'pulseira dourada, boné, 1 mês na academia e mais 15')
const temp = S.resumoTemporada(db)
confere('26 treinos, 18 em grupo, 8 sozinho, 69%', [temp.treinos, temp.emGrupo, temp.sozinho, temp.pctGalera], [26, 18, 8, 69])
const nov = S.resumoMes(db)
confere('novembro: 11 treinos, 9 em grupo, 41,8 km, 9h20', [nov.treinos, nov.emGrupo, nov.km, nov.minutos], [11, 9, 41.8, 560])
confere('novembro por semana: 3, 3, 2, 3', nov.semanas.map((s) => s.treinos), [3, 3, 2, 3])
confere('dias em grupo e sozinho no calendário', [nov.calendario.filter((c) => c.tipo === 'grupo').map((c) => c.n), nov.calendario.filter((c) => c.tipo === 'sozinho').map((c) => c.n)], [[4, 6, 10, 12, 14, 19, 21, 23, 26], [3, 25]])
const corrida = nov.porModalidade.find((m) => m.modalidade === 'corrida')!
confere('corrida em novembro: 6 treinos, ritmo 6:18', [corrida.treinos, E.fmtRitmo(corrida.ritmo!)], [6, '6:18'])
confere('com quem mais treina: Ana 7, Roger 6', nov.comQuem.slice(0, 2).map((c) => `${c.person.nome} ${c.juntos}`), ['Ana 7', 'Roger 6'])
const rec = S.recordes(db)
confere('recordes: 7,2 km, 5:48/km, 4 semanas', [rec.maiorCorrida, E.fmtRitmo(rec.melhorKm!), rec.maiorSequencia], [7.2, '5:48', 4])
const pres = S.presencaMes(db).linhas.slice(0, 6).map((l) => `${l.person.nome} ${l.treinos}`)
confere('presença de novembro', pres, ['Roger 13', 'Ana 12', 'Yuri 11', 'Jú 8', 'Duda 7', 'Marcos 5'])
confere('pódio: frase', S.podio(db).frase, 'Mais 1 treino e você empata com a Ana.')
confere('pódio do Trio por semana', S.podio(db, 'trio').top.map((l) => `${l.person.nome}:${l.porSemana.join('')}`), ['Roger:4333', 'Ana:3333', 'Yuri:3323'])
confere('semana: seg grupo, qua sozinho, qui grupo, hoje', S.semanaAtual(db).map((d) => d.tipo), ['grupo', 'nada', 'sozinho', 'grupo', 'nada', 'hoje', 'futuro'])
confere('sequência do Trio: 4 semanas, recorde 4, fecha hoje', [S.sequencia(db, 'trio').semanas, S.sequencia(db, 'trio').recorde, S.sequencia(db, 'trio').fechaHoje], [4, 4, true])
const des = S.desafioDaSemana(db, 'trio')!
confere('desafio do Trio: 3/4 cada', [des.meus, des.meta, des.porPessoa.roger, des.porPessoa.ana], [3, 4, 3, 3])
confere('km de novembro do Trio: 112/120 (Roger 48, Ana 22,2, Yuri 41,8)', (() => { const p = E.progressoDesafio(db, db.challenges.find((c) => c.id === 'des-trio-km-nov')!); return [p.total, p.porPessoa.roger, p.porPessoa.ana, p.porPessoa.yuri] })(), [112, 48, 22.2, 41.8])
confere('Caminhada com a Jú: 540/600 em novembro', E.progressoDesafio(db, db.challenges.find((c) => c.id === 'des-cj-nov')!).total, 540)
confere('Caminhada com a Jú: 90 de 120 min na semana', S.metaSemanaGrupo(db, 'caminhada-ju')?.feito, 90)
confere('desafios do Trio: 2 ativos, 5 concluídos', [S.desafiosAtivos(db, 'trio').length, S.desafiosConcluidos(db, 'trio').length], [2, 5])
const ms = S.missoes(db)
confere('5 missões prontas = +140', [ms.prontas.length, ms.xpProntas], [5, 140])
confere('missões abertas', ms.abertas.map((m) => `${m.titulo} +${m.xp}`), ['Treine com alguém hoje +10', 'Experimente outra modalidade +20', 'Vá a 1 encontro TB3 +150', 'Experimente uma modalidade nova +150'])
confere('XP da semana (treinos): +420', db.xpEvents.filter((e) => e.semana === 8).reduce((s, e) => s + e.xp, 0), 420)
confere('3 avisos novos', S.avisosNaoLidos(db), 3)
confere('treino de agora: Corrida das 6h15 em 25 min', [S.treinoDeAgora(db)?.session.titulo, S.treinoDeAgora(db)?.quando], ['Corrida das 6h15', 'em 25 min'])
confere('trio agora', S.trioAgora(db).frase, 'Roger: “cheguei na praça” · Ana: “tô indo”')
confere('próximo treino: Academia, Terça, 18h30', [S.proximoTreino(db)?.session.modalidade, S.proximoTreino(db)?.quando], ['academia', 'Terça, 18h30'])
confere('2 sessões abertas de amigos', S.sessoesAbertas(db).length, 2)
confere('treinaram essa semana: 14 treinos somados', S.quemTreinouSemana(db).total, 14)
confere('estrelas da temporada: 7 de 10', S.estrelasDosMarcos(db).feitos, 7)

console.log('\nDepois da corrida (sáb, 06h50)')
db = mudar(db, (d) => {
  applyMoment(d, 'depois')
})
confere('XP 6.890', E.meDe(db).xp, 6890)
confere('nível 40 com 190/230', [lp(db).nivel, lp(db).feito, lp(db).total], [40, 190, 230])
confere('faltam 40 pro 41', lp(db).faltam, 40)
const corr = S.ultimoTreino(db)!
confere('corrida: 5,0 km, 31:02, 6:12', [corr.km, E.fmtTempo(corr.tempoSeg!), E.fmtRitmo(corr.ritmo!)], [5, '31:02', '6:12'])
confere('corrida rendeu +270 (100+50+80+40)', db.xpEvents.filter((e) => e.ref === corr.id || (e.em === '2026-11-28T06:50:00-03:00' && (e.tipo === 'desafio' || e.tipo === 'semana'))).map((e) => e.xp), [100, 50, 80, 40])
confere('XP da semana: +690', db.xpEvents.filter((e) => e.semana === 8).reduce((s, e) => s + e.xp, 0), 690)
confere('sequência do Trio em 5', S.sequencia(db, 'trio').semanas, 5)
confere('desafio 4/4 fechado', [S.desafioDaSemana(db, 'trio')?.meus, S.desafioDaSemana(db, 'trio')?.fechou], [4, true])
confere('Kit Reta Final pronto pra abrir', db.rewards.find((r) => r.id === 'g40')?.estado, 'pronto')
confere('Noite Dourada alcançado (Premium)', db.rewards.find((r) => r.id === 'p40')?.estado, 'alcancado')
confere('missões prontas: +150', S.missoes(db).xpProntas, 150)
confere('"já teria" vira 19', S.jaTeria(db).total, 19)
confere('km do Trio fechou (127)', db.challenges.find((c) => c.id === 'des-trio-km-nov')?.estado, 'concluido')

console.log('\nResgatar tudo')
db = mudar(db, (d) => {
  E.claimMissions(d)
})
confere('XP 7.040', E.meDe(db).xp, 7040)
confere('nível 41', lp(db).nivel, 41)
confere('faltam 120 pro 42', lp(db).faltam, 120)
confere('Sol de Dezembro pronto', db.rewards.find((r) => r.id === 'g41')?.estado, 'pronto')
db = mudar(db, (d) => {
  E.openReward(d, 'g40')
  E.openReward(d, 'g40')
  E.openReward(d, 'g41')
})
confere('abriu: turbo guardado, medalha e álbum 13/16', [db.inventory.turbos.find((t) => t.origem === 'g40')?.estado, db.inventory.medalhas, S.album(db).ganhas], ['guardado', ['reta-final'], 13])

console.log('\nDomingo, 29 nov, 08h')
db = mudar(seedDB('yuri'), (d) => {
  applyMoment(d, 'domingo')
})
confere('XP 7.290, nível 42', [E.meDe(db).xp, lp(db).nivel], [7290, 42])
confere('patente nova: Brilho do Calçadão', S.patente(db).atual.nome, 'Brilho do Calçadão')
confere('pulseira retirada', db.rewards.find((r) => r.id === 'g15')?.estado, 'retirado')
const retro = S.retrospectiva(db)
confere('retrospectiva: 12 treinos, 10 em grupo, 2 sozinho, 46,8 km, 1 encontro', [retro.treinos, retro.emGrupo, retro.sozinho, retro.km, retro.encontros], [12, 10, 2, 46.8, 1])
confere('dupla do mês: Ana, 8 juntos', [retro.dupla?.person.nome, retro.dupla?.juntos], ['Ana', 8])
confere('horário favorito 6h15', retro.horarioFavorito, '6h15')
confere('figurinhas do mês: +4, álbum 13/16', [retro.figurinhas.map((f) => f.nome), retro.album.ganhas], [['Ladeira Vencida', 'Praça Cheia', 'Ninguém Fica pra Trás', 'Sol de Dezembro'], 13])

console.log('\nFim da temporada (seg, 28 dez)')
db = mudar(db, (d) => {
  applyMoment(d, 'fim')
})
const fim = S.fimDaTemporada(db)
confere('9.780 XP, nível 50 + 1 estrela', [fim.xp, fim.nivel, fim.estrelas], [9780, 50, 1])
confere('41 treinos, 29 em grupo, 3 encontros, 9 semanas', [fim.treinos, fim.emGrupo, fim.encontros, fim.sequencia], [41, 29, 3, 9])
confere('nível 50 em 21 dez (6 dias antes do fim)', [fim.nivel50Em?.slice(0, 10), fim.diasAntesDoFim], ['2026-12-21', 6])
confere('estrela 1 em 26 dez', fim.estrelasEm[0]?.slice(0, 10), '2026-12-26')
confere('álbum completo 16/16 e moldura', [fim.album.ganhas, db.inventory.molduras.includes('album-completo')], [16, true])
confere('50 prêmios grátis, 6 títulos, 2 temas e 4 paletas', [fim.premiosGratis, fim.titulos, fim.temas.length, fim.paletasPasse.length], [50, 6, 2, 4])
confere('patente Coração do Bonde', fim.patente, 'Coração do Bonde')
confere('Turbo de presente pra Jú', fim.turbosDados.map((t) => t.person.nome), ['Jú'])

console.log('\nPremium (simulado) no sábado')
db = mudar(seedDB('yuri'), (d) => {
  const r = setPremium(d, true)
  confere('libera 18: 15 digitais, 2 físicos, 1 serviço', r && r.ok ? [r.liberados.length, r.digitais, r.fisicos, r.servicos] : null, [18, 15, 2, 1])
  confere('Vale Profissional TB3-7K2Q', r && r.ok ? r.vale?.codigo : null, 'TB3-7K2Q')
  confere('físicos a partir de dom, 6 dez', r && r.ok ? r.purchase.fisicosAPartirDe : null, '2026-12-06T00:00:00-03:00')
})
confere('XP não muda com o Premium', E.meDe(db).xp, 6620)
db = mudar(db, (d) => {
  setPremium(d, false)
})
confere('estorno: volta a alcançado', db.rewards.filter((r) => r.faixa === 'premium' && r.estado === 'alcancado').length, 18)

console.log('\nRegras')
db = mudar(seedDB('yuri'), (d) => {
  d.clock = '2026-11-28T10:00:00-03:00'
  const a = E.awardXP(d, { tipo: 'quiz', xp: 300, label: 'teste' })
  const b = E.awardXP(d, { tipo: 'receita', xp: 100, label: 'teste' })
  confere('teto de 350 por dia corta o excesso', [a.xp, b.xp, b.cortado], [300, 50, 50])
  const m = E.awardXP(d, { tipo: 'missao', xp: 100, label: 'fora do teto' })
  confere('missão fica fora do teto', m.xp, 100)
})
db = seedDB('yuri')
confere('corrida de 10 min não valida', E.validarTreino(db, { modalidade: 'corrida', duracaoMin: 10, km: 2, tempoSeg: 600 }), 'Corrida conta com 15 min ou mais.')
confere('academia fora da lista não valida', E.validarTreino(db, { modalidade: 'academia', duracaoMin: 50, placeId: 'pacificador' }), 'Academia só conta nas academias da lista TB3.')
confere('natação sem guarda-vidas não valida', E.validarTreino(db, { modalidade: 'natacao', duracaoMin: 30, metros: 500, placeId: null }), 'Natação só conta em piscina da lista TB3, com guarda-vidas ou professor.')
db = mudar(seedDB('yuri'), (d) => {
  d.clock = '2026-11-28T09:00:00-03:00'
  const r = E.surpriseWorkout(d, { grupoId: 'trio', foto: '/fotos/rua.jpg' })
  confere('treino surpresa +30 fixo', r.xp, 30)
  const v = E.rsvp(d, 's-trio-1201', 'vou')
  confere('"Eu vou" +10', v.xp, 10)
})

console.log('\nIniciante (Léo)')
db = seedDB('iniciante')
confere('Léo: 0 XP, nível 2, modo Leve, sem cadastro', [E.meDe(db).nome, E.meDe(db).xp, lp(db).nivel, db.settings.modoJogo, db.settings.onboardingConcluido], ['Léo', 0, 2, 'leve', false])
confere('níveis 1 e 2 já ganhos', S.passe(db).gratisGanhos, 2)
confere('sem treinos', S.treinosDe(db).length, 0)
confere('convidado pelo Roger', S.convitesPendentes(db).map((i) => i.deId), ['roger', 'roger'])
db = mudar(db, (d) => {
  E.completeOnboarding(d, { metaSemana: 3 })
  d.clock = '2026-11-30T19:00:00-03:00'
  const r = E.finishWorkout(d, { modalidade: 'caminhada', duracaoMin: 26, km: 2.2, tempoSeg: 1560, placeId: 'pacificador' })
  confere('1ª caminhada: conta nova +50 e treino em dobro (Largada) = 250', r.xp, 250)
})
confere('Léo vai pro nível 4', lp(db).nivel, 4)

console.log(`\n${ok} ok, ${falhas} com erro`)
if (falhas) process.exit(1)
