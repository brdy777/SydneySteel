'use strict'
// Attach a dated citation to a specific feature, or show a separate approximate point.
// Keep the base geometry and the original description intact.
function archivePlaces(rows,year,observations,library,preview) {
  const result=rows.slice()
  const current=observations.filter(r=>r.year===year&&!(preview?.source===r.source&&preview.year===year))
  if(preview?.year===year)current.push(preview)
  for(const item of current){
    const {name,source,point,target,note}=item
    const photo=library.find(r=>r.id===source)
    if(!photo)continue
    const draft=item===preview
    const key='archive-'+source+'-'+year
    const entry={year,subject:(draft?'Preview · ':'')+name,text:note,
      source:[photo.date,photo.credit,source].join(' · '),archiveId:source}
    if(target){
      const i=result.findIndex(f=>f.properties.key===target)
      if(i===-1)continue
      const f=result[i],p=f.properties
      result[i]={...f,properties:{...p,history:[entry,...(p.history||[])]}}
    } else {
      const label=(draft?'Preview · ':'')+name
      result.push({type:'Feature',geometry:{type:'Point',coordinates:point},
        properties:{key,place:key,name:label,src:'ARCHIVE',group:'Landmark',site:true,
          note:'Approximate photographic subject. The source date does not establish a construction or removal date.',
          history:[entry]}})
    }
  }
  return result
}
if(typeof module!=='undefined')module.exports=archivePlaces
