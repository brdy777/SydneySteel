'use strict'

// Show contemporary evidence for a year without guessing a camera position.
const photographs = window.atlasLibrary.filter(r =>
  ['Photo','Aerial','Postcard'].includes(r.kind) && r.start && r.end &&
  /^assets\/.+\.(?:jpe?g|png|webp)$/i.test(r.file || ''))
let openArchiveImage
function photosFor(year) {
  const photos = photographs.filter(r=>r.start<=year && r.end>=year)
    .sort((a,b)=>Number(b.kind==='Aerial')-Number(a.kind==='Aerial'))
  const button=$('photos'), panel=$('photograph')
  panel.close()
  button.hidden=!photos.length
  button.textContent=photos.length===1?'1 photo':photos.length+' photos'
  function showPhoto(i) {
    const r=photos[i]
    $('photo-title').textContent=r.title
    $('photo-image').alt=r.title
    $('photo-image').src='../'+r.file
    $('photo-source').textContent=[r.date,r.basis,r.credit].filter(Boolean).join(' · ')
    $('photo-note').textContent=r.note || ''
    $('photo-index').textContent=(i+1)+' / '+photos.length
    $('photo-back').disabled=i===0
    $('photo-next').disabled=i===photos.length-1
    $('photo-back').onclick=()=>showPhoto(i-1)
    $('photo-next').onclick=()=>showPhoto(i+1)
  }
  openArchiveImage=id=>{
    const i=photos.findIndex(r=>r.id===id)
    if(i<0)return
    showPhoto(i)
    panel.showModal()
  }
  button.onclick=()=>{showPhoto(0);panel.showModal()}
  $('photo-close').onclick=()=>panel.close()
  panel.onclose=()=>$('photo-image').removeAttribute('src')
}
