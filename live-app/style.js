'use strict'
// All layers draw from one dated vector source. Labels use local system fonts.
const palettes = {
  dark:{
    land:'#243040',grounds:'#32484c',park:'#245449',parkEdge:'#337368',
    water:'#0b2033',shallows:'#11304a',coast:'#38789d',brook:'#52abd3',
    pier:'#88745f',pierEdge:'#b49b77',dock:'#d7b07b',shadow:'#08152580',
    industry:'#c58166',structure:'#778ca3',wall:'#9eacc2',stack:'#ff946b',
    point:'#b8c8d7',outline:'#1c2533',rail:'#bbb5b2',ties:'#283040',
    casing:'#19222f',main:'#b48756',street:'#54687d',selection:'#ff795a',
    selectedPoint:'#ff795a',railText:'#d5d6da',streetText:'#ecf3ff',avenueText:'#ffebbc',
    avenueHalo:'#443324',siteText:'#ffbda1',pin:'#ff9865',pinOutline:'#32231d',
    millText:'#ffccab',parkText:'#a2eacf',parkHalo:'#193b37',pierText:'#f6d6a8',
    district:'#e0f2fa',districtHalo:'#152436',waterText:'#83c3e9',waterHalo:'#0b2033',
    halo:'#162336',
  },
  paper:{
    land:'#efeadd',grounds:'#dbddc5',park:'#bdd7ad',parkEdge:'#97b78c',
    water:'#a6d3dc',shallows:'#c2e4e8',coast:'#74adb8',brook:'#72b4c6',
    pier:'#d3b894',pierEdge:'#9a815f',dock:'#957b58',shadow:'#8d766650',
    industry:'#cb9078',structure:'#dfb990',wall:'#ad856c',stack:'#924b35',
    point:'#a27e64',outline:'#fffbef',rail:'#7a7068',ties:'#fff8eb',
    casing:'#c6bda9',main:'#ffe1a2',street:'#fffef9',selection:'#be4b28',
    selectedPoint:'#b74b27',railText:'#695e54',streetText:'#434e4a',avenueText:'#4e493d',
    avenueHalo:'#fff1d6',siteText:'#843f28',pin:'#a84e32',pinOutline:'#fffaf0',
    millText:'#773e2d',parkText:'#335b39',parkHalo:'#e3eed6',pierText:'#6d5946',
    district:'#485e57',districtHalo:'#fffdef',waterText:'#306b7f',waterHalo:'#b2dce3',
    halo:'#fffdf3',
  },
  coast:{
    land:'#e2e9ec',grounds:'#cdd9de',park:'#abd7c4',parkEdge:'#77b9a7',
    water:'#88bedf',shallows:'#a4d2ec',coast:'#4f98c0',brook:'#379dcf',
    pier:'#bbb9bf',pierEdge:'#858895',dock:'#756d79',shadow:'#505e7850',
    industry:'#d29276',structure:'#9caec1',wall:'#738ca7',stack:'#a74f32',
    point:'#687c8b',outline:'#fffbef',rail:'#6f7889',ties:'#ffffff',
    casing:'#b4c3ce',main:'#ffae84',street:'#ffffff',selection:'#d6372c',
    selectedPoint:'#d6372c',railText:'#565f76',streetText:'#384c5a',avenueText:'#513e37',
    avenueHalo:'#ffe6d7',siteText:'#902a24',pin:'#b84037',pinOutline:'#ffffff',
    millText:'#6b3020',parkText:'#1a533c',parkHalo:'#cdeadc',pierText:'#31405d',
    district:'#244467',districtHalo:'#ffffff',waterText:'#164f76',waterHalo:'#9acdea',
    halo:'#f4f9fc',
  },
}
let mapTheme = 'dark'
try {
  const choice = localStorage.getItem('sydney.theme')
  if (Object.hasOwn(palettes,choice)) mapTheme = choice
} catch {}
document.documentElement.dataset.theme = mapTheme

