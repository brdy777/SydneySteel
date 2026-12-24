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
  return rows
}

if (typeof module!=='undefined') module.exports = historicalPlaces
