import { Link } from 'react-router-dom'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import { demoGames } from '../data/demoGames.js'
import './ProfilePage.css'

const featuredGameIds = ['hades-ii', 'the-witcher-3', 'hollow-knight']
const featuredAchievements = [
  { title: 'La primera de muchas', rarity: 'Común', tone: 'cyan', mark: '01' },
  { title: 'Jugador versátil', rarity: 'Legendario', tone: 'positive', mark: '4x' },
  { title: 'Cien horas de juego', rarity: 'Épico', tone: 'magenta', mark: '100' },
]

const activity = [
  { title: 'Logro desbloqueado', detail: 'La primera de muchas', time: 'Hoy · hace 2 h', tone: 'green' },
  { title: 'Sesión registrada', detail: 'Hades II · 1 h 20 min', time: 'Ayer', tone: 'cyan' },
  { title: 'Progreso actualizado', detail: 'The Witcher 3 · 92%', time: 'Hace 3 días', tone: 'purple' },
]

function ProfilePage() {
  const games = featuredGameIds
    .map((id) => demoGames.find((game) => game.id === id))
    .filter(Boolean)

  return (
    <main className="profile-page" aria-labelledby="profile-title">
      <header className="profile-hero">
        <div className="profile-hero__identity">
          <div className="profile-avatar" aria-hidden="true">P7</div>
          <div>
            <span className="profile-overline">PERFIL DE JUGADOR · DEMO</span>
            <h1 id="profile-title">Player_07</h1>
            <p>Tu recorrido de juego, tus hitos y tus próximos retos.</p>
            <div className="profile-hero__badges">
              <Badge tone="purple">Nivel 24</Badge>
              <Badge tone="magenta">Rango Platino</Badge>
              <Badge tone="cyan">18 juegos</Badge>
            </div>
          </div>
        </div>
        <Card className="profile-level">
          <div className="profile-level__heading">
            <span>PROGRESO DE NIVEL</span>
            <strong>720 <small>/ 1.000 XP</small></strong>
          </div>
          <ProgressBar label="Progreso al siguiente nivel" max={1000} value={720} tone="purple" />
          <p>280 XP para alcanzar el nivel 25</p>
        </Card>
      </header>

      <section className="profile-stats" aria-label="Estadísticas del jugador">
        <Card className="profile-stat">
          <span>HORAS JUGADAS</span>
          <strong>126<small> h</small></strong>
          <p>En toda tu biblioteca</p>
        </Card>
        <Card className="profile-stat profile-stat--purple">
          <span>JUEGOS</span>
          <strong>18</strong>
          <p>En tu colección</p>
        </Card>
        <Card className="profile-stat profile-stat--green">
          <span>LOGROS</span>
          <strong>42</strong>
          <p>Desbloqueados</p>
        </Card>
        <Card className="profile-stat profile-stat--magenta">
          <span>POSICIÓN</span>
          <strong>#7</strong>
          <p>En el ranking global demo</p>
        </Card>
      </section>

      <div className="profile-layout">
        <div className="profile-layout__main">
          <Card className="profile-panel profile-favorites">
            <div className="profile-panel__heading">
              <div>
                <span className="profile-overline">AHORA EN TU PARTIDA</span>
                <h2>Juegos destacados</h2>
              </div>
              <Link to="/biblioteca">Ver biblioteca <span aria-hidden="true">→</span></Link>
            </div>
            <div className="profile-game-list">
              {games.map((game) => (
                <Link
                  className={`profile-game profile-game--${game.tone}`}
                  key={game.id}
                  to={`/biblioteca/${game.id}`}
                >
                  <span className="profile-game__mark" aria-hidden="true">{game.initials}</span>
                  <span className="profile-game__copy">
                    <strong>{game.title}</strong>
                    <small>{game.platform} · {game.genre}</small>
                  </span>
                  <span className="profile-game__progress">{game.progress}%</span>
                  <span className="profile-game__arrow" aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="profile-panel profile-achievements">
            <div className="profile-panel__heading">
              <div>
                <span className="profile-overline">HITOS DESTACADOS</span>
                <h2>Logros recientes</h2>
              </div>
              <Link to="/logros">Ver colección <span aria-hidden="true">→</span></Link>
            </div>
            <div className="profile-achievement-list">
              {featuredAchievements.map((achievement) => (
                <div className="profile-achievement" key={achievement.title}>
                  <span className={`profile-achievement__mark profile-achievement__mark--${achievement.tone}`}>
                    {achievement.mark}
                  </span>
                  <span className="profile-achievement__copy">
                    <strong>{achievement.title}</strong>
                    <small>{achievement.rarity}</small>
                  </span>
                  <span className="profile-achievement__check" aria-label="Desbloqueado">✓</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="profile-layout__side">
          <Card className="profile-panel profile-about">
            <span className="profile-overline">SOBRE EL JUGADOR</span>
            <h2>Enfocado en el siguiente reto</h2>
            <p>Perfil ficticio de demostración. Juega, descubre y registra cada avance en GameTracker.</p>
            <div className="profile-about__meta">
              <span><i aria-hidden="true" /> Activo recientemente</span>
              <span>Miembro desde 2024 · Demo</span>
            </div>
          </Card>
          <Card className="profile-panel profile-history">
            <div className="profile-panel__heading">
              <div>
                <span className="profile-overline">ÚLTIMOS MOVIMIENTOS</span>
                <h2>Actividad</h2>
              </div>
              <Badge tone="cyan">DEMO</Badge>
            </div>
            <ol>
              {activity.map((item) => (
                <li className={`profile-history__item profile-history__item--${item.tone}`} key={item.title}>
                  <span className="profile-history__marker" aria-hidden="true" />
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.detail}</p>
                    <time>{item.time}</time>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
          <Card className="profile-goals">
            <div className="profile-goals__top">
              <span className="profile-overline">SIGUIENTE NIVEL</span>
              <Badge tone="positive">7 ACTIVOS</Badge>
            </div>
            <strong>Tu siguiente hito</strong>
            <p>Desbloquea 50 logros para completar uno de tus objetivos.</p>
            <ProgressBar label="Progreso para desbloquear 50 logros" max={50} value={42} tone="positive" />
            <Link to="/logros">Ver objetivos <span aria-hidden="true">→</span></Link>
          </Card>
        </div>
      </div>
      <p className="profile-footnote">La información del perfil corresponde a un jugador ficticio de demostración.</p>
    </main>
  )
}

export default ProfilePage
