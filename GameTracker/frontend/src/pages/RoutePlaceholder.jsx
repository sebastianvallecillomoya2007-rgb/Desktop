import Card from '../components/Card.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'

function RoutePlaceholder({ title }) {
  return (
    <LocalizedContent>
    <main className="route-placeholder">
      <Card className="route-placeholder__card">
        <div className="route-placeholder__meta">
          <span className="route-placeholder__brand">
            <span className="route-placeholder__marker" aria-hidden="true" />
            GameTracker
          </span>
        </div>
        <h1>{title}</h1>
        <p>No encontramos esta página.</p>
      </Card>
    </main>
    </LocalizedContent>
  )
}

export default RoutePlaceholder
