import {base,pushDetail} from './navigation.js'
import {local,t} from './language.js'
const image=(path,alt)=>{
  const img=new Image()
  img.alt=alt
  img.src=base+'monsters/'+path+'.png'
  img.draggable=false
  return img
}

function card(id, data, onDetail){
  const m=data.monsters[id]
  const name=key=>local(data.names[key]) || key
  const button=document.createElement('button')
  button.className='monsterCard'
  const sprite=image(id,local(m.name))
  sprite.className='monsterSprite'
  const spells=document.createElement('span')
  spells.className='spells'
  for(const magic of m.magic) spells.append(image('icons/'+magic,name(magic)))
  const portrait=document.createElement('span')
  portrait.className='portrait'
  portrait.append(sprite,spells)
  const info=document.createElement('span')
  info.className='monsterInfo'
  const heading=document.createElement('strong')
  heading.textContent=local(m.name)
  info.append(heading)
  button.append(portrait,info)
  for(const [title,keys] of [['ATK',m.attack],['WEAK',m.weak]]){
    const row=document.createElement('span')
    row.className='attributeRow'
    const caption=document.createElement('b')
    caption.textContent=title
    const symbols=document.createElement('span')
    symbols.className='symbols'
    symbols.setAttribute('aria-hidden','true')
    row.append(caption,symbols)
    for(const key of keys){
      const icon=document.createElement('span')
      if(key==='none'){
        icon.className='cross'
        icon.setAttribute('aria-label',t('없음'))
      }else if(key.startsWith('all_non_')){
        symbols.append('ALL')
        icon.className='cross'
        icon.append(image('icons/'+key.slice(8),name(key)))
      }else icon.append(image('icons/'+key,name(key)))
      if(icon.className==='cross')icon.insertAdjacentHTML('beforeend','<svg viewBox="0 0 16 16"><path d="M0 0L16 16M16 0L0 16" stroke="#ff3448" stroke-width="1.5"/></svg>')
      symbols.append(icon)
    }
    info.append(row)
  }
  const text=[local(m.name),
    t('공격 속성')+'  '+(m.attack.map(name).join(', ')||t('없음')),
    t('약점 속성')+'  '+m.weak.map(name).join(', ')].join('\n')
  button.setAttribute('aria-label',text)
  button.setAttribute('aria-haspopup','dialog')
  button.onclick=()=>onDetail(id)
  return button
}

let catalog
export function loadMonsters(){
  return catalog??=fetch(base+'monsters/index.json').then(r=>{
    if(!r.ok)throw Error(r.status)
    return r.json()
  }).catch(error=>{catalog=null;throw error})
}

export function mountMonsters(initial,save,openMap){
  const stage=document.querySelector('#stage')
  const area=document.createElement('div')
  area.className='mapArea'
  stage.before(area)
  area.append(stage)
  area.insertAdjacentHTML('beforeend',`
    <div class="monsterDock" hidden>
      <button id="monsterToggle" aria-controls="monsterList"></button>
      <div id="monsterList" aria-label="${t('출현 몬스터')}" hidden></div>
    </div>`)
  const dock=area.querySelector('.monsterDock'), toggle=area.querySelector('#monsterToggle')
  const list=area.querySelector('#monsterList')
  let tray=null, opened=initial, current, details, revision=0
  let detailRequest=0
  document.addEventListener('overlaychange',e=>{
    const request=++detailRequest
    if(e.detail.monster)queueMicrotask(()=>{if(request===detailRequest)onDetail(e.detail.monster,true)})
  })
  async function onDetail(id,restore=false){
    const token=++detailRequest
    const version=revision
    try{
      details??=import('./monster-detail.js').then(mod=>mod.createDetail(openMap))
      const show=await details
      if(version!==revision||token!==detailRequest)return
      if(!restore)pushDetail(id)
      show(id)
    }catch(error){
      details=null
      console.error(error)
      if(version===revision)alert(t('불러오기 실패'))
    }
  }
  list.onwheel=e=>{
    if(list.scrollWidth>list.clientWidth && Math.abs(e.deltaY)>Math.abs(e.deltaX) && !e.ctrlKey){
      e.preventDefault()
      list.scrollLeft+=e.deltaY
    }
  }
  async function render(){
    const request=++revision
    list.replaceChildren()
    list.scrollTop=list.scrollLeft=0
    dock.hidden=!current.monsterIds?.length
    const visible=(tray??opened)&&!dock.hidden
    area.classList.toggle('withMonsters',visible&&tray===null)
    toggle.textContent=visible?t('닫기'):t('몬스터 보기')
    toggle.setAttribute('aria-expanded',String(visible))
    list.hidden=!visible
    if(!visible)return
    list.classList.toggle('pkMap',!!current.isPKArea)
    try{
      const data=await loadMonsters()
      if(request!==revision)return
      list.replaceChildren(...current.monsterIds.map(id=>card(id,data,onDetail)))
    }catch(error){
      if(request===revision)list.textContent=t('불러오기 실패')
      console.error(error)
    }
  }
  const change=()=>{opened=!opened;save(opened);render()}
  toggle.onpointerup=e=>{if(e.pointerType==='touch' && e.isPrimary)change()}
  toggle.onclick=e=>{if(e.pointerType!=='touch' && !e.sourceCapabilities?.firesTouchEvents)change()}
  document.addEventListener('mapchange',e=>{current=e.detail;render()})
  return value=>{tray=value;if(current)render()}
}
