'use strict'
const compareSets={'1900':'1900 · town','1934':'1934 · illustrated plan','1955':'1952–57 · Sydney','1978':'1978 · streets','1994':'1988–96 · works','2006':'2006 · roads 2005–06','2024':'Modern · mixed'}
for(let k in compareSets)names['v'+k]=compareSets[k]
function secondScene(w,h){
 const first={era,year,visible,hit,ref,compare,photoHits,selection}
 const cutoff=w*$('split').value/100
 c.save();c.beginPath();c.rect(cutoff,0,w-cutoff,h);c.clip()
 year=era=Number(ref.slice(1));ref='';compare=false;selection=null
 visible=recordsFor(era,year,true).concat(baseFor(era),worksFor(year),datedFeatures.filter(f=>year>=f.properties.from&&year<=f.properties.to)).filter(f=>layerEnabled(f.properties.group)).sort((a,b)=>order[a.properties.group]-order[b.properties.group])
 paint(true)
 c.fillStyle='#153142';c.fillRect(w-191,h-70,181,26);c.fillStyle='#e4f6fd';c.textAlign='center';c.font='600 12px Segoe UI';c.fillText(compareSets[era],w-101,h-53)
 c.restore()
 ;({era,year,visible,hit,ref,compare,photoHits,selection}=first)
}
function compareControls(p){
 p.insertAdjacentHTML('afterbegin','<h4>Compare reconstructions</h4><select id=compareEra class=field>'+Object.entries(compareSets).map(([k,n])=>'<option value="v'+k+'">'+n+'</option>').join('')+'</select>'+row('yrCompare','columns-2','Show on right')+'<p>Left follows the timeline. Select the map on the left to inspect features. Each side has different coverage.</p>')
 $('compareEra').value=ref.startsWith('v')?ref:era===1994?'v2006':'v1994'
 click('yrCompare',()=>{compare=true;setSource($('compareEra').value)})
 if(ref.startsWith('v')){$('fade').disabled=true;$('wipe').onclick=()=>{compare=false;setSource('')}}
}
function splitStart(){
 if(compare){compare=false;setSource('')}
 else{compare=true;setSource(ref||(era===1994?'v2006':'v1994'))}
 openTab('Evidence')
}
click('compare',splitStart)

