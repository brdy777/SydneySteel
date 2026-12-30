'use strict'
;(()=>{
  // Local tangent plane for Sydney. Store WGS84 on the map and fractions on the scan.
  const rad=Math.PI/180, origin=[-60.19,46.15]
  const project=([x,y])=>[(x-origin[0])*77250,(y-origin[1])*111150]
  const geographic=([x,y])=>[origin[0]+x/77250,origin[1]+y/111150]
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const azimuth=(a,b)=>(Math.atan2(b[0]-a[0],b[1]-a[1])/rad+360)%360
  const metres=n=>n>=1000?(n/1000).toFixed(2)+' km':n.toFixed(1)+' m'
  const area=pts=>Math.abs(pts.reduce((sum,[x,y],i)=>{
    const [u,v]=pts[(i+1)%pts.length]
    return sum+x*v-y*u
  },0))/2
  function simple(pts){
    const cross=([x,y],[a,b],[u,v])=>(a-x)*(v-y)-(b-y)*(u-x)
    const n=pts.length
    for(let i=0;i<n;i++){
      const a=pts[i],b=pts[(i+1)%n]
      if(distance(a,b)<.1)return false
      for(let j=i+2;j<n;j++){
        if(!i&&j===n-1)continue
        const c=pts[j],d=pts[(j+1)%n]
        if([0,1].some(k=>Math.max(a[k],b[k])<Math.min(c[k],d[k])||Math.max(c[k],d[k])<Math.min(a[k],b[k])))continue
        if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)return false
      }
    }
    return area(pts)>.1
  }

  let fitted=false
  const panel=$('geometry'),map=$('geoMap'),photo=$('geoPhoto')
  const layers=all('#geoLayerMenu input[type=checkbox]')
  const kinds={control:'Control',ray:'Sight line',measure:'Distance',outline:'Footprint'}
  const angles=['bearing','fov','height','pitch','roll']
  const inputFor=k=>$('geo'+k[0].toUpperCase()+k.slice(1))
  const blank=()=>({version:1,camera:{point:null,bearing:0,fov:60,height:null,pitch:null,roll:null},items:[]})
  const hint=t=>$('geoHint').textContent=t
  let data,index,undo,redo,action,pending,match,scan,home,focus,zoom,marks,frame
  const selected=()=>data.items[index]
  const camera=()=>data.camera.point&&project(data.camera.point)
  const screen=([x,y])=>[map.clientWidth/2+(x-focus[0])*zoom,map.clientHeight/2-(y-focus[1])*zoom]
  const local=([x,y])=>[focus[0]+(x-map.clientWidth/2)/zoom,focus[1]-(y-map.clientHeight/2)/zoom]
  const pixel=([x,y])=>[scan.x+x*scan.scale*scan.img.width,scan.y+y*scan.scale*scan.img.height]
  const color=i=>i===index?'#ffcc78':'#68e8db'
  const coords=([x,y])=>y.toFixed(5)+'° N · '+(-x).toFixed(5)+'° W'
  const view=()=>({data:structuredClone(data),index})
  function edit(fn){
    undo.push(view())
    if(undo.length>60)undo.shift()
    redo=[]
    fn()
    changed()
  }
  function changed(){
    draft.geometry=structuredClone(data)
    dirtyEdit()
    $('geoStatus').textContent='Unsaved draft'
    toolMode('pan')
    refresh()
  }
  function restore(from,to){
    if(!from.length)return
    to.push(view())
    ;({data,index}=from.pop())
    changed()
  }
  function refresh(){
    const c=data.camera,item=selected()
    for(const k of angles)inputFor(k).value=c[k]??''
    $('geoPosition').textContent=c.point?coords(c.point):'Camera unset · 0° is north'
    $('geoImport').disabled=!draft.camera
    $('geoRemove').disabled=!c.point||data.items.some(i=>i.kind==='ray')
    $('geoRemove').title='Delete dependent sight lines before removing the camera'
    for(const id of ['aim','ray'])document.querySelector('[data-geo="'+id+'"]').disabled=!c.point
    $('geoUndo').disabled=!pending.length&&!match&&!undo.length
    $('geoRedo').disabled=!!pending.length||!!match||!redo.length
    $('geoSave').disabled=saving||!dirty||!!pending.length||!!match
    const list=$('geoItems')
    list.replaceChildren(...data.items.map((o,i)=>new Option((i+1)+' · '+o.name,i)))
    if(!data.items.length)list.add(new Option('No objects yet',''))
    list.value=item?String(index):''
    $('geoName').value=item?.name||''
    $('geoConfidence').value=item?.confidence||'Proposed'
    for(const id of ['geoName','geoConfidence','geoLocate','geoDelete','geoItems'])$(id).disabled=!item
    $('geoThrough').disabled=!c.point||item?.kind!=='control'
    $('geoMetric').textContent=item?metric(item):'Drag to pan · Scroll to zoom each view'
    draw()
  }
  function metric(item){
    const pts=item.points.map(project)
    if(item.kind==='outline')return area(pts).toFixed(1)+' m² · Perimeter '+metres(pts.reduce((n,p,i)=>n+distance(p,pts[(i+1)%pts.length]),0))
    if(item.kind==='control')return 'Photo '+item.photo.map(v=>(100*v).toFixed(2)+'%').join(', ')+' · '+coords(item.points[0])
    const [a,b]=item.kind==='ray'?[camera(),pts[0]]:pts
    return kinds[item.kind]+' · '+metres(distance(a,b))+' · '+azimuth(a,b).toFixed(1)+'° from north'
  }
  let reviewed
  function toolMode(kind){
    reviewed=null
    action=kind
    pending=[]
    match=null
    all('[data-geo]').forEach(b=>b.classList.toggle('active',b.dataset.geo===kind))
    $('geoFinish').hidden=kind!=='outline'
    $('geoFinish').disabled=true
    photo.style.cursor=kind==='control'?'crosshair':'grab'
    map.style.cursor=kind==='pan'?'grab':'crosshair'
    hint({pan:'Drag either view to pan. Scroll to zoom. Select a numbered point to highlight its match.',
      camera:'Click the map to place or move the proposed camera. Sight lines follow it.',
      aim:'Click the map along the viewing direction. Bearing is clockwise from north.',
      control:'Click a feature in the photo, then its location on the map. Esc cancels.',
      ray:'Click the map to set a sight line from the camera through that point.',
      measure:'Click two map points to measure straight-line distance and bearing.',
      outline:'Click building corners on the map, then Finish. Undo removes the last corner.'}[kind])
    draw()
  }
  function add(kind,pts,photoPoint=null){
    if(data.items.length>=500)return hint('This review already has 500 objects.')
    edit(()=>{
      index=data.items.length
      const obj={kind,name:kinds[kind]+' '+(index+1),confidence:'Proposed',photo:photoPoint,points:pts.map(geographic)}
      if(reviewed&&kind==='control'){
        obj.sourceMark=reviewed[0]
        obj.name=reviewed[2].slice(0,120)
      }
      data.items.push(obj)
    })
  }
  function chooseMap(p){
    const q=local(p),ll=geographic(q)
    if(Math.abs(ll[0])>180||Math.abs(ll[1])>90)return hint('Return to the Sydney area.')
    switch(action){
      case 'pan':return pick(p,false)
      case 'camera':return edit(()=>data.camera.point=ll)
      case 'aim':
      case 'ray':
        if(distance(camera(),q)<.1)return hint('Pick a point away from the camera.')
        if(action==='aim')return edit(()=>data.camera.bearing=Number(azimuth(camera(),q).toFixed(2))%360)
        return add('ray',[q])
      case 'control':
        if(!match)return hint('Pick the photograph point first.')
        return add('control',[q],match)
      default:
        if(pending.length&&distance(pending.at(-1),q)<.1)return
        if(pending.length>=500)return hint('Finish the outline before adding more points.')
        pending.push(q)
        if(action==='measure'&&pending.length===2)return add(action,pending)
        $('geoFinish').disabled=pending.length<3
        hint(action==='measure'?'Choose the second map point.':pending.length+' corners · '+(pending.length<3?'At least three required':'Finish to close the outline'))
        refresh()
    }
  }
  function choosePhoto(p){
    if(reviewed)return hint('Click the map or press Esc to cancel. Correct the photo in References.')
    if(action!=='control')return pick(p,true)
    const pt=[(p[0]-scan.x)/scan.scale/scan.img.width,(p[1]-scan.y)/scan.scale/scan.img.height]
    if(pt.some(v=>v<0||v>1))return hint('Pick a point inside the photograph.')
    match=pt
    hint('Now click the corresponding location on the map. Esc cancels.')
    refresh()
  }
  function sharedEndpoint(pt){
    return data.items.some(o=>o.photo&&distance(screen(project(o.points[0])),pt)<22)
  }
  function pick(p,onPhoto){
    let best=17
    data.items.forEach((o,i)=>{
      const pts=onPhoto?(o.photo?[pixel(o.photo)]:[]):o.points.map(project).map(screen)
      if(!onPhoto&&o.kind==='ray'&&sharedEndpoint(pts[0]))pts[0][0]+=pts[0][0]<map.clientWidth-50?30:-30
      for(const v of pts)if(distance(v,p)<best){best=distance(v,p);index=i}
    })
    refresh()
  }
  function fit(pts){
    if(!pts.length)pts=[home]
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
    focus=[x+w/2,y+h/2]
    zoom=Math.max(.003,Math.min(12,(map.clientWidth-45)/Math.max(250,w),(map.clientHeight-114)/Math.max(250,h)))
    draw()
  }
  function reset(){
    fitted=false
    focus=home.slice()
    zoom=Math.min(map.clientHeight,map.clientWidth)/2150
    draw()
  }
  function draw(){
    if(!panel.open||frame)return
    frame=requestAnimationFrame(()=>{
      frame=null
      if(!panel.open)return
      scan.paint()
      paintMapView()
    })
  }
  function badge(ctx,p,text,tint){
    ctx.save()
    ctx.translate(...p)
    ctx.fillStyle=tint
    ctx.strokeStyle='#07151c'
    ctx.lineWidth=2
    ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.stroke()
    ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#07151c'
    ctx.fillText(text,0,4)
    ctx.restore()
  }
  function paintPhoto(){
    const ctx=photo.getContext('2d')
    photo.width=photo.clientWidth*devicePixelRatio
    photo.height=photo.clientHeight*devicePixelRatio
    ctx.scale(devicePixelRatio,devicePixelRatio)
    ctx.drawImage(scan.img,scan.x,scan.y,scan.img.width*scan.scale,scan.img.height*scan.scale)
    if(marks)for(const [,kind,,pts] of draft.marks){
      ctx.beginPath()
      for(const p of pts)ctx.lineTo(...pixel(p))
      if(kind==='polygon')ctx.closePath()
      if(kind==='point')ctx.arc(...pixel(pts[0]),5,0,Math.PI*2)
      ctx.lineWidth=2;ctx.strokeStyle='#ffd076';ctx.stroke()
    }
    data.items.forEach((o,i)=>{if(o.photo)badge(ctx,pixel(o.photo),i+1,color(i))})
    if(match)badge(ctx,pixel(match),'+','#fff')
  }

  // Load only the chosen sources. Share the original modern dataset with the Map tab.
  const loadingRefs=new Map()
  let references=new Map()
  async function loadLayers(){
    const modern=layers.some(b=>b.checked&&!['grid','plan'].includes(b.value))
    $('geoLegend').textContent=[layers[0].checked?'1934 plan':'',modern?'Modern':'',layers.at(-1).checked?'Grid':''].filter(Boolean).join(' + ')||'Blank'
    const session=references
    try{
      for(const box of layers){
        const key=box.value
        if(!box.checked||key==='grid'||session.has(key))continue
        const source=key==='plan'?'beatonAtlas':'modern'
        if(!window[source]){
          if(!loadingRefs.has(source))loadingRefs.set(source,new Promise((resolve,reject)=>{
            const script=document.createElement('script')
            script.onload=resolve
            script.onerror=()=>{loadingRefs.delete(source);reject(Error('Missing '+source))}
            script.src='/'+source+'.js'
            document.head.append(script)
          }))
          await loadingRefs.get(source)
        }
        if(session!==references||!panel.open)return
        const rows=[]
        for(const {geometry:g,properties:p} of window[source].features){
          if(key!=='plan'&&p.group!==key)continue
          const lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates.flat():g.coordinates
          for(const line of lines){
            const pts=line.map(project)
            let l=Infinity,r=-Infinity,t=-Infinity,b=Infinity
            for(const [x,y] of pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.max(t,y);b=Math.min(b,y)}
            rows.push({pts,l,r,t,b,group:p.group,name:p.name})
          }
        }
        session.set(key,rows)
        draw()
      }
    }catch(e){hint('Reference unavailable. '+e.message)}
  }
  function paintMapView(){
    const w=map.clientWidth,h=map.clientHeight,d=devicePixelRatio
    if(!w||!h)return
    map.width=w*d;map.height=h*d
    const ctx=map.getContext('2d')
    ctx.scale(d,d)
    const [west,north]=local([0,0]),[east,south]=local([w,h])
    const step=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000].find(n=>n*zoom>=55)
    function line(pts,stroke,width=1,fill=null){
      ctx.beginPath()
      for(const p of pts)ctx.lineTo(...p)
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
      ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()
    }
    const names=new Set(),labels=[]
    ctx.font='11px system-ui'
    ctx.globalAlpha=+$('geoOpacity').value/100
    for(const box of layers){
      if(!box.checked)continue
      if(box.value==='grid'){
        for(let x=Math.ceil(west/step)*step;x<east;x+=step)line([[screen([x,0])[0],0],[screen([x,0])[0],h]],'#304552')
        for(let y=Math.ceil(south/step)*step;y<north;y+=step){const sy=screen([0,y])[1];line([[0,sy],[w,sy]],"#304552")}
        continue
      }
      const historic=box.value==='plan'
      for(const {pts,l,r,t,b,group,name} of references.get(box.value)||[]){
        if(l>east||r<west||b>north||t<south)continue
        const path=pts.map(screen)
        const stroke=historic?(group==='Water'?'#79b8c8':'#caaa79'):
          ({Water:'#399ad2',Rail:'#d285a5',Streets:'#8697a8',Buildings:'#687c89'})[group]
        line(path,stroke,group==='Streets'?2:1,group==='Buildings'?'#7899a132':null)
        if(group!=='Streets'||!name||names.has(name)||/ line$|^Unnamed|^ROAD -|^Driveway$|^Track$/i.test(name))continue
        const [x,y]=path[Math.floor(path.length/2)]
        if(x<3||y<16||x>w-ctx.measureText(name).width-4||y>h-22||labels.some(([a,b])=>Math.abs(a-x)<92&&Math.abs(b-y)<24))continue
        names.add(name);labels.push([x,y,name])
      }
    }
    for(const [x,y,name] of labels){
      ctx.lineWidth=3;ctx.strokeStyle='#122029';ctx.strokeText(name,x,y)
      ctx.fillStyle='#f1e9d8';ctx.fillText(name,x,y)
    }
    ctx.globalAlpha=1
    const c=camera()&&screen(camera())
    const endpoint=(a,length)=>[c[0]+Math.sin(a*rad)*length,c[1]-Math.cos(a*rad)*length]
    if(c){
      const {bearing,fov}=data.camera
      const reach=Math.hypot(w,h)+distance(c,[w/2,h/2])
      line([c,endpoint(bearing-fov/2,reach),endpoint(bearing+fov/2,reach)],'#64d9ee',1.6,'#62ccec22')
      ctx.setLineDash([7,5]);line([c,endpoint(bearing,reach)],'#99f3ff',1.7);ctx.setLineDash([])
      badge(ctx,c,'C','#a0edff')
    }
    data.items.forEach((o,i)=>{
      const pts=o.points.map(project).map(screen),tint=color(i)
      if(o.kind==='ray'){
        const a=azimuth(camera(),project(o.points[0]))
        ctx.setLineDash([6,4]);line([c,endpoint(a,distance(c,pts[0])+Math.hypot(w,h))],tint,2);ctx.setLineDash([])
      }else line(pts,tint,2,o.kind==='outline'?tint+'38':null)
      for(const p of pts.slice(1))line([p,[p[0]+1,p[1]]],tint,6)
      // An anchored sight line can share its endpoint with a linked photo point.
      if(o.kind==='ray'&&sharedEndpoint(pts[0])){
        const tip=[pts[0][0]+(pts[0][0]<w-50?30:-30),pts[0][1]]
        line([pts[0],tip],tint)
        badge(ctx,tip,i+1,tint)
      }else badge(ctx,pts[0],i+1,tint)
    })
    // Draw the photograph anchors over their sight lines.
    data.items.forEach((o,i)=>{if(o.photo)badge(ctx,screen(project(o.points[0])),i+1,color(i))})
    if(pending.length){
      line(pending.map(screen),'#fff',2)
      for(const p of pending)badge(ctx,screen(p),'·','#fff')
    }
    ctx.fillStyle='#081117dd';ctx.fillRect(6,h-38,step*zoom+16,33)
    ctx.fillStyle='white';ctx.fillText(metres(step),12,h-20);ctx.fillRect(12,h-14,step*zoom,2)
  }

  function gestures(canvas,click,move){
    let start,previous,dragged
    canvas.onpointerdown=e=>{
      if(e.button!==0||start)return
      start=previous=[e.offsetX,e.offsetY];dragged=false
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove=e=>{
      if(!start)return
      const p=[e.offsetX,e.offsetY]
      if(!dragged&&distance(p,start)<4)return
      if(canvas===map)fitted=false
      dragged=true
      move(p[0]-previous[0],p[1]-previous[1])
      previous=p
      draw()
    }
    canvas.onpointerup=e=>{
      if(start&&!dragged)click([e.offsetX,e.offsetY])
      start=null
    }
    canvas.onlostpointercapture=()=>start=null
  }
  gestures(map,chooseMap,(dx,dy)=>{focus=[focus[0]-dx/zoom,focus[1]+dy/zoom]})
  map.onwheel=e=>{
    e.preventDefault()
    fitted=false
    const p=[e.offsetX,e.offsetY],a=local(p)
    zoom=Math.max(.003,Math.min(20,zoom*(e.deltaY<0?1.3:1/1.3)))
    const b=local(p)
    focus=focus.map((v,i)=>v+a[i]-b[i])
    draw()
  }
  const resize=new ResizeObserver(()=>{
    if(!panel.open)return
    if(fitted)fitMap()
    else draw()
  })
  $('geoHome').onclick=reset
  $('geoFitMap').onclick=fitMap
  function fitMap(){
    fitted=true
    const pts=data.items.flatMap(o=>o.points.map(project))
    if(camera())pts.push(camera())
    if(pts.length)fit(pts);else reset()
  }
  $('geoFitPhoto').onclick=()=>scan.fit()
  $('geoMarks').onclick=()=>{
    marks=!marks
    $('geoMarks').textContent=marks?'Hide marks':'Show marks'
    draw()
  }
  for(const box of layers)box.onchange=()=>{loadLayers();draw()}
  $('geoOpacity').oninput=draw
  for(const b of all('[data-geo]'))b.onclick=()=>{toolMode(b.dataset.geo);refresh()}
  $('geoFinish').onclick=()=>{
    if(!simple(pending))return hint('Trace a non-crossing outline. Undo the last corner or press Esc.')
    add('outline',pending)
  }
  $('geoUndo').onclick=()=>{
    if(pending.length||match){
      pending.pop();match=null
      $('geoFinish').disabled=pending.length<3
      if(!pending.length)toolMode(action)
      else hint(pending.length+' corners · Click to continue')
      refresh()
    }else restore(undo,redo)
  }
  $('geoRedo').onclick=()=>restore(redo,undo)
  $('geoImport').onclick=()=>edit(()=>data.camera.point=draft.camera.slice())
  $('geoThrough').onclick=()=>{
    const q=project(selected().points[0])
    if(distance(q,camera())<.1)return hint('The point must differ from the camera.')
    add('ray',[q])
  }
  $('geoRemove').onclick=()=>edit(()=>data.camera.point=null)
  for(const k of angles){
    const input=inputFor(k)
    input.onchange=()=>{
      const v=input.value===''?null:+input.value
      if(!input.validity.valid||(v===null&&['bearing','fov'].includes(k))){
        input.value=data.camera[k]??''
        hint('Use a value between '+input.min+' and '+input.max+'.')
        return
      }
      edit(()=>data.camera[k]=v)
    }
  }
  $('geoItems').onchange=e=>{index=+e.target.value;refresh()}
  $('geoDelete').onclick=()=>edit(()=>{data.items.splice(index,1);index=Math.min(index,data.items.length-1)})
  $('geoName').onchange=e=>edit(()=>selected().name=e.target.value.trim()||selected().name)
  $('geoConfidence').onchange=e=>edit(()=>selected().confidence=e.target.value)
  $('geoLocate').onclick=()=>{
    fitted=false
    const o=selected()
    fit(o.points.map(project))
    if(o.photo){
      const [x,y]=pixel(o.photo)
      scan.x+=photo.clientWidth/2-x
      scan.y+=photo.clientHeight/2-y
      draw()
    }
  }
  async function saveGeometry(){
    if(pending.length||match)return hint('Finish the current drawing or press Esc before saving.')
    panel.inert=true
    try{
      await save()
      $('geoStatus').textContent=$('message').textContent
    }finally{panel.inert=false;refresh()}
  }
  $('geoSave').onclick=saveGeometry
  panel.onkeydown=e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveGeometry()}
  }
  panel.oncancel=e=>{
    if(saving||action!=='pan'){e.preventDefault();toolMode('pan');refresh()}
  }
  $('geoClose').onclick=()=>{
    if(pending.length||match)return hint('Finish the drawing or press Esc to cancel it before closing.')
    panel.close()
  }
  panel.onclose=()=>{
    if(panel.open)return
    resize.disconnect()
    scan.observer.disconnect()
    photo.onwheel=photo.onpointerdown=photo.onpointermove=photo.onpointerup=photo.onlostpointercapture=null
    scan=null;data=null;undo=redo=null
    references=new Map()
    map.width=photo.width=0
    if(dirty)message('Unsaved review · Save to keep geometry')
  }
  window.linkReviewedPoint=mark=>{
    if(!primary.img||primary.key!==key)return message('Wait for the image to load.')
    $('openGeometry').click()
    const existing=data.items.findIndex(o=>o.sourceMark===mark[0])
    if(existing>=0){
      index=existing
      refresh()
      $('geoLocate').click()
      return
    }
    toolMode('control')
    reviewed=mark
    match=mark[3][0].slice()
    scan.zoom(3)
    const [x,y]=pixel(match)
    scan.x+=photo.clientWidth/2-x
    scan.y+=photo.clientHeight/2-y
    hint(mark[2]+' · Choose a proposed position on the map. Esc cancels.')
    refresh()
  }
  $('openGeometry').onclick=()=>{
    if(!primary.img||primary.key!==key)return message('Wait for the image to load.')
    data=structuredClone(draft.geometry||blank())
    home=project(byArea[draft.areas[0]]||draft.subject||origin)
    index=data.items.length-1
    undo=[];redo=[];marks=true
    $('geoTitle').textContent=db.items[key].title
    $('geoDate').textContent='Camera & Geometry · '+db.items[key].date
    $('geoStatus').textContent=dirty?'Unsaved draft':'Local review'
    $('geoMarks').textContent='Hide marks'
    panel.showModal()
    scan=new Photo('geoPhoto')
    scan.img=primary.img
    scan.paint=paintPhoto
    scan.fit()
    photo.ondblclick=null
    gestures(photo,choosePhoto,(dx,dy)=>{scan.x+=dx;scan.y+=dy})
    toolMode('pan')
    reset()
    if(camera()||data.items.length)$('geoFitMap').click()
    resize.observe(map)
    refresh()
    loadLayers()
  }
})()
