import { useMemo, useState } from 'react'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import './RankingsPage.css'

const players = [
  {
    id: 'nova-byte',
    name: 'NovaByte',
    initials: 'NB',
    tier: 'Diamante',
    scores: { week: 1840, month: 7420, global: 9860 },
  },
  {
    id: 'pixel-rogue',
    name: 'PixelRogue',
    initials: 'PR',
    tier: 'Diamante',
    scores: { week: 2120, month: 8150, global: 9320 },
  },
  {
    id: 'kora-x',
    name: 'KoraX',
    initials: 'KX',
    tier: 'Platino',
    scores: { week: 1670, month: 7920, global: 8740 },
  },
  {
    id: 'nexus-fox',
    name: 'NexusFox',
    initials: 'NF',
    tier: 'Platino',
    scores: { week: 1980, month: 7540, global: 8310 },
  },
  {
    id: 'mika-core',
    name: 'MikaCore',
    initials: 'MC',
    tier: 'Oro',
    scores: { week: 1580, month: 6840, global: 7850 },
  },
  {
    id: 'luma-play',
    name: 'LumaPlay',
    initials: 'LP',
    tier: 'Oro',
    scores: { week: 1740, month: 7010, global: 7240 },
  },
  {
    id: 'player-07',
    name: 'Player_07',
    initials: 'P7',
    tier: 'Platino',
    scores: { week: 2050, month: 7230, global: 6850 },
  },
  {
    id: 'byte-fox',
    name: 'ByteFox',
    initials: 'BF',
    tier: 'Plata',
    scores: { week: 1490, month: 6120, global: 6420 },
  },
]

const rankingPeriods = {
  week: { label: 'Esta semana', scoreLabel: 'PUNTOS SEMANALES' },
  month: { label: 'Este mes', scoreLabel: 'PUNTOS DEL MES' },
  global: { label: 'Histórico', scoreLabel: 'PUNTOS TOTALES' },
}

function PodiumCard({ player, position, score, maximum }) {
  const placeTone = ['first', 'second', 'third'][position - 1]

  return (
    <Card className={`ranking-podium__card ranking-podium__card--${placeTone}`}>
      <span className="ranking-podium__place">0{position}</span>
      <span className="ranking-podium__avatar" aria-hidden="true">{player.initials}</span>
      <strong>{player.name}</strong>
      <Badge tone={position === 1 ? 'magenta' : 'purple'}>{player.tier}</Badge>
      <span className="ranking-podium__score">{score.toLocaleString('es')} <small>pts</small></span>
      <span
        className="ranking-podium__meter"
        role="img"
        aria-label={`${player.name}: ${Math.round((score / maximum) * 100)}% del máximo del podio`}
      >
        <i style={{ width: `${(score / maximum) * 100}%` }} />
      </span>
    </Card>
  )
}

function RankingRow({ player, position, score, maximum }) {
  const isCurrentPlayer = player.id === 'player-07'

  return (
    <tr className={isCurrentPlayer ? 'ranking-row ranking-row--current' : 'ranking-row'}>
      <td className="ranking-row__position">
        <span>{String(position).padStart(2, '0')}</span>
        {position <= 3 && <i aria-label="En el podio">◆</i>}
      </td>
      <th scope="row">
        <span className="ranking-row__player">
          <span className="ranking-row__avatar" aria-hidden="true">{player.initials}</span>
          <span>
            <strong>{player.name}</strong>
            {isCurrentPlayer && <small>Tu posición</small>}
          </span>
        </span>
      </th>
      <td><Badge tone={player.tier === 'Diamante' ? 'magenta' : 'purple'}>{player.tier}</Badge></td>
      <td className="ranking-row__score">{score.toLocaleString('es')} <small>pts</small></td>
      <td className="ranking-row__progress">
        <span role="img" aria-label={`${player.name}: ${Math.round((score / maximum) * 100)}% del puntaje líder`}>
          <i style={{ width: `${(score / maximum) * 100}%` }} />
        </span>
      </td>
    </tr>
  )
}

