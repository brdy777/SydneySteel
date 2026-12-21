'use strict'
$('tools').innerHTML=btn('compare','columns-2','Compare maps and imagery','Compare')+btn('dark','moon','Light / dark map')+btn('focusMode','maximize','Focus map')
click('focusMode',()=>{grid.classList.toggle('focus');applyLayout();icons()})
const fc=features=>JSON.stringify({type:'FeatureCollection',viewingYear:year,streetEvidence:streetDate(),features})
function download(name,items){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([fc(items)],{type:'application/geo+json'}));a.download=name+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
click('export',()=>{
 dialog('Export map data','<p>GeoJSON · longitude and latitude. Visible layers include their full study area and original source keys. The selected year is a viewing date.</p>'+row('exp2','layers','Enabled layers',visible.length)+row('exp3','scan','In view',hit.length)+(selection?row('exp4','mouse-pointer-2','Selected feature'):'')+row('exp5','image','Map image · PNG')+'<p>Check image permissions before sharing. Data sources are listed in the project guide.</p>')
 let arr=[null,visible,hit.map(r=>r[1]),[selection]]
 arr.forEach((items,i)=>{if($('exp'+(i+1)))click('exp'+(i+1),()=>download('Sydney-'+project+'-'+year+'-'+['edits','layers','view','selection'][i],items))})
 click('exp5',()=>{try{
 const out=document.createElement('canvas');out.width=paper.width;out.height=paper.height+44;let g=out.getContext('2d');g.drawImage(paper,0,0);g.fillStyle='#15232d';g.fillRect(0,paper.height,out.width,44);g.fillStyle='white';g.font='14px Segoe UI';g.fillText('Sydney · '+year+'  |  '+$('badge').innerText+'  |  '+$('credit').innerText,12,paper.height+27,out.width-24)
 let a=document.createElement('a');a.download='Sydney-'+year+'.png';a.href=out.toDataURL();a.click()
 }catch{alert('The browser blocked the image export. Turn off comparison and retry.')}})
})
document.addEventListener('keydown',e=>{
 if($('modal').open){if($('viewer')&&['ArrowLeft','ArrowRight'].includes(e.key))nextAsset(e.key==='ArrowLeft'?-1:1);return}
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='range')return
 if(e.ctrlKey){
 const t={k:'cmd'}[e.key.toLowerCase()]
 if(t){e.preventDefault();$(t).click()}return
 }
 if(e.key==='f'&&selection)fly(selection)
 if(e.key==='d')$('dark').click()
 if(e.key==='?')openTab('Help')
 if(e.key===' '){e.preventDefault();$('play').click()}
})