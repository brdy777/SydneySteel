module.exports=async p=>{
 const assert=require('assert'),click=async id=>{await p.locator('#'+id).click({timeout:2500});await p.waitForTimeout(90)}
 await p.setViewportSize({width:1200,height:780})
 await click('workspace');await click('choosecity')
 assert.equal(await p.locator('#year').innerText(),'2024')
 await p.fill('#timeYear','1900');await p.press('#timeYear','Enter');await click('workspace');await click('choosesteel');assert.equal(await p.locator('#year').innerText(),'1994')
 await click('workspace');await click('choosecity');assert.equal(await p.locator('#year').innerText(),'1900')
 await click('openAssets')
 for(let k of ['left','right','dock']){
 let rect=await p.locator('#grip'+k).boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+(k==='left'?55:-35),y-50,{steps:4});await p.mouse.up()
 }
 const sizes=()=>p.evaluate(()=>['left','right','dock'].map(x=>document.getElementById(x)[x==='dock'?'clientHeight':'clientWidth']))
 let a=await sizes();console.log('resized',a);await p.reload();await p.waitForTimeout(600);console.log('restored',await sizes());assert.deepEqual(a,await sizes())
 await click('layout');await click('presetcompact');await click('navPhotos');console.log('photos',await p.locator('#plCount').innerText());await click('ph0')
 await p.screenshot({path:'phone.jpg'})
 const zoom=()=>p.evaluate(()=>map.getZoom())
 assert.equal(await zoom(),15)
 await click('photoClose');assert.equal(await zoom(),18)
 await click('goto');assert.equal(await zoom(),15)
 await click('navPlaces')
 const mills=p.locator('#pane .row').filter({hasText:'Rail mills'})
 for(const [choice,expected] of [['district',14],['keep',14],['detail',17],['wide',15]]){
  await p.selectOption('#frameChoice',choice)
  await mills.click()
  assert.equal(await zoom(),expected,choice)
 }
 await click('workspace');await click('choosesteel')
 await click('navResearch');await click('eng')
 console.log('pdf',await p.locator('#documentView iframe').count());await click('mapTab')
 await p.setViewportSize({width:1080,height:710});await p.waitForTimeout(350)
 await p.screenshot({path:'smallui.jpg'})
}
