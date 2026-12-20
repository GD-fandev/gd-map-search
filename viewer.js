import {base,embed,route,mapURL,navigateMap,syncOverlay} from './navigation.js'
import {local,t} from './language.js'
const $ = s => document.querySelector(s)

const stage = $('#stage'), plane = $('#plane'), art = $('#art'), pins = $('#pins')
const player = $('#player')
let arrival, records, current, zoom = 1, dx = 0, dy = 0, position
let settings = {entrances:true, labels:true, levels:false, worldLabels:true, facility:'', player:true}
const find = id => records.find(m => m.id === id)


// Keep labels inside the viewport while leaving the game-coordinate dots fixed.
function arrangeLabels(){
  const box = stage.getBoundingClientRect()
  const labels = [...pins.querySelectorAll('.pin:not(.shop) b,.shop.selected b')].map(el=>({
    el, dot:el.parentNode.getBoundingClientRect(), w:el.offsetWidth, h:el.offsetHeight
  }))
  labels.sort((a,b)=>Number(b.el.parentNode.classList.contains('arrival'))-Number(a.el.parentNode.classList.contains('arrival')))
  const taken=[...stage.querySelectorAll('select:not([hidden])')].map(el=>el.getBoundingClientRect())
  for(const level of pins.querySelectorAll('.pinLevel')){
    const dot=level.parentElement.getBoundingClientRect()
    const cx=dot.left+dot.width/2
    const cy=dot.top+dot.height/2
    level.hidden=cx<box.left||cx>box.right||cy<box.top||cy>box.bottom
    if(level.hidden)continue
    const half=level.offsetWidth/2+2
    level.style.marginLeft=(Math.max(box.left+half,Math.min(cx,box.right-half))-cx)+'px'
    taken.push(level.getBoundingClientRect())
  }
  for(const marker of pins.querySelectorAll('.pin:not(.labelOnly)')) taken.push(marker.getBoundingClientRect())
  for(const {el,dot,w,h} of labels){
    const x=dot.left+dot.width/2, y=dot.top+dot.height/2
    const left=Math.max(box.left+2,Math.min(x-w/2,box.right-w-2))
    let visible=false
    if(x>=box.left && x<=box.right && y>=box.top && y<=box.bottom){
      for(const top of [y-10-h,y+10,y-13-2*h,y+13+h,y-16-3*h,y+16+2*h]){
        if(top<box.top || top+h>box.bottom || taken.some(r=>
          left<r.right+2 && left+w>r.left-2 && top<r.bottom+2 && top+h>r.top-2)) continue
        taken.push({left,top,right:left+w,bottom:top+h})
        el.style.transform='translate('+(left-x)+'px,'+(top-y)+'px)'
        visible=true
        break
      }
    }
    if(!visible) el.style.transform='translate(-50%,-150%)'
    el.style.visibility=visible?'visible':'hidden'
  }
}
let frame
function arrange(){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(arrangeLabels)
}
function layout() {
  if (!current) return
  const {width,height} = current.imageSize
  const scale = Math.min(stage.clientWidth/width, stage.clientHeight/height)*zoom
  const w = width*scale, h = height*scale
  dx = Math.max(-w/2, Math.min(w/2,dx))
  dy = Math.max(-h/2, Math.min(h/2,dy))
  Object.assign(plane.style,{width:w+'px',height:h+'px',
    transform:'translate('+dx+'px,'+dy+'px) translate(-50%,-50%)'})
  arrange()
  if ($('#percent')) $('#percent').textContent = Math.round(zoom*100)+'%'
}
new ResizeObserver(layout).observe(stage)
function magnify(factor,x=0,y=0) {
  const next = Math.max(1, Math.min(8,zoom*factor))
  dx = x+(dx-x)*next/zoom
  dy = y+(dy-y)*next/zoom
  zoom = next
  if (zoom === 1) dx = dy = 0
  layout()
}
stage.onwheel = e => {
  if(e.target.closest('select')) return
  hoverShop(null)
  e.preventDefault()
  const r = stage.getBoundingClientRect()
  magnify(e.deltaY<0?1.2:1/1.2,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
}
// Keep the visible marker small but resolve overlapping hit areas by distance.
let hovered, tap
function nearestShop(e){
  if(embed || e.target.closest('select,.gate,.region')) return null
  let radius=e.pointerType==='touch'?24:18
  let hit=null
  for(const el of pins.querySelectorAll('button.shop')){
    const r=el.getBoundingClientRect()
    const distance=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
    if(distance<radius){ hit=el; radius=distance }
  }
  return hit
}
function hoverShop(el){
  if(el===hovered) return
  hovered?.classList.remove('near')
  hovered=el
  hovered?.classList.add('near')
  stage.classList.toggle('nearShop',!!el)
}
stage.onpointerleave=()=>hoverShop(null)
const touches = new Map()
const mobileTouch=e=>e.pointerType==='touch' && document.body.classList.contains('phone')
// Touch taps are resolved by distance on pointerup. Ignore the compatibility click.
stage.addEventListener('click',e=>{
  if(e.detail && e.target.closest('.pin') && (mobileTouch(e)||
     (document.body.classList.contains('phone') && (e.sourceCapabilities?.firesTouchEvents||performance.now()-lastTouchUp<500)))){
    e.preventDefault()
    e.stopPropagation()
  }
},true)
let lastTouch, lastTouchUp=-Infinity
function tapMap(start){
  const direct=start.target.closest('button.pin')
  let hit=direct, distance=22
  if(!direct)for(const pin of pins.querySelectorAll('button.pin:not(.labelOnly)')){
    const r=pin.getBoundingClientRect()
    const d=Math.hypot(start.x-r.left-r.width/2,start.y-r.top-r.height/2)
    if(d<distance){hit=pin;distance=d}
  }
  const preview=pins.querySelector('.preview')
  preview?.classList.remove('preview')
  if(hit){
    lastTouch=null
    if(hit!==preview&&hit.matches('.hoverLabel:not(.labelOnly)')){
      hit.classList.add('preview')
      arrange()
    }else hit.click()
    return
  }
  if(settings.facility)document.dispatchEvent(new CustomEvent('shopselect',{detail:''}))
  if(lastTouch&&start.timeStamp-lastTouch.timeStamp<330&&Math.hypot(start.x-lastTouch.x,start.y-lastTouch.y)<25){
    const r=stage.getBoundingClientRect()
    magnify(zoom>=4?0:2,start.x-r.left-r.width/2,start.y-r.top-r.height/2)
    lastTouch=null
  }else lastTouch=start
}
function gesture(){
  const [a,b] = touches.values()
  return b ? [(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)] : [a.x,a.y,0]
}
stage.onpointerdown = e => {
  if(e.button || e.target.closest('select') || (!mobileTouch(e)&&e.target.closest('.gate,.region'))) return
  tap=touches.size || embed ? null : e
  stage.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,e)
}
stage.onpointermove = e => {
  if(!touches.has(e.pointerId)){
    if(!touches.size && e.pointerType!=='touch') hoverShop(nearestShop(e))
    return
  }
  if(tap && Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<5) return
  tap=null
  lastTouch=null
  hoverShop(null)
  const [x,y,d] = gesture()
  touches.set(e.pointerId,e)
  const [u,v,l] = gesture()
  dx += u-x
  dy += v-y
  if(d&&mobileTouch(e)){
    const r=stage.getBoundingClientRect()
    magnify(l/d,u-r.left-r.width/2,v-r.top-r.height/2)
  }else if(d) magnify(l/d)
  else layout()
}
stage.onpointerup=e=>{
  if(mobileTouch(e))lastTouchUp=performance.now()
  if(tap?.pointerId!==e.pointerId) return
  const start=tap
  tap=null
  if(Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>=5) return
  if(mobileTouch(start))return tapMap(start)
  const shop=nearestShop(start)
  if(shop) shop.click()
  else if(settings.facility) document.dispatchEvent(new CustomEvent('shopselect',{detail:''}))
}
stage.onlostpointercapture = e => {
  touches.delete(e.pointerId)
  if(tap?.pointerId===e.pointerId) tap=null
}
stage.onkeydown = e => {
  if(e.target.closest('select')) return
  const step = {ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowDown:[0,-40],ArrowUp:[0,40]}[e.key]
  if(step) { e.preventDefault(); dx+=step[0]; dy+=step[1]; layout() }
  if(['+','=','-','0'].includes(e.key)) magnify(e.key==='0'?0:e.key==='-'?0.8:1.25)
}

