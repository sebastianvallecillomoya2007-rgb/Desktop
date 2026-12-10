import { useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import './DashboardPage.css'

const metrics = [
  {
    label: 'Horas jugadas',
    value: '126',
    suffix: 'h',
    detail: 'En toda tu biblioteca',
    icon: 'clock',
    tone: 'cyan',
  },
  {
    label: 'Juegos registrados',
    value: '18',
    suffix: '',
    detail: 'En tu colección',
    icon: 'library',
    tone: 'purple',
  },
  {
    label: 'Logros desbloqueados',
    value: '42',
    suffix: '',
    detail: 'En todos tus juegos',
    icon: 'trophy',
    tone: 'green',
  },
  {
    label: 'Objetivos activos',
    value: '7',
    suffix: '',
    detail: '3 destacados aquí',
    icon: 'target',
    tone: 'cyan',
  },
]

const activityPeriods = {
  week: {
    label: 'Últimos 7 días',
    total: '12.8 h',
    max: 3,
    axis: ['3 h', '2 h', '1 h', '0'],
    points: [
      { label: 'Lun', hours: 1.2 },
      { label: 'Mar', hours: 1.8 },
      { label: 'Mié', hours: 1.4 },
      { label: 'Jue', hours: 2.1 },
      { label: 'Vie', hours: 1.9 },
      { label: 'Sáb', hours: 2.7 },
      { label: 'Dom', hours: 1.7 },
    ],
  },
  month: {
    label: 'Últimas 4 semanas',
    total: '44.0 h',
    max: 14,
    axis: ['14 h', '9 h', '4 h', '0'],
    points: [
      { label: 'Sem 1', hours: 10.1 },
      { label: 'Sem 2', hours: 11.8 },
      { label: 'Sem 3', hours: 9.3 },
      { label: 'Sem 4', hours: 12.8 },
    ],
  },
}

const gamesInProgress = [
  {
    id: 'hades-ii',
    initials: 'H2',
    name: 'Hades II',
    platform: 'PC · Roguelike',
    hours: 23,
    progress: 68,
    tone: 'cyan',
  },
  {
    id: 'the-witcher-3',
    initials: 'W3',
    name: 'The Witcher 3',
    platform: 'PC · RPG',
    hours: 61,
    progress: 92,
    tone: 'magenta',
  },
  {
    id: 'hollow-knight',
    initials: 'HK',
    name: 'Hollow Knight',
    platform: 'Switch · Aventura',
    hours: 11,
    progress: 34,
    tone: 'purple',
  },
]

const goals = [
  { title: 'Completa Hades II', value: 68, max: 100, tone: 'cyan' },
  { title: 'Juega 10 h (semana calendario)', value: 8, max: 10, tone: 'purple' },
  { title: 'Desbloquea 50 logros', value: 42, max: 50, tone: 'positive' },
]

const recentActivity = [
  {
    icon: 'trophy',
    title: 'Logro desbloqueado',
    detail: 'La primera de muchas',
    time: 'Hoy · hace 2 h',
    tone: 'green',
  },
  {
    icon: 'controller',
    title: 'Sesión registrada',
    detail: 'Hades II · 1 h 20 min',
    time: 'Ayer',
    tone: 'cyan',
  },
  {
    icon: 'library',
    title: 'Progreso actualizado',
    detail: 'The Witcher 3 · 92%',
    time: 'Hace 3 días',
    tone: 'purple',
  },
]

const iconMarkup = {
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  library: (
    <>
      <path d="M4.5 5.5h6a2 2 0 0 1 2 2v11a2 2 0 0 0-2-2h-6z" />
      <path d="M19.5 5.5h-6a2 2 0 0 0-2 2v11a2 2 0 0 1 2-2h6z" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4.5h8v4a4 4 0 0 1-8 0z" />
      <path d="M8 6H5v2a4 4 0 0 0 4 4M16 6h3v2a4 4 0 0 1-4 4M12 12.5v4M8.5 20h7M10 16.5h4" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <path d="m12 12 7-7M15 5h4v4" />
    </>
  ),
  controller: (
    <>
      <path d="M6.5 8h11a4 4 0 0 1 3.8 5.3l-1 3a2 2 0 0 1-3.2 1l-2.6-2H9.5l-2.6 2a2 2 0 0 1-3.2-1l-1-3A4 4 0 0 1 6.5 8z" />
      <path d="M7.5 10.5v4M5.5 12.5h4M16.5 11.5h.01M18.5 13.5h.01" />
    </>
  ),
}

function Icon({ name, className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconMarkup[name]}
    </svg>
  )
}

