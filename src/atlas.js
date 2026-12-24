'use strict'

const $ = id => document.getElementById(id)
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
const icon = key => '<i data-lucide="' + key + '" aria-hidden="true"></i>'
const button = (id, key, title, text='') => '<button id="' + id + '" title="' + title +
  '" aria-label="' + title + '" class="' + (text ? '' : 'icon') + '">' + icon(key) + text + '</button>'
const icons = () => lucide.createIcons()
const external = (url,label) => '<a href="' + escapeText(url) + '" target="_blank" rel="noopener noreferrer">' +
  escapeText(label) + icon('arrow-up-right') + '</a>'
const shortDate = r => /^\d{4}-\d\d-\d\d$/.test(r.date)
  ? new Date(r.date + 'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
  : r.date
const formatSize = n => n >= 1048576 ? (n/1048576).toFixed(1) + ' MB' : Math.ceil(n/1024) + ' KB'
const entry = id => atlasLibrary.find(r => r.id === id)
const matchesType = (r,type) => !type || ({
  Photos:['Photo','Postcard','Aerial'], Maps:['Map'], PDFs:['PDF'], Records:['Record']
}[type] || [type]).includes(r.kind)
const matchesDate = (r,period) => period === 'all' || (period === 'unknown' ? !r.start :
  period === 'early' ? r.start && r.start < 1900 : r.start && r.start <= +period+9 && r.end >= +period)
const small = matchMedia('(max-width:900px)')
const highlights = ['plan-1934','rcaf','ns-5092-1','bi-77-620-754-scan','ns-1289-1','bi-89-501-18696',
  'EPS1980','federal','air-2006','survey','air-2024','wm-park']
const preferred = ['federal','air-2006','EPS1980','plan-1934','plan-1265','plan-1639','plan-1966','survey','air-2024']
const mapType = r => r.bounds ? 'Imagery' : AtlasMap.hasModel(r.scene) ? '3D models' :
  r.scene?.startsWith('roads-') ? 'Roads' : 'Plans'
const priority = (r,list) => list.includes(r.id) ? list.indexOf(r.id) : list.length
const state = {view:'library', period:'all', savedOnly:false,
  ids:{library:'plan-1934', map:'federal', selection:null}, scope:'local'}
let results = [], active, activeView, noticeTimer, generation = 0, stopViewer = () => {}
let picks = new Map()
const removedNotes = new Map()
const storeKey = 'sydney-atlas.selection.v1'
try {
  const saved = JSON.parse(localStorage.getItem(storeKey) || '[]')
  picks = new Map(saved.filter(([id,note]) => entry(id) && typeof note === 'string'))
} catch {notify('Your saved selection could not be read. Export your work before leaving.')}

function notify(message) {
  clearTimeout(noticeTimer)
  $('notice').hidden = false
  $('notice').textContent = message
  noticeTimer = setTimeout(() => { $('notice').hidden = true },4500)
}
function persist() {
  try { localStorage.setItem(storeKey,JSON.stringify([...picks])) }
  catch { notify('Storage unavailable. Export this selection before leaving.') }
}
function exportRows() {
  const shown = new Set(results.map(r => r.id))
  return [...picks].filter(([id]) => shown.has(id))
}
function counts() {
  $('savedCount').value = picks.size
  $('savedCount').classList.toggle('active',!!picks.size)
  if (state.view !== 'selection') return
  const total = results.length
  $('export').disabled = $('files').disabled = !total
  $('exportScope').textContent = !total ? 'No sources to export in this view' :
    total !== picks.size ? 'Export the ' + total + ' shown here · ' + picks.size + ' saved in total' :
    total === 1 ? 'Export this source and your notes' : 'Export all ' + total + ' selected sources and notes'
  $('export').title = 'Save the displayed sources and notes as JSON'
}
function toggle(id) {
  if (picks.has(id)) {
    removedNotes.set(id,picks.get(id))
    picks.delete(id)
  } else picks.set(id,removedNotes.get(id) || '')
  persist()
  counts()
  if (state.view === 'selection' || (state.view === 'map' && state.savedOnly)) {
    refresh()
    return
  }
  const mark = $('list').querySelector('[data-mark="' + id + '"]')
  if (mark) {
    mark.setAttribute('aria-pressed',picks.has(id))
    mark.title = picks.has(id) ? 'Remove from selection' : 'Select source'
    mark.setAttribute('aria-label',mark.title + ' · ' + entry(id).title)
  }
  if (active?.id === id) updateSelect()
}

function jsonDownload(data,name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href),2000)
}
$('export').onclick = () => {
  const sources = exportRows().map(([id,memo]) => ({...entry(id),memo}))
  jsonDownload({project:'Sydney Atlas',sources},'Sydney-Atlas-selection.json')
}
$('files').hidden = !window.desk?.copySelection
$('files').onclick = async () => {
  $('files').disabled = true
  try {
    const output = await window.desk.copySelection(exportRows())
    if (output) notify('Saved ' + output.count + ' files and source notes in ' + output.folder)
  } catch (error) {notify('Could not copy this selection. ' + error.message)}
  finally {counts()}
}

