const $ = (s) => document.querySelector(s),
  panel = $('#controls'),
  out = $('#out')
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
function field(key, label, value, options) {
  let elem = Array.isArray(options)
    ? '<select>' +
      options
        .map(
          (x) =>
            '<option ' +
            (value === x ? 'selected' : '') +
            '>' +
            esc(x) +
            '</option>',
        )
        .join('') +
      '</select>'
    : options === 'area'
      ? '<textarea maxlength="12000">' + esc(value) + '</textarea>'
      : '<input ' +
        (options
          ? 'type="range" min="' +
            options.min +
            '" max="' +
            options.max +
            '" step="' +
            (options.step || 1) +
            '"'
          : 'maxlength="90"') +
        ' value="' +
        esc(value) +
        '">'
  const el = document.createElement('label')
  el.innerHTML =
    label + (options?.min != null ? '<output></output>' : '') + elem
  panel.append(el)
  const input = el.lastElementChild
  input.id = key
  input.oninput = () => {
    if (el.querySelector('output'))
      el.querySelector('output').value = input.value
    render()
  }
  if (el.querySelector('output')) el.querySelector('output').value = input.value
}
const slider = (key, label, v, min, max, step = 1) =>
  field(key, label, v, { min, max, step })
const val = (k) => $('#' + k).value,
  num = (k) => +val(k)
const hero = (t, v) =>
  '<small>' + esc(t) + '</small><strong>' + esc(v) + '</strong>'
const bar = (label, x, max = 100, display = x) =>
  '<div class="line"><span>' +
  esc(label) +
  '</span><span>' +
  esc(display) +
  '</span></div><i><b style="width:' +
  Math.min(100, Math.max(0, (100 * x) / (max || 1))) +
  '%"></b></i>'
const button = (label, fn, host = panel) => {
  let b = document.createElement('button')
  b.textContent = label
  b.onclick = fn
  host.append(b)
  return b
}
const sum = (a) => a.reduce((x, y) => x + y, 0)
function rng(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function graph(arrays) {
  const lo = Math.min(...arrays.flat()),
    hi = Math.max(...arrays.flat())
  return (
    '<svg viewBox="0 0 500 170" role="img" aria-label="Series from first to last observation">' +
    [20, 85, 150]
      .map((y) => '<path stroke="#39505e" d="M0 ' + y + 'h500"/>')
      .join('') +
    arrays
      .map(
        (a, i) =>
          '<polyline fill="none" stroke="' +
          ['#96efd1', '#ffb684', '#9db5ff'][i] +
          '" stroke-width="3" points="' +
          a
            .map((x, j) =>
              [
                5 + (490 * j) / Math.max(1, a.length - 1),
                150 - (130 * (x - lo)) / (hi - lo || 1),
              ].join(','),
            )
            .join(' ') +
          '"/>',
      )
      .join('') +
    '</svg>'
  )
}
$('#reset').onclick = () => location.reload()

let items = [
  ['Desk lamp', 35, 48],
  ['Keyboard', 75, 96],
  ['Camera', 470, 120],
  ['Headphones', 110, 12],
]
const storageKey = 'swiftstock.inventory.v1'
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  if (
    Array.isArray(saved) &&
    saved.every(
      (a) =>
        Array.isArray(a) &&
        typeof a[0] === 'string' &&
        Number.isFinite(a[1]) &&
        Number.isFinite(a[2]),
    )
  )
    items = saved
} catch {}
slider('idle', 'Minimum idle days', 45, 0, 180)
slider('fees', 'Marketplace fee (%)', 10, 0, 30)
field('name', 'New item', 'Monitor')
slider('price', 'Estimated price · $', 150, 5, 1000, 5)
slider('days', 'Days idle', 60, 0, 730)
button('Clear inventory', () => {
  if (confirm('Clear all items saved on this browser?')) {
    items = []
    render()
  }
})
button('Add item', () => {
  if (val('name').trim()) {
    items.push([val('name'), num('price'), num('days')])
    render()
  }
})
function render() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items))
  } catch {
    out.textContent = 'Storage unavailable'
  }

  const list = items
    .filter((x) => x[2] >= num('idle'))
    .sort((a, b) => b[1] - a[1])
  out.innerHTML =
    hero(
      'Estimated net resale',
      '$' + (sum(list.map((x) => x[1])) * (1 - num('fees') / 100)).toFixed(2),
    ) +
    '<small>' +
    list.length +
    ' of ' +
    items.length +
    ' items qualify</small>' +
    list
      .map(([n, p, d]) => bar(n + ' · ' + d + ' days', p, list[0][1], '$' + p))
      .join('')
  out.insertAdjacentHTML('beforeend', '<h2>Inventory</h2>')
  items.forEach(([name, price, days], i) => {
    const row = document.createElement('p')
    row.textContent = name + ' · $' + price + ' · ' + days + ' days '
    button(
      'Copy to form',
      () => {
        $('#name').value = name
        $('#price').value = price
        $('#days').value = days
        $('#price').oninput()
        $('#days').oninput()
        $('#name').focus()
      },
      row,
    )
    button(
      'Remove',
      () => {
        items.splice(i, 1)
        render()
      },
      row,
    )
    out.append(row)
  })
}

render()