function place(el,p,annotation){
  if(!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return false
  const g = current.geometry
  if(g?.kind==='isometric-tiles' && (p.x<0 || p.y<0 || p.x>=g.tileWidth || p.y>=g.tileHeight)) return false
  const t = (annotation && current.annotationTransform) || current.transform
  if(!t && !p.center) return false
  const project = axis => axis.gameX*p.x+axis.gameY*p.y+axis.offset
  const [x,y] = p.center || [project(t.imageX),project(t.imageY)]
  const {width,height} = current.imageSize
  el.style.left = x/width*100+'%'
  el.style.top = y/height*100+'%'
  return true
}
function mark(p,name,id,type,dungeon=false){
  const active = (id || type==='shop') && !embed
  const el = document.createElement(active?'button':'span')
  if(!place(el,p,true)) return
  el.className = 'pin '+type
  if(dungeon) el.classList.add('dungeonGate')
  const label = document.createElement('b')
  label.textContent = name
  const entry=type==='gate' && settings.levels && id && find(id)?.entryText
  if(entry){
    const level=document.createElement('span')
    level.className='pinLevel'
    level.textContent=entry
    el.append(level)
  }
  el.setAttribute('aria-label',name)
  if(type==='shop'){
    const selected=settings.facility===p.name
    el.classList.toggle('selected',selected)
    if(active){
      el.setAttribute('aria-pressed',selected)
      el.onclick=()=>document.dispatchEvent(new CustomEvent('shopselect',{detail:p.name}))
    }
  } else if(active) el.onclick = () => openMap(id,true,p.returnPoint)
  if(type==='gate' && arrival && arrival[0]===p.x && arrival[1]===p.y) {
    el.classList.add('arrival')
    if(dungeon) el.classList.add('dungeonArrival')
  }
  el.append(label)
  if((type==='gate' && !settings.labels) || (type==='region' && !settings.worldLabels)) el.classList.add('hoverLabel')
  if(type==='gate'&&!settings.entrances) el.classList.add('labelOnly')
  pins.append(el)
}
function draw(){
  hoverShop(null)
  pins.replaceChildren()
  for(const region of current.regions || []) {
    mark({...region,x:0,y:0},find(region.id).name,region.id,'region')
  }
  if(settings.entrances || settings.labels || settings.levels) for(const p of current.portals || []) {
    const dest = records.find(m=>m.gameMapIds?.includes(p.targetMapId))
    if(!settings.entrances && !settings.labels && !dest?.entryText) continue
    mark(p,local(p.names)||dest?.name||p.name,dest?.id,'gate',dest?.group==='던전')
  }
  for(const p of current.facilities || []) {
    if(!embed || p.name === settings.facility) mark(p,local(p.names)||p.name,null,'shop')
  }
  arrange()
  setPosition(position?.x,position?.y)
}
function setPosition(x,y){
  position = {x,y}
  player.hidden = !settings.player || !place(player,position,false)
  return !player.hidden
}
function setSettings(options){
  if(embed && 'entrances' in options && !('labels' in options)) settings.labels=options.entrances
  settings = {...settings,...options}
  if(current) draw()
}
function openMap(id,push=true,point=null){
  const m = find(id)
  if(!m || (!embed && m.group==='시설')) { if(!current) $('#error').textContent=t('지도를 찾을 수 없습니다'); return false }
  $('#error').textContent=''
  lastTouch=null
  arrival = embed ? null : point
  if(push && !embed) navigateMap(id,arrival)
  if(current===m && !embed) settings.facility=""
  if(current!==m){
    position = null
    settings.facility = ''
    current = m
    art.alt = m.name
    art.src = base+m.image
    if(embed)document.title = m.name+m.entrySuffix+' · '+t('가디우스 맵 뷰어')
    magnify(0)
  }
  draw()
  document.dispatchEvent(new CustomEvent('mapchange',{detail:m}))
  return true
}
art.onerror = () => $('#error').textContent=t('지도 이미지를 불러오지 못했습니다')
try {
  records = await (await fetch(base+'maps.json')).json()
  for(const m of records){
    m.name=local(m.names)?.[0] || t(m.name)
    const {min,max}=m.entry || {}
    m.entryText=min==null || (m.group==='필드' && min===6 && max==null)
      ? '' : 'Lv '+min+(max==null?t(' 이상'):'–'+max)
    m.entrySuffix=m.entryText?' ('+m.entryText+')':''
  }
  if(!embed){
    const {mount} = await import('./standalone.js')
    const lastMap=mount({records,openMap,magnify,setSettings})
    if(!route() && lastMap) history.replaceState(history.state,'',mapURL(lastMap))
    window.onpopstate = ()=>{
      const id=route()||'1_militard'
      if(syncOverlay(current?.id===id))return
      openMap(id,false,history.state?.arrival)
      if(history.state?.panel)syncOverlay()
    }
  }
  openMap(route()||'1_militard',false,history.state?.arrival)
  if(!embed&&history.state?.panel)syncOverlay()
  if(embed) {
    window.viewer = Object.freeze({setMap:openMap,setPosition,setSettings})
    window.dispatchEvent(new Event('viewerready'))
  }
} catch(e) {
  console.error(e)
  $('#error').textContent=t('지도 목록을 불러오지 못했습니다')
}