const periods = [['all','All dates'],['early','Pre-1900'],
  ...Array.from({length:13},(_,i) => [String(1900+i*10),(1900+i*10)+'s']),['unknown','Undated']]
$('decades').innerHTML = periods.map(([period,label]) =>
  '<button data-period="' + period + '">' + label + '</button>').join('')
const periodName = () => periods.find(([value]) => state.period === value)[1]
const crossesDecades = r => Math.floor(r.start/10) !== Math.floor(r.end/10)
const exactSearch = () => $('search').value.split(/\s+/).find(term => /^\d{4}$/.test(term)) || ''
function setPeriod(period) {
  state.period = period
  const year = Number(exactSearch())
  if (year && !matchesDate({start:year,end:year},period)) $('search').value = ''
  if (period !== 'all') {
    for (const [view,id] of Object.entries(state.ids)) {
      if (id && crossesDecades(entry(id))) state.ids[view] = null
    }
  }
  refresh()
  $('decades').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
}
$('decades').onclick = e => {
  const target = e.target.closest('button')
  if (target) setPeriod(target.dataset.period)
}
function setView(view,id) {
  if (view === 'library' && id) state.scope = entry(id).file ? 'local' : 'online'
  const keepYear = state.view !== view && ![state.view,view].includes('selection')
  state.view = view
  state.savedOnly = false
  $('mapKind').value = ''
  $('sort').value = ''
  $('kind').value = ''
  $('search').value = keepYear ? exactSearch() : ''
  if (id) state.ids[view] = id
  if (view === 'selection' && ![...picks.keys()].some(id => matchesDate(entry(id),state.period))) state.period = 'all'
  if (small.matches) document.body.classList.toggle('listOpen',view === 'selection' && !id)
  refresh()
}
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => {
  if (state.view === b.dataset.view && small.matches) $('browse').click()
  else setView(b.dataset.view)
})
function toggleList() {
  document.body.classList.toggle(small.matches ? 'listOpen' : 'listClosed')
  AtlasMap.resize()
}
$('browse').onclick = toggleList
small.onchange = () => {
  document.body.classList.remove('listOpen','listClosed')
  AtlasMap.resize()
}
$('kind').onchange = () => {
  if ($('kind').value === 'Records' && state.scope === 'local') state.scope = 'online'
  refresh()
}
$('scope').onchange = () => {
  state.scope = $('scope').value
  if (state.scope === 'local' && $('kind').value === 'Records') $('kind').value = ''
  refresh()
}
$('onlySaved').onclick = () => { state.savedOnly = !state.savedOnly; refresh() }
$('mapKind').onchange = () => refresh()
$('search').oninput = () => refresh()
$('sort').onchange = () => { state.ids[state.view] = null; refresh() }

