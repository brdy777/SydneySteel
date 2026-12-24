'use strict'

// Extend Ashby, South End and Downtown streets and public-building sites
// independently attested in 1903-1908 documentary records and McAlpine's 1907-08.
// Uses NS Archives 1639/1966 street alignments strictly as approximate geometry
// for documented corridors, leaving the 1900 plan untouched.
window.earlyTown = function earlyTown(year, rows, observations) {
  const old = name => rows.find(f => f.properties.src === '1900' && f.properties.name === name)
  if (year < 1903 || !old('Prince St')) return
  const mix = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t)
  const later = (name, district) => {
    const match = window.streetAtlas.lines.find(({properties: p}) =>
      p.name === name && p.sheets.includes(1955) && (!district || p.district === district))
    if (!match) throw Error('Missing 1955 street ' + name)
    return match.geometry.coordinates
  }
  const laterAll = (name, district) =>
    window.streetAtlas.lines.filter(({properties: p}) =>
      p.name === name && p.sheets.includes(1955) && (!district || p.district === district))
      .map(f => f.geometry.coordinates)
  const basis = 'Approximate alignment from NS Archives 1639 and 1966, referenced to the 1900 plan (1265).'
  const ref = 'McAlpine’s 1907–08, Sydney street directory'
  function link(subject, place, onlyPages = true) {
    let found = 0
    for (let i = 0; i < observations.length; i++) {
      const e = observations[i]
      if (e.subject === subject && (!onlyPages || e.pages)) {
        observations[i] = {...e, place}
        found++
      }
    }
    if (!found) throw Error('Missing observation subject ' + subject)
  }
  function road(id, name, points, pages, description, subjects = []) {
    const key = 'early-road-' + id
    const place = old(name) ? name : key
    for (const s of subjects) link(s, place)
    rows.push({
      type: 'Feature',
      geometry: {type: 'LineString', coordinates: points},
      properties: {
        key, place, name, group: 'Streets', src: 'EARLY', confidence: 'approximate',
        note: description + ' ' + ref + ', pp. ' + pages + '. ' + basis +
          (year > 1908 ? ' Carried forward as a reference.' : '')
      }
    })
  }
  function site(id, name, point, detail, subjects = [], nonDirSubjects = []) {
    const key = 'early-site-' + id
    for (const s of subjects) link(s, key, true)
    for (const s of nonDirSubjects) link(s, key, false)
    rows.push({
      type: 'Feature',
      geometry: {type: 'Point', coordinates: point},
      properties: {
        key, place: key, name, group: 'Landmark', src: 'EARLY', site: true,
        confidence: 'approximate', note: detail
      }
    })
  }

  // 1903-1908 General Office on Sydney Harbour front of the works (Beaton p. 132).
  if (year <= 1908) {
    const mills = old('Steel mills')?.geometry.coordinates[0]
    const blooming = old('Blooming mill')?.geometry.coordinates[0]
    if (mills && blooming) {
      site('general-office', 'General Office', mix(mills[0], blooming[0], 0.55),
        'Approximate steelworks harbourfront vicinity. Beaton dates the stone and brick General Office to 1903. Exact walls unmapped on the 1900 plan.',
        [], ['General Office'])
    }
  }

  // 1905-1908 Sydney Cement Company (CBCL 1999 + McAlpine's 1907-08 p. 1298).
  if (year >= 1905 && year <= 1908) {
    const prince = old('Prince St').geometry.coordinates
    const pt = mix(prince[5], prince[6], 0.5)
    site('cement', 'Sydney Cement Company', pt,
      'Approximate north side of Prince Street east of Prince Street bridge and the Sydney & Louisburg tracks. CBCL dates establishment to 1905; McAlpine’s p. 1298 lists the works in 1907–08.',
      year >= 1907 ? ['Sydney Cement Company'] : [], ['Sydney Cement Company'])
  }

  if (year < 1907) return
  const edition = year === 1907 || year === 1908

  // Ashby 1907-08 attested streets (corroborated by McAlpine's and c. 1905 blueprint 1618).
  const brookland = later('Brookland St', 'Downtown')
  const park = later('Park St', 'Ashby')
  const union = later('Union St', 'Ashby')
  const ashbyRd = later('Ashby Rd', 'Ashby')
  const hospital = later('Hospital St', 'Ashby')
  const rigby = later('Rigby Rd', 'Ashby')
  const royal = later('Royal Ave', 'Ashby')
  const ingl = later('Inglis St', 'Ashby')
  const morrison = later('Morrison St', 'Downtown')
  const hugh = later('Hugh St', 'Downtown')
  const mackenzie = later('Mackenzie St', 'Downtown')
  const stPeters = later('St Peters Rd', 'Ashby')
  const townsendExt = laterAll('Townsend St', 'Downtown').find(c => c.length === 4)
  const whitneySegs = laterAll('Whitney Ave', 'Ashby').filter(c => c.length <= 3)

  road('brookland', 'Brookland St', brookland, '1287–88',
    'Ran from George to Hospital across the Intercolonial tracks, Wash Brook, Union and Park.', ['Brookland Street'])
  road('park', 'Park St', park, '1297',
    'Ran from Cottage Road to Whitney Avenue across Center, Wash Brook, Brookland, High and Terrace.', ['Park Street'])
  road('union', 'Union St', union, '1287, 1301',
    'Ran from Cottage Road to Ashby Road across Wash Brook.', ['Ashby Road and Union Street'])
  road('ashby-rd', 'Ashby Rd', ashbyRd.slice(0, 5), '1287, 1301',
    'Ran from Whitney Avenue north to Prince Street.')
  road('hospital', 'Hospital St', hospital, '1294–95, 1299',
    'Hospital Street in Ashby, crossing Brookland, Whitney Avenue and St Peter’s Road.')
  road('rigby', 'Rigby Rd', rigby, '1299, 1303',
    'Rigby Road between Cottage Road, Center, Hospital, High, Terrace and Whitney Avenue.', ['Rigby Road'])
  road('royal', 'Royal Ave', royal.slice(0, 6), '1299',
    'Ran east from Cottage Road beyond Terrace toward the Smallpox Hospital.')
  road('inglis', 'Inglis St', ingl, '1295, 1297',
    'Crossed Townsend Street and the Sydney & Louisburg tracks.', ['Inglis and Morrison'])
  road('morrison', 'Morrison St', morrison, '1295, 1297',
    'Ran south from 226 Townsend Street to Brookland.')
  road('hugh', 'Hugh St', hugh, '1295',
    'Linked Townsend Street and Brookland Street.')
  road('mackenzie', 'Mackenzie St', mackenzie, '1295',
    'Linked Townsend Street and Brookland Street.')
  road('st-peters', 'St Peters Rd', stPeters.slice(0, 7), '1289, 1299',
    'Connected Cottage Road, Hospital Street and Cornish Town Road.')
  if (townsendExt) {
    road('townsend-east', 'Townsend St', townsendExt, '1295, 1300',
      'Eastern continuation across Inglis toward Ashby.')
  }
  const prince1900 = old('Prince St').geometry.coordinates
  function hitLine(a, b, line) {
    for (let i = 1; i < line.length; i++) {
      const c = line[i - 1], d = line[i]
      const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0])
      if (Math.abs(den) < 1e-12) continue
      const t = ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / den
      const u = -((a[0] - b[0]) * (a[1] - c[1]) - (a[1] - b[1]) * (a[0] - c[0])) / den
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
    }
    return null
  }
  whitneySegs.forEach((seg, idx) => {
    let pts = seg
    if (seg.length === 3) {
      const p = hitLine(seg[0], seg[1], prince1900) || hitLine(seg[1], seg[2], prince1900)
      if (p) pts = [seg[0], p]
    }
    road('whitney-' + idx, 'Whitney Ave', pts, '1303',
      'Continuation between Cottage Road and Prince Street attested in the 1907–08 directory.')
  })

  // South End & Downtown 1907-08 attested streets.
  const george = later('George St', 'Downtown')
  const georgeSouth = george.slice(21, 35)
  const rockdale = later('Rockdale Ave', 'Downtown').slice(0, 10)
  const beacon = later('Beacon St', 'Downtown')
  const woodill = later('Woodill St', 'Downtown')
  const milton = later('Milton St', 'Downtown')
  const highland = later('Highland St', 'Downtown')
  const oxford = later('Oxford St', 'Downtown')
  const spring = later('Spring St', 'Downtown')
  const newbury = later('Newbury St', 'Downtown')
  const grandview = later('Grandview St', 'Downtown')
  const cromarty = later('Cromarty St', 'Downtown')
  const queen = later('Queen St', 'Downtown')
  const kings = later('Kings Rd', 'Downtown').slice(0, 7)
  const pleasant = later('Pleasant St', 'Downtown')
  const louisa = later('Louisa St', 'Downtown')
  const fairview = later('Fairview St', 'Downtown')
  const johnston = later('Johnston St', 'Downtown')
  const glenwood = later('Glenwood St', 'Downtown')

  road('george-south', 'George St', georgeSouth, '1292–94',
    'Southern continuation past Cottage Road toward Hardwood Hill Cemetery and Spring Street.')
  road('rockdale', 'Rockdale Ave', rockdale, '1299',
    'Southward route from Cottage Road across Woodill, Milton, Highland, Oxford, Spring and Grand View.', ['Rockdale Avenue'])
  road('beacon', 'Beacon St', beacon, '1287, 1299, 1303',
    'Connected 220 George Street and Cottage Road.', ['Beacon and Woodill'])
  road('woodill', 'Woodill St', woodill, '1287, 1299, 1303',
    'Connected George Street and Cottage Road across Rockdale Avenue.')
  road('milton', 'Milton St', milton, '1293, 1299',
    'Between George Street and Cottage Road across Rockdale Avenue.')
  road('highland', 'Highland St', highland, '1293, 1299',
    'Between George Street and Rockdale Avenue.')
  road('oxford', 'Oxford St', oxford, '1299',
    'Crossed Rockdale Avenue toward Cottage Road.')
  road('spring', 'Spring St', spring, '1293, 1297, 1300',
    'Ran east from George Street across Rockdale Avenue.', ['Spring and Newbury'])
  road('newbury', 'Newbury St', newbury, '1293, 1297, 1300',
    'Ran east from George Street to Rockdale Avenue.')
  road('grandview', 'Grandview St', grandview, '1299',
    'Crossed Rockdale Avenue at the south end of the listing.')
  road('cromarty', 'Cromarty St', cromarty, '1290, 1297',
    'Ran south from 834 George Street toward Sullivan’s Brook.', ['Cromarty and O’Neil’s Court'])
  road('queen', 'Queen St', queen, '1286, 1298',
    'Ran south from 48 Argyle Street.', ['Queen Street'])
  road('kings', 'Kings Rd', kings, '1295–96',
    'Began at Esplanade and Lovers’ Lane and crossed Wentworth Creek.', ['Kings Road and Lovers’ Lane'])
  road('pleasant', 'Pleasant St', pleasant, '1292, 1298',
    'Ran east from George Street near Marine Hospital.', ['Pleasant Street'])
  road('louisa', 'Louisa St', louisa, '1292, 1298',
    'Near Marine Hospital and Pleasant Street off George Street.')
  road('fairview', 'Fairview St', fairview, '1286, 1292',
    'Ran north from York Street across Amelia Street.')
  road('johnston', 'Johnston St', johnston, '1299',
    'Linked Dorchester, Ritchie and Pitt streets; Ritchie ran east from Johnson to Dodd.')
  road('glenwood', 'Glenwood St', glenwood, '1294',
    'Printed as Greenwood Street from 697 George to Brookland; aligned to Glenwood Street on NS Archives 1639/1966.', ['Greenwood Street'])

  if (!edition) return

  const approx = 'Approximate location from McAlpine’s 1907–08 street sequence. '
  const dodd = old('Dodd St').geometry.coordinates
  const townsend = old('Townsend St').geometry.coordinates
  const prince = old('Prince St').geometry.coordinates
  const cottage = old('Cottage Road').geometry.coordinates
  const argyle = old('Argyle St').geometry.coordinates
  const george1900 = old('Great George St').geometry.coordinates
  const pitt = old('Pitt St').geometry.coordinates
  const amelia = old('Amelia St').geometry.coordinates

  site('depot', 'Intercolonial depot', mix(dodd[1], dodd[2]),
    approx + 'East side of Dodd Street alongside the Intercolonial Railway tracks.', ['Intercolonial depot'])
  site('powerhouse', 'Electric railway power house', mix(townsend[4], townsend[5]),
    approx + 'North side of Townsend Street after the Intercolonial tracks and before Muggah’s Creek, with the Cape Breton Electric car barn.',
    ['Electric railway power house'])
  site('brookland-hospital', 'Brookland Hospital', mix(hospital[1], hospital[3]),
    approx + 'West side of Hospital Street in Ashby; also referenced on Rigby and St Peter’s roads.', ['Brookland Hospital'])
  site('smallpox-hospital', 'Smallpox Hospital', mix(royal[3], royal[5]),
    approx + 'Royal Avenue beyond Terrace Street.', ['Smallpox Hospital'])
  site('ashby-po', 'Ashby post office', mix(prince[6], prince[7]),
    approx + 'Prince Street between Ashby Road and Whitney Avenue following 514–516.', ['Ashby post office'])
  site('st-joseph', 'St Joseph school', mix(cottage[0], cottage[1]),
    approx + 'West side of Cottage Road before Rockdale Avenue.', ['St Joseph school'])
  site('argyle-school', 'Argyle Street school', mix(argyle[1], argyle[2]),
    approx + '144 Argyle Street near Wentworth Creek bridge.', ['Argyle Street school'])
  site('coal-office', 'Dominion Coal office', mix(george1900[11], george1900[12]),
    approx + '481 George Street beside the Central Shoeing Forge (479), before Townsend.', ['Dominion Coal office'])
  site('foundry', 'Sydney Foundry & Machine Co.', mix(pitt[3], pitt[4]),
    approx + '144–156 Pitt Street beyond George Street, following Rosslyn Rink at 120 Pitt.', ['Rosslyn Rink'])
  site('reel-house', 'Fire department reel house', mix(amelia[1], amelia[2]),
    approx + 'South side of Amelia Street immediately after Charlotte.', ['Fire department reel house'])
}
