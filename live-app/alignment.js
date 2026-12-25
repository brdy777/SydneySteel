'use strict'

// Display geometry only. Resolve the historical observations and directory
// addresses first: their pixel indices refer to the unmodified sheets.
window.alignStreets = (() => {
  const metres = (a,b) => Math.hypot((a[0]-b[0])*77300,(a[1]-b[1])*111150)
  const roads = new Map()
  for (const {properties:p,geometry:g} of window.modern.features) {
    if (p.group!=='Streets' || !/^(ROAD |BRIDGE )/.test(p.note)) continue
    if (!roads.has(p.name)) roads.set(p.name,[])
    roads.get(p.name).push(...(g.type==='LineString'?[g.coordinates]:g.coordinates))
  }
  // Find a continuous provincial path between two independently selected
  // junctions. Four surveyed crossings have 4–7 m breaks in the provincial data.
  // Join only those short breaks, never distant same-name sections.
  function trace(name, guide) {
    const edges=new Map(), points=new Map()
    for (const line of roads.get(name) || []) {
      line.forEach((point,i)=>{
        const key=String(point)
        points.set(key,point)
        if (!edges.has(key)) edges.set(key,new Set())
        if (i) {
          const prev=String(line[i-1])
          edges.get(key).add(prev)
          edges.get(prev).add(key)
        }
      })
    }
    if (['Center St','Inglis St','Nepean St','James St'].includes(name)) {
      const ends=[...edges.keys()].filter(k=>edges.get(k).size===1)
      for (const a of ends) for (const b of ends) {
        if (a!==b && metres(points.get(a),points.get(b))<8) edges.get(a).add(b)
      }
    }
    function nearest(target) {
      let best, distance=15
      for (const [key,p] of points) {
        const d=metres(p,target)
        if (d<distance) { distance=d; best=key }
      }
      return best
    }
    const start=nearest(guide[0]), end=nearest(guide.at(-1))
    if (!start || !end || start===end) return
    const parent=new Map([[start,null]]), queue=[start]
    for (const key of queue) {
      if (key===end) break
      for (const next of edges.get(key)) {
        if (parent.has(next)) continue
        parent.set(next,key)
        queue.push(next)
      }
    }
    if (!parent.has(end)) return
    const path=[]
    for (let k=end;k;k=parent.get(k)) path.push(points.get(k))
    return path.reverse()
  }

  // NS Archives 1639 supplies junction identities, never dates of existence.
  // Cut at those junctions rather than importing modern extensions.
  const guides=window.streetAtlas.lines.filter(f=>f.properties.sheets.includes(1955))
  const early=new Map(), illustrated=new Map()
  function add(target,name,start=0,end,section=0) {
    const source=guides.filter(f=>f.properties.name===name)[section]
    const guide=source.geometry.coordinates.slice(start,end===undefined?undefined:end+1)
    const path=trace(name,guide)
    if (path) target.set(name,path)
  }
  for (const name of ['Argyle St','Campbell St','Dolbin St','Douglas St','Intercolonial St']) add(early,name)
  add(early,'Cottage Rd',0,13)
  add(early,'Kings Rd',0,6)
  add(early,'Queen St')
  add(early,'Cromarty St')
  for (const name of [
    'Argyle St','Queen St','Cromarty St','Shandwick St','Tain St','Ankerville St',
    'Harrison Ave','Gritton Ave','Woodill St','Milton St','Beacon St','Oxford St',
    'Brookland St','Morrison St','Mitchell St','Nepean St','Johnston St','Kendall St',
    'Dominion St','Broadway','Matilda St','Hankard St','Laurier St','Tupper St',
    'St Albans Ave','Furnace St','Dodd St','Dolbin St',
    'Intercolonial St','Pitt St','Hugh St','Mackenzie St','Lorway Ave','Grove St'
  ]) add(illustrated,name)
  add(illustrated,'Cottage Rd',0,11)
  add(illustrated,'Park St',0,5)
  add(illustrated,'Union St',0,3)
  add(illustrated,'High St',0,4)
  add(illustrated,'East St',1,3)
  add(illustrated,'Kitchener St',0,2,1)
  add(illustrated,'French St',0,2,2)
  add(illustrated,'Gatacre St',0,2,2)
  add(illustrated,'Sheriff Ave')
  add(illustrated,'Champlain Ave',0,1)
  add(illustrated,'George St',0,35)
  add(illustrated,'Prince St')
  add(illustrated,'Glenwood St')
  add(illustrated,'Amelia St')
  add(illustrated,'West St',1,6)

  add(illustrated,'Lingan Rd',3,16)
  function through(name,first,last,from=0) {
    const parts=guides.filter(f=>f.properties.name===name)
    const path=trace(name,[parts[first].geometry.coordinates[from],parts[last].geometry.coordinates.at(-1)])
    if (path) illustrated.set(name,path)
  }
  through('Townsend St',0,1)
  through('Dorchester St',0,1)
  through('Victoria Rd',1,0,2)
  through('Roberts St',0,1,2)
  add(illustrated,'Inglis St',3,7)
  add(illustrated,'Terrace St',1,4)
  add(illustrated,'Center St',1,6)
  add(illustrated,'Fairview St',0,1)
  add(illustrated,'James St',1,4)
  add(illustrated,'Columbus Ave',0,1)
  // Victoria Road to the west side of the Pier, excluding later eastern runs.
  add(illustrated,'Jameson St',0,3)
  add(illustrated,'Bryan St')
  add(illustrated,'Ferris St')

  add(illustrated,'Church St',0,2)
  add(illustrated,'Kings Rd',0,9)

  // The illustrated plan splits these streets at Victoria Road. Keep each
  // arm independent, stopping at the corresponding cross street.
  function arm(key,name,start,end) {
    const guide=guides.find(f=>f.properties.name===name).geometry.coordinates
    const path=trace(name,guide.slice(Math.min(start,end),Math.max(start,end)+1))
    if (path) illustrated.set('BI34-'+key,start>end?path.reverse():path)
  }
  arm(80,'Bay St',3,0)
  arm(81,'Bay St',3,6)
  arm(82,'Henry St',2,0)
  arm(83,'Henry St',2,4)
  arm(84,'Mt Pleasant St',1,0)
  arm(85,'Mt Pleasant St',1,3)
  arm(86,'Muggah St',1,0)
  arm(87,'Muggah St',1,4)

  // Retain the unverified parts of neighbouring streets. Tie only the
  // specified vertices to the shared junctions on the corrected paths.
  function project(point,line) {
    let best, distance=Infinity
    for (let i=1;i<line.length;i++) {
      const a=line[i-1], b=line[i], length=metres(a,b)
      if (!length) continue
      const t=Math.max(0,Math.min(1,
        (metres(point,a)**2+length**2-metres(point,b)**2)/(2*length**2)))
      const candidate=a.map((v,j)=>v+t*(b[j]-v))
      const d=metres(point,candidate)
      if (d<distance) { best=candidate; distance=d }
    }
    return best
  }
  function ties(sheet,source,name,changes) {
    const row=source.find(f=>f.properties.group==='Streets' && f.properties.name===name)
    if (!row) return
    const coords=row.geometry.coordinates.slice()
    for (const [index,road,end] of changes) {
      const line=sheet.get(road)
      if (!line || !coords[index]) return
      const point=end===undefined?project(coords[index],line):line.at(end)
      if (!point) return
      coords[index]=point
    }
    sheet.set(name,coords)
  }
  const plan=window.beatonAtlas.features
  const tie=(name,...changes)=>ties(illustrated,plan,name,changes)
  tie('Esplanade',[3,'Amelia St',0],[11,'Kings Rd',0])
  tie('Byng Ave',[0,'Kings Rd',0],[3,'Glenwood St',0])
  tie('Richardson Ave',[1,'Argyle St'])
  tie('School Ave',[1,'Argyle St'])
  tie('Pleasant St',[0,'George St'])
  tie('Cossitt St',[0,'George St'])
  tie('South Bentinck St',[5,'Cromarty St',-1])
  tie('York St',[3,'Dolbin St',0],[4,'Intercolonial St',0])
  tie('Havelock St',[1,'Dolbin St',0])
  // Douglas terminates at Townsend on the illustrated sheet.
  add(illustrated,'Douglas St',0,1)

  tie('Crescent St',[0,'Kings Rd'],[4,'Argyle St',0])
  // Retain the northern approach on the 1934 plan and follow the
  // surveyed Whitney corridor south of Terrace through High and Center.
  const whitney=guides.filter(f=>f.properties.name==='Whitney Ave')
  const south=trace('Whitney Ave',[whitney[0].geometry.coordinates[3],whitney[1].geometry.coordinates[0]])
  if (south) {
    const north=plan.find(f=>f.properties.name==='Whitney Ave').geometry.coordinates.slice(0,2)
    illustrated.set('Whitney Ave',[...north,...south])
  }
  tie('Hospital St',[0,'Whitney Ave'])
  tie('Rigby Rd',[0,'Whitney Ave'])
  tie('Vulcan Ave',[0,'Victoria Rd'])
  tie('Mechanic St',[1,'Prince St'])
  tie('State St',[0,'Prince St'])
  tie('Ashby Rd',[0,'Prince St'])
  // The historical Union approach continues the short distance to Cottage.
  const union=illustrated.get('Union St'), cottage=illustrated.get('Cottage Rd')
  if (union && cottage) illustrated.set('Union St',[project(union[0],cottage),...union])

  // The 1978 schematic diverts Kings through Wentworth Park. NS Archives
  // 1639 and NTDB 011K01 agree on the bridge and the Alexandra approach.
  // Rejoin the unchanged southern stretch at the first shared vertex.
  const guideLine=key=>guides.find(f=>f.properties.key===key).geometry.coordinates
  const kingsGuide=guideLine('street-kings-rd-448-1454-1955')
  const approach=trace('Kings Rd',kingsGuide.slice(0,7)) || kingsGuide.slice(0,7)
  const junction=i=>approach.reduce((a,b)=>metres(a,kingsGuide[i])<metres(b,kingsGuide[i])?a:b)
  const crescent=guideLine('street-crescent-st-429-1501-1955')
  const bend=trace('Crescent St',crescent.slice(0,2)) || crescent.slice(0,2)
  function wentworth(f) {
    const p=f.properties, line=f.geometry.coordinates
    let coordinates
    switch (p.key) {
      case 'street-esplanade-443-1400-1978': coordinates=[line[0],approach[0]]; break
      case 'street-byng-ave-470-1458-1955': coordinates=[approach[0],...line]; break
      case 'street-kings-rd-470-1458-1978': coordinates=[...approach.slice(0,-1),...line.slice(4)]; break
      case 'street-crescent-st-484-1491-1978': coordinates=[junction(1),...bend.slice(1,-1),...line.slice(1)]; break
      // Restore the short link to Argyle within Alexandra's existing record.
      case 'street-alexandra-st-414-1706-1955': coordinates=[junction(4),...line]; break
      default: return f
    }
    return {...f,geometry:{...f.geometry,coordinates},properties:{...p,
      note:p.note+' Wentworth Park alignment inferred from NS Archives 1639, NRCan NTDB 011K01 and provincial road vectors (© Nova Scotia, OGL–NS).'}}
  }

  return (year,rows)=>{
    if (year>=1978 && year<1988) return rows.map(wentworth)
    // 1951 still displays the same 1934 reference until the 1952 change.
    if (year<1900 || year>=1952) return rows
    const sheet=year<1934?early:illustrated
    if (year<1934 && !early.has('Mathew St')) {
      const join=(name,...changes)=>ties(early,rows,name,changes)
      join('Ferry St',[2,'Dolbin St',0])
      join('Nepean St',[3,'Dolbin St',0],[4,'Intercolonial St',0])
      join('Mathew St',[2,'Dolbin St',-1],[3,'Intercolonial St',-1])
      join('Dodd St',[0,'Intercolonial St',-1])
      join('Great George St',[17,'Argyle St',0],[18,'Cottage Rd',0])
      join('Meadow Road',[3,'Cottage Rd',0])
    }
    return rows.map(f=>{
      const p=f.properties
      if (p.key==='early-site-argyle-school' || p.key==='early-site-st-joseph') {
        const path=early.get(p.key==='early-site-argyle-school'?'Argyle St':'Cottage Rd')
        if (!path) return f
        const origin=f.geometry.coordinates
        const point=project(origin,path)
        return {...f,geometry:{...f.geometry,coordinates:point},properties:{...p,
          note:p.note+' Approximate street anchor on the adjusted provincial alignment.'}}
      }
      if (p.group!=='Streets') return f
      const name=p.name==='Cottage Road'?'Cottage Rd':p.name
      if (year<1934) {
        if (p.src!=='1900' && !['early-road-kings','early-road-queen','early-road-cromarty'].includes(p.key)) return f
        // Both names occur twice, on unrelated blocks of the 1900 plan.
        if (name==='Douglas St' && !p.pixels.startsWith('1665,1270')) return f
        if (name==='Dolbin St' && !p.pixels.startsWith('1370,1296')) return f
      }
      const coordinates=sheet.get(p.key) || sheet.get(name)
      if (!coordinates) return f
      return {...f,geometry:{...f.geometry,coordinates},properties:{...p,
        note:(p.note||'')+' Approximate alignment inferred from provincial road vectors (© Nova Scotia, OGL–NS) and 1952–57 junctions. Dates follow the historical source.'}}
    })
  }
})()
