'use strict'
// A single generated source file. Never evaluate an edit or accept a path from a renderer.
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {randomUUID,createHash}=require('node:crypto')
const prefix='window.archiveObservations = '
const encode=rows=>prefix+JSON.stringify(rows,null,2)+'\n'
const digest=text=>createHash('sha256').update(text).digest('hex')
const ensure=(ok,text)=>{if(!ok)throw Error(text)}
function atomic(file,text) {
  const tmp=file+'.'+randomUUID()+'.tmp'
  fs.writeFileSync(tmp,text,{flag:'wx'})
  fs.renameSync(tmp,file)
}
function changes(root) {
  const file=path.join(root,'live-app','observations.js')
  const folder=path.join(root,'runtime','research','changes')
  const index=path.join(folder,'stack.json')
  const library=fs.readFileSync(path.join(root,'data','library.js'),'utf8')
  const items=new Map(JSON.parse(library.slice(library.indexOf('=')+1).trim().replace(/;$/,'')).map(r=>[r.id,r]))
  function state() {
    const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,stdio:'pipe'}).trim()
    let branch=''
    try {
      if(fs.realpathSync(git('rev-parse','--show-toplevel'))===fs.realpathSync(root))
        branch=git('branch','--show-current')
    } catch {}
    ensure(!fs.lstatSync(file).isSymbolicLink() && fs.realpathSync(path.dirname(file))===path.join(fs.realpathSync(root),'live-app'),
      'The observations file must be local to this checkout.')
    const text=fs.readFileSync(file,'utf8')
    ensure(text.startsWith(prefix),'Unexpected observations file. Review the source manually.')
    const rows=JSON.parse(text.slice(prefix.length))
    ensure(Array.isArray(rows),'Expected an array of observations.')
    const stack=fs.existsSync(index)?JSON.parse(fs.readFileSync(index,'utf8')):[]
    const token=digest(text)
    const writable=branch==='research/atlas-preview'
    const last=stack.at(-1)
    return {rows,text,stack,info:{branch,writable,token,count:rows.length,
      undo:writable&&last?.after===token?last.label:null}}
  }
  function validate(data) {
    const {source,year,name,note,point,target}=data
    const r=items.get(source)
    ensure(r?.file&&['Photo','Aerial','Postcard','Map'].includes(r.kind),'Choose an archive image.')
    ensure(Number.isInteger(year)&&year>=1900&&year<=2026,'Choose a year between 1900 and 2026.')
    ensure(typeof name==='string'&&name.trim()&&name.length<=120,'Enter a short place name.')
    ensure(typeof note==='string'&&note.length<=1500,'Use a note up to 1,500 characters.')
    ensure(Array.isArray(point)&&point.length===2&&point.every(Number.isFinite)&&
      point[0]>=-60.248&&point[0]<=-60.119&&point[1]>=46.08&&point[1]<=46.199,
      'Choose a subject inside the atlas.')
    ensure(typeof target==='string'&&target.length<300,'Invalid map reference.')
    return {source,year,name:name.trim(),note:note.trim(),point,target}
  }
  function write(action,token,proposal) {
    const {rows,text,stack,info}=state()
    ensure(info.writable,'Writing requires the isolated research/atlas-preview checkout.')
    ensure(info.token===token,'Source changed. Refresh the desk before editing.')
    fs.mkdirSync(folder,{recursive:true})
    let next
    if(action==='undo') {
      ensure(info.undo,'No matching edit to undo. Check the source diff.')
      const {before}=stack.pop()
      ensure(/^[a-f0-9]{64}$/.test(before),'Incorrect backup identifier.')
      next=fs.readFileSync(path.join(folder,before+'.txt'),'utf8')
      ensure(digest(next)===before,'Backup mismatch. Source unchanged.')
    } else {
      ensure(action==='apply','Unknown edit.')
      const row=validate(proposal)
      const item=items.get(row.source)
      ensure(row.note,'Add a supporting observation before applying.')
      ensure(item.kind!=='Map'&&item.start!=null&&item.start<=row.year&&row.year<=item.end,
        'Only photographs within their catalogue dates can be applied. Other references are preview only.')
      const i=rows.findIndex(r=>r.source===row.source&&r.year===row.year)
      if(i===-1)rows.push(row)
      else rows[i]=row
      next=encode(rows)
      ensure(next!==text,'Already applied.')
      stack.push({label:row.name+' · '+row.year,before:token,after:digest(next),time:new Date().toISOString()})
    }
    atomic(path.join(folder,token+'.txt'),text)
    ensure(fs.readFileSync(file,'utf8')===text,'Source changed. No edit made.')
    atomic(file,next)
    try {atomic(index,JSON.stringify(stack,null,2))}
    catch(error){if(fs.readFileSync(file,'utf8')===next)atomic(file,text);throw error}
    return state().info
  }
  return {validate,write,status:()=>state().info}
}
module.exports=changes
