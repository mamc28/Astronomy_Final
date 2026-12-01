const views = {
  summer: {
    direction: 'Facing northeast (NE)',
    era: 'Modern sightline · schematic',
    stone: 'Heel Stone',
    description: 'Looking northeast from the circle’s center, the midsummer Sun rises just left of the Heel Stone.',
    sky: ['#23384e', '#687c8a', '#e6a880'],
    ground: ['#536050', '#1e2926'],
  },
  winter: {
    direction: 'Facing southwest (SW)',
    era: 'Prehistoric reconstruction · schematic',
    stone: 'Tallest trilithon · reconstructed',
    description: 'Looking southwest, the midwinter Sun would have set between the uprights of the tallest trilithon. Only one upright still stands.',
    sky: ['#242840', '#755773', '#df906b'],
    ground: ['#514859', '#222731'],
  },
}

const canvas = document.querySelector('#horizon')
const context = canvas.getContext('2d')
const scene = document.querySelector('#scene')
const map = document.querySelector('#map')
const mapDescription = map.getAttribute('aria-label')
const timeline = document.querySelector('#timeline')
const play = document.querySelector('#play')
const pause = document.querySelector('#pause')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const duration = 6000
const sunRadius = 18

let mode = 'summer'
let progress = 0
let frame = null
let lastTime = null

function sunVerticalOffset() {
  return mode === 'summer' ? 9 - 138 * progress : -110 + 137 * progress
}

function polygon(points, color) {
  context.beginPath()
  context.moveTo(...points[0])
  for (const point of points.slice(1)) context.lineTo(...point)
  context.closePath()
  context.fillStyle = color
  context.fill()
}

function draw() {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!context || !width || !height) return

  const ratio = window.devicePixelRatio || 1
  const pixelWidth = Math.round(width * ratio)
  const pixelHeight = Math.round(height * ratio)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0)

  const view = views[mode]
  const horizon = height * .64
  const scale = Math.min(width / 650, height / 350)
  const middle = width / 2
  const summer = mode === 'summer'
  const sunX = middle + (summer ? -8 + 26 * progress : -13 + 26 * progress) * scale
  const sunY = horizon + sunVerticalOffset() * scale
  const radius = sunRadius * scale

  const sky = context.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, view.sky[0])
  sky.addColorStop(.66, view.sky[1])
  sky.addColorStop(1, view.sky[2])
  context.fillStyle = sky
  context.fillRect(0, 0, width, horizon)

  context.save()
  context.beginPath()
  context.rect(0, 0, width, horizon)
  context.clip()
  const glow = context.createRadialGradient(sunX, sunY, radius, sunX, sunY, radius * 5)
  glow.addColorStop(0, '#ffdb8b74')
  glow.addColorStop(1, '#ffdb8b00')
  context.fillStyle = glow
  context.fillRect(0, 0, width, horizon)
  context.beginPath()
  context.arc(sunX, sunY, radius, 0, Math.PI * 2)
  context.fillStyle = '#ffdf9c'
  context.fill()
  context.restore()

  const ground = context.createLinearGradient(0, horizon, 0, height)
  ground.addColorStop(0, view.ground[0])
  ground.addColorStop(1, view.ground[1])
  context.fillStyle = ground
  context.fillRect(0, horizon, width, height - horizon)
  context.fillStyle = '#fcdfba85'
  context.fillRect(0, horizon, width, 1)

  // Draw only the stones needed to identify each sightline.
  context.save()
  context.translate(middle, horizon)
  context.scale(scale, scale)
  if (summer) {
    polygon([[24, 9], [30, -48], [42, -89], [61, -103], [81, -87], [94, -39], [94, 11]], '#303837')
    polygon([[61, -103], [81, -87], [94, -39], [94, 11], [75, 7], [76, -48]], '#222b2d')
    polygon([[30, -48], [42, -89], [61, -103], [49, -68], [46, -43]], '#525754')
  } else {
    polygon([[-94, 18], [-91, -108], [-83, -143], [-39, -142], [-32, 19]], '#32353b')
    polygon([[35, 19], [39, -143], [83, -144], [91, -92], [96, 18]], '#32353b')
    polygon([[-99, -139], [-96, -167], [-75, -176], [86, -173], [99, -162], [99, -139], [60, -135], [-61, -136]], '#44424a')
    polygon([[-91, -108], [-83, -137], [-69, -137], [-74, 17], [-94, 18]], '#46464e')
    polygon([[67, -137], [83, -137], [91, -92], [96, 18], [78, 16]], '#252c33')
  }
  context.restore()
}

function setProgress(value) {
  progress = value
  const percentage = Math.round(value * 100)
  timeline.value = percentage
  const offset = sunVerticalOffset()
  let position = 'crossing the horizon'
  if (offset <= -sunRadius) position = 'above the horizon'
  if (offset >= sunRadius) position = 'below the horizon'
  const valueText = `${percentage} percent, Sun ${position}`
  if (timeline.getAttribute('aria-valuetext') !== valueText) {
    timeline.setAttribute('aria-valuetext', valueText)
  }
  draw()
}

function stop() {
  if (frame !== null) cancelAnimationFrame(frame)
  frame = null
  lastTime = null
  // Keep the just-used control focusable throughout playback and after it ends.
  play.setAttribute('aria-disabled', 'false')
  pause.setAttribute('aria-disabled', 'true')
}

function tick(time) {
  const elapsed = lastTime === null ? 0 : time - lastTime
  lastTime = time
  setProgress(Math.min(1, progress + elapsed / duration))
  if (progress >= 1) {
    stop()
    return
  }
  frame = requestAnimationFrame(tick)
}

function selectView(value) {
  stop()
  mode = value
  const view = views[mode]
  scene.dataset.mode = mode
  map.dataset.mode = mode
  const selectedEndpoint = mode === 'summer' ? 'Northeast sunrise' : 'Southwest sunset'
  map.setAttribute('aria-label', `${mapDescription} ${selectedEndpoint} is highlighted.`)
  document.querySelector('#direction').textContent = view.direction
  document.querySelector('#era').textContent = view.era
  document.querySelector('#stone-label').textContent = view.stone
  document.querySelector('#description').textContent = view.description
  setProgress(0)
}

for (const radio of document.querySelectorAll('input[name="mode"]')) {
  radio.addEventListener('change', () => {
    if (radio.checked) selectView(radio.value)
  })
}

play.addEventListener('click', () => {
  if (frame !== null) return
  if (reducedMotion.matches) {
    setProgress(progress === 1 ? 0 : Math.min(1, progress + .25))
    return
  }
  if (progress === 1) setProgress(0)
  play.setAttribute('aria-disabled', 'true')
  pause.setAttribute('aria-disabled', 'false')
  frame = requestAnimationFrame(tick)
})

pause.addEventListener('click', () => {
  if (frame !== null) stop()
})
document.querySelector('#reset').addEventListener('click', () => {
  stop()
  setProgress(0)
})
timeline.addEventListener('input', () => {
  stop()
  setProgress(Number(timeline.value) / 100)
})

function updateMotionPreference() {
  stop()
  play.textContent = reducedMotion.matches ? 'Step' : 'Play'
}
reducedMotion.addEventListener('change', updateMotionPreference)
new ResizeObserver(draw).observe(canvas)
selectView(document.querySelector('input[name="mode"]:checked').value)
updateMotionPreference()