function filtered() {
  const terms = $('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const map = state.view === 'map'
  const library = state.view === 'library'
  const items = atlasLibrary.filter(r => {
    if (map && (!r.scene || ($('mapKind').value && mapType(r) !== $('mapKind').value))) return false
    if ((state.view === 'selection' || (map && state.savedOnly)) && !picks.has(r.id)) return false
    if (library && state.scope !== 'all' && Boolean(r.file) !== (state.scope === 'local')) return false
    if (!matchesDate(r,state.period) || !matchesType(r,$('kind').value)) return false
    if (!terms.length) return true
    const text = [r.title,r.kind,r.credit,r.date,r.note,r.id,r.file,...(r.also||[]),picks.get(r.id)].join(' ').toLowerCase()
    return terms.every(term => /^\d{4}$/.test(term) ?
      r.start === +term && r.end === +term && !r.date.startsWith('c.') : text.includes(term))
  })
  const top = map ? preferred : highlights
  return items.sort((a,b) => {
    if (state.period !== 'all' && crossesDecades(a) !== crossesDecades(b)) return crossesDecades(a) ? 1 : -1
    if ($('sort').value === 'largest') {
      const diff = (b.width*b.height || 0) - (a.width*a.height || 0)
      if (diff) return diff
    }
    if (!$('sort').value && state.view !== 'selection') {
      const diff = priority(a,top)-priority(b,top)
      if (diff) return diff
    }
    return (a.start || 9999)-(b.start || 9999) || a.title.localeCompare(b.title)
  })
}
function thumbnail(r) {
  const model = state.view === 'map' && AtlasMap.hasModel(r.scene)
  const photo = r.width && !model
  const symbol = model ? 'box' : !r.file ? 'external-link' : r.kind === 'PDF' ? 'file-text' : 'map'
  return '<span class="thumb ' + (model ? 'model' : r.kind.toLowerCase()) + '">' +
    (photo ? '<img src="' + r.file + '" alt="" loading="lazy" decoding="async">' : icon(symbol)) + '</span>'
}
function sourceRow(r) {
  const marked = picks.has(r.id)
  const label = marked ? 'Remove from selection' : 'Select source'
  const type = state.view === 'map' ? (r.bounds ? r.kind : mapType(r).replace(/s$/,'')) :
    !r.file ? 'Online ' + r.kind.toLowerCase() : r.kind
  return '<div class="source"><button class="pick" data-id="' + r.id + '">' + thumbnail(r) +
    '<span class="copy"><strong>' + escapeText(r.title) + '</strong><small class="' + (crossesDecades(r) ? 'range' : '') + '"><b>' + escapeText(shortDate(r)) +
    '</b>  ·  ' + ($('sort').value === 'largest' && r.width ? r.width+' × '+r.height : type) + '</small></span></button><button class="mark icon" data-mark="' + r.id +
    '" aria-pressed="' + marked + '" title="' + label + '" aria-label="' + label + ' · ' +
    escapeText(r.title) + '">' + icon('bookmark') + '</button></div>'
}

function refresh() {
  const map = state.view === 'map'
  const library = state.view === 'library'
  const saved = state.view === 'selection'
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed',b.dataset.view === state.view)
  for (const b of document.querySelectorAll('[data-period]')) b.setAttribute('aria-pressed',b.dataset.period === state.period)
  $('scope').value = state.scope
  $('scope').hidden = !library
  $('kind').hidden = map
  $('mapKind').hidden = !map
  $('onlySaved').hidden = !map
  $('onlySaved').setAttribute('aria-pressed',state.savedOnly)
  $('exports').hidden = !saved
  $('sort').hidden = saved
  $('listTitle').textContent = map ? 'Map sources' : saved ? 'Your selection' : 'Source library'
  results = filtered()
  $('count').textContent = results.length
  $('list').innerHTML = results.map(sourceRow).join('')
  if (!results.length) {
    const noPicks = saved && !picks.size
    const message = noPicks ? 'Use the bookmark beside a source to collect it here.' :
      map && !state.savedOnly && !$('search').value && !$('mapKind').value ? 'No mapped source for ' + periodName() + '. The library may have scans or photographs.' :
      'No matches. Try a different date or source type.'
    $('list').innerHTML = '<div class="empty">' + icon('search-x') + '<p>' + message +
      '</p><button id="reset" class="border">' + (noPicks ? 'Browse library' : 'Clear filters') + '</button></div>'
    $('reset').onclick = () => {
      if (noPicks) return setView('library')
      state.period = 'all'
      state.scope = 'local'
      setView(state.view)
    }
  }
  counts()
  const current = results.find(r => r.id === state.ids[state.view]) || results[0]
  openEntry(current)
}
$('list').onclick = event => {
  const mark = event.target.closest('[data-mark]')
  if (mark) return toggle(mark.dataset.mark)
  const pick = event.target.closest('[data-id]')
  if (pick) {
    document.body.classList.remove('listOpen')
    openEntry(entry(pick.dataset.id))
  }
}
function step(n) {
  const next = results[results.indexOf(active)+n]
  if (next) openEntry(next)
}
$('previous').onclick = () => step(-1)
$('next').onclick = () => step(1)
document.addEventListener('keydown',e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    document.body.classList.toggle('listOpen',small.matches)
    document.body.classList.remove('listClosed')
    $('search').focus()
    $('search').select()
    return
  }
  if (e.key === 'Escape') document.body.classList.remove('listOpen')
  if (e.target.closest('textarea,input,select,canvas,#decades') || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key === 'ArrowRight') step(1)
})

