'use strict'
const palettes={
 Colour:{...layers,Land:'#eae8dd',Water:'#9bcfda',Trees:'#c3d6b5',Ground:'#d9c8ac',Streets:'#fffdf7',Buildings:'#aaa193','ML roofs':'#b6afa1','Plant roofs':'#dd784b'},
 Night:{Land:'#21303b',Water:'#123448',Trees:'#34544a',Ground:'#4b453e',Rail:'#b2bfce',Streets:'#53606a',Buildings:'#758798','ML roofs':'#607384','Plant roofs':'#fc985c'},
 Archive:{Land:'#f8efd7',Water:'#b7cbc6',Trees:'#cdd1ac',Ground:'#dbc398',Rail:'#665140',Streets:'#fff9eb',Buildings:'#bea990','ML roofs':'#c3ad98','Plant roofs':'#b95e46'},
 Blueprint:{Land:'#174669',Water:'#102d45',Trees:'#236074',Ground:'#345c79',Rail:'#f8dc93',Streets:'#5192a9',Buildings:'#86c2da','ML roofs':'#699eb5','Plant roofs':'#caf4ff'}
}
let paintStyle=JSON.parse(localStorage.atlasPaint||'{"base":"Colour","custom":{},"mapDetail":"Detailed"}')
function color(g){return paintStyle.custom[g]||palettes[paintStyle.base][g]||palettes.Colour[g]}
function restyle(){theme=['Night','Blueprint'].includes(paintStyle.base)?'night':'paper';localStorage.atlasPaint=JSON.stringify(paintStyle);draw()}
function styles(p){
 p.innerHTML='<h4>Map palette</h4><div class=palettes>'+Object.keys(palettes).map(k=>'<button id="pal'+k+'" class="'+(paintStyle.base===k?'on':'')+'"><span style="background:linear-gradient(115deg,'+['Land','Water','Plant roofs'].map((g,i)=>palettes[k][g]+' '+i*33+'% '+(i+1)*33+'%').join(',')+')"></span>'+k+'</button>').join('')+'</div><h4>Detail</h4><select class=field id=mapDetail>'+['Detailed','Flat','Overview'].map(k=>'<option>'+k+'</option>').join('')+'</select>'+row('textLabels',labels?'check-square':'square','Place labels')+row('layerPanel','layers','Show or hide layers')+'<h4>Custom colours</h4>'+row('resetPaint','rotate-ccw','Reset colours')+['Land','Plant roofs',...Object.keys(layers)].map(g=>'<label class=line>'+g+'<input type=color data-col="'+g+'" value="'+color(g)+'"></label>').join('')+'<p>Colours apply across all years and projects. Choosing a preset resets custom colours.</p>'
 for(let k in palettes)click('pal'+k,()=>{paintStyle.base=k;paintStyle.custom={};restyle();pane()})
 $('mapDetail').value=paintStyle.mapDetail
 $('mapDetail').onchange=e=>{paintStyle.mapDetail=e.target.value;restyle()}
 click('resetPaint',()=>$('pal'+paintStyle.base).click())
 click('layerPanel',()=>openTab('Layers'));click('textLabels',()=>{labels=!labels;change(year)})
 p.querySelectorAll('[data-col]').forEach(el=>el.oninput=()=>{paintStyle.custom[el.dataset.col]=el.value;restyle()})
}
function annualRecord(){return sentinel.find(a=>a.year===year)||scenes.find(a=>a.year===year)}
function annualPath(a){return (a.sensor.startsWith('Sentinel')?'sentinel':'observations')+'/'+a.year+'.png'}
function annualSource(){
 let a=annualRecord()
 names.annual=a?a.sensor+' · '+a.date:'No image this year'
 if(!a)delete imgs.annual
 else if(imgs.annual?.dataset.scene!==a.id){let im=imgs.annual=new Image();im.dataset.scene=a.id;im.onload=draw;im.src='assets/'+annualPath(a)}
 $('split').hidden=$('divider').hidden=!(compare&&a)
}
function years(p){
 const a=annualRecord()
 p.innerHTML='<h4>Redrawn maps</h4>'+Object.entries(compareSets).map(([k,t])=>row('era'+k,'map',t,recordsFor(+k,+k,true).length.toLocaleString())).join('')+row('surveyYear','scan','2008 · survey',survey.features.length)+'<p>Counts describe source maps. Dated streets keeps the period base and shows only same-year historical street evidence. Choose Period map to see reference streets between surveys. Period map keeps the preceding map until the next period begins. Closest date can change the base map. Streets follow their own source dates. Strict dates shows only streets documented in the selected year. Gaps mean missing evidence.</p><h4>Satellite · '+year+'</h4>'+(a?row('annualView','image',a.date)+row('annualCompare','columns-2','Compare on map'):'<p>No local scene.</p>')+row('vectors','layers','Map only')+'<p>Landsat from 1984, Sentinel-2 from 2016. Use for broad change. Clouds and scan gaps can obscure detail.</p><h4>Original sheets</h4>'+[1265,'almon1903','goad1907',1361,1639,1966].map(k=>row('sheet'+k,'file-image',library.find(a=>a.file.split('.')[0]===String(k)).name)).join('')
 p.insertAdjacentHTML('beforeend','<h4>Jump to year</h4><div class=palettes>'+stops.map(y=>'<button id="y'+y+'">'+y+'</button>').join('')+'</div>')
 for(let y of stops)click('y'+y,()=>seek(y))
 for(let k in compareSets){$('era'+k).classList.toggle('on',+k===era);click('era'+k,()=>{if(k==='2024'&&mode==='strict')$('mode').value=mode='asof';seek(+k)})}
 click('surveyYear',()=>seek(2008));click('vectors',()=>{compare=false;setSource('')})
 if(a){click('annualView',()=>viewByFile(annualPath(a)));click('annualCompare',()=>{compare=true;setSource('annual')})}
 p.querySelectorAll('[id^=sheet]').forEach(b=>b.onclick=()=>viewByFile(library.find(a=>a.file.split('.')[0]===b.id.slice(5)).file))
}
for(let [key,icon] of [['Years','calendar-days'],['Style','palette'],['Photos','camera']]){
 $('compare').insertAdjacentHTML('beforebegin',btn('menu'+key,icon,key,key))
 click('menu'+key,()=>{showMap();if(key==='Photos')$('navPhotos').click();else openTab(key)})
}
click('dark',()=>{paintStyle.base=theme==='paper'?'Night':'Colour';paintStyle.custom={};restyle();pane()})
click('compare',()=>{showMap();openTab('Evidence')})
restyle()
