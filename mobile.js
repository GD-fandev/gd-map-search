import {base,selectPanel} from './navigation.js'
import {t} from './language.js'

const $=s=>document.querySelector(s)
const icons={
 world:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 mobs:'<path d="m3 3 5 4q4-2 8 0l5-4-1 7q3 9-8 11Q1 19 4 10zM7 12l2 1m8-1-2 1m-5 4h4"/>',
 settings:'<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>'
}
// A fling can suppress the next compatibility click even outside the list.
function bindTap(button,activate){
 let touchTime=-Infinity
 button.onpointerup=e=>{
   if(document.body.classList.contains('phone')&&!button.disabled&&e.pointerType==='touch'&&e.isPrimary){
     touchTime=performance.now()
     activate()
   }
 }
 button.onclick=e=>{if(!e.detail||performance.now()-touchTime>600)activate()}
}

export function mountMobile(setTray){
 const media=matchMedia('(max-width:850px), (pointer:coarse) and (max-width:1024px)')
 const space=$('.workspace'),bar=$('.bar'),floors=$('#floors'),search=$('input[type=search]')
 const sheet=document.createElement('section')
 sheet.id='sheet'
 sheet.hidden=true
 sheet.innerHTML=`<div class="sheetHead">
   <button id="grip" aria-label="${t('닫기')}" aria-keyshortcuts="ArrowUp ArrowDown"></button>
   <button id="dismiss" aria-label="${t('닫기')}">×</button></div>
   <div id="preferences"><label for="language">${t('언어')}</label></div>`
 const bottom=document.createElement('div')
 bottom.id='bottom'
 const tabs={}
 for(const [key,label] of Object.entries({world:'월드맵',search:'지도 검색',mobs:'몬스터',settings:'표시 설정'})){
   const b=document.createElement('button')
   if(key==='search')b.id='searchTab'
   b.dataset.tab=key
   b.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24">${icons[key]}</svg>${t(label)}`
   if(key!=='world')b.setAttribute('aria-controls','sheet')
   const activate=()=>key==='world'?$('#world').click():show(panel===key?'':key)
   bindTap(b,activate)
   tabs[key]=b
   bottom.append(b)
 }
 for(const button of document.querySelectorAll('.tools button')){
   const action=button.onclick
   if(action)bindTap(button,action)
 }
 const controls=document.createElement('div')
 controls.id='localControls'
 controls.innerHTML=`<button aria-label="${t('이전 층')}">‹</button><button aria-label="${t('다음 층')}">›</button>`
 const prev=controls.firstChild,next=controls.lastChild
 const heading=$('h1').parentElement
 const home=document.createElement('button')
 home.id='mobileHome'
 home.setAttribute('aria-label',$('#home').getAttribute('aria-label'))
 home.innerHTML=`<img src="${base}map.jpg" alt="" width="34" height="32">`
 home.onclick=()=>{scroll=0;$('#home').click()}
 const grip=sheet.querySelector('#grip'),prefs=sheet.querySelector('#preferences')
 const landscape=matchMedia('(orientation:landscape)')
 const list=$('#list')
 const listScroll=()=>landscape.matches?$('aside'):list
 let panel='',full=false,drag,current,scroll=0
 const restore=[]
 function move(node,parent,before=null){
   const slot=document.createComment('desktop')
   node.before(slot)
   restore.push(()=>slot.replaceWith(node))
   parent.insertBefore(node,before)
 }
 function resize(expanded){
   full=expanded
   $('main').inert=!!panel&&full&&!landscape.matches
   sheet.classList.toggle('full',full)
   space.classList.toggle('split',!!panel&&!full)
 }
 document.addEventListener('overlaychange',e=>{
   if(media.matches&&panel!==e.detail.panel)display(e.detail.panel)
 })
 function show(key){
   if(key!==panel)selectPanel(key)
   display(key)
 }
 function display(key){
   if(panel==='search'){
     scroll=listScroll().scrollTop
     search.blur()
   }
   if(panel==='mobs'&&key!=='mobs')setTray(false)
   panel=key
   sheet.hidden=!key
   sheet.dataset.panel=key
   sheet.querySelector('aside').hidden=key!=='search'
   prefs.hidden=key!=='settings'
   for(const [id,b] of Object.entries(tabs)){
     if(id!=='world')b.setAttribute('aria-expanded',String(key===id))
   }
   resize(false)
   if(key==='mobs')setTray(true)
   if(key==='search')listScroll().scrollTop=scroll
 }
 sheet.querySelector('#dismiss').onclick=()=>show('')
 let moved=false
 grip.onpointerdown=e=>{
   moved=false
   if(e.button||!e.isPrimary)return
   grip.setPointerCapture(e.pointerId)
   drag={y:e.clientY,id:e.pointerId,offset:0}
 }
 grip.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   drag.offset=e.clientY-drag.y
   if(Math.abs(drag.offset)>9)moved=true
   if(!moved)return
   sheet.style.transform='translateY('+Math.max(full?0:-60,drag.offset)+'px)'
 }
 grip.onlostpointercapture=()=>{drag=null;sheet.style.transform=''}
 grip.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return
   if(!moved)return
   if(drag.offset>30 && !full)show('')
   else if(Math.abs(drag.offset)>30)resize(drag.offset<0)
 }
 // Consume the touch before changing layout so a compatibility click
 // cannot land on the list or the map at the former handle position.
 grip.addEventListener('touchend',e=>{
   if(!e.cancelable||e.touches.length)return
   e.preventDefault()
   if(!moved)show('')
 },{passive:false})
 grip.onclick=e=>{if(!e.detail||!moved)show('')}
 grip.onkeydown=e=>{
   if(['ArrowUp','ArrowDown'].includes(e.key)){
     e.preventDefault()
     if(e.key==='ArrowDown'&&!full)show('')
     else resize(e.key==='ArrowUp')
   }
 }
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&panel&&!e.composedPath().some(el=>el.id==='monsterDetails'))show('')
 })
 search.addEventListener('focus',()=>{if(panel==='search')resize(true)})
 search.addEventListener('input',()=>{scroll=0;listScroll().scrollTop=0})
 search.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)search.blur()})
 function fitKeyboard(){
   if(!media.matches)return
   const v=window.visualViewport
   document.body.style.height=v && document.activeElement===search?v.height+'px':''
   if(document.activeElement===search)window.scrollTo(0,0)
 }
 window.visualViewport?.addEventListener('resize',fitKeyboard)
 search.addEventListener('blur',()=>document.body.style.height='')
 function refresh(){
   if(!media.matches||!current)return
   if(current.entryText){
     const level=document.createElement('span')
     level.className='mobileLevel'
     level.textContent=current.entryText
     $('h1').replaceChildren(current.name,level)
   }
   prev.hidden=next.hidden=floors.hidden
   prev.disabled=floors.selectedIndex<=0
   next.disabled=floors.selectedIndex>=floors.length-1
   controls.hidden=floors.hidden&&$('#shops').hidden
   tabs.mobs.disabled=!current.monsterIds?.length
   tabs.world.setAttribute('aria-pressed',String(current.id==='world'))
 }
 function step(n){
   floors.selectedIndex+=n
   floors.onchange()
 }
 prev.onclick=()=>step(-1)
 next.onclick=()=>step(1)
 document.addEventListener('mapchange',e=>{
   current=e.detail
   if(panel)display('')
   refresh()
 })
 function adapt(){
   document.body.classList.toggle('phone',media.matches)
   if(media.matches){
     space.after(bottom)
     space.append(sheet)
     bar.prepend(home)
     move(heading,home)
     $('main').append(controls)
     move($('aside'),sheet)
     move($('#layers'),prefs,prefs.firstChild)
     move($('#language'),prefs)
     move($('#monsterList'),sheet)
     move(floors,controls,next)
     move($('#shops'),controls)
     move($('.tools'),bar)
     setTray(false)
     display('')
     refresh()
   }else if(restore.length){
     show('')
     while(restore.length)restore.pop()()
     if(current?.entryText)$('h1').textContent=current.name+current.entrySuffix
     $('aside').hidden=false
     for(const node of [home,sheet,bottom,controls])node.remove()
     setTray(null)
     document.body.style.height=''
   }
 }
 media.addEventListener('change',adapt)
 landscape.addEventListener('change',()=>{if(panel)resize(false)})
 adapt()
}
