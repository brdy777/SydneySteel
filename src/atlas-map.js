'use strict'

// Each scene has one spatial source. A date filter never supplies geometry.
window.AtlasMap = (() => {
  const scripts = new Map()
  const models = new Set(['federal','air-2006','provincial','detected'])
  let map, current, revision = 0, inspect, original, raster, rasterLayer, lastBounds
  let angle = true

  function script(file) {
    if (!scripts.has(file)) scripts.set(file, new Promise((resolve,reject) => {
      const tag = document.createElement('script')
      tag.src = file
      tag.onload = resolve
      tag.onerror = () => {
        scripts.delete(file)
        reject(Error('Missing file ' + file))
      }
      document.head.append(tag)
    }))
    return scripts.get(file)
  }
  const load = key => script('data/' + key + '.js').then(() => window[key])
  const features = key => sceneFeatures(key,load)

  // Stacks have locations only. Use a uniform marker, never a measured footprint.
  function stack([lng,lat]) {
    const coords = Array.from({length:20}, (_,i) => [
      lng + 4 * Math.cos(i*Math.PI/10)/(111320*Math.cos(lat*Math.PI/180)),
      lat + 4 * Math.sin(i*Math.PI/10)/111320
    ])
    return {type:'Polygon', coordinates:[[...coords,coords[0]]]}
  }
  function displayGeometry(records,key) {
    return records.map(({geometry,properties:p},i) => {
      let shape = geometry, height = 0
      let group = p.group
      let tone = '#899692'
      const point = geometry.type === 'Point'
      if (group === 'Stacks' && point && key === 'federal') {
        shape = stack(geometry.coordinates)
        height = 48
        tone = '#873d2e'
      } else if (['Buildings','ML roofs'].includes(group) && geometry.type.includes('Polygon')) {
        const plant = p.site && key === 'federal'
        height = plant ? 19 : key === 'air-2006' ? 10 : 7
        tone = plant ? '#cf7148' : key === 'air-2006' ? '#348f82' : '#a5aca5'
      } else if (key === 'layout') {
        if (p.name === 'Victoria Road' || p.name === 'Works crossing') group = 'Streets'
        if (p.name === 'Rail corridor') group = 'Rail'
        if (p.name === 'Brook alignment') group = 'Water'
        tone = '#bf714b'
      } else if (group === 'Ground') tone = '#d7c4a6'
      else if (group === 'Trees') tone = '#c1d2b6'
      else if (group === 'Water') tone = '#76a9b5'
      else if (group === 'Survey zones' || group === 'Industry') tone = '#cf8b60'
      return {type:'Feature', geometry:shape, id:i,
        properties:{...p, group, height, tone, index:i}}
    })
  }

  function style(records,key) {
    const flat = ['==',['geometry-type'],'Polygon']
    const extruded = ['>', ['get','height'],0]
    const layers = [
      {id:'paper', type:'background', paint:{'background-color':'#eae6da'}},
      {id:'land', type:'fill', filter:['all',flat,['!',extruded]], paint:{
        'fill-color':['get','tone'],'fill-opacity':['match',['get','group'],'Water',1,'Trees',0.9,0.63],
        'fill-outline-color':'#738c87'}},
      {id:'streets', type:'line', filter:['==',['geometry-type'],'LineString'], paint:{
        'line-color':['match',['get','group'],'Rail','#506066','Water','#6097a5','Streets','#a49f91',
          'Power','#b3a89a','Docks','#976b48','#a55736'],
        'line-width':['interpolate',['linear'],['zoom'],11,1,15,3,19,11]}},
      {id:'road-centre', type:'line', filter:['==',['get','group'],'Streets'], paint:{
        'line-color':'#fffdf4','line-width':['interpolate',['linear'],['zoom'],11,0.3,15,1.7,19,8]}},
      {id:'sleepers', type:'line', filter:['==',['get','group'],'Rail'], paint:{
        'line-color':'#fffaf1','line-width':1.3,'line-dasharray':[4,3]}},
      {id:'points', type:'circle', filter:['==',['geometry-type'],'Point'], paint:{
        'circle-radius':['case',['==',['get','group'],'Buildings'],2.4,4],
        'circle-color':['case',['==',['get','group'],'Buildings'],'#8f9692','#a84d29'],
        'circle-stroke-color':'#fff8e7','circle-stroke-width':1}},
      {id:'shadow', type:'fill', filter:extruded, paint:{
        'fill-color':'#443728','fill-opacity':0.19,
        'fill-translate':['interpolate',['linear'],['zoom'],12,['literal',[0.5,0.5]],15,['literal',[5,5]],18,['literal',[40,40]]],
        'fill-translate-anchor':'viewport'}},
      {id:'buildings', type:'fill-extrusion', filter:extruded, paint:{
        'fill-extrusion-color':['get','tone'], 'fill-extrusion-height':['get','height'],
        'fill-extrusion-vertical-gradient':true}},
      {id:'outline', type:'line', filter:flat, paint:{
        'line-color':'#123f42','line-width':3,
        'line-opacity':['case',['boolean',['feature-state','active'],false],1,0]}}
    ]
    return {
      version:8, light:{anchor:'viewport',color:'#fff9ef',intensity:0.42,position:[1.2,205,41]},
      sources:{sheet:{type:'geojson',data:{type:'FeatureCollection',features:displayGeometry(records,key)},tolerance:0.12}},
      layers:layers.map(layer => layer.id === 'paper' ? layer : {...layer,source:'sheet'})
    }
  }
  function initialCamera(key) {
    const city = key.startsWith('plan-') || key.startsWith('roads-') || ['provincial','detected'].includes(key)
    const width = document.getElementById('atlasMap').clientWidth
    const height = document.getElementById('atlasMap').clientHeight
    const correction = Math.log2(Math.max(.2,Math.min(width / 975, height / 460)))
    const tilted = models.has(key) && angle
    if (!tilted && original) {
      const bounds = new maplibregl.LngLatBounds()
      function include(coords) {
        if (typeof coords[0] === 'number') bounds.extend(coords)
        else coords.forEach(include)
      }
      for (const {properties:p,geometry:g} of original) {
        if (key.startsWith('plan-') && p.group !== 'Streets') continue
        if (['federal','air-2006'].includes(key) && (!p.site || !['Buildings','Stacks'].includes(p.group))) continue
        include(g.coordinates)
      }
      if (!bounds.isEmpty()) {
        const west = bounds.getWest(), east = bounds.getEast()
        const merc = latitude => maplibregl.MercatorCoordinate.fromLngLat([0,latitude]).y
        const dy = merc(bounds.getSouth()) - merc(bounds.getNorth())
        const scale = Math.min(width / ((east-west)/360), height / dy)
        return {center:bounds.getCenter(),zoom:Math.log2(scale*.85/512),pitch:0,bearing:0}
      }
    }
    return {
      center:city ? [-60.1899,46.1396] : [-60.1876,46.1509],
      pitch:tilted ? 53 : 0, bearing:tilted ? 15 : 0,
      zoom:(city ? 13.05 : 14.55) + correction
    }
  }
  let active = null
  function pick(e) {
    const {x,y} = e.point
    const hits = map.queryRenderedFeatures([[x-4,y-4],[x+4,y+4]],{layers:['buildings','points','streets','land']})
    const hit = hits.find(f => f.properties.group !== 'Water') || hits[0]
    clearPick()
    active = hit?.id ?? null
    if (hit) map.setFeatureState({source:'sheet',id:active},{active:true})
    inspect(hit ? original[hit.properties.index].properties : null)
  }
  function clearPick() {
    if (active !== null) map.setFeatureState({source:'sheet',id:active},{active:false})
    active = null
  }
  function closeRaster() {
    raster?.remove()
    raster = rasterLayer = lastBounds = null
  }
  function dispose() {
    revision++
    closeRaster()
    if (map) map.remove()
    map = null
    current = null
    original = null
    active = null
  }
  async function show(key, onInspect) {
    closeRaster()
    const requested = ++revision
    const [records] = await Promise.all([features(key),script('vendor/maplibre/dist/maplibre-gl.js')])
    if (revision !== requested) return
    const target = document.getElementById('atlasMap')
    const scene = style(records,key)
    const preserve = ['federal','air-2006'].includes(current) && ['federal','air-2006'].includes(key)
    current = key
    original = records
    inspect = onInspect
    active = null
    if (!map) {
      map = new maplibregl.Map({
        container:target, style:scene, ...initialCamera(key),
        maxPitch:68, minZoom:9, maxZoom:20, attributionControl:false, fadeDuration:0
      })
      map.addControl(new maplibregl.ScaleControl({unit:'metric'}))
      map.on('click',pick)
      map.on('error',event => console.error(event.error))
    } else {
      map.stop()
      map.resize()
      map.setStyle(scene,{diff:false})
      if (!preserve) map.jumpTo(initialCamera(key))
    }
    // Hide the old canvas until its replacement is actually drawn.
    if (!map.loaded()) await new Promise(resolve => {
      const drawing = map
      function finish() {
        drawing.off('idle',finish)
        drawing.off('remove',finish)
        resolve()
      }
      drawing.on('idle',finish)
      drawing.on('remove',finish)
    })
    if (revision === requested) return records.length
  }
  function act(control) {
    if (!map) return
    if (control === 'in') map.zoomIn()
    if (control === 'out') map.zoomOut()
    if (control === 'fit') map.jumpTo(initialCamera(current))
    if (control === 'flat' || control === 'tilt') {
      angle = control === 'tilt'
      map.jumpTo({pitch:angle ? 53 : 0, bearing:angle ? 15 : 0})
    }
  }
  // The flat imagery reader places a local image at its own provider bounds.
  // It uses no tile service, modern basemap, or inferred vector layers.
  function showRaster(r) {
    if (map) dispose()
    revision++
    if (!raster) {
      raster = L.map('raster',{attributionControl:false,zoomControl:false,zoomSnap:0,
        zoomAnimation:false,fadeAnimation:false,minZoom:9,maxZoom:20})
      L.control.scale({imperial:false}).addTo(raster)
    }
    raster.invalidateSize({pan:false})
    rasterLayer?.remove()
    rasterLayer = L.imageOverlay(r.file,r.bounds,{alt:r.title}).addTo(raster)
    if (!lastBounds || !L.latLngBounds(r.bounds).equals(lastBounds)) raster.fitBounds(r.bounds,{padding:[14,14]})
    lastBounds = r.bounds
    return raster
  }
  function geojson() {
    // Export the observations themselves, without display-only heights or markers.
    return {type:'FeatureCollection',features:original}
  }
  return {show,showRaster,dispose,act,features,geojson,clearPick,hasModel:key => models.has(key),
    resize:() => {map?.resize(); raster?.invalidateSize({pan:false})}, get instance() {return map}}
})()
