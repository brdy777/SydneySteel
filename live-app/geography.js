'use strict'

// Compose a view without editing the evidence used by other dates.
const atlasFeatures = (() => {
  const {historic, censusRoads, modern, after, viewLabels} = window
  const water = historic.features.filter(f => f.properties.group === 'Water')
  // Keep the harbour label from the 1900 sheet where it falls inside the shared water.
  const early = plan1900()
  water.push(...early.filter(f => f.properties.group === 'Water label' && f.properties.name === 'Sydney Harbour'))
  const federal = historic.features.map(f => {
    const p = f.properties, label = viewLabels.labels[p.key]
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
    // Late-1990s evidence is sparse. Carry only the surveyed street reference,
    // never the mill, which changed considerably during these years.
    if (year <= 2006) {
      for (const f of federal) {
        const p = f.properties
        if (p.group !== 'Streets' || viewLabels.replaced[p.key] <= year) continue
        rows.push({...f,properties:{...p,note:'1988–96 street reference carried forward. ' + p.note}})
      }
    }
    for (const f of censusRoads.features) {
      const p = f.properties
      if (p.validYear > year || (year === 2006 && p.overlapsAir)) continue
      rows.push(p.name === 'Unnamed road' ? {...f,properties:{...p,anonymous:true}} : f)
    }
    if (year === 2006) rows.push(...after.features)
    return rows
  }
  return async key => {
    const source = key === 'plan-1265' ? early :
      key === 'federal' ? federal :
      key.startsWith('year-') ? recent(Number(key.slice(5))) :
      await sceneFeatures(key,k=>window[k])
    return [...water,...source.filter(f => !['Water','Water label'].includes(f.properties.group))]
  }
})()

function atlasCoverage(year) {
  const credit = 'Natural Resources Canada · NTDB 011K01'
  if (year === 2026) return {caption:'Provincial reference · Mixed dates, 2026 unverified',credit:credit+' · Service Nova Scotia'}
  if (year < 2005) return {caption:'1988–96 streets carried forward · No new survey',credit}
  const caption = year === 2005 ? '1988–96 streets with partial 2005 updates' :
    year === 2006 ? 'April 2006 aerial traces · 1988–96 streets with updates' :
    'Partial street records · 2005–'+Math.min(year,2013)+(year>2013?' carried forward':'')
  return {caption,credit:credit+' · CanVec 011K01'+(year===2006?' · Service Nova Scotia':'')}
}
