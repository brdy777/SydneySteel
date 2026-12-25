'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const changes=require('./changes.cjs')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-changes-'))
try {
  fs.mkdirSync(path.join(tmp,'data'))
  fs.mkdirSync(path.join(tmp,'live-app'))
  fs.copyFileSync(path.join(__dirname,'../data/library.js'),path.join(tmp,'data/library.js'))
  const file=path.join(tmp,'live-app','observations.js')
  const original='window.archiveObservations = []\r\n'
  fs.writeFileSync(file,original)
  const git=(...args)=>execFileSync('git',args,{cwd:tmp,stdio:'pipe'})
  git('init','-b','main')
  const c=changes(tmp)
  const proposal={source:'rcaf',point:[-60.199,46.15],year:1942,target:'',name:'Pilot',note:'Test only'}
  const {token}=c.status()
  assert.throws(()=>c.write('apply',token,proposal),/isolated/)
  git('switch','-c','research/atlas-preview')
  assert.throws(()=>c.write('apply',token,{...proposal,year:1943}),/catalogue/)
  assert.throws(()=>c.write('apply',token,{...proposal,point:[0,0]}),/inside/)
  const a=c.write('apply',token,proposal)
  assert.equal(a.count,1)
  assert.throws(()=>c.write('undo',token),/changed/)
  const b=c.write('apply',a.token,{...proposal,note:'Revision'})
  assert.equal(b.count,1)
  assert.equal(changes(tmp).write('undo',b.token).token,a.token)
  const current=fs.readFileSync(file)
  fs.appendFileSync(file,'\n')
  assert.throws(()=>c.write('undo',a.token),/changed/)
  assert.equal(c.status().undo,null)
  fs.writeFileSync(file,current)
  c.write('undo',a.token)
  assert.equal(fs.readFileSync(file,'utf8'),original)
  console.log('Protected branch, dates, bounds, update, concurrent edit and exact undo verified.')
} finally {fs.rmSync(tmp,{recursive:true,force:true})}

const archivePlaces=require('../live-app/archive.js')
const base=[{properties:{key:'park',name:'Victoria Park',note:'Original'}}]
const library=[{id:'rcaf',date:'1942',credit:'RCAF'}]
const add={source:'rcaf',year:1942,point:[-60.199,46.15],name:'Park',note:'Long roofs',target:''}
const note={...add,target:'park'}
assert.deepEqual(archivePlaces(base,1941,[note],library),base)
assert.deepEqual(archivePlaces(base,1943,[add],library),base)
const attached=archivePlaces(base,1942,[note],library)
assert.equal(attached[0].properties.history[0].archiveId,'rcaf')
assert.equal(attached[0].properties.note,'Original')
assert.equal(base[0].properties.history,undefined)
const preview=archivePlaces(base,1942,[note],library,add)
assert.equal(preview.length,2)
assert.equal(preview[0].properties.history,undefined)
assert.equal(preview[1].properties.name,'Preview · Park')
console.log('Dated notes, single-year points and temporary substitution verified.')
