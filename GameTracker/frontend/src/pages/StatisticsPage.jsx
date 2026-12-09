import { useState } from 'react'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import { demoGames } from '../data/demoGames.js'
import './StatisticsPage.css'

const activityPeriods = {
  week: {
    label: 'Últimos 7 días',
    total: 12.8,
    previous: 11.4,
    unit: 'h',
    axis: ['3 h', '2 h', '1 h', '0'],
    points: [
      { label: 'Lun', value: 1.2 },
      { label: 'Mar', value: 1.8 },
      { label: 'Mié', value: 1.4 },
      { label: 'Jue', value: 2.1 },
      { label: 'Vie', value: 1.9 },
      { label: 'Sáb', value: 2.7 },
      { label: 'Dom', value: 1.7 },
    ],
    max: 3,
  },
  month: {
    label: 'Últimas 4 semanas',
    total: 44,
    previous: 36.2,
    unit: 'h',
    axis: ['14 h', '9 h', '4 h', '0'],
    points: [
      { label: 'Sem 1', value: 10.1 },
      { label: 'Sem 2', value: 11.8 },
      { label: 'Sem 3', value: 9.3 },
      { label: 'Sem 4', value: 12.8 },
    ],
    max: 14,
  },
}

function sumBy(items, key) {
  return items.reduce((totals, item) => {
    totals[item[key]] = (totals[item[key]] || 0) + item.hours
    return totals
  }, {})
}