const zoomControls = button('minus','minus','Zoom out') + '<span id="zoomValue"></span>' + button('plus','plus','Zoom in') +
  '<span class="rule"></span>' + button('fit','maximize','Fit to view')
function imageReader(file) {
  $('tools').innerHTML = zoomControls + '<button id="actual" title="Actual pixels">1:1</button>' + button('rotate','rotate-cw','Rotate image')
  const view = $('viewer')
  const image = new Image()
  image.id = 'original'
  image.alt = active.title
  image.draggable = false
  view.classList.add('drag')
  view.replaceChildren(image)
  let x = 0, y = 0, angle = 0, scale = 1, fitted = true
  const points = new Map()
  function draw() {
    if (!image.naturalWidth || !view.clientWidth || !view.clientHeight) return
    const rotated = angle % 180
    const w = rotated ? image.naturalHeight : image.naturalWidth
    const h = rotated ? image.naturalWidth : image.naturalHeight
    if (fitted) {
      x = y = 0
      const margin = Math.min(48,view.clientHeight*.09)
      scale = Math.min((view.clientWidth-margin)/w,(view.clientHeight-margin)/h,2)
    }
    const bound = (v,size,box) => Math.sign(v)*Math.min(Math.abs(v),Math.max(0,(size*scale-box)/2 + 30))
    x = bound(x,w,view.clientWidth)
    y = bound(y,h,view.clientHeight)
    image.style.transform = 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) rotate(' + angle + 'deg) scale(' + scale + ')'
    $('zoomValue').textContent = Math.round(scale*100) + '%'
  }
  function zoom(factor,fx=0,fy=0) {
    fitted = false
    const next = Math.max(.01,Math.min(16,scale*factor))
    x = fx + (x-fx)*next/scale
    y = fy + (y-fy)*next/scale
    scale = next
    draw()
  }
  const events = new AbortController()
  const on = (type,handler) => view.addEventListener(type,handler,{signal:events.signal})
  on('wheel',e => {
    e.preventDefault()
    const rect = view.getBoundingClientRect()
    zoom(e.deltaY < 0 ? 1.16 : 1/1.16,e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2)
  })
  on('pointerdown',e => {view.setPointerCapture(e.pointerId); points.set(e.pointerId,e)})
  on('pointermove',e => {
    const last = points.get(e.pointerId)
    if (!last) return
    points.set(e.pointerId,e)
    const other = [...points.values()].find(p => p.pointerId !== e.pointerId)
    if (other) {
      const distance = p => Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY)
      zoom(distance(e)/Math.max(1,distance(last)))
    } else {
      fitted = false
      x += e.clientX-last.clientX
      y += e.clientY-last.clientY
      draw()
    }
  })
  on('lostpointercapture',e => points.delete(e.pointerId))
  $('fit').onclick = () => {fitted = true; draw()}
  $('actual').onclick = () => zoom(1/scale)
  $('rotate').onclick = () => {angle = (angle+90)%360; fitted = true; draw()}
  $('plus').onclick = () => zoom(1.35)
  $('minus').onclick = () => zoom(1/1.35)
  const observer = new ResizeObserver(draw)
  observer.observe(view)
  image.onload = () => {
    $('toolbarInfo').innerHTML = '<b>' + active.kind + '</b><span>' + image.naturalWidth.toLocaleString('en-CA') +
      ' × ' + image.naturalHeight.toLocaleString('en-CA') + ' px</span>'
    draw()
  }
  image.onerror = () => {view.innerHTML = '<div class="empty">Scan unavailable. Check ' + escapeText(file) + '.</div>'}
  image.src = file
  stopViewer = () => {
    observer.disconnect()
    events.abort()
    image.onload = image.onerror = null
    view.classList.remove('drag')
  }
}

