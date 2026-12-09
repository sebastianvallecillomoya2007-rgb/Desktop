import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'

function RoutePlaceholder({ title }) {
  return (
    <main className="route-placeholder">
      <Card className="route-placeholder__card">
        <div className="route-placeholder__meta">
          <span className="route-placeholder__brand">
            <span className="route-placeholder__marker" aria-hidden="true" />
            GameTracker
          </span>
          <Badge tone="cyan">DEMO</Badge>
        </div>
        <h1>{title}</h1>
        <p>Esta pantalla se desarrollará en una fase posterior.</p>
      </Card>
    </main>
  )
}

export default RoutePlaceholder