function atlasStyle(theme=mapTheme) {
  const c = palettes[theme]
  const layers = [{id:'land',type:'background',paint:{'background-color':c.land}}]
  const kind = (...names) => ['in',['get','group'],['literal',names]]
  const shape = type => ['==',['geometry-type'],type]
  const all = (...rules) => ['all',...rules]
  const zoom = (...stops) => ['interpolate',['linear'],['zoom'],...stops]
  const add = (id,type,filter,paint,layout={},minzoom=0,maxzoom=24) =>
    layers.push({id,source:'city',type,filter,paint,layout,minzoom,maxzoom})
  const line = (id,filter,color,width,extra={},min=0) =>
    add(id,'line',filter,{'line-color':color,'line-width':width,...extra},{'line-join':'round','line-cap':'round'},min)
  const fill = (id,filter,color,extra={}) => add(id,'fill',all(shape('Polygon'),filter),{'fill-color':color,...extra})
  const label = (id,filter,size,color,more={},min=0,max=24,halo=c.halo,border=1.6) =>
    add(id,'symbol',filter,{'text-color':color,'text-halo-color':halo,'text-halo-width':border},{
      'text-field':['get','name'],'text-font':['Arial'],'text-size':size,'text-padding':4,...more
    },min,max)
  const water = kind('Water')
  const road = all(kind('Streets'),shape('LineString'))
  const tracks = all(kind('Rail'),shape('LineString'))
  const shore = all(water,shape('Polygon'))
  const buildings = all(kind('Buildings','Industry'),shape('Polygon'))
  const main = ['in',['get','name'],['literal',['Prince St','Charlotte St','Whitney Ave','George St','Great George St','Victoria Rd','Esplanade']]]
  const width = (n,m) => ['case',main,n,m]
  fill('grounds',kind('Ground'),c.grounds)
  fill('green',kind('Trees','Park'),c.park,{'fill-outline-color':c.parkEdge})
  fill('sea',water,c.water)
  line('shallows',shore,c.shallows,zoom(12,2,16,12,19,28),{'line-offset':zoom(12,1,16,6,19,14)})
  line('coast',shore,c.coast,1.35)
  line('brook',all(water,shape('LineString')),c.brook,zoom(12,1.2,16,3.4,19,6))
  fill('pier',kind('Docks'),c.pier,{'fill-outline-color':c.pierEdge})
  line('dock',all(kind('Docks'),shape('LineString')),c.dock,zoom(12,2,16,7,19,20))
  fill('building-shadow',buildings,c.shadow,{'fill-translate':[1,2]})
  fill('structures',buildings,['case',kind('Industry'),c.industry,c.structure],{'fill-outline-color':c.wall})
  const point = all(shape('Point'),kind('Buildings','Industry','Stacks'))
  add('points','circle',point,{'circle-color':['case',kind('Stacks'),c.stack,c.point],
    'circle-radius':zoom(12,1,15,2.1,18,4),'circle-stroke-color':c.outline,'circle-stroke-width':0.55,
    'circle-opacity':zoom(13,['case',['==',['get','src'],'NS'],.12,1],16,['case',['==',['get','src'],'NS'],.55,1],17,1),
    'circle-stroke-opacity':zoom(13,['case',['==',['get','src'],'NS'],0,1],17,1)},{},13)
  line('rail',tracks,c.rail,zoom(12,1.7,15,3.6,18,7))
  line('ties',tracks,c.ties,zoom(12,.8,15,1.9,18,4),{'line-dasharray':[3,4]})
  line('casing',road,c.casing,zoom(11,1.7,13,width(6,4),15,width(13,10),17,width(32,27),19,width(107,86)))
  // Keep the main route visible over side-street end caps in every palette.
  line('streets',all(road,['!',main]),c.street,zoom(11,1,13,2.5,15,8,17,24,19,82))
  line('main-streets',all(road,main),c.main,zoom(11,1,13,4.4,15,11,17,29,19,103))
  // Display heights in metres are illustrative. Point symbols have no footprint.
  add('volumes','fill-extrusion',buildings,{
    'fill-extrusion-color':['case',kind('Industry'),c.industry,c.structure],
    'fill-extrusion-height':['case',['==',['get','name'],'Coke ovens'],5,kind('Industry'),15,9],
    'fill-extrusion-opacity':.97
  },{visibility:'none'})
  const selected = ['case',['boolean',['feature-state','selected'],false],1,0]
  line('highlight',all(['!',shape('Point')],['!',water]),c.selection,4,{'line-opacity':selected})
  add('selected-point','circle',shape('Point'),{'circle-radius':7,'circle-color':c.selectedPoint,'circle-opacity':selected,
    'circle-stroke-color':'#fff','circle-stroke-width':2,'circle-stroke-opacity':selected})
  const along = {'symbol-placement':'line','symbol-spacing':385,'text-max-angle':33,'text-keep-upright':true}
  label('rail-label',tracks,12,c.railText,{...along,'text-offset':[0,-.85],'symbol-spacing':540},14.5)
  label('side-street',all(road,['!',main],['!',['boolean',['get','anonymous'],false]],['!=',['get','src'],'NT']),zoom(13,10,15,12.5,18,15),c.streetText,along,13.6)
  label('landmark',kind('Landmark'),13,c.siteText,{'text-font':['Segoe UI Semibold','Arial'],'text-offset':[0,1.15],'text-max-width':10},14.2)
  add('pin','circle',kind('Landmark'),{'circle-color':c.pin,'circle-stroke-width':2,'circle-stroke-color':c.pinOutline,'circle-radius':4},{},14.2)
  label('mill',all(buildings,['!=',['get','name'],'Building'],['!=',['get','name'],'Coke ovens']),12,c.millText,
    {'text-max-width':10},14.35)
  label('green-label',all(kind('Park','Ground'),['!=',['get','src'],'NT']),14,c.parkText,
    {'text-font':['Georgia'],'text-max-width':8},13.8,24,c.parkHalo)
  label('pier-label',all(kind('Docks'),shape('Polygon'),['!=',['get','name'],'Wharf']),12,c.pierText,
    {'text-max-width':8},15.5)
  label('avenue',all(road,main),zoom(12,11,15,13,18,16),c.avenueText,{...along,'symbol-spacing':260,'text-font':['Arial Bold','Arial']},12,24,c.avenueHalo)
  label('district',kind('District'),zoom(12,11,15,15),c.district,
    {'text-font':['Segoe UI Semibold','Arial'],'text-transform':'uppercase','text-letter-spacing':.16,
      'text-max-width':18,'text-padding':14},11,15.15,c.districtHalo,2)
  label('water-label',kind('Water label'),zoom(12,15,15,22,18,29),c.waterText,
    {'text-font':['Georgia Italic','Georgia'],'text-letter-spacing':.08,'text-max-width':18},11,17.3,c.waterHalo,1)
  return {version:8,sources:{city:{type:'geojson',data:{type:'FeatureCollection',features:[]},tolerance:.1}},layers}
}
