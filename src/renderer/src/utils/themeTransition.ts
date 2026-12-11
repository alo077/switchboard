let lastOrigin: { x: number; y: number } | null = null

export function setThemeTransitionOrigin(x: number, y: number): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  lastOrigin = { x, y }
}

function applyDomTheme(resolved: 'dark' | 'light'): void {
  const root = document.documentElement
  root.dataset.theme = resolved
  root.classList.toggle('dark', resolved === 'dark')
  root.classList.toggle('light', resolved === 'light')
  root.style.colorScheme = resolved
}

export function applyThemeWithTransition(resolved: 'dark' | 'light', animate: boolean): void {
  const root = document.documentElement
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (
    !animate ||
    reduced ||
    root.dataset.theme === resolved ||
    typeof document.startViewTransition !== 'function'
  ) {
    lastOrigin = null
    applyDomTheme(resolved)
    return
  }

  const origin = lastOrigin ?? { x: window.innerWidth - 64, y: 26 }
  lastOrigin = null

  const { x, y } = origin
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  root.classList.add('sb-theme-animating')
  const transition = document.startViewTransition(() => {
    applyDomTheme(resolved)
  })

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 560,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      )
    })
    .catch(() => {
      // ignore interrupted view transitions
    })

  transition.finished
    .catch(() => {})
    .finally(() => {
      root.classList.remove('sb-theme-animating')
    })
}
