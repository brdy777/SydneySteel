'use strict'

// Observations follow the selected year independently of the background map.
// Register addresses and regional study boundaries are never 3D footprints.
function historicalPlaces(year, features) {
  const rows = features.slice()
  const pin = (properties, coordinates) => rows.push({
    type:'Feature', geometry:{type:'Point',coordinates},
    properties:{...properties,group:'Landmark',site:true}
  })
  const names = new Set(features.map(f => f.properties.name))
  for (const r of window.heritage) {
    const key = r.unique_identifier_file_no
    const registered = Number(r.notice_of_registration_date.slice(0,4))
    const built = Number(r.year_built?.match(/\d{4}/)?.[0])
    if (year > registered || year < (built || registered)) continue
    // Prefer the period symbol where the church is already mapped.
    if ((key==='Prov_file_3' && names.has('St Patrick’s Church')) ||
        (key==='Prov_file_26' && names.has('St George’s Church')) ||
        names.has(r.property_name)) continue
    const source = 'Nova Scotia heritage register · ' + key.replace('Prov_file_', 'file ')
    const basis = year === registered ? 'Registered in '+registered+'.' :
      'Presence between construction and registration is inferred.'
    const build = built ? ' Reported construction in '+r.year_built+'.' : ''
    pin({key, name:r.property_name, src:'HERITAGE', source,
      note:r.civic_address+'. '+basis+build+' Approximate register location. '+source+'.'},
      [Number(r.longitude),Number(r.latitude)])
  }

  // Place the label inside the widest interval at mid-latitude, even for
  // concave study areas. The later study boundary itself stays hidden.
  function anchor(zone) {
    const ring = window.worksAtlas.find(f => f.properties.zone===zone).geometry.coordinates[0]
    const ys = ring.map(p => p[1])
    const y = (Math.min(...ys)+Math.max(...ys))/2
    const xs = []
    for (let i=1; i<ring.length; i++) {
      const [a,b]=ring[i-1], [c,d]=ring[i]
      if ((b>y)!==(d>y)) xs.push(a+(y-b)*(c-a)/(d-b))
    }
    xs.sort((a,b)=>a-b)
    let best=0
    for (let i=2; i<xs.length; i+=2)
      if (xs[i+1]-xs[i]>xs[best+1]-xs[best]) best=i
    return [(xs[best]+xs[best+1])/2,y]
  }

  // CBCL 98628B, printed pp. 32 and 37. Distinguish operations from
  // construction and avoid choosing a disputed start year for No. 1.
  const events = [
    [1912,'Battery No. 2','The chronology records the start of operation on 24 February.'],
    [1920,'Battery No. 3','The chronology reports that No. 3 started operating on 12 October.'],
    [1930,'Battery No. 4','The report places No. 4 east of No. 3, in the same line.'],
    [1952,'Battery No. 5','The chronology dates the start of operation to September. The battery had 53 ovens.'],
    [1962,'Battery No. 6','The chronology describes a 61-oven battery replacing Nos. 3 and 4. Construction and operating dates differ.'],
    [1981,'Reduced production','The chronology records the shutdown of No. 5 and partial operation at No. 6.']
  ]
  for (const [date,label,text] of events) {
    if (year!==date) continue
    const source = 'CBCL 98628B, pp. 32, 37 · Joint Review Panel, fig. 4'
    pin({key:'coke-event-'+date, name:'Coke ovens · '+label, src:'PROJECT', source, observed:date,
      note:text+' The marker identifies the general works area. '+source+'.'},anchor(4))
  }
  for (const {properties:p} of window.worksAtlas) {
    // Two 1998 summaries describe conditions only confirmed by the 1999 report.
    const date = ['CO-3-1998','CO-5-1998'].includes(p.key) ? 1999 : p.observed
    if (year<date || year>p.to) continue
    const name = p.name.replace('Coke batteries','Coke ovens')
    pin({...p, name, observed:date, from:date,
      note:date+' · '+p.note+' '+p.source+'.'},anchor(p.zone))
  }
  const bindings = new Map([
    ['Whitney Pier','pier'], ['Steelworks','works'], ['Coke ovens','ovens'],
    ['Blast furnaces','Blast furnaces'], ['Blooming mill','Blooming mill'],
    ...['Whitney Ave','Railroad St','Hankard St','Laurier St','Tupper St','Henry St','Lingan Road','Grand Lake Road'].map(n=>[n,n])
  ])
  const byPlace = new Map()
  const observations = window.placeHistory.slice()
  if (year>=1907 && features.some(f=>f.properties.src==='1900')) {
    const {blocks,entries}=window.directory1907
    const fallback=new Map()
    for (const b of blocks) {
      const street=features.find(({properties:p})=>p.src==='1900' && p.group==='Streets' && p.name===b.street)
      const pixels=street?.properties.pixels.split(' ') || []
      const a=pixels.indexOf(b.start), z=pixels.indexOf(b.end)
      // Beaton pp. 161–162 places both hotels through the First World War.
      // This supports a continuing block, not a 1914 address transcription.
      const hotels=b.place==='royal-oak' && year>1908 && year<=1918
      if ((year>1908 && !hotels) || a<0 || z<0) {
        // Keep past observations in the street history without implying survival.
        fallback.set(b.place,b)
        continue
      }
      const coords=street.geometry.coordinates
      // Use the middle vertex or adjacent pair, always on the reference line.
      const mid=(a+z)/2
      const point=coords[Math.floor(mid)].map((v,i)=>(v+coords[Math.ceil(mid)][i])/2)
      const note=hotels ? 'Royal Oak and Hotel Frederick inferred here through the First World War from Beaton, history.pdf, pp. 161–162. Addresses below are from 1907–08. Other tenants unverified. ' : ''
      pin({key:'directory-'+b.place,place:b.place,name:b.name,src:hotels?'PIER':'DIRECTORY',
        note:note+'Approximate block on the 1900 plan. '+b.basis},point)
    }
    for (const e of entries) {
      const block=fallback.get(e.place)
      const place=block?.street || e.place
      if (!bindings.has(place)) bindings.set(place,place)
      observations.push(block ? {...e,place,text:e.text+' '+block.basis} : e)
    }
  }
  window.pierCrossings(year,rows,observations)
  if (window.earlyTown) window.earlyTown(year,rows,observations)
  for (const entry of observations) {
    if (entry.year>year) continue
    if (!byPlace.has(entry.place)) byPlace.set(entry.place,[])
    byPlace.get(entry.place).push(entry)
  }
  for (const history of byPlace.values()) history.sort((a,b)=>b.year-a.year)
  // Only bind to the named symbols on this sheet. Later sheets can supply
  // different locations for the same places without changing their histories.
  const laurier = features.find(f=>f.properties.src==='1900' && f.properties.name==='Laurier St')
  if (laurier && byPlace.has('cokeville')) {
    rows.push({type:'Feature',geometry:{type:'Point',coordinates:laurier.geometry.coordinates[1]},
      properties:{key:'district-cokeville',group:'District',name:'Cokeville',place:'cokeville',
        note:'Approximate district centre on Laurier Street, using the 1900 plan (NS Archives 1265).'}})
  }
  if (year>=1901 && year<=1963) {
    pin({key:'domtar-processing',name:'DOMTAR · Tar processing',place:'domtar',src:'PROJECT',
      source:'Joint Review Panel, fig. 4',note:'Approximate works area from Joint Review Panel, fig. 4. '+
        (year<1903?'Early operation disputed.':'Reported operating interval. Removal date unknown.')},anchor(1))
  }
  return rows.map(f=>{
    const p=f.properties
    const place=p.place || (p.src==='1900' && bindings.get(p.name))
    if (!byPlace.has(place)) return f
    return {...f,properties:{...p,place,history:byPlace.get(place),
      note:p.note || 'Approximate location on the 1900 plan (NS Archives 1265).'}}
  })
}

if (typeof module!=='undefined') module.exports = historicalPlaces
