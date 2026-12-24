'use strict'
const fs = require('node:fs/promises')
const path = require('node:path')
const sceneFeatures = require('./atlas-scenes.js')
const root = path.resolve(__dirname,'..')

async function readData(key) {
  const text = await fs.readFile(path.join(root,'data',key+'.js'),'utf8')
  return JSON.parse(text.slice(text.indexOf('=')+1).trim().replace(/;$/,''))
}

// The renderer sends identifiers and user notes only. Resolve every path against
// the bundled source index and create a fresh destination on each export.
async function copySelection(picks,parent) {
  const records = await readData('library')
  const byId = new Map(records.map(r => [r.id,r]))
  if (!Array.isArray(picks) || !picks.length || picks.length > byId.size) throw Error('Invalid selection')
  const selected = picks.map(([id,memo]) => {
    if (!byId.has(id) || typeof memo !== 'string') throw Error('Unknown source')
    return {...byId.get(id),memo}
  })
  // Preserve original source files. Replace internal map scripts (some span
  // multiple sheets) with a GeoJSON containing only the chosen features.
  const files = new Set()
  for (const r of selected) {
    if (r.file) files.add(r.file)
    if (r.also) {
      r.also = r.also.filter(name => !name.endsWith('.js'))
      r.also.forEach(name => files.add(name))
    }
  }
  for (const file of files) {
    if (!/^(assets|data)\//.test(file) || file.split('/').includes('..')) throw Error('Invalid source path')
    await fs.access(path.join(root,file))
  }
  const folder = await fs.mkdtemp(path.join(parent,'Sydney Atlas - '))
  for (const file of files) {
    const destination = path.join(folder,file)
    await fs.mkdir(path.dirname(destination),{recursive:true})
    await fs.copyFile(path.join(root,file),destination,fs.constants.COPYFILE_EXCL)
  }
  const data = new Map()
  const load = key => {
    if (!data.has(key)) data.set(key,readData(key))
    return data.get(key)
  }
  for (const r of selected) {
    if (!r.scene || r.bounds) continue
    const features = await sceneFeatures(r.scene,load)
    r.geometry = 'maps/' + r.id + '.geojson'
    await fs.mkdir(path.join(folder,'maps'),{recursive:true})
    await fs.writeFile(path.join(folder,r.geometry),
      JSON.stringify({type:'FeatureCollection',date:r.date,source:r.url,features}),'utf8')
    files.add(r.geometry)
  }
  await fs.writeFile(path.join(folder,'selection.json'),
    JSON.stringify({project:'Sydney Atlas',sources:selected},null,2),'utf8')
  return {folder,count:files.size}
}

module.exports = copySelection
