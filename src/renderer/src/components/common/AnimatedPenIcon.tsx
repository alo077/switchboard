export function AnimatedPenIcon({
  className = 'h-3.5 w-3.5',
  active = false
}: {
  className?: string
  active?: boolean
}): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} sb-pen-svg overflow-visible ${active ? 'sb-pen-extended' : ''}`}
      aria-hidden="true"
    >
      <g className="sb-pen-clicker">
        <path d="m17.8 3.4 2.8 2.8" />
        <path d="m17.8 6.2 1.4-1.4" />
      </g>
      <g className="sb-pen-tip">
        <path d="M8.1 12.9 5.3 18.7l5.8-2.8" />
        <path d="m6.1 17.9-1.7 1.7" />
      </g>
      <g className="sb-pen-barrel">
        <path d="m15.8 4.6 3.6 3.6-8 8-3.6-3.6Z" />
        <path d="m15.9 8.1-3.4 3.4" />
      </g>
    </svg>
  )
}
