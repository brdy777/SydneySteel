'use strict'

// Compose a view without editing the evidence used by other dates.
const atlasFeatures = (() => {
  const {historic, censusRoads, modern, viewLabels} = window
  const water = historic.features.filter(f => f.properties.group === 'Water')
  // Keep the harbour label from the 1900 sheet where it falls inside the shared water.
  const early = plan1900()
  water.push(...early.filter(f => f.properties.group === 'Water label' && f.properties.name === 'Sydney Harbour'))
  const federal = historic.features.map(f => {
    const p = f.properties, label = viewLabels.labels[p.key]
    if (p.group==='Trees') return {...f,properties:{...p,
      note:'1988–96 land cover survey. Coverage outside this interval is unknown. The first survey year does not date planting or wetland formation.'}}
    if (!label) return f
    return {...f, properties:{...p, src:'NT-label', name:label.name,
      note:'Inferred street name. The 1978 map and later CanVec records agree along this survey road. The survey itself gives no name.'}}
  })
  const provincial = modern.features.filter(({properties:p}) =>
    (p.group === 'Streets' && /^(ROAD |BRIDGE |RAMP )/.test(p.note)) ||
    (['Buildings','Points'].includes(p.group) && !/under construction|ruin/.test(p.note)) ||
    (p.group === 'Rail' && p.name !== 'Trail-Abandoned RR') ||
    (p.group === 'Industry' && /^(CHIMNEY|REFINERY|COMMUNICATIONS DOME|WEIGH SCALE)/.test(p.note))
  ).map(f => {
    const p=f.properties
    const group = p.group === 'Points' ? 'Buildings' : p.group
    let name = p.name
    if (group === 'Buildings' || group === 'Industry') {
      const kind = p.note.replace(/ (point|polygon)$/, '').replace(/ \(.*\)$/, '')
      name = kind[0] + kind.slice(1).toLowerCase()
    }
    if (group === 'Streets' && (name === p.note || /^(Driveway|Track|Dryweather|Trail)$/i.test(name))) name='Road'
    const note = 'Provincial reference with mixed capture dates. Presence in 2026 is unverified. ' +
      (p.group === 'Points' ? 'Location only, no footprint recorded.' : p.note)
    return {...f, properties:{...p, group, name, anonymous:group !== 'Streets' || name==='Road', note}}
  })

  function recent(year) {
    if (!Number.isInteger(year) || year < 1997 || year > 2026) throw Error('Unsupported map year')
    if (year === 2026) return provincial
    const rows = []
    // Retire only surveyed segments covered by dated updates.
    for (const f of federal) {
      const p = f.properties
      if (p.group !== 'Streets' || viewLabels.replaced[p.key] <= year) continue
      const updates = viewLabels.partial[p.key]
      const parts = updates && updates[Object.keys(updates).findLast(y=>Number(y)<=year)]
      const geometry = parts ? {type:'MultiLineString',coordinates:parts} : f.geometry
      const note = parts ? 'Remaining portion of the 1988–96 survey. Joins with newer roads are approximate. ' :
        '1988–96 street reference carried forward. '
      rows.push({...f,geometry,properties:{...p,note:note+p.note}})
    }
    for (const f of censusRoads.features) {
      const p = f.properties
      if (p.validYear > year) continue
      rows.push({...f,properties:{...p,anonymous:p.name==='Unnamed road',name:streetName(p.name)}})
    }
    return rows
  }
  return async key => {
    const source = key === 'plan-1265' ? early :
      key === 'federal' ? federal :
      key.startsWith('year-') ? recent(Number(key.slice(5))) :
      await sceneFeatures(key,k=>window[k])
    const rows = [...water,...source.filter(f => !['Water','Water label'].includes(f.properties.group))]
    if (key!=='plan-1265' && key!=='plan-1934') return rows
    return rows.map(f=>{
      const p=f.properties
      if (p.group!=='Streets' || !['Prince St','Grand Lake Road','Grand Lake Rd','Cornish Town Road'].includes(p.name)) return f
      return {...f,properties:{...p,note:'Fork under review · The 1900 plan and 1934 illustration differ at Prince and Grand Lake. The timing and shape of any real change are unknown. '+(p.note||'')}}
    })
  }
})()

function atlasCoverage(year) {
  const credit = 'Natural Resources Canada · NTDB 011K01'
  if (year === 2026) return {caption:'Provincial reference · Mixed dates, 2026 unverified',credit:credit+' · Service Nova Scotia'}
  if (year < 2005) return {caption:'1988–96 streets carried forward · No new survey',credit}
  const end=Math.min(year,2013)
  return {caption:'1988–96 roads + '+(end===2005?'2005':'2005–'+end)+' updates'+(year>end?' carried forward':''),
    credit:credit+' · CanVec 011K01'}
}

// Match display and search spellings without modifying the original records.
function streetName(name) {
  const suffix={street:'St',road:'Rd',avenue:'Ave',drive:'Dr',crescent:'Cres',boulevard:'Blvd',
    court:'Crt',place:'Pl',highway:'Hwy',terrace:'Terr',heights:'Hts'}
  return name.replace(/ (Street|Road|Avenue|Drive|Crescent|Boulevard|Court|Place|Highway|Terrace|Heights)$/i,
    (_,word)=>' '+suffix[word.toLowerCase()])
}
