import { useState } from 'react'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import './AchievementsPage.css'

const demoGoals = [
  {
    title: 'Completa Hades II',
    detail: 'Avanza en tu aventura actual.',
    current: 68,
    target: 100,
    unit: '%',
    category: 'Progreso',
    tone: 'cyan',
  },
  {
    title: 'Juega 10 h (semana calendario)',
    detail: 'Cuenta las horas de lunes a domingo; el gráfico muestra los últimos 7 días.',
    current: 8,
    target: 10,
    unit: 'h',
    category: 'Actividad',
    tone: 'purple',
  },
  {
    title: 'Desbloquea 50 logros',
    detail: 'Estás a ocho hitos de la meta.',
    current: 42,
    target: 50,
    unit: '',
    category: 'Colección',
    tone: 'positive',
  },
  {
    title: 'Registra 150 h de juego',
    detail: 'Suma tiempo a través de tu biblioteca.',
    current: 126,
    target: 150,
    unit: 'h',
    category: 'Actividad',
    tone: 'cyan',
  },
  {
    title: 'Completa 10 juegos',
    detail: 'Sigue avanzando con tus juegos favoritos.',
    current: 7,
    target: 10,
    unit: '',
    category: 'Progreso',
    tone: 'magenta',
  },
  {
    title: 'Prueba 5 plataformas',
    detail: 'Ya has probado cuatro plataformas; descubre una más.',
    current: 4,
    target: 5,
    unit: '',
    category: 'Colección',
    tone: 'purple',
  },
  {
    title: 'Explora 10 géneros',
    detail: 'Has probado nueve géneros; descubre uno más.',
    current: 9,
    target: 10,
    unit: '',
    category: 'Progreso',
    tone: 'positive',
  },
]

const demoAchievements = [
  {
    title: 'La primera de muchas',
    detail: 'Tu primer logro de la colección.',
    category: 'Progreso',
    rarity: 'Común',
    rarityTone: 'cyan',
    mark: '01',
    unlocked: true,
    progress: 100,
    tone: 'cyan',
  },
  {
    title: 'Coleccionista',
    detail: 'Registra una biblioteca de 18 juegos.',
    category: 'Colección',
    rarity: 'Raro',
    rarityTone: 'purple',
    mark: '18',
    unlocked: true,
    progress: 100,
    tone: 'purple',
  },
  {
    title: 'Cien horas de juego',
    detail: 'Supera las primeras 100 horas registradas.',
    category: 'Actividad',
    rarity: 'Épico',
    rarityTone: 'magenta',
    mark: '100',
    unlocked: true,
    progress: 100,
    tone: 'magenta',
  },
  {
    title: 'Jugador versátil',
    detail: 'Juega en PC, Switch, PlayStation y Xbox.',
    category: 'Exploración',
    rarity: 'Legendario',
    rarityTone: 'positive',
    mark: '4x',
    unlocked: true,
    progress: 100,
    tone: 'positive',
  },
  {
    title: 'Una aventura más',
    detail: 'Completa siete juegos de tu biblioteca.',
    category: 'Progreso',
    rarity: 'Raro',
    rarityTone: 'purple',
    mark: '07',
    unlocked: true,
    progress: 100,
    tone: 'purple',
  },
  {
    title: 'A un paso del objetivo',
    detail: 'Completa Hades II al 100%.',
    category: 'Progreso',
    rarity: 'Épico',
    rarityTone: 'magenta',
    mark: '68',
    unlocked: false,
    progress: 68,
    tone: 'magenta',
  },
  {
    title: 'Cazador de hitos',
    detail: 'Desbloquea 50 logros en total.',
    category: 'Colección',
    rarity: 'Raro',
    rarityTone: 'purple',
    mark: '42',
    unlocked: false,
    progress: 84,
    tone: 'purple',
  },
  {
    title: 'Ritmo constante',
    detail: 'Registra diez horas de juego en una semana calendario (lunes a domingo).',
    category: 'Actividad',
    rarity: 'Común',
    rarityTone: 'cyan',
    mark: '08',
    unlocked: false,
    progress: 80,
    tone: 'cyan',
  },
  {
    title: 'Nuevos horizontes',
    detail: 'Prueba diez géneros distintos.',
    category: 'Exploración',
    rarity: 'Épico',
    rarityTone: 'magenta',
    mark: '09',
    unlocked: false,
    progress: 90,
    tone: 'magenta',
  },
  {
    title: 'Sesiones sin pausa',
    detail: 'Registra 150 horas de juego.',
    category: 'Actividad',
    rarity: 'Legendario',
    rarityTone: 'positive',
    mark: '126',
    unlocked: false,
    progress: 84,
    tone: 'positive',
  },
]