function updateSelect() {
  const saved = picks.has(active.id)
  const b = $('selectItem')
  b.setAttribute('aria-pressed',saved)
  b.className = saved ? 'saved' : 'primary'
  b.title = saved ? 'Remove from selection' : 'Add to selection'
  b.innerHTML = icon('bookmark') + (saved ? 'Selected' : 'Select')
  icons()
}
function details(r) {
  const map = state.view === 'map'
  const pictures = (r.also || []).filter(p => /\.(jpg|png)$/.test(p))
  const variants = pictures.length && r.width && !map ? [r.file,...pictures].map((file,i) =>
    '<button data-file="' + file + '">' + (!i ? 'Primary scan' : r.id === 'rcaf' ? 'Restored copy' :
      r.id === 'ns-5108-1' ? 'Reverse' : 'Related scan ' + i) + '</button>').join('') : ''
  const files = [r.file,...(r.also || [])].filter(Boolean)
  const links = (r.links || []).filter(url => url !== r.url)
  const qualifier = !['Dated','Undated'].includes(r.basis) ? '<span class="basis">' + escapeText(r.basis) + '</span>' : ''
  $('info').innerHTML =
    '<div class="titleline"><h2>' + escapeText(r.title) + '</h2><div class="actions">' +
    (r.scene && (map || r.kind !== 'Data') ? '<button id="pair" class="border">' + icon(map ? 'book-open' : 'map') + (map ? 'View source' : 'View map') + '</button>' : '') +
    '<button id="selectItem"></button></div></div>' +
    '<div class="byline"><span class="date">' + escapeText(shortDate(r)) + '</span>' + qualifier +
    '<span>' + escapeText(r.credit) + '</span>' + (r.file && (r.scene || r.kind !== 'Data') ? external(r.url,'Source record') : '') + '</div>' +
    '<p id="caption">' + escapeText(r.note) + '</p><div id="feature" aria-live="polite"></div>' +
    (state.view === 'selection' ? '<label class="memo">Your notes<textarea id="memo" rows="1" placeholder="What should we use from this source?"></textarea></label>' : '') +
    '<details><summary>Reference details' + (pictures.length ? ' & related scans' : '') + '</summary>' +
    '<p>' + escapeText(r.rights) + '</p>' + variants +
    (r.point ? '<p>Reported location · ' + r.point.slice().reverse().map(n => n.toFixed(5)).join(', ') + '</p>' : '') +
    (files.length ? '<p>' + files.map(escapeText).join(' · ') + ' · ' + formatSize(r.bytes) + '</p>' : '') +
    (r.file && /\.(jpg|png|pdf)$/i.test(r.file) ? external(r.file,'Open file') : '') +
    links.map((link,i) => external(link,r.id.startsWith('tiles-') ? 'How to obtain sheets' : 'Related record ' + (i+1))).join('') + '</details>'
  $('info').scrollTop = 0
  $('selectItem').onclick = () => toggle(r.id)
  if ($('pair')) $('pair').onclick = () => setView(map ? 'library' : 'map',r.id)
  if ($('memo')) {
    $('memo').value = picks.get(r.id)
    $('memo').oninput = e => {picks.set(r.id,e.target.value); persist()}
  }
  for (const btn of $('info').querySelectorAll('[data-file]')) btn.onclick = () => {
    stopViewer()
    imageReader(btn.dataset.file)
    icons()
  }
  updateSelect()
}

