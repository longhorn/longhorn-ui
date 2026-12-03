import { healthyVolume, inProgressVolume, degradedVolume, faultedVolume } from './filter'

export const CLUSTER_STATE = {
  HEALTHY: 'healthy',
  IN_PROGRESS: 'inProgress',
  DEGRADED: 'degraded',
  FAULTED: 'faulted',
}

export const CLUSTER_STATE_BADGE_COLORS = {
  healthy: '#27AE5F',
  inProgress: '#78C9CF',
  degraded: '#F1C40F',
  faulted: '#F15354',
}

const FAVICON_SIZE = 32
const BADGE_RADIUS = 7
const BADGE_CENTER = FAVICON_SIZE - BADGE_RADIUS

let lastDrawnState = null
let lastDrawnHref = null

export function getClusterState(volumes) {
  if (!volumes || volumes.length === 0) {
    return null
  }
  if (faultedVolume(volumes).length > 0) {
    return CLUSTER_STATE.FAULTED
  }
  if (degradedVolume(volumes).length > 0) {
    return CLUSTER_STATE.DEGRADED
  }
  if (inProgressVolume(volumes).length > 0) {
    return CLUSTER_STATE.IN_PROGRESS
  }
  if (healthyVolume(volumes).length > 0) {
    return CLUSTER_STATE.HEALTHY
  }
  return null
}

export function drawBadgedFavicon(logoSrc, state) {
  return new Promise((resolve) => {
    const color = CLUSTER_STATE_BADGE_COLORS[state]
    if (!color || typeof document === 'undefined' || typeof Image === 'undefined') {
      resolve(null)
      return
    }
    if (state === lastDrawnState && lastDrawnHref) {
      resolve(lastDrawnHref)
      return
    }
    const image = new Image()
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = FAVICON_SIZE
        canvas.height = FAVICON_SIZE
        const context = canvas.getContext('2d')
        if (!context) {
          resolve(null)
          return
        }
        context.drawImage(image, 0, 0, FAVICON_SIZE, FAVICON_SIZE)
        context.beginPath()
        context.arc(BADGE_CENTER, BADGE_CENTER, BADGE_RADIUS, 0, Math.PI * 2)
        context.fillStyle = color
        context.fill()
        context.lineWidth = 2
        context.strokeStyle = '#FFFFFF'
        context.stroke()
        lastDrawnState = state
        lastDrawnHref = canvas.toDataURL('image/png')
        resolve(lastDrawnHref)
      } catch {
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = logoSrc
  })
}
