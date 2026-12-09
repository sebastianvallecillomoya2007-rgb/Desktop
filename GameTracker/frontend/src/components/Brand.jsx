import { Link } from 'react-router-dom'

function Brand({ footer = false }) {
  return (
    <Link
      className={`brand${footer ? ' brand--footer' : ''}`}
      to="/"
      aria-label="GameTracker, inicio"
    >
      <span className="brand__mark" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <span className="brand__name">
        GAME<span>TRACKER</span>
      </span>
    </Link>
  )
}

export default Brand