function blank(symbol,title,text,cta='') {
  $('viewer').innerHTML = '<div class="empty">' + icon(symbol) + '<h2>' + escapeText(title) + '</h2>' +
    '<p>' + escapeText(text) + '</p>' + cta + '</div>'
  icons()
}
function rasterView(r) {
  $('raster').hidden = false
  $('viewer').hidden = true
  $('toolbarInfo').innerHTML = '<b>' + shortDate(r) + '</b><span>' + r.width + ' × ' + r.height + ' px</span>'
  $('tools').innerHTML = zoomControls
  $('feature').textContent = 'Flat image · No building outlines or heights added'
  icons()
  const m = AtlasMap.showRaster(r)
  const update = () => { $('zoomValue').textContent = m.getZoom().toFixed(1) }
  update()
  m.on('zoom',update)
  const observer = new ResizeObserver(() => m.invalidateSize({pan:false}))
  observer.observe($('raster'))
  stopViewer = () => {m.off('zoom',update); observer.disconnect()}
  $('fit').onclick = () => m.fitBounds(r.bounds,{padding:[14,14]})
  $('plus').onclick = () => m.zoomIn()
  $('minus').onclick = () => m.zoomOut()
}
async function mapView(r,token) {
  if (r.bounds) return rasterView(r)
  const stage = $('atlasMap')
  const model = AtlasMap.hasModel(r.scene)
  $('tools').innerHTML = button('flat','map','North up','2D') + button('tilt','box','Oblique view','3D') +
    '<span class="rule"></span>' + zoomControls + button('geometry','download','Save source geometry as GeoJSON')
  $('toolbarInfo').innerHTML = '<b>' + shortDate(r) + '</b><span id="mapStatus">Drawing…</span>'
  stage.hidden = false
  stage.style.visibility = 'hidden'
  $('viewer').hidden = true
  const legend = model ? (r.scene === 'federal' ? 'Rust roofs and stack markers · symbolic heights' :
    r.scene === 'air-2006' ? 'Teal roof traces · illustrative heights' : 'Building heights are illustrative') : 'Flat source · 3D changes the viewing angle only'
  const hint = () => {
    $('feature').innerHTML = icon('mouse-pointer-2') + '<span>' + legend + ' · Click a feature to inspect it</span>'
    icons()
  }
  hint()
  try {
    const count = await AtlasMap.show(r.scene,p => {
      if (token !== generation) return
      if (!p) return hint()
      $('feature').innerHTML = icon('locate') + '<span><strong>' + escapeText(p.name) + '</strong> · ' +
        escapeText(p.group) + ' · ' + escapeText(p.note || 'Recorded on this source only.') + '</span>' +
        button('endInspect','x','Clear feature')
      $('endInspect').onclick = () => {AtlasMap.clearPick(); hint()}
      icons()
    })
    if (token !== generation || !count) return
    $('mapStatus').textContent = count.toLocaleString('en-CA') + ' features'
    stage.style.visibility = ''
    const m = AtlasMap.instance
    const update = () => {
      if (token !== generation) return
      $('flat').setAttribute('aria-pressed',m.getPitch() < 1)
      $('tilt').setAttribute('aria-pressed',m.getPitch() >= 1)
      $('zoomValue').textContent = m.getZoom().toFixed(1)
    }
    m.on('move',update)
    stopViewer = () => m.off('move',update)
    update()
    for (const [id,control] of Object.entries({flat:'flat',tilt:'tilt',fit:'fit',minus:'out',plus:'in'})) {
      $(id).onclick = () => AtlasMap.act(control)
    }
    $('geometry').onclick = () => jsonDownload({...AtlasMap.geojson(),source:r.url,date:r.date},r.id + '.geojson')
  } catch (error) {
    if (token !== generation) return
    AtlasMap.dispose()
    stage.hidden = true
    $('viewer').hidden = false
    $('tools').replaceChildren()
    $('mapStatus').textContent = 'Unavailable'
    blank('map','Map unavailable','Check WebGL and local map files. ' + error.message,
      '<button id="useSource">View source instead</button>')
    $('useSource').onclick = () => setView('library',r.id)
  }
}

