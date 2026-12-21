'use strict'
let restoring=false,ready=false
const projectPicker=$('workspace')
function state(){
 let c=map.getCenter()
 return {roadVersion:2,shortRange,panel:tab,year,lat:c.lat,lng:c.lng,z:map.getZoom(),mode,disabled:[...disabled],theme,pins,labels,ref,compare,alpha,photoMode,showHeritage,group:$('collection').value,split:$('split').value}
}
function saveView(){
 if(ready&&!restoring)localStorage.setItem('workspace.'+project,JSON.stringify(state()))
}
function switchProject(key){
 if(!workspaces[key])return
 saveView();restoring=true
 if(playing)$('play').click()
 showMap();selection=null;focusedPhoto=null
 project=key;localStorage.atlasProject=key;document.title='Sydney Atlas • '+workspaces[key].title+' • Reconstruction Studio'
 const d=workspaces[key],s=JSON.parse(localStorage.getItem('workspace.'+key)||'{}')
 projectPicker.innerHTML=ic(d.icon)+' '+d.title+ic('chevron-down')
 const defaultMode=key==='city'?'dated':'asof'
 mode=s.mode==='strict'||(s.roadVersion===2&&['dated','asof','nearest'].includes(s.mode))?s.mode:defaultMode
 $('mode').value=mode;restyle();disabled=new Set(s.disabled||['Points']);if(!s.roadVersion)for(let g in secondaryRoutes)disabled.add(g);labels=s.labels??true;pins=!!s.pins
 ref=s.ref||'';compare=!!s.compare;alpha=s.alpha??.54;photoMode=s.photoMode||'off';showHeritage=s.showHeritage??false
 $('split').value=s.split??50;$('split').hidden=$('divider').hidden=!(compare&&ref);$('divider').style.left=$('split').value+'%'
 $('filter').value='';$('collection').value=s.group||d.collection;renderCards()
 if(s.lat!==undefined)map.setView([s.lat,s.lng],s.z,{animate:false});else go(d.focus)
 shortRange=!!s.shortRange;timelineMarks();tab=(tabs[s.panel]||['Style','Years'].includes(s.panel))?s.panel:'Layers';change(s.year||d.year);restoring=false;ready=true;saveView()
}
function picker(){
 dialog('Choose project','<p>Two projects share the same geography and source library. Each retains its own map position, year, and layers.</p>'+Object.entries(workspaces).map(([key,d])=>'<button class="projectChoice '+(key===project?'on':'')+'" id="choose'+key+'">'+ic(d.icon)+'<span><b>'+d.title+'</b><br><small>'+d.description+'</small></span><span class=grow></span>'+'</button>').join('')+row('srcFolder','folder-open','Open source folder'))
 for(let k in workspaces)click('choose'+k,()=>{$('modal').close();switchProject(k)})
 click('srcFolder',()=>$('files').click())
}
click('workspace',picker)
addEventListener('beforeunload',saveView)
map.on('moveend',saveView)
document.addEventListener('change',()=>setTimeout(saveView,0))
document.addEventListener('click',()=>setTimeout(saveView,0))
switchProject(workspaces[localStorage.atlasProject]?localStorage.atlasProject:'steel')


