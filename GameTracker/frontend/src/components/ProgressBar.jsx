function ProgressBar({ value = 0, max = 100, label = 'Progreso', tone = 'cyan' }) {
  const numericMax = Number(max)
  const safeMax = Number.isFinite(numericMax) && numericMax > 0
    ? numericMax
    : 100
  const numericValue = Number(value)
  const safeValue = Number.isFinite(numericValue)
    ? Math.min(Math.max(numericValue, 0), safeMax)
    : 0
  const percentage = Math.round((safeValue / safeMax) * 100)

  return (
    <div
      className={`progress progress--${tone}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={safeValue}
      aria-valuetext={`${percentage}%`}
    >
      <div className="progress__track">
        <div
          className="progress__fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="progress__value" aria-hidden="true">
        {percentage}%
      </span>
    </div>
  )
}

export default ProgressBar
