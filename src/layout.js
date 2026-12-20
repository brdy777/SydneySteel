'use strict'
const grid=$('grid'),main=document.querySelector('main')
main.insertAdjacentHTML('afterbegin','<div id=tabstrip><div id=tabs></div>'+btn('layout','panels-top-left','Workspace layout')+'</div><div id=documentView hidden></div>')
grid.insertAdjacentHTML('beforeend',['left','right','dock'].map(k=>'<div id="grip'+k+'" class="grip '+k+'" role=separator tabindex=0 aria-orientation="'+(k==='dock'?'horizontal':'vertical')+'" aria-label="Resize '+k+' panel" title="Drag to resize · Double-click to reset"></div>').join(''))
let layout=JSON.parse(localStorage.layoutV2||'{}'),documents=[],activeDoc=null
const storeLayout=()=>localStorage.layoutV2=JSON.stringify(layout)
const defaultSize=k=>({left:innerWidth<1350?206:228,right:innerWidth<1350?234:270,dock:innerHeight<820?156:180})[k]
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
function applyLayout(){
 const cap=grid.clientWidth-49-(layout.density==='compact'?425:475)
 let l=layout.hideLeft?0:clamp(layout.left||defaultSize('left'),185,Math.min(520,cap-(layout.hideRight?0:210)))
 let r=layout.hideRight?0:clamp(layout.right||defaultSize('right'),210,Math.min(560,cap-l))
 let h=collapsed?0:expanded?grid.clientHeight*.50:clamp(layout.dock||defaultSize('dock'),112,grid.clientHeight-367)
 if(grid.classList.contains('focus')){l=r=0;h=0}
 for(let [k,v] of Object.entries({left:l,right:r,dock:h})){
 grid.style.setProperty('--'+k,v+'px');$('grip'+k).setAttribute('aria-valuenow',Math.round(v))
 }
 document.body.classList.toggle('compact',layout.density==='compact')
 document.body.classList.toggle('roomy',layout.density==='roomy')
 document.body.classList.toggle('noFoot',!!layout.hideFooter)
 document.body.classList.toggle('minimalTicks',!!layout.hideTicks)
 $('gripleft').style.left=46+l+'px';$('gripright').style.right=r-3+'px'
 $('gripdock').style.left=49+l+'px';$('gripdock').style.bottom=h-3+'px'
 $('gripdock').hidden=h===0; $('gripleft').hidden=!l;$('gripright').hidden=!r
 $('collapse').innerHTML=ic(collapsed?'chevron-up':'chevron-down')
 $('expand').innerHTML=ic(expanded?'minimize-2':'maximize-2')
 $('hideInfo').classList.toggle('on',!!r)
 $('hideNav').classList.toggle('on',!!l)
 $('layout').classList.toggle('on',!!layout.density&&layout.density!=='normal')
}
function togglePanel(side,force){
 layout['hide'+side]=force??!layout['hide'+side];grid.classList.remove('focus');storeLayout();applyLayout();icons()
}
for(let k of ['left','right','dock']){
 let bar=$('grip'+k)
 const resize=v=>{if(k==='dock'){collapsed=false;expanded=false}layout[k]=Math.max(v,1);applyLayout();layout[k]=parseFloat(grid.style.getPropertyValue('--'+k))}
 bar.onpointerdown=e=>{
 if(e.button!==0)return
 e.preventDefault();bar.setPointerCapture(e.pointerId);grid.classList.remove('focus')
 let base=parseFloat(grid.style.getPropertyValue('--'+k)),x=e.clientX,y=e.clientY
 document.body.classList.add('resizing');bar.classList.add('drag')
 bar.onpointermove=q=>resize(base+(k==='dock'?y-q.clientY:k==='left'?q.clientX-x:x-q.clientX))
 bar.onlostpointercapture=()=>{saveDock();bar.onpointermove=null;document.body.classList.remove('resizing');bar.classList.remove('drag');storeLayout();icons()}
 }
 bar.ondblclick=()=>{delete layout[k];if(k==='dock'){expanded=collapsed=false}applyLayout();storeLayout();icons()}
 bar.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();resize(+bar.getAttribute('aria-valuenow')+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)*(k==='right'?-1:1)*12);storeLayout();icons()}}
}
function setPreset(v){
 grid.classList.remove('focus');collapsed=false;expanded=false
 layout=({normal:{},compact:{density:'compact',left:198,right:232,dock:148},review:{left:210,right:327,dock:255},map:{hideLeft:true,hideRight:true,hideTicks:false},roomy:{density:'roomy',left:244,right:306,dock:202}})[v]
 if(v==='map')collapsed=true
 saveDock();storeLayout();applyLayout();icons()
}
function layoutMenu(){
 dialog('Workspace layout',frameOptions().replace('id=frameChoice','id=layoutFrame')+'<h4>Presets</h4><div class=presets>'+['normal','compact','roomy','review','map'].map(v=>'<button id=preset'+v+'>'+ic(v==='map'?'map':'layout-dashboard')+v+'</button>').join('')+'</div><p>Drag the three boundaries. Double-click an edge to restore its width or height. Keyboard focus on a divider lets you adjust it with the arrow keys.</p><h4>Show in workspace</h4>'+Object.entries({Left:'Project explorer',Right:'Inspector',Footer:'Status line',Ticks:'Timeline shortcuts'}).map(([k,t])=>row('show'+k,layout['hide'+k]?'square':'check-square',t)).join('')+'<h4>Density</h4><select id=density class=field><option value=normal>Standard</option><option value=compact>Compact</option><option value=roomy>Spacious</option></select>'+row('resetPanels','rotate-ccw','Reset workspace'))
 $('layoutFrame').onchange=e=>{localStorage.frameChoice=e.target.value;if(tab==='Places')pane()}
 for(let v of ['normal','compact','roomy','review','map'])click('preset'+v,()=>{setPreset(v);$('modal').close()})
 for(let k of ['Left','Right','Footer','Ticks'])click('show'+k,()=>{togglePanel(k);layoutMenu()})
 $('density').value=layout.density||'normal';$('density').onchange=e=>{layout.density=e.target.value;storeLayout();applyLayout()}
 click('resetPanels',()=>{setPreset('normal');$('modal').close()})
}
$('cmd').insertAdjacentHTML('beforebegin',btn('hideNav','panel-left','Toggle explorer'))
$('cmd').insertAdjacentHTML('afterend',btn('hideInfo','panel-right','Toggle inspector'))
click('hideNav',()=>togglePanel('Left'));click('hideInfo',()=>togglePanel('Right'));click('layout',layoutMenu)
function saveDock(){localStorage.dockState=JSON.stringify({collapsed,expanded})}
function applyDock(){saveDock();applyLayout();icons()}
function tabBar(){main.classList.toggle('hasDocuments',documents.length>0);
 $('tabs').innerHTML='<button id=mapTab class="'+(activeDoc?'':'on')+'">'+ic('map')+'Map · '+year+'</button>'+documents.map((d,i)=>'<div class="docTab '+(activeDoc?.key===d.key?'chosen':'')+'"><button title="'+esc(d.name)+'" id="doc'+i+'">'+ic(d.pdf?'file-text':'image')+'<span>'+esc(d.name)+'</span></button><button title="Close tab" id="remove'+i+'">'+ic('x')+'</button></div>').join('')
 click('mapTab',showMap)
 documents.forEach((d,i)=>{click('doc'+i,d.show);click('remove'+i,()=>{let was=activeDoc===d;documents.splice(i,1);if(was)showMap();else tabBar()})})
 icons()
 if(activeDoc)$('doc'+documents.indexOf(activeDoc))?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function showMap(){
 activeDoc=null;main.classList.remove('viewing');$('documentView').hidden=true;$('documentView').innerHTML='';tabBar();map.invalidateSize();draw()
}
function present(key,name,markup,show,pdf=false){
 let doc=documents.find(d=>d.key===key)
 if(!doc){doc={key,name,show,pdf};documents.push(doc)}
 activeDoc=doc;main.classList.add('viewing');$('documentView').hidden=false;$('documentView').innerHTML=markup
 tabBar()
}
document.addEventListener('keydown',e=>{
 if($('modal').open||e.target.matches('input,select,textarea'))return
 if(e.ctrlKey&&e.key==='b'){e.preventDefault();togglePanel('Left')}
 if(e.ctrlKey&&e.key==='j'){e.preventDefault();$('collapse').click()}
 if(activeDoc){
 if(e.key==='Escape')showMap()
 if(e.key==='ArrowLeft'&&$('prev'))nextAsset(-1)
 if(e.key==='ArrowRight'&&$('next'))nextAsset(1)
 if(e.key==='0'&&$('fit'))$('fit').click()
 }
})
addEventListener('resize',()=>{applyLayout();icons()})
let pref=JSON.parse(localStorage.dockState||'{}');expanded=!!pref.expanded;collapsed=pref.collapsed??true
$('cmd').before($('tools'))
$('hideInfo').after($('layout'))
click('openAssets',()=>{expanded=false;collapsed=!collapsed;resizeDock()})
applyLayout();tabBar()

