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
  // The 1934 drawing compresses Brookland. Carry only the stretches
  // bracketed by McAlpine (1297, 1300–01) and map 1639 across the gap.
  add(illustrated,'Park St')
  add(illustrated,'Union St',0,5)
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

  // On the illustrated plan Trinity reaches George on the inland side
  // of the pond. Center's displayed line starts one junction farther on.
  add(illustrated,'Trinity Ave')
  const trinity=illustrated.get('Trinity Ave')
  if (trinity) illustrated.set('Trinity Ave',[...trinity,illustrated.get('Center St')[0]])
  // Retain the northern approach on the 1934 plan and follow the
  // surveyed Whitney corridor south of Terrace through High and Center.
  const whitney=guides.filter(f=>f.properties.name==='Whitney Ave')
  const south=trace('Whitney Ave',[whitney[0].geometry.coordinates[3],whitney[1].geometry.coordinates[0]])
  const parkToTerrace=trace('Whitney Ave',whitney[0].geometry.coordinates.slice(3,5))
  if (south && parkToTerrace) {
    const north=plan.find(f=>f.properties.name==='Whitney Ave').geometry.coordinates[0]
    illustrated.set('Whitney Ave',[north,...parkToTerrace.slice(1).reverse(),...south])
  }
  tie('Hospital St',[0,'Whitney Ave'])
  // The plan shows Brookland meeting Whitney at Hospital.
  const brookland=illustrated.get('Brookland St')
  illustrated.set('Brookland St',[...brookland,illustrated.get('Hospital St')[0]])
  tie('Vulcan Ave',[0,'Victoria Rd'])
  tie('Mechanic St',[1,'Prince St'])
  tie('State St',[0,'Prince St'])
  tie('Ashby Rd',[0,'Prince St'])
  // The historical Union approach continues the short distance to Cottage.
  const union=illustrated.get('Union St'), cottage=illustrated.get('Cottage Rd')
  if (union && cottage) illustrated.set('Union St',[project(union[0],cottage),...union])

  // McAlpine 1288–89, 1301: Cottage → Center → Washing Brook → Brookland.
  // Keep the original feature keys, splitting the directory run at Brookland.
  // The shared end is approximate. It does not date a bridge or a renaming.
  const directory=new Map()
  const guidePoint=(name,i)=>guides.find(f=>f.properties.name===name).geometry.coordinates[i]
  const western=trace('Union St',[guidePoint('Union St',0),guidePoint('Union St',2)])
  early.set('Meadow Road',[illustrated.get('Union St')[0],...western])
  add(directory,'Union St',2,5)
  add(directory,'Brookland St')
  directory.set('Park St',illustrated.get('Park St'))
  add(directory,'George St',21,34)
  add(directory,'Whitney Ave',0,5)
  directory.set('early-road-whitney-0',trace('Whitney Ave',[whitney[1].geometry.coordinates[0],guidePoint('Whitney Ave',0)]))
  const georgeLink=trace('George St',[guidePoint('George St',14),guidePoint('George St',21)])
  const center=trace('Center St',[guidePoint('Center St',1),guidePoint('Center St',5)])
  // Rigby crosses Center independently of Whitney (McAlpine 1299,
  // Beaton 1934). Use the third junction after George along Cottage.
  const rigby=[project(guidePoint('Cottage Rd',3),cottage),center.at(-1)]
  illustrated.set('Rigby Rd',rigby)
  directory.set('Rigby Rd',[...rigby,guidePoint('Rigby Rd',1)])

  // Preserve the original outer ends on the early sheet. Only the common
  // junctions have support for carrying the later alignment back this far.
  const naming=' Meadow Road on the 1900 plan is probably the western part of Union Street (McAlpine 1907–08, pp. 1288–89, 1301). The date of the name change is unknown.'
  function ashby(rows,year) {
    const paths=new Map(early)
    const original=name=>rows.find(f=>f.properties.group==='Streets' && f.properties.name===name).geometry.coordinates
    const later=year>=1907
    if (later) for (const [name,line] of directory) paths.set(name,line)
    const george=original('Great George St')
    paths.set('Great George St',[...george.slice(0,13),...georgeLink,...(later?[]:george.slice(19))])
    const avenue=original('Whitney Ave')
    if (!later) paths.set('Whitney Ave',[avenue[0],...south,...avenue.slice(8)])
    paths.set('High St',[...illustrated.get('High St'),...original('High St').slice(4)])
    paths.set('Terrace St',[...illustrated.get('Terrace St'),...original('Terrace St').slice(3)])
    paths.set('Center St',[...center,original('Center St')[2]])
    if (later) {
      const sheriff=illustrated.get('Sheriff Ave')
      paths.set('Sheriff Ave',[project(sheriff[0],original('Prince St')),...sheriff.slice(1)])
      const north=rows.find(f=>f.properties.key==='early-road-whitney-1').geometry.coordinates
      paths.set('early-road-whitney-1',[paths.get('Whitney Ave').at(-1),...north.slice(1)])
      const hospital=original('Hospital St')
      paths.set('Hospital St',[project(hospital[0],paths.get('Park St')),paths.get('Brookland St').at(-1),
        project(hospital[2],paths.get('Whitney Ave')),...hospital.slice(3)])
    } else {
      // Map 1265 labels the approach through High to the Brooklands
      // junction Sheriff. Do not move that label to the later Park route.
      paths.set('Sheriff Ave',directory.get('Union St').slice().reverse())
    }
    return paths
  }

  // The 1978 schematic diverts Kings through Wentworth Park. NS Archives
  // 1639 and NTDB 011K01 agree on the bridge and the Alexandra approach.
  // Rejoin the unchanged southern stretch at the first shared vertex.
  const guideLine=key=>guides.find(f=>f.properties.key===key).geometry.coordinates
  const kingsGuide=guideLine('street-kings-rd-448-1454-1955')
  const approach=trace('Kings Rd',kingsGuide.slice(0,7)) || kingsGuide.slice(0,7)
  const junction=i=>approach.reduce((a,b)=>metres(a,kingsGuide[i])<metres(b,kingsGuide[i])?a:b)
  const crescent=guideLine('street-crescent-st-429-1501-1955')
  const bend=trace('Crescent St',crescent.slice(0,2)) || crescent.slice(0,2)
  // McAlpine p. 1290 and both plans put Crescent along the creek to
  // Argyle. The provincial halves end on opposite sides of South Bentinck.
  const eastBend=roads.get('Crescent St').find(line=>
    metres(line[0],crescent[1])<25 && metres(line.at(-1),crescent[2])<5)
  const crossing=plan.find(f=>f.properties.name==='South Bentinck St').geometry.coordinates[1]
  function alongCreek([start,middle,end]) {
    // Skip the offset approaches immediately beside the crossing.
    return [start,...bend.slice(1,-3),middle,...eastBend.slice(2,-1),end]
  }
  if (eastBend) illustrated.set('Crescent St',alongCreek([
    project(bend[0],illustrated.get('Kings Rd')),crossing,eastBend.at(-1)
  ]))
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
    if (year>=1952 && year<1978) {
      const road=guides.find(f=>f.properties.name==='Union St')
      const line=road.geometry.coordinates
      const start=project(line[0],guides.find(f=>f.properties.name==='Cottage Rd').geometry.coordinates)
      return rows.map(f=>{
        if (eastBend && f.properties.key==='street-crescent-st-429-1501-1955') return {
          ...f,geometry:{...f.geometry,coordinates:alongCreek(crescent)},
          properties:{...f.properties,note:f.properties.note+
            ' Creek-side bends inferred from NS Archives 1639 and provincial road vectors (© Nova Scotia, OGL–NS).'}
        }
        if (f.properties.key!==road.properties.key) return f
        return {
          ...f,geometry:{...f.geometry,coordinates:[start,...line]},
          properties:{...f.properties,place:'early-road-union',note:f.properties.note+
            ' Short connection to Cottage Road inferred from NS Archives 1639 and McAlpine p. 1289.'+naming}
        }
      })
    }
    // 1951 still displays the same 1934 reference until the 1952 change.
    if (year<1900 || year>=1952) return rows
    if (year<1934 && !early.has('Mathew St')) {
      const join=(name,...changes)=>ties(early,rows,name,changes)
      join('Ferry St',[2,'Dolbin St',0])
      join('Nepean St',[3,'Dolbin St',0],[4,'Intercolonial St',0])
      join('Mathew St',[2,'Dolbin St',-1],[3,'Intercolonial St',-1])
      join('Dodd St',[0,'Intercolonial St',-1])
    }
    const sheet=year<1934?ashby(rows,year):illustrated
    const continuation=rows.find(f=>f.properties.key==='early-road-union')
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
        if (p.src!=='1900' && !['early-road-kings','early-road-queen','early-road-cromarty',
          'early-road-union','early-road-park','early-road-brookland','early-road-george-south',
          'early-road-whitney-0','early-road-whitney-1','early-road-hospital','early-road-rigby'].includes(p.key)) return f
        // Both names occur twice, on unrelated blocks of the 1900 plan.
        if (name==='Douglas St' && !p.pixels.startsWith('1665,1270')) return f
        if (name==='Dolbin St' && !p.pixels.startsWith('1370,1296')) return f
      }
      const coordinates=sheet.get(p.key) || sheet.get(name)
      if (!coordinates) return f
      const props={...p}
      if (year>=1934 && name==='Trinity Ave') {
        props.note=(props.note||'')+' The short return to Center follows the Center approach on NS Archives 1639. The exact street-name boundary is uncertain.'
      }
      if (year>=1934 && name==='Crescent St') {
        props.note=(props.note||'')+' Creek-side route to Argyle inferred from McAlpine p. 1290 and the 1934 illustration. The precise historical bend is uncertain.'
      }
      if (name==='Meadow Road' || name==='Union St') {
        props.place='early-road-union'
        if (name==='Meadow Road' && continuation) {
          props.name='Union St'
          props.history=continuation.properties.history
        }
        props.note=(p.note||'')+naming
      }
      if (year>=1907 && year<1934 && name==='Sheriff Ave') {
        props.note='Park to Prince inferred from McAlpine 1907–08, p. 1300. The earlier Sheriff alignment differs. The timing of the change is unknown.'
      }
      if (year>=1934 && ['Park St','Union St','Whitney Ave'].includes(name)) {
        props.note=(props.note||'')+' Continuity around Brookland and Terrace inferred between McAlpine 1907–08 (pp. 1297, 1300–01, 1303) and NS Archives 1639. The 1934 drawing compresses these junctions.'
      }
      props.note=(props.note||'')+' Approximate alignment inferred from provincial road vectors (© Nova Scotia, OGL–NS) and 1952–57 junctions.'
      return {...f,geometry:{...f.geometry,coordinates},properties:props}
    })
  }
})()
