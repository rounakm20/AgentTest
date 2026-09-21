import { Link } from 'react-router-dom'

const variants = {
  primary: 'bg-neutral-900 text-white hover:bg-neutral-700',
  secondary: 'border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50',
  ghost: 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900',
}

const sizes = {
  md: 'h-9 px-3.5 text-sm',
  sm: 'h-8 px-3 text-xs',
}

/** Renders a router <Link> when `to` is passed, otherwise a <button>. */
export default function Button({ variant = 'primary', size = 'md', to, className = '', children, ...props }) {
  const classes = `inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size]} ${variants[variant]} ${className}`

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  )
}
