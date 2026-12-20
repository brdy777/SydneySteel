// Add documented GeoJSON features here. See README.md for field names.
window.datedFeatures = []

// Preserve original geometry and federal feature keys for inspection and export.
const plantSymbols={
 TANK:['Tanks','#177e89','Tank','Circular marker represents a mapped location. Diameter and contents unknown.'],
 'TRANSFORMER STATION':['Substations','#8465bb','Substation','Electrical transformer station. Symbol is not a surveyed property boundary.'],
 CRANE:['Cranes','#b45e19','Crane','Line mapped as a crane. End marks indicate mapped extent, not the precise travel limits.'],
 CONVEYOR:['Conveyors','#5c6575','Conveyor','Linear alignment. Width and supports unknown.'],
 WHARF:['Wharves','#77503b','Wharf edge','Mapped waterfront edge. Only the surveyed line is represented.'],
 EMBANKMENT:['Embankments','#af8c54','Embankment','Mapped extent. Slope direction and height unverified.']
}
function indexPlant(){
 let seq={}
 for(let {properties:p,geometry:g} of historic.features){
  if(!p.site)continue
  let sym=plantSymbols[p.entity]
  if(sym){
   let [layer,col,name,note]=sym
   layers[layer]=col
   p.group=layer
   seq[layer]=(seq[layer]||0)+1
   if(p.name.toLowerCase()===p.entity.toLowerCase())p.name=name+' '+seq[layer]
   p.note=note+' Numbers are local map references. Operating years unknown.'
  }
  if(p.entity==='BUILDING'&&g.type==='Point'){
   p.group='Structure pins';layers[p.group]='#8c5035'
   p.name='Structure '+(seq.b=(seq.b||0)+1)
  }
 }
}

const plantHistory={
 1987:['Integrated works','The second modernization phase continued. Battery 6 still operated intermittently. The 1979 plan predates the rebuilt blast furnace.',[6,21,28]],
 1988:['Coke production ends','CBCL dates the last Battery 6 shutdown to February. Dismantling began in spring. Most Domtar tanks came down that year.',[4,12,14]],
 1989:['Change of process','The blast furnace shutdown was announced in January. The last open-hearth heats were in June. The electric arc furnace started in December.',[28,31,32]],
 1990:['Electric steelmaking','Scrap melting and continuous casting replaced the integrated route. Work on the coke batteries was winding down by May.',[31,32,70]],
 1991:['Conversion complete','The tar ponds cleanup incinerator was completed. Its construction date does not establish operation.',[31,33,49]],
 1992:['Electric mill','No independent 1992 building survey is loaded. The federal sheet combines several years of mapping.',[31,49,70]],
 1993:['Property transfer','The April transfer included coke ovens and tar ponds land. Ownership changed without establishing a demolition date.',[13,41]],
 1994:['Federal map reference','The 1994 photography underlies general map detail. Road revisions extend to 1996. A stack on this sheet does not prove operation.',[34,36,41]],
 1995:['Rail production period','The province recorded further debt write-offs. An independent footprint survey for this year remains unavailable.',[49,50,51]],
 1996:['Proposed sale falls through','Minmetals left the proposed purchase. The Joint Action Group began its work on the surrounding lands.',[40,49]],
 1997:['Field inventory','Surveyors documented flooded coke battery basements, two abandoned stacks and a partially dismantled coal pocket. See table 2-15.',[4,12]],
 1998:['Further dismantling','Steam lines, the water standpipe, coal pocket and timber trestles were dismantled during the cleanup. Hoogovens took over management.',[12,36]],
 1999:['Mill water systems','CBCL describes recirculation in the bloom and rail mills. The rod and bar mill was idle. See printed pages 50–51.',[42,49,53]],
 2000:['Final rail','The Sydney Steel Museum dates the last rolled rail to 22 May. Production ending does not mean the buildings were gone.',[40,49,50,64]]
}
function plantPanel(p){
 const info=plantHistory[year]
 if(!info||project!=='steel')return
 const [title,note,pics]=info
 p.innerHTML='<span class=tag>'+year+' · SYDNEY STEEL</span><h2>'+title+'</h2><p>'+note+'</p>'+line('Base map',eraTitle())+row('openChron','book-open','1999 assessment')+row('openEPS','file-image','1979 layout')+row('openCoke','map-pin','Coke works')+row('planSwitch','layers',planOn?'Hide 1979 detail':'Compare 1979 detail')+'<p>'+(mode==='strict'?'Switch to Period map to compare other dates.':'Plan outlines show the 1979 survey. Coloured zones follow the 2006 assessment. Neither dates a roof.')+'</p><h4>Related images · location unverified</h4><div id=extra></div><a target=_blank href="'+esc(catalog[22].URL)+'">Museum chronology ↗</a>'
 $('planSwitch').disabled=mode==='strict';if(mode==='strict')$('planSwitch').textContent='1979 comparison off'
 click('openChron',()=>viewByFile('CBCL1999.pdf'));click('openEPS',()=>viewByFile('EPS1980.pdf'));click('openCoke',()=>go('Coke works'));click('planSwitch',togglePlan)
 pictureRows($('extra'),pics)
}
function pictureRows(a,ids){
 for(let n of ids){
  let file='m'+n+'.jpg',asset=library.find(o=>o.file===file)
  a.insertAdjacentHTML('beforeend','<button class=row id="context'+n+'"><img width=56 height=38 style="object-fit:cover" src="assets/'+file+'">'+esc(asset.name)+'</button>')
  click('context'+n,()=>viewByFile(file))
 }
}
let planOn=localStorage.planOn==='1'
function togglePlan(){if(mode==='strict')return tell('Switch to Period map to compare the 1979 plan');planOn=!planOn;localStorage.planOn=planOn?'1':'0';disabled.delete('1979 plan');change(year)}
function worksFor(y){
 if(y===1979)return epsAtlas
 if(y<1987||y>2000||mode==='strict')return []
 return worksAtlas.filter(f=>y>=f.properties.from&&y<=f.properties.to).concat(planOn?epsAtlas:[])
}