function openEntry(r) {
  $('steps').hidden = !r
  if (r) {
    state.ids[state.view] = r.id
    const index = results.indexOf(r)
    $('position').textContent = (index+1) + ' / ' + results.length
    $('previous').disabled = index === 0
    $('next').disabled = index === results.length-1
    $('list').querySelector('.current')?.classList.remove('current')
    $('list').querySelector('[aria-current]')?.removeAttribute('aria-current')
    const item = $('list').querySelector('[data-id="' + r.id + '"]')
    item.parentElement.classList.add('current')
    item.setAttribute('aria-current','true')
    item.scrollIntoView({block:'nearest'})
    // Filtering can redraw the list without resetting a zoomed scan, PDF page or camera.
    if (active === r && activeView === state.view) {
      updateSelect()
      return
    }
  }
  const token = ++generation
  stopViewer()
  stopViewer = () => {}
  active = r
  activeView = state.view
  const map = state.view === 'map'
  if (!map || !r) AtlasMap.dispose()
  $('viewer').hidden = false
  $('atlasMap').hidden = true
  $('raster').hidden = true
  for (const name of ['viewer','info','toolbarInfo','tools']) $(name).replaceChildren()
  if (!r) {
    if (map) {
      blank('map','No matching map','Try another decade or inspect original sources from this period.',
        '<button id="showSources">Browse library</button>')
      $('showSources').onclick = () => { state.scope = 'local'; setView('library') }
    } else if (state.view === 'selection' && !picks.size) {
      blank('bookmark','Choose your references','Bookmark sources to keep them here, add notes and export the set.',
        '<button id="showSources">Browse library</button>')
      $('showSources').onclick = () => setView('library')
    } else blank('search-x','No sources in this view','Try another decade, source type or search term.')
    return
  }
  $('toolbarInfo').innerHTML = '<b>' + r.kind + '</b><span>' +
    (r.file ? (r.pages ? r.pages + ' pages · ' : '') + formatSize(r.bytes) : 'Online record') + '</span>'
  if (map) {
    details(r)
    mapView(r,token)
    return
  }
  else if (r.width) imageReader(r.file)
  else if (r.pages) {
    const frame = document.createElement('iframe')
    frame.title = r.title
    frame.src = r.file + '#page=' + r.page + '&view=FitH'
    $('viewer').append(frame)
    $('tools').innerHTML = '<button id="jump">' + icon('book-open') + 'Page ' + r.page + '</button>'
    $('jump').onclick = () => {
      const copy = frame.cloneNode()
      $('viewer').replaceChildren(copy)
    }
  } else if (r.file) {
    blank(r.scene ? 'box' : 'files',r.scene ? 'Map data' : 'Coverage index',r.scene ?
      'View the mapped features in the atlas. The original data is included when you copy this selection.' :
      'This file indexes available imagery. See the catalogue for coverage and access.',
      r.scene ? '<button id="dataMap">Open map' + icon('arrow-right') + '</button>' : external(r.url,'Open catalogue'))
    if (r.scene) $('dataMap').onclick = () => setView('map',r.id)
  } else blank('external-link','Online reference','This record links to the original collection. No local copy is stored.',external(r.url,'Visit collection'))
  details(r)
}
refresh()