const goalCategories = ['Todos', 'Progreso', 'Actividad', 'Colección']
const achievementCategories = ['Todos', 'Progreso', 'Colección', 'Actividad', 'Exploración']

function GoalCard({ goal }) {
  const currentLabel = goal.unit === '%'
    ? `${goal.current}%`
    : `${goal.current}${goal.unit ? ` ${goal.unit}` : ''}`
  const targetLabel = goal.unit === '%'
    ? `${goal.target}%`
    : `${goal.target}${goal.unit ? ` ${goal.unit}` : ''}`

  return (
    <LocalizedContent>
    <Card className={`achievement-goal achievement-goal--${goal.tone}`}>
      <div className="achievement-goal__top">
        <Badge>{goal.category}</Badge>
        <span className="achievement-goal__status"><i aria-hidden="true" />En curso</span>
      </div>
      <h3>{goal.title}</h3>
      <p>{goal.detail}</p>
      <div className="achievement-goal__progress">
        <span>Progreso</span>
        <strong>{currentLabel} <span>/ {targetLabel}</span></strong>
      </div>
      <ProgressBar
        label={`${goal.title}: ${currentLabel} de ${targetLabel}`}
        max={goal.target}
        tone={goal.tone}
        value={goal.current}
      />
    </Card>
    </LocalizedContent>
  )
}

function AchievementCard({ achievement }) {
  const progressTone = achievement.tone === 'green' ? 'positive' : achievement.tone

  return (
    <LocalizedContent>
    <Card className={`achievement-card${achievement.unlocked ? ' achievement-card--unlocked' : ' achievement-card--locked'}`}>
      <div className="achievement-card__top">
        <span className={`achievement-seal achievement-seal--${achievement.tone}`} aria-hidden="true">
          {achievement.mark}
        </span>
        <div className="achievement-card__badges">
          <Badge tone={achievement.rarityTone}>{achievement.rarity}</Badge>
          <Badge tone={achievement.unlocked ? 'positive' : 'neutral'}>
            {achievement.unlocked ? 'Desbloqueado' : 'Bloqueado'}
          </Badge>
        </div>
      </div>
      <span className="achievement-card__category">{achievement.category}</span>
      <h3>{achievement.title}</h3>
      <p>{achievement.detail}</p>
      <ProgressBar
        label={`${achievement.title}: ${achievement.progress}%`}
        tone={progressTone}
        value={achievement.progress}
      />
    </Card>
    </LocalizedContent>
  )
}

