export function AnimatedGhostIcon({
  className = 'h-4 w-4'
}: {
  className?: string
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
      className={`${className} sb-icon sb-ghost-svg overflow-visible`}
      aria-hidden="true"
    >
      <g className="sb-ghost-body">
        <path d="M5 10a7 7 0 0 1 14 0v10.5l-2.3-1.8-2.3 1.8-2.4-1.8-2.4 1.8-2.3-1.8L5 20.5Z" />
      </g>
      <g className="sb-ghost-eyes">
        <path d="M9.5 9.2v2" />
        <path d="M14.5 9.2v2" />
      </g>
    </svg>
  )
}
