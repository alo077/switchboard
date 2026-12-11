/**
 * Lightweight global cursor-reactivity and Arc-style icon click spring driver.
 * Uses one rAF-throttled pointermove listener and delegated pointerdown listener
 * so interactive surfaces and SVG icons stay responsive with zero React re-renders.
 */
export function initCursorMotion(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  let rafId = 0
  let pendingEvent: PointerEvent | null = null
  let activeMagEl: HTMLElement | null = null
  const iconTimers = new WeakMap<HTMLElement, number>()

  const resetMagnetic = (el: HTMLElement | null): void => {
    if (!el) return
    el.style.removeProperty('--mag-x')
    el.style.removeProperty('--mag-y')
  }

  const flushPointerFrame = (): void => {
    rafId = 0
    const ev = pendingEvent
    pendingEvent = null
    if (!ev || reducedQuery.matches) return

    const root = document.documentElement
    root.style.setProperty('--app-mx', `${Math.round(ev.clientX)}px`)
    root.style.setProperty('--app-my', `${Math.round(ev.clientY)}px`)

    const target = ev.target instanceof Element ? ev.target : null
    if (!target) {
      if (activeMagEl) {
        resetMagnetic(activeMagEl)
        activeMagEl = null
      }
      return
    }

    const surface = target.closest('.sb-surface') as HTMLElement | null
    if (surface) {
      const rect = surface.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        const localX = ((ev.clientX - rect.left) / rect.width) * 100
        const localY = ((ev.clientY - rect.top) / rect.height) * 100
        surface.style.setProperty('--mx', `${localX.toFixed(1)}%`)
        surface.style.setProperty('--my', `${localY.toFixed(1)}%`)
      }
    }

    const mag = target.closest('.sb-magnetic') as HTMLElement | null
    if (activeMagEl && activeMagEl !== mag) {
      resetMagnetic(activeMagEl)
      activeMagEl = null
    }
    if (mag && !mag.hasAttribute('disabled')) {
      const rect = mag.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        const dx = (ev.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
        const dy = (ev.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
        const magX = Math.max(-2.2, Math.min(2.2, dx * 2.2))
        const magY = Math.max(-2.2, Math.min(2.2, dy * 2.2))
        mag.style.setProperty('--mag-x', `${magX.toFixed(2)}px`)
        mag.style.setProperty('--mag-y', `${magY.toFixed(2)}px`)
        activeMagEl = mag
      }
    }
  }

  const onPointerMove = (ev: PointerEvent): void => {
    if (reducedQuery.matches) return
    pendingEvent = ev
    if (!rafId) {
      rafId = window.requestAnimationFrame(flushPointerFrame)
    }
  }

  const onPointerLeave = (): void => {
    if (activeMagEl) {
      resetMagnetic(activeMagEl)
      activeMagEl = null
    }
  }

  const triggerIconBurst = (ev: Event): void => {
    if (reducedQuery.matches) return
    const target = ev.target instanceof Element ? ev.target : null
    const trigger = target?.closest('[data-icon-anim]') as HTMLElement | null
    if (!trigger || trigger.hasAttribute('disabled')) return

    const existingTimer = iconTimers.get(trigger)
    if (existingTimer) {
      window.clearTimeout(existingTimer)
    }

    trigger.classList.remove('sb-icon-active')
    // Force layout flush so rapid clicks replay the spring keyframe
    void trigger.offsetWidth
    trigger.classList.add('sb-icon-active')

    const timer = window.setTimeout(() => {
      trigger.classList.remove('sb-icon-active')
      iconTimers.delete(trigger)
    }, 440)
    iconTimers.set(trigger, timer)
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('pointerleave', onPointerLeave, { passive: true })
  window.addEventListener('blur', onPointerLeave)
  document.addEventListener('pointerdown', triggerIconBurst, { passive: true })

  return () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId)
    }
    resetMagnetic(activeMagEl)
    activeMagEl = null
    window.removeEventListener('pointermove', onPointerMove)
    document.removeEventListener('pointerleave', onPointerLeave)
    window.removeEventListener('blur', onPointerLeave)
    document.removeEventListener('pointerdown', triggerIconBurst)
  }
}