function AchievementsPage() {
  const [goalCategory, setGoalCategory] = useState('Todos')
  const [achievementCategory, setAchievementCategory] = useState('Todos')
  const [achievementStatus, setAchievementStatus] = useState('all')

  const visibleGoals = goalCategory === 'Todos'
    ? demoGoals
    : demoGoals.filter((goal) => goal.category === goalCategory)
  const visibleAchievements = demoAchievements.filter((achievement) => (
    (achievementCategory === 'Todos' || achievement.category === achievementCategory)
    && (achievementStatus === 'all'
      || (achievementStatus === 'unlocked' && achievement.unlocked)
      || (achievementStatus === 'locked' && !achievement.unlocked))
  ))

  return (
    <LocalizedContent>
    <main className="achievements-page" aria-labelledby="achievements-title">
      <header className="achievements-header">
        <div>
          <span className="achievements-overline">SUPERA TUS LÍMITES</span>
          <h1 id="achievements-title">Logros y objetivos</h1>
          <p>Reconoce cada avance y mantén tus próximas metas a la vista.</p>
        </div>
      </header>

      <section className="achievements-summary" aria-label="Resumen de logros y objetivos">
        <Card className="achievements-summary__primary">
          <span>LOGROS DESBLOQUEADOS</span>
          <strong>42<small> / 60</small></strong>
          <div className="achievements-summary__track" aria-label="42 de 60 logros desbloqueados">
            <span />
          </div>
          <p>Completa retos y amplía tu colección de logros.</p>
        </Card>
        <Card className="achievements-summary__stat">
          <span>OBJETIVOS ACTIVOS</span>
          <strong>{demoGoals.length}</strong>
          <p>Retos personales en curso</p>
        </Card>
        <Card className="achievements-summary__stat achievements-summary__stat--purple">
          <span>DESBLOQUEADOS AQUÍ</span>
          <strong>{demoAchievements.filter((achievement) => achievement.unlocked).length}</strong>
          <p>Logros destacados de tu recorrido</p>
        </Card>
      </section>

      <nav className="achievements-jump" aria-label="Secciones de logros y objetivos">
        <a href="#goals">Objetivos <span aria-hidden="true">↓</span></a>
        <a href="#achievements">Logros <span aria-hidden="true">↓</span></a>
      </nav>

      <section className="achievements-section" id="goals" aria-labelledby="goals-title">
        <div className="achievements-section__header">
          <div>
            <span className="achievements-overline">SIGUIENTE NIVEL</span>
            <h2 id="goals-title">Objetivos activos</h2>
            <p>Pequeños pasos que mantienen tu progreso en movimiento.</p>
          </div>
          <Badge>{demoGoals.length} EN CURSO</Badge>
        </div>
        <div className="achievement-filters" role="group" aria-label="Filtrar objetivos por categoría">
          {goalCategories.map((category) => (
            <button
              aria-pressed={goalCategory === category}
              className={goalCategory === category ? 'achievement-filter achievement-filter--active' : 'achievement-filter'}
              key={category}
              onClick={() => setGoalCategory(category)}
              type="button"
            >
              {category}
            </button>
          ))}
        </div>
        <p className="achievement-result-count" aria-live="polite">
          {visibleGoals.length} {visibleGoals.length === 1 ? 'objetivo' : 'objetivos'}
        </p>
        <div className="achievement-goals-grid">
          {visibleGoals.map((goal) => <GoalCard goal={goal} key={goal.title} />)}
        </div>
      </section>

      <section className="achievements-section" id="achievements" aria-labelledby="collection-title">
        <div className="achievements-section__header">
          <div>
            <span className="achievements-overline">MARCAS DE TU RECORRIDO</span>
            <h2 id="collection-title">Colección de logros</h2>
            <p>Rarezas, hitos desbloqueados y próximos desafíos.</p>
          </div>
          <Badge tone="purple">42 DESBLOQUEADOS</Badge>
        </div>
        <div className="achievement-controls">
          <div className="achievement-filters" role="group" aria-label="Filtrar logros por categoría">
            {achievementCategories.map((category) => (
              <button
                aria-pressed={achievementCategory === category}
                className={achievementCategory === category ? 'achievement-filter achievement-filter--active' : 'achievement-filter'}
                key={category}
                onClick={() => setAchievementCategory(category)}
                type="button"
              >
                {category}
              </button>
            ))}
          </div>
          <label className="achievement-status">
            <span className="achievements-visually-hidden">Estado de los logros</span>
            <select onChange={(event) => setAchievementStatus(event.target.value)} value={achievementStatus}>
              <option value="all">Todos los estados</option>
              <option value="unlocked">Desbloqueados</option>
              <option value="locked">Bloqueados</option>
            </select>
          </label>
        </div>
        <p className="achievement-result-count" aria-live="polite">
          {visibleAchievements.length} {visibleAchievements.length === 1 ? 'logro' : 'logros'} destacados
        </p>
        {visibleAchievements.length > 0 ? (
          <div className="achievement-grid">
            {visibleAchievements.map((achievement) => (
              <AchievementCard achievement={achievement} key={achievement.title} />
            ))}
          </div>
        ) : (
          <Card className="achievement-empty">
            <h3>No hay logros en esta selección</h3>
            <p>Prueba otra categoría o estado para ver más hitos.</p>
          </Card>
        )}
      </section>
    </main>
    </LocalizedContent>
  )
}

export default AchievementsPage
