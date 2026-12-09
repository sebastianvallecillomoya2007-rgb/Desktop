function Badge({ tone = 'neutral', className = '', ...props }) {
  const classes = ['badge', `badge--${tone}`, className]
    .filter(Boolean)
    .join(' ')

  return <span className={classes} {...props} />
}

export default Badge
