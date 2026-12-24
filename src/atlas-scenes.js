'use strict'

// The reader and desktop export share the same rules. Each loader returns the
// original source, never a layer carried forward from another scene.
async function sceneFeatures(key,load) {
  const plans = {'plan-1265':1900,'plan-1639':1955,'plan-1966':1978}
  const sources = {
    federal:'historic','air-2006':'after','plan-1934':'beatonAtlas',
    layout:'epsAtlas',survey:'survey',provincial:'modern',detected:'detected'
  }
  if (Object.hasOwn(plans,key)) {
    const index = plans[key]
    const [early,street,terrain] = await Promise.all(['early','streetAtlas','terrainAtlas'].map(load))
    const rows = [
      ...terrain[index],
      ...early.features.filter(({properties:p}) => p.src === String(index) && !['Streets','Water'].includes(p.group)),
      ...street.lines.filter(({properties:p}) => p.sheets.includes(index))
    ]
    // 1955 is an old lookup key. A label on a rendered or exported feature
    // must describe the actual range printed in the archive register.
    if (index !== 1955) return rows
    return rows.map(f => {
      const p = {...f.properties}
      if (p.src === '1955') p.src = '1952–1957'
      p.name = p.name.replace('Sydney Harbour · 1955','Sydney Harbour · 1952–1957')
      return {...f,properties:p}
    })
  }
  if (key.startsWith('roads-')) {
    const data = await load('censusRoads')
    return data.features.filter(({properties:p}) => p.validYear === Number(key.slice(6)))
  }
  if (!Object.hasOwn(sources,key)) throw Error('Unknown map source')
  const data = await load(sources[key])
  return Array.isArray(data) ? data : data.features
}

if (typeof module !== 'undefined') module.exports = sceneFeatures
