const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const root=path.join(__dirname,'..')
 const output=process.env.ATLAS_PREVIEWS||path.join(root,process.argv.includes('--refresh-previews')?'previews':'.test-previews')
 require('node:fs').mkdirSync(output,{recursive:true})
 process.chdir(output)
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 for(const test of ['viewer','timeline','views','streets','sources','three']){
 const p=await b.newPage({viewport:{width:1280,height:688}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(path.join(root,'studio.html')).href)
 await p.waitForTimeout(450)
 await require('./'+test+'.cjs')(p)
 assert.deepEqual(errors,[])
 await p.close()
 console.log('Passed',test)
 }
 }finally{await b.close()}
})()