function MetricCard({ metric }) {
  return (
    <LocalizedContent>
    <Card className={`dashboard-metric dashboard-metric--${metric.tone}`}>
      <div className="dashboard-metric__top">
        <span className="dashboard-metric__icon">
          <Icon name={metric.icon} />
        </span>
      </div>
      <strong>
        {metric.value}
        <span>{metric.suffix}</span>
      </strong>
      <span className="dashboard-metric__label">{metric.label}</span>
      <small>{metric.detail}</small>
    </Card>
    </LocalizedContent>
  )
}

function ActivityChart({ period, onPeriodChange }) {
  const activity = activityPeriods[period]
  const chartDescription = activity.points
    .map(({ label, hours }) => `${label}: ${hours.toFixed(1)} horas`)
    .join('; ')

  return (
    <LocalizedContent>
    <Card as="section" className="dashboard-panel dashboard-activity" aria-labelledby="activity-title">
      <div className="dashboard-panel__heading">
        <div>
          <span className="dashboard-overline">RITMO DE JUEGO</span>
          <h2 id="activity-title">Actividad de juego</h2>
        </div>
        <label className="dashboard-period">
          <span>Periodo</span>
          <select value={period} onChange={(event) => onPeriodChange(event.target.value)}>
            <option value="week">7 días</option>
            <option value="month">4 semanas</option>
          </select>
        </label>
      </div>

      <div className="dashboard-activity__summary">
        <strong>{activity.total}</strong>
          <span>{activity.label}</span>
      </div>

      <div className="dashboard-chart">
        <div className="dashboard-chart__axis" aria-hidden="true">
          {activity.axis.map((label) => <span key={label}>{label}</span>)}
        </div>
        <div
          className="dashboard-chart__plot"
          role="img"
          aria-label={`Actividad de juego, ${activity.label}: ${chartDescription}. Total ${activity.total}.`}
        >
          <div className="dashboard-chart__grid" aria-hidden="true">
            <span /><span /><span /><span />
          </div>
          <div className="dashboard-chart__columns">
            {activity.points.map(({ label, hours }, index) => {
              const height = Math.max(8, (hours / activity.max) * 100)
              const isPeak = hours === Math.max(...activity.points.map((point) => point.hours))

              return (
                <div className="dashboard-chart__column" key={label}>
                  <span
                    className={isPeak ? 'dashboard-chart__bar dashboard-chart__bar--peak' : 'dashboard-chart__bar'}
                    style={{ '--bar-height': `${height}%`, '--bar-index': index }}
                  />
                  <small aria-hidden="true">{label}</small>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="dashboard-chart__legend">
        <span><i /> Horas registradas</span>
      </div>
    </Card>
    </LocalizedContent>
  )
}

function GoalsPanel() {
  return (
    <LocalizedContent>
    <Card as="section" className="dashboard-panel dashboard-goals" aria-labelledby="goals-title">
      <div className="dashboard-panel__heading">
        <div>
          <span className="dashboard-overline">SIGUIENTE NIVEL</span>
          <h2 id="goals-title">Objetivos activos</h2>
        </div>
        <Badge tone="purple">3 DE 7</Badge>
      </div>
      <div className="dashboard-goals__list">
        {goals.map((goal) => (
          <div className="dashboard-goal" key={goal.title}>
            <div className="dashboard-goal__heading">
              <strong>{goal.title}</strong>
              <span>{goal.value}/{goal.max}</span>
            </div>
            <ProgressBar
              value={goal.value}
              max={goal.max}
              label={`${goal.title}: ${Math.round((goal.value / goal.max) * 100)}% completado`}
              tone={goal.tone}
            />
          </div>
        ))}
      </div>
      <Link className="dashboard-panel__link" to="/logros">
        Ver todos los objetivos <span aria-hidden="true">→</span>
      </Link>
    </Card>
    </LocalizedContent>
  )
}

function GamesPanel() {
  return (
    <LocalizedContent>
    <Card as="section" className="dashboard-panel dashboard-games" aria-labelledby="games-title">
      <div className="dashboard-panel__heading">
        <div>
          <span className="dashboard-overline">CONTINÚA TU PARTIDA</span>
          <h2 id="games-title">En progreso</h2>
        </div>
        <Link className="dashboard-panel__link" to="/biblioteca">Ver biblioteca <span aria-hidden="true">→</span></Link>
      </div>
      <div className="dashboard-games__list">
        {gamesInProgress.map((game) => (
          <Link
            className={`dashboard-game dashboard-game--${game.tone}`}
            key={game.id}
            to={`/biblioteca/${game.id}`}
            aria-label={`Ver ${game.name}, ${game.progress}% de progreso`}
          >
            <span className="dashboard-game__cover" aria-hidden="true">{game.initials}</span>
            <span className="dashboard-game__body">
              <span className="dashboard-game__top">
                <strong>{game.name}</strong>
                <small>{game.hours} h</small>
              </span>
              <span className="dashboard-game__platform">{game.platform}</span>
              <ProgressBar
                value={game.progress}
                label={`${game.name}: ${game.progress}% de progreso`}
              />
            </span>
            <span className="dashboard-game__arrow" aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
    </Card>
    </LocalizedContent>
  )
}

function AchievementPanel() {
  return (
    <LocalizedContent>
    <Card as="section" className="dashboard-panel dashboard-achievement" aria-labelledby="achievement-title">
      <div className="dashboard-panel__heading">
        <div>
          <span className="dashboard-overline">TU ÚLTIMO HITO</span>
          <h2 id="achievement-title">Logro desbloqueado</h2>
        </div>
        <Badge tone="positive">+250 XP</Badge>
      </div>
      <div className="dashboard-achievement__body">
        <span className="dashboard-achievement__medal" aria-hidden="true">
          <Icon name="trophy" />
        </span>
        <div>
          <strong>La primera de muchas</strong>
          <p>Tu primer logro de la colección.</p>
        </div>
      </div>
      <Link className="dashboard-panel__link" to="/logros">
        Explorar logros <span aria-hidden="true">→</span>
      </Link>
    </Card>
    </LocalizedContent>
  )
}

function RecentActivityPanel() {
  return (
    <LocalizedContent>
    <Card as="section" className="dashboard-panel dashboard-recent" aria-labelledby="recent-title">
      <div className="dashboard-panel__heading">
        <div>
          <span className="dashboard-overline">TU HISTORIAL</span>
          <h2 id="recent-title">Actividad reciente</h2>
        </div>
      </div>
      <ol className="dashboard-recent__list">
        {recentActivity.map((item) => (
          <li className={`dashboard-recent__item dashboard-recent__item--${item.tone}`} key={item.title}>
            <span className="dashboard-recent__icon">
              <Icon name={item.icon} />
            </span>
            <div>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </div>
            <time>{item.time}</time>
          </li>
        ))}
      </ol>
    </Card>
    </LocalizedContent>
  )
}

function DashboardPage() {
  const [period, setPeriod] = useState('week')

  return (
    <LocalizedContent>
    <main className="dashboard-page" aria-labelledby="dashboard-title">
      <header className="dashboard-header">
        <div className="dashboard-header__copy">
          <span className="dashboard-overline">TU ESPACIO DE JUEGO</span>
          <h1 id="dashboard-title">Buen juego, <span>Player_07</span></h1>
          <p>Este es tu resumen de progreso y actividad.</p>
        </div>
        <div className="dashboard-header__actions">
          <Link className="button button--primary" to="/biblioteca">
            Explorar biblioteca <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <section className="dashboard-metrics" aria-label="Resumen de estadísticas">
        {metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
      </section>

      <div className="dashboard-layout dashboard-layout--overview">
        <ActivityChart period={period} onPeriodChange={setPeriod} />
        <GoalsPanel />
      </div>

      <div className="dashboard-layout dashboard-layout--details">
        <GamesPanel />
        <div className="dashboard-stack">
          <AchievementPanel />
          <RecentActivityPanel />
        </div>
      </div>
    </main>
    </LocalizedContent>
  )
}

export default DashboardPage