function RankingsPage() {
  const [period, setPeriod] = useState('global')
  const currentPeriod = rankingPeriods[period]
  const rankedPlayers = useMemo(
    () => [...players].sort((first, second) => second.scores[period] - first.scores[period]),
    [period],
  )
  const currentPosition = rankedPlayers.findIndex((player) => player.id === 'player-07') + 1
  const maximum = rankedPlayers[0].scores[period]
  const podium = rankedPlayers.slice(0, 3)
  const podiumDisplayOrder = [
    { player: podium[1], position: 2 },
    { player: podium[0], position: 1 },
    { player: podium[2], position: 3 },
  ]

  return (
    <main className="rankings-page" aria-labelledby="rankings-title">
      <header className="rankings-header">
        <div>
          <span className="rankings-overline">COMPITE A TU RITMO</span>
          <h1 id="rankings-title">Rankings</h1>
          <p>Compara tu progreso con la comunidad y sigue subiendo posiciones.</p>
        </div>
        <Badge tone="magenta">DEMO · CLASIFICACIÓN FICTICIA</Badge>
      </header>

      <section className="rankings-controls" aria-label="Filtros de clasificación">
        <div className="rankings-controls__intro">
          <span className="rankings-controls__signal" aria-hidden="true" />
          <div>
            <strong>Clasificación de jugadores</strong>
            <span>Actualizada ahora · Datos de ejemplo</span>
          </div>
        </div>
        <label>
          <span className="rankings-visually-hidden">Periodo del ranking</span>
          <select onChange={(event) => setPeriod(event.target.value)} value={period}>
            <option value="week">Esta semana</option>
            <option value="month">Este mes</option>
            <option value="global">Histórico</option>
          </select>
        </label>
      </section>

      <section className="rankings-podium" aria-label={`Podio ${currentPeriod.label.toLowerCase()}`}>
        <div className="rankings-podium__heading">
          <div>
            <span className="rankings-overline">DESTACADOS</span>
            <h2>Podio</h2>
          </div>
          <span>{currentPeriod.label} · {players.length} jugadores</span>
        </div>
        <div className="rankings-podium__grid">
          {podiumDisplayOrder.map(({ player, position }) => (
            <PodiumCard
              key={player.id}
              maximum={maximum}
              player={player}
              position={position}
              score={player.scores[period]}
            />
          ))}
        </div>
      </section>

      <Card className="rankings-position">
        <span className="rankings-position__icon" aria-hidden="true">P7</span>
        <div>
          <span className="rankings-overline">TU POSICIÓN · {currentPeriod.label.toUpperCase()}</span>
          <strong>#{currentPosition} <small>de {rankedPlayers.length}</small></strong>
        </div>
        <p>Player_07 <span>·</span> {rankedPlayers[currentPosition - 1].scores[period].toLocaleString('es')} pts</p>
        <Badge tone="magenta">TU PERFIL</Badge>
      </Card>

      <Card className="rankings-table-panel">
        <div className="rankings-table-panel__heading">
          <div>
            <span className="rankings-overline">{currentPeriod.scoreLabel}</span>
            <h2>
              {period === 'global'
                ? 'Clasificación global'
                : `Clasificación ${period === 'week' ? 'semanal' : 'mensual'}`}
            </h2>
          </div>
          <span>{rankedPlayers.length} jugadores <span aria-hidden="true">·</span> Modo demo</span>
        </div>
        <div className="rankings-table-scroll" role="region" aria-label="Tabla de clasificación; desplaza horizontalmente si es necesario" tabIndex="0">
          <table>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Jugador</th>
                <th scope="col">Rango</th>
                <th scope="col">Puntaje</th>
                <th scope="col">Progreso</th>
              </tr>
            </thead>
            <tbody>
              {rankedPlayers.map((player, index) => (
                <RankingRow
                  key={player.id}
                  maximum={maximum}
                  player={player}
                  position={index + 1}
                  score={player.scores[period]}
                />
              ))}
            </tbody>
          </table>
        </div>
        <p className="rankings-footnote">Los puntajes, jugadores y posiciones son datos ficticios creados para la demo.</p>
      </Card>
    </main>
  )
}

export default RankingsPage