function ActivityChart({ period, onPeriodChange }) {
  const data = activityPeriods[period]
  const change = ((data.total - data.previous) / data.previous) * 100

  return (
    <Card className="statistics-panel statistics-activity">
      <div className="statistics-panel__heading">
        <div>
          <span className="statistics-overline">HORAS REGISTRADAS</span>
          <h2>Actividad de juego</h2>
        </div>
        <label className="statistics-period">
          <span className="statistics-visually-hidden">Periodo de actividad</span>
          <select
            onChange={(event) => onPeriodChange(event.target.value)}
            value={period}
          >
            <option value="week">7 días</option>
            <option value="month">4 semanas</option>
          </select>
        </label>
      </div>
      <div className="statistics-activity__summary">
        <strong>{data.total.toFixed(1)} h</strong>
        <span>{data.label} <span aria-hidden="true">·</span> Demo</span>
        <Badge tone="positive">+{change.toFixed(1)}%</Badge>
      </div>
      <div className="statistics-chart" role="group" aria-label={`Actividad ficticia: ${data.label}`}>
        <div className="statistics-chart__axis" aria-hidden="true">
          {data.axis.map((label) => <span key={label}>{label}</span>)}
        </div>
        <div
          className="statistics-chart__columns"
          role="img"
          aria-label={`${data.label}: ${data.points.map((point) => `${point.label}, ${point.value} horas`).join('; ')}.`}
        >
          {data.points.map((point) => (
            <div className="statistics-chart__column" key={point.label}>
              <span className="statistics-chart__value">{point.value} h</span>
              <span
                className="statistics-chart__bar"
                style={{ '--bar-height': `${(point.value / data.max) * 100}%` }}
              />
              <span className="statistics-chart__label">{point.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="statistics-legend">
        <span><i aria-hidden="true" /> Horas registradas</span>
        <span>vs. periodo anterior</span>
      </div>
    </Card>
  )
}

function DistributionPanel({ title, overline, rows, total, valueLabel }) {
  const largest = Math.max(...rows.map((row) => row.value), 1)

  return (
    <Card className="statistics-panel statistics-distribution">
      <div className="statistics-panel__heading">
        <div>
          <span className="statistics-overline">{overline}</span>
          <h2>{title}</h2>
        </div>
        <span className="statistics-distribution__total">{total} h</span>
      </div>
      <div className="statistics-distribution__rows">
        {rows.map((row, index) => (
          <div className="statistics-distribution__row" key={row.label}>
            <div className="statistics-distribution__label">
              <span><i className={`statistics-dot statistics-dot--${index % 4}`} />{row.label}</span>
              <strong>{valueLabel(row.value)}</strong>
            </div>
            <div
              className="statistics-distribution__track"
              role="img"
              aria-label={`${row.label}: ${valueLabel(row.value)}`}
            >
              <span style={{ width: `${(row.value / largest) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className="statistics-panel__note">Distribución calculada con los datos ficticios de la biblioteca.</p>
    </Card>
  )
}

function ProgressEvolution({ average }) {
  const values = [41, 44, 47, 51, 54, 57, average]
  const points = values.map((value, index) => ({
    x: 48 + index * 88,
    y: 170 - (value * 1.25),
    value,
  }))
  const line = points.map((point) => `${point.x},${point.y}`).join(' ')

  return (
    <Card className="statistics-panel statistics-evolution">
      <div className="statistics-panel__heading">
        <div>
          <span className="statistics-overline">PROGRESO MEDIO</span>
          <h2>Evolución de tu colección</h2>
        </div>
        <Badge tone="cyan">{average}% actual</Badge>
      </div>
      <svg
        className="statistics-evolution__chart"
        role="img"
        aria-label={`Evolución ficticia del progreso promedio en siete semanas: ${values.join('%, ')}%.`}
        viewBox="0 0 640 220"
      >
        {[45, 107.5, 170].map((y, index) => (
          <g key={y}>
            <line x1="42" x2="600" y1={y} y2={y} />
            <text x="0" y={y + 4}>{100 - index * 50}%</text>
          </g>
        ))}
        <polyline points={line} />
        {points.map((point, index) => (
          <g key={index}>
            <circle cx={point.x} cy={point.y} r="4.5" />
            <text className="statistics-evolution__value" x={point.x} y={point.y - 12}>
              {point.value}%
            </text>
            <text className="statistics-evolution__week" x={point.x} y="205">
              S{index + 1}
            </text>
          </g>
        ))}
      </svg>
      <div className="statistics-legend">
        <span><i aria-hidden="true" /> Progreso medio de los juegos</span>
        <span>Últimas 7 semanas · Ejemplo</span>
      </div>
    </Card>
  )
}

function StatisticsPage() {
  const [periodKey, setPeriodKey] = useState('week')
  const totalHours = demoGames.reduce((total, game) => total + game.hours, 0)
  const averageProgress = Math.round(
    demoGames.reduce((total, game) => total + game.progress, 0) / demoGames.length,
  )
  const completedGames = demoGames.filter((game) => game.status === 'completed').length
  const byGenre = Object.entries(sumBy(demoGames, 'genre'))
    .map(([label, value]) => ({ label, value }))
    .sort((first, second) => second.value - first.value)
  const byPlatform = Object.entries(sumBy(demoGames, 'platform'))
    .map(([label, value]) => ({ label, value }))
    .sort((first, second) => second.value - first.value)

  return (
    <main className="statistics-page" aria-labelledby="statistics-title">
      <header className="statistics-header">
        <div>
          <span className="statistics-overline">TUS DATOS, EN PERSPECTIVA</span>
          <h1 id="statistics-title">Estadísticas</h1>
          <p>Analiza tu actividad y descubre cómo evoluciona tu progreso.</p>
        </div>
        <Badge tone="cyan">DEMO · DATOS FICTICIOS</Badge>
      </header>

      <section className="statistics-metrics" aria-label="Resumen de estadísticas">
        <Card className="statistics-metric">
          <span>TIEMPO TOTAL</span>
          <strong>{totalHours}<small> h</small></strong>
          <p>En {demoGames.length} juegos registrados</p>
        </Card>
        <Card className="statistics-metric statistics-metric--purple">
          <span>PROGRESO MEDIO</span>
          <strong>{averageProgress}<small>%</small></strong>
          <p>Promedio de progreso de la biblioteca</p>
        </Card>
        <Card className="statistics-metric statistics-metric--green">
          <span>JUEGOS COMPLETADOS</span>
          <strong>{completedGames}<small> / {demoGames.length}</small></strong>
          <p>Marcados como completados</p>
        </Card>
        <Card className="statistics-metric statistics-metric--magenta">
          <span>ACTIVIDAD RECIENTE</span>
          <strong>{activityPeriods.week.total}<small> h</small></strong>
          <p>En los últimos 7 días · Demo</p>
        </Card>
      </section>

      <section className="statistics-layout" aria-label="Análisis de actividad">
        <ActivityChart onPeriodChange={setPeriodKey} period={periodKey} />
        <Card className="statistics-panel statistics-comparison">
          <span className="statistics-overline">COMPARACIÓN TEMPORAL</span>
          <h2>Más constancia, más progreso</h2>
          <p>Tu tiempo de juego aumentó respecto al periodo anterior.</p>
          <div className="statistics-comparison__callout">
            <span aria-hidden="true">↗</span>
            <div>
              <strong>+{(((44 - 36.2) / 36.2) * 100).toFixed(1)}%</strong>
              <span>horas en las últimas 4 semanas</span>
            </div>
          </div>
          <div
            className="statistics-comparison__bars"
            role="img"
            aria-label="Comparación ilustrativa: 36.2 horas anteriores y 44 horas actuales"
          >
            <div>
              <span>Periodo anterior <strong>36.2 h</strong></span>
              <i><b style={{ width: `${(36.2 / 50) * 100}%` }} /></i>
            </div>
            <div>
              <span>Últimas 4 semanas <strong>44.0 h</strong></span>
              <i><b style={{ width: `${(44 / 50) * 100}%` }} /></i>
            </div>
          </div>
          <Badge tone="positive">Tendencia positiva · Ejemplo</Badge>
        </Card>
      </section>

      <section className="statistics-layout statistics-layout--detail" aria-label="Distribución de juegos">
        <DistributionPanel
          overline="PREFERENCIAS"
          title="Horas por género"
          rows={byGenre}
          total={totalHours}
          valueLabel={(value) => `${value} h`}
        />
        <DistributionPanel
          overline="DÓNDE JUEGAS"
          title="Horas por plataforma"
          rows={byPlatform}
          total={totalHours}
          valueLabel={(value) => `${value} h`}
        />
      </section>

      <ProgressEvolution average={averageProgress} />
      <p className="statistics-footnote">Los gráficos y comparaciones son ilustrativos y se calculan con datos locales de demostración.</p>
    </main>
  )
}

export default StatisticsPage
