'use strict'

// McAlpine's supplies the street relationships. Use the 1955/1978 sheets
// only for the geometry of independently attested streets. Keep the earlier
// base intact and meet its lines at the corresponding crossing latitudes.
window.pierCrossings = function pierCrossings(year, rows, observations) {
  const old = name => rows.find(f=>f.properties.src==='1900' && f.properties.name===name)
  if (year<1901 || !old('Hankard St')) return
  const coords = name=>old(name).geometry.coordinates
  const later = name=>window.streetAtlas.lines.find(({properties:p})=>
    p.name===name && p.district==='Whitney Pier' && p.sheets[0]===1955).geometry.coordinates
  const mix = (a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t)
  function at(line, value, axis=1) {
    const i=line.findIndex((p,i)=>i && (p[axis]-value)*(line[i-1][axis]-value)<=0)
    if (i<1) throw Error('Unmatched Whitney Pier crossing at '+value)
    const a=line[i-1], b=line[i]
    return mix(a,b,(value-a[axis])/(b[axis]-a[axis]))
  }
  const north=coords('Road to Low Point Light'), south=coords('Road to Lingan')
  const lingan=coords('Lingan Road'), pier=coords('Pier Road')
  const victoria=[...north,...south.slice(1)]
  const onVictoria=node=>at(victoria,node[1])
  const onLingan=node=>at(lingan,node[1])
  const edition=year===1907 || year===1908
  const basis='Approximate alignment from NS Archives 1639 and 1966, joined to the 1900 plan (1265).'
  const ref='McAlpine’s 1907–08, Sydney street directory'
  // Move the observation to its new selection target without changing the
  // original transcription or counting the same entry twice.
  function link(subject,place) {
    const i=observations.findIndex(e=>e.pages && e.subject===subject)
    if(i<0) throw Error('Missing directory subject '+subject)
    observations[i]={...observations[i],place}
  }
  function road(name,points,pages,description,subject) {
    const key='pier-road-'+name
    if (subject) link(subject,key)
    const place=old(name) ? name : key
    rows.push({type:'Feature',geometry:{type:'LineString',coordinates:points},
      properties:{key,place,name,group:'Streets',src:'PIER',confidence:'approximate',
        note:description+' '+ref+', pp. '+pages+'. '+basis+
          (year>1908?' Carried forward as a reference.':'')}})
  }
  function site(id,name,point,detail,subjects=[]) {
    const key='pier-site-'+id
    for(const subject of subjects) link(subject,key)
    rows.push({type:'Feature',geometry:{type:'Point',coordinates:point},
      properties:{key,place:key,name,group:'Landmark',src:'PIER',site:true,
        confidence:'approximate',note:detail}})
  }
  function fact(id,date,subject,text,pages) {
    observations.push({place:'pier-site-'+id,year:date,subject,text,
      source:'E. C. Beaton, 1996 · history.pdf · PDF '+pages})
  }
  if (year<=1912) {
    site('scotia','Scotia House',coords('Hankard St')[0],
      'Approximate Hankard Street and Lingan Road corner on the 1900 plan. The side of the junction is unknown.'+
      (year>1901 && year<1912?' Presence between accounts is inferred.':''))
    fact('scotia',1901,'Scotia House','F. B. J. Nichols operated this lodging house near the ovens. Beaton cites the Record of 26 February 1901.','p. 162')
    fact('scotia',1912,'Building condition','Beaton describes the building as deteriorated by this year. The date of removal remains unknown.','p. 162')
  }
  if(year<1903) return
  const bay=later('Bay St'), summit=later('Summit St')
  const bayVic=onVictoria(bay[3])
  const bayWest=[bay[0],bay[1],summit[0],bayVic]
  if(year<1907) {
    rows.push({type:'Feature',geometry:{type:'LineString',coordinates:bayWest},
      properties:{key:'pier-road-Bay St',name:'Bay St',group:'Streets',src:'PIER',confidence:'approximate',
        note:'Bay Street district and the Morley house are recorded by 1903. Only the western section is shown as a reference. Beaton, history.pdf, pp. 59, 132–133. '+basis}})
  }
  if(year<=1908) {
    site('morley','Morley double house',summit[0],
      'Approximate Bay and Summit corner. Beaton gives 98–100 Bay. The 1907–08 street list prints Summer at this junction. The street-name match is inferred. '+basis)
    fact('morley',1903,'98–100 Bay Street','Beaton cites the directory for an Open Hearth foreman and a machinist sharing this two-family building. The story that it housed the company office remains unconfirmed.','pp. 132–133')
    fact('morley',1905,'Property sale','Beaton reports a sheriff’s sale to a trust company.','p. 132')
    fact('morley',1907,'Occupants','Beaton identifies employees of Dominion Iron & Steel and Dominion Coal. McAlpine’s p. 1287 lists 98 and 100 immediately before Summer Street.','pp. 132–133')
  }
  if(year<1904) return
  const james=later('James St'), matilda=later('Matilda St')
  const j=onVictoria(james[4]), m=onVictoria(matilda[0]), d=pier[0]
  const columbus=later('Columbus Ave'), col=onVictoria(columbus[0])
  const stAlbans=later('St Albans Ave'), alb=onVictoria(stAlbans[0])
  const bpNote='Surveyed on the 1904 Whitney Pier blueprint (NS Archives 1289). '+basis+(year>1904?' Carried forward as a reference.':'')
  if(year<1907) {
    rows.push({type:'Feature',geometry:{type:'LineString',coordinates:[alb,...stAlbans.slice(1)]},
      properties:{key:'pier-road-St Albans Ave',place:'pier-road-St Albans Ave',name:'St Albans Ave',group:'Streets',src:'PIER',confidence:'approximate',note:bpNote}})
    rows.push({type:'Feature',geometry:{type:'LineString',coordinates:[col,...columbus.slice(1)]},
      properties:{key:'pier-road-Columbus Ave',place:'pier-road-Columbus Ave',name:'Columbus Ave',group:'Streets',src:'PIER',confidence:'approximate',note:bpNote}})
    rows.push({type:'Feature',geometry:{type:'LineString',coordinates:[j,...james.slice(5)]},
      properties:{key:'pier-road-James St',place:'pier-road-James St',name:'James St',group:'Streets',src:'PIER',confidence:'approximate',note:'Eastern section from Victoria toward Lingan. '+bpNote}})
    site('fire','Ward 5 fire station',mix(j,m),
      'Approximate block centre on the 1900 reference. West side of Victoria between James and Columbus/Matilda, marked Fire Station on the 1904 blueprint (NS Archives 1289).'+(year>1904?' Continuity between 1904 and 1907–08 is inferred.':''))
    return
  }
  // Two Pier symbols have names that recur in the directory but the positions
  // do not agree. Keep both sources legible without naming the old buildings.
  for (const [i,f] of rows.entries()) {
    const p=f.properties
    if (p.src==='1900' && /^(659,971|662,975|682,1098|684,1100)( |$)/.test(p.pixels)) {
      rows[i]={...f,properties:{...p,name:p.name+' (1900)',place:'plan-pier-'+p.name,
        note:'Symbol from the 1900 plan (NS Archives 1265). Its identity with the 1907–08 directory site is unverified.'}}
    }
  }

  // Northern blocks. Pier Road leads to the harbour. Retain its western
  // continuation and name only the portion from Shore to Victoria as Dominion.
  const shore=later('Shore Rd'), broad=later('Broadway'), ann=later('St Anns St')
  const atShore=at(pier,shore[1][0],0), atAnn=at(pier,ann[3][0],0)
  const catherine=later('Catherine St'), c=onVictoria(catherine[0])
  const mclean=later('McLean St'), mcl=onVictoria(mclean[0])
  // The older Victoria line bends west here. Meet it before the later
  // Broadway bend, omitting vertices that would double back on the old road.
  const split=onVictoria(broad.at(-2))
  function trim(name,points) {
    const idx=rows.indexOf(old(name))
    rows[idx]={...rows[idx],geometry:{type:'LineString',coordinates:points}}
  }
  trim('Pier Road',[atShore,pier[1]])
  trim('Road to Low Point Light',[...north.filter(p=>p[1]>split[1]),split])
  trim('Road to Lingan',south.slice(7))
  road('Victoria Rd',[split,...north.filter(p=>p[1]<split[1]),...south.slice(1,8)],'1301–02',
    'Inferred name along the old roads to Low Point Light and Lingan. The directory puts Dominion, Matilda, James, Furnace, Jameson, Henry and the Cokeville crossings in this order.','Victoria Road')
  road('Dominion St',[atShore,atAnn,d],'1290, 1301','The old Pier Road approach corresponds to the harbour route. The Shore junction is approximate.','Dominion Street')
  road('Shore Rd',[atShore,shore[0]],'1287, 1300','Only the span from Dominion to Broadway is shown.')
  road('Broadway',[...broad.slice(0,-2),split],'1287, 1302','From Shore across St Ann to Victoria.','Broadway')
  road('St Ann St',[atAnn,...ann.slice(0,-1).reverse()],'1287, 1299','Dominion to Broadway. Paine remains unlocated.','St Ann and Paine')
  road('McLean St',[mcl,...mclean.slice(1)],'1296','East from 1424 Victoria Road.','McLean Street')
  road('Catherine St',[c,...catherine.slice(1)],'1288, 1302','Eastern extent uncertain.','Catherine Street')
  road('St Albans Ave',[alb,...stAlbans.slice(1)],'1302','Surveyed east from Victoria on the 1904 blueprint (NS Archives 1289).')
  road('Columbus Ave',[col,...columbus.slice(1)],'1302','Recorded east of Victoria and surveyed on the 1904 blueprint (NS Archives 1289).')
  road('Matilda St',[m,...matilda.slice(1)],'1296, 1301','Western limit near the coal property is approximate.','Matilda Street')
  road('James St',[...james.slice(0,4),j,...james.slice(5)],'1295, 1301','West of Victoria documented in McAlpine’s; east to Lingan surveyed on the 1904 blueprint (NS Archives 1289). Separate from Jameson near Furnace.','James Street')

  // Southern blocks. Reuse the old Henry segment west of Victoria. Tie
  // Roberts to it and extend Henry only as far as the recorded Lingan junction.
  const henry=coords('Henry St'), h=later('Henry St'), roberts=later('Roberts St')
  const eastHenry=onLingan(h[4]), westHenry=at(henry,h[0][0],0)
  const ferris=later('Ferris St'), bryan=later('Bryan St')
  const f=onVictoria(ferris.at(-1)), b=onVictoria(bryan.at(-1))
  const mt=later('Mt Pleasant St'), mug=later('Muggah St')
  const jameson=later('Jameson St'), jamEast=onLingan(jameson.at(-1))
  const eastSt=later('East St'), westSt=later('West St')
  const fred=later('Frederick St'), currys=later('Currys Lane')
  const bayEast=onLingan(bay[6])
  road('Bay St',[...bayWest,...bay.slice(4,6),bayEast],'1287, 1296, 1299, 1301',
    'Shown from Roberts across Victoria to Lingan. Continuation onto the works is uncertain.','Bay Street')
  road('Summit St',summit,'1287','Printed as Summer Street south from Bay in McAlpine’s 1907–08; aligned to Summit Street on NS Archives 1639/1966.')
  road('Roberts St',[coords('Roberts St').at(-1),...roberts.slice(1,-1),westHenry],'1294, 1299',
    'Extension from Jameson through Ferris and Bay to Henry.')
  road('Jameson St',[coords('Jameson St')[0],...jameson.slice(4,-1),jamEast],'1291, 1295',
    'Eastern extension across Victoria to Lingan, corroborated by the undated c. 1905 blueprint (NS Archives 1618) and the East Street directory crossing.')
  road('East St',eastSt,'1291','East Street south from Jameson toward Hankard Road.','East Street')
  road('West St',westSt,'1294, 1296, 1303','West Street between Jameson and Hankard Road/Bay.','Hankard Road')
  road('Ferris St',[...ferris.slice(0,-1),f],'1292, 1299, 1301','Across Roberts to Victoria. The works boundary is uncertain.','Ferris Street')
  road('Bryan St',[...bryan.slice(0,-1),b],'1288','From the railway across Roberts toward Victoria.','Bryan Street')
  road('Henry St',[henry[0],h[3],eastHenry],'1294, 1296','Eastern continuation toward Cokeville school.')
  road('Muggah St',[mug[0],onVictoria(mug[1]),...mug.slice(2,-1),onLingan(mug.at(-1))],
    '1296–97, 1302','From the coal tracks across Victoria to Lingan.','Mount Pleasant and Muggah streets')
  road('Mount Pleasant St',[mt[0],onVictoria(mt[1]),mt[2],onLingan(mt.at(-1))],
    '1296–97, 1301–02','From the coal tracks across Victoria to Lingan.')
  road('Currys Lane',[currys[0],onLingan(currys[1])],'1290','Off Lingan/Victoria south of Tupper.','Curry’s Lane')
  road('Frederick St',[onLingan(fred[0]),fred[1]],'1292','Ran east/north from 14 Lingan Road near the Sydney & Louisburg tracks.','Frederick Street')
  const victoriaRow=rows.find(r=>r.properties.key==='pier-road-Victoria Rd')
  // Keep prior business observations on the named corridor after the edition.
  for(let i=0;i<observations.length;i++) {
    const e=observations[i]
    if(e.pages && e.place==='Road to Lingan') observations[i]={...e,place:victoriaRow.properties.key}
  }
  if (!edition) return

  const block='Approximate block centre on the 1900 reference. '
  site('fire','Ward 5 fire station',mix(j,m),block+'West side of Victoria between James and Matilda. Marked Fire Station on the 1904 blueprint (NS Archives 1289) and listed at 1199 Victoria in 1907–08.',['Ward 5 fire station'])
  site('post','Whitney Pier post office',mix(m,d),block+'West side of Victoria between Matilda and Dominion, after St James Church. The earlier post office symbol is farther west.',['Whitney Pier post office'])
  site('school','Whitney Pier school',onVictoria(mix(f,col)),block+'Broad east-side interval between Ferris and Columbus from the directory sequence. The earlier school symbol is on the opposite side. The lot remains unresolved.',['Whitney Pier school'])
  site('imperial','Imperial Hall',onVictoria(mix(j,col)),block+'East side of Victoria Road at 1174, north of 1130 toward Columbus Avenue. Exact lot unresolved.',['Imperial Hall'])
  site('maher','Maher dry goods',mix(henry[0],bayVic),block+'East side of Victoria Road at 764, between Henry and Bay.',['Maher dry goods'])
  site('cokeville','Cokeville school',mix(eastHenry,bayEast),block+'The Henry and Lingan listings agree on the area north of Henry and west of Lingan, before Bay.',['Cokeville school'])
  site('redeemer','Holy Redeemer church and convent',mix(james[1],j),block+'James Street near the entries at 61 and 95. The Congregation archives give a second convent location near 77 James. Separate walls are unknown.',['Holy Redeemer convent'])
  site('international','International House',mix(north[7],j),block+'West side of Victoria between Furnace and James.',['International House'])
  site('orange','Orange Hall',mix(north[7],north[8]),block+'West side of Victoria between Jameson and Furnace.',['Orange Hall'])
  site('methodist','Victoria Methodist Church',mix(bayVic,f),block+'East side of Victoria between Bay and Ferris.',['Victoria Methodist Church'])
  site('alban','St Alban’s Church',onVictoria(mix(col,c)),block+'East side of Victoria between Columbus and Catherine.',['St Alban’s Church'])
  site('store','E. McLeod & Co.',c,'Approximate Catherine and Victoria junction on the 1900 reference.',['Catherine Street corner store'])
  site('scandinavian','Scandinavian Hotel',mix(atShore,shore[0]),block+'West side of Shore Road. Only the street and the vicinity of the piers are known.',['Shore Road · Scandinavian Hotel'])
  site('marks','St Mark’s Presbyterian Church',mix(henry[0],eastHenry),block+'South side of Henry between Victoria and Lingan.',['St Mark’s Presbyterian Church'])
}
