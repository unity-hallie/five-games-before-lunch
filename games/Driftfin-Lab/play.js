const rounds = [
  ['Motion', 'Bell islands', 'Ripple flock', 'Woven current'],
  ['Harvest', 'Thread in order', 'Lasso pearls', 'Collect in pairs'],
  ['Risk', 'Short thread', 'Poison inside', 'Cuts on contact'],
  ['Rescue', 'Drifters', 'Twins', 'Shells'],
  ['Timing', 'Live swim', 'Plan then swim', 'Tap polygon'],
]
const canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d')
const [round, pick] = document.querySelectorAll('select')
rounds.forEach(([name], i) => round.add(new Option(i + 1 + ' / ' + name)))
let fish, path, down, r, p, t, stars
function resetGame() {
  r = round.selectedIndex
  p = pick.selectedIndex
  t = 0
  trail = []
  deadline = 0
  down = false
  path = []
  fish = Array.from({ length: 5 }, (_, i) => ({ x: 100 - i * 12, y: 200 + i * 20 }))
  stars = [
    [340, 140],
    [550, 320],
    [790, 220],
  ]
  document.querySelector('#hint').textContent = [
    'Click to pull the nearest island toward a pearl.',
    'Click behind the flock to push it through pearls.',
    'Draw a current from the flock through pearls.',
  ][p]
  if (r)
    document.querySelector('#hint').textContent = [
      'Swim through pearls from left to right.',
      'Close a loop around pearls to harvest.',
      'Touch two pearls within 1.5 seconds.',
    ][p]
}
round.onchange = () => {
  pick.replaceChildren()
  rounds[round.selectedIndex].slice(1).forEach((n) => pick.add(new Option(n)))
  resetGame()
}
pick.onchange = resetGame
document.querySelector('button').onclick = resetGame
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
function point(e) {
  const box = canvas.getBoundingClientRect()
  return { x: ((e.clientX - box.left) * 900) / box.width, y: ((e.clientY - box.top) * 480) / box.height }
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  down = true
  const a = point(e)
  if (r === 4 && p === 2) {
    path.push(a)
    return
  }
  path = [a]
  if (!r && p === 0) {
    const f = fish.reduce((b, f) => (dist(f, a) < dist(b, a) ? f : b))
    f.goal = a
  }
  if (!r && p === 1)
    for (const f of fish) {
      const d = dist(f, a) || 1
      f.goal = {
        x: Math.max(12, Math.min(888, f.x + (150 * (f.x - a.x)) / d)),
        y: Math.max(12, Math.min(468, f.y + (150 * (f.y - a.y)) / d)),
      }
    }
}
canvas.onpointermove = (e) => {
  if (!(r === 4 && p === 2) && down && (!path.length || dist(point(e), path.at(-1)) > 5)) path.push(point(e))
}
canvas.onpointerup = () => (down = false)
function dot(x, y, size, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, size, 0, 7)
  c.fill()
}
function inside(x, y, poly) {
  let yes = false
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]
    if (a.y > y != b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) yes = !yes
  })
  return yes
}
let trail = [],
  deadline = 0
function tick() {
  t++
  c.clearRect(0, 0, 900, 480)
  path.forEach((a) => dot(a.x, a.y, 4, '#61ccce'))
  fish.forEach((f, i) => {
    let goal = f.goal
    if (r || p === 2) goal = i ? fish[i - 1] : path[0]
    if (r === 4)
      document.querySelector('#hint').textContent = [
        'Draw as the fish swims.',
        'Draw a loop then release to launch.',
        'Tap each corner of your route.',
      ][p]
    if (goal && !(r === 4 && p === 1 && down)) {
      const d = dist(f, goal)
      if (d > (i && (r || p === 2) ? 22 : 3)) {
        f.x += (3 * (goal.x - f.x)) / d
        f.y += (3 * (goal.y - f.y)) / d
      } else if (!i && (r || p === 2)) path.shift()
    }
    dot(f.x, f.y, i ? 9 : 14, '#ff9042')
    if (r === 3) {
      document.querySelector('#hint').textContent = [
        'Loop moving pearls.',
        'Catch both gold twins in one loop.',
        'Loop twice to crack shells.',
      ][p]
      if (!p && !i) stars.forEach((a, j) => (a[1] += Math.sin(t / 36 + j) * 1.3))
    }
    if (r === 2)
      document.querySelector('#hint').textContent = [
        'Your thread lasts 1,000 pixels. Loop close.',
        'Keep the pink spine outside each loop.',
        'Crossing the pink spine cuts your thread.',
      ][p]
    if (r === 2 && p) dot(450, 230, 28, '#ff4477')
    if (r >= 2 || (r === 1 && p === 1)) {
      if (!i && (!trail.length || dist(f, trail.at(-1)) > 6)) {
        trail.push({ ...f })
        if (r === 2 && !p && trail.length > 112) trail.shift()
        if (r === 2 && p === 2 && Math.hypot(f.x - 450, f.y - 230) < 30) trail = []
        const k = trail.findIndex((a, j) => j < trail.length - 10 && dist(a, f) < 20)
        if (k >= 0) {
          const caught = stars.filter(([x, y]) => inside(x, y, trail.slice(k)))
          if (r === 3 && p === 1 && caught.filter((a) => a[0] !== 550).length === 1) trail = []
          else if (r === 3 && p === 2) {
            stars = stars.filter((a) => !caught.includes(a) || !a[2])
            caught.forEach((a) => (a[2] = 1))
          } else if (!(r === 2 && p === 1 && inside(450, 230, trail.slice(k))))
            stars = stars.filter(([x, y]) => !inside(x, y, trail.slice(k)))
          trail = []
        }
      }
      trail.forEach((a) => dot(a.x, a.y, 2, 'white'))
    } else if (r === 1 && p === 0) {
      if (stars.length && Math.hypot(f.x - stars[0][0], f.y - stars[0][1]) < 24) stars.shift()
    } else if (r === 1) {
      if (t > deadline) stars.forEach((a) => (a[2] = 0))
      for (const a of stars)
        if (!a[2] && Math.hypot(f.x - a[0], f.y - a[1]) < 24) {
          a[2] = 1
          deadline = t + 90
          if (stars.filter((b) => b[2]).length >= 2 || stars.length === 1) stars = stars.filter((b) => !b[2])
        }
    } else stars = stars.filter(([x, y]) => dist(f, { x, y }) > 24)
  })
  stars.forEach(([x, y, on]) => dot(x, y, 12, on || (r === 3 && p === 1 && x === 550) ? 'cyan' : '#fff6ad'))
  c.fillStyle = 'white'
  c.font = '20px system-ui'
  c.fillText(stars.length ? stars.length + ' pearls left' : 'Clear!', 24, 36)
  requestAnimationFrame(tick)
}
round.onchange()
tick()
