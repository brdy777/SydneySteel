'use strict'

// Keep the same GeoJSON source and feature selection when recolouring the map.
const appearance = document.createElement('div')
appearance.id = 'appearance'
appearance.className = 'float'
appearance.innerHTML = `
  <select id="theme" aria-label="Map theme" title="Map theme">
    <option value="dark">Dark</option>
    <option value="paper">Paper</option>
    <option value="coast">Coast</option>
  </select>
  <button id="dimension" aria-label="3D view" aria-pressed="false">3D</button>
  <span class="float" id="heights" hidden>Illustrative heights</span>`
document.body.append(appearance)
const theme = $('theme')
const dimension = $('dimension')
theme.value = mapTheme
theme.disabled = dimension.disabled = true
theme.onchange = () => {
  mapTheme = theme.value
  document.documentElement.dataset.theme = mapTheme
  try { localStorage.setItem('sydney.theme',mapTheme) } catch {}
  for (const layer of atlasStyle().layers) {
    for (const [key,value] of Object.entries(layer.paint)) {
      if (key.endsWith('-color')) map.setPaintProperty(layer.id,key,value)
    }
  }
}
function syncDimension() {
  const raised = map.getPitch() > 0
  dimension.title = raised ? 'Return to 2D' : 'Tilt the map and show buildings in 3D'
  dimension.setAttribute('aria-pressed',String(raised))
  $('heights').hidden = !raised
  map.setLayoutProperty('volumes','visibility',raised ? 'visible' : 'none')
}
dimension.onclick = () => {
  map.easeTo({pitch:map.getPitch() > 0 ? 0 : 52,duration:550})
}
map.once('load',() => {
  theme.disabled = dimension.disabled = false
  syncDimension()
  map.on('pitch',() => {
    if ((map.getPitch() > 0) !== (dimension.getAttribute('aria-pressed') === 'true')) syncDimension()
  })
})
