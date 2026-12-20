import {base} from './navigation.js'
import {lang,languages,t,local,chooseLanguage} from './language.js'
import {mountMobile} from './mobile.js'
import {mountMonsters,loadMonsters} from './monsters.js'
const $ = s => document.querySelector(s)
export function mount({records,openMap,magnify,setSettings}){
  const style = document.createElement('link')
  style.rel='stylesheet'
  style.href=base+'standalone.css'
  document.head.append(style)
  document.body.insertAdjacentHTML('afterbegin',`
  <aside>
    <header><button type="button" id="home" aria-label="가디우스 맵 뷰어 홈"><img src="${base}map.jpg" width="48" height="45" alt="">
    <span>${t('가디우스 맵 뷰어')}<small>GODIUS MAP VIEWER</small></span></button>
    <button id="close" aria-label="목록 닫기">×</button></header>
    <div class="searchRow"><div class="search"><svg width="18" height="18" stroke="currentColor" fill="none"><circle cx="7" cy="7" r="5.5"/><path d="m11 11 5 5"/></svg>
    <input type="search" placeholder="지도 검색" aria-label="지도 검색"></div>
    <select id="searchMode" aria-label="검색 유형"><option value="map">${t('맵')}</option><option value="monster">${t('몬스터')}</option></select></div>
    <div class="worldRow"><button id="world"><svg width="20" height="20" stroke="currentColor" fill="none"><circle cx="10" cy="10" r="9"/><ellipse cx="10" cy="10" rx="4" ry="9"/><path d="M1 10h18"/></svg>${t('월드맵')} <span>↗</span></button><select id="language" aria-label="언어"></select></div>
    <nav></nav><div class="filters"><div id="count"></div><div id="choices" role="radiogroup" aria-label="목록 필터"></div></div><div id="list"></div>
  </aside><button id="shade" aria-label="목록 닫기"></button>`)
  $('main').insertAdjacentHTML('afterbegin',`
    <div class="bar"><button id="menu" aria-label="지도 목록">☰</button>
    <div><small id="group"></small><h1></h1></div>
    <div id="layers"><label><input id="dots" type="checkbox" checked> ${t('입구 표시')}</label>
    <label><input id="labels" type="checkbox" checked> ${t('라벨 표시')}</label>
    <label><input id="levels" type="checkbox" checked> ${t('입장레벨 표시')}</label></div></div>`)
  $('#stage').insertAdjacentHTML('afterbegin',`
    <select id="shops" aria-label="마을 시설"><option value="">시설 선택</option></select>
    <select id="floors" aria-label="층 선택"></select>
  `)
  $('main').insertAdjacentHTML('beforeend',`
    <div class="tools"><button aria-label="축소">−</button><button id="percent" aria-label="원래 크기">100%</button><button aria-label="확대">+</button></div>`)
  const workspace=document.createElement('div')
  workspace.className='workspace'
  workspace.append($('aside'),$('#shade'),$('main'))
  const footer=document.createElement('footer')
  footer.textContent=t('이 도구는 (주)플레인월드와 무관한 비공식 팬메이드 도구입니다. 사용된 가디우스 게임 소재의 모든 권리는 (주)플레인월드에 있습니다.')
  document.body.append(workspace,footer)
  const chooser=$('#language')
  for(const [code,name] of Object.entries(languages)) chooser.add(new Option(name,code,false,code===lang))
  chooser.onchange=()=>chooseLanguage(chooser.value)
  for(const el of document.querySelectorAll('[aria-label]')) el.setAttribute('aria-label',t(el.getAttribute('aria-label')))
  const storageKey='godius.viewer.preferences.v1'
  let saved={}
  try {
    saved=JSON.parse(localStorage.getItem(storageKey)) || {}
  } catch { /* Storage may be disabled or contain old data. */ }
  const categories=['전체','마을','필드','던전']
  let category=categories.includes(saved.category)?saved.category:'전체', current
  const layers={entrances:true,labels:true,levels:true,worldLabels:true}
  for(const key of Object.keys(layers)){
    if(typeof saved[key]==='boolean') layers[key]=saved[key]
  }
  let monsters=saved.monsters===true
  const setTray=mountMonsters(monsters,value=>{monsters=value;persist()},openMap)
  function persist(){
    try{
      localStorage.setItem(storageKey,JSON.stringify({
        category,filters,monsters,searchMode:mode.value,...layers,map:current?.id,facility:select.value
      }))
    }catch{ /* Keep the controls usable without storage. */ }
  }
  const search = $('input[type=search]')
  const mode=$('#searchMode')
  mode.value=saved.searchMode==='monster'?'monster':'map'
  function updateSearch(){
    search.placeholder=t(mode.value==='monster'?'몬스터 검색':'지도 검색')
    search.setAttribute('aria-label',search.placeholder)
  }
  updateSearch()
  mode.onchange=()=>{updateSearch();persist();render()}
  const select = $('#shops'), floors=$('#floors')
  const nations={belk:'벨크',taperi:'타페리',neutral:'중립'}
  const towns=new Map(records.find(m=>m.id==='world').regions.map(r=>[r.id,nations[r.faction]]))
  const filters={마을:'전체',던전:'전체'}
  if(Object.values(nations).includes(saved.filters?.마을)) filters.마을=saved.filters.마을
  if(saved.filters?.던전==='던전별') filters.던전='던전별'
  const dungeon=m=>m.id.replace(/\d+f?$/,'')
  const floor=m=>Number(m.id.match(/(\d+)f?$/)?.[1] || 1)
  function showFilters(category){
    const options = category==='마을'?['전체',...Object.values(nations)]:category==='던전'?['전체','던전별']:[]
    $('#choices').replaceChildren(...options.map(value=>{
      const label=document.createElement('label')
      const radio=document.createElement('input')
      radio.type='radio'
      radio.name='filter'
      radio.value=value
      radio.checked=filters[category]===value
      radio.onchange=()=>{filters[category]=value;persist();render()}
      label.append(radio,t(value))
      return label
    }))
  }
  const close = () => document.body.classList.remove('expanded')
  $('#menu').onclick = () => document.body.classList.add('expanded')
  $('#close').onclick = $('#shade').onclick = close
  document.onkeydown = e => {if(e.key==='Escape') close()}
  $('#home').onclick=()=>{
    search.value=''
    category='전체'
    openMap('1_militard')
    $('#list').scrollTop=0
  }
  $('#world').onclick = () => openMap('world')
  select.onchange = () => {setSettings({facility:select.value});persist()}
  floors.onchange=()=>openMap(floors.value)
  setSettings(layers)
  for(const [selector,key] of [['#dots','entrances'],['#labels','labels'],['#levels','levels']]){
    $(selector).onchange=e=>{
      const field=key==='labels' && current.id==='world'?'worldLabels':key
      layers[field]=e.target.checked
      setSettings({[field]:layers[field]})
      persist()
    }
  }
  document.addEventListener('shopselect',e=>{
    select.value=select.value===e.detail?'':e.detail
    select.onchange()
  })
  document.querySelectorAll('.tools button').forEach((b,i)=>b.onclick=()=>magnify([0.8,0,1.25][i]))
  for(const group of categories){
    const button=document.createElement('button')
    button.dataset.category=group
    button.textContent=t(group)
    button.onclick=()=>{
      if(group!=='전체')search.value=''
      category=group
      persist()
      render()
    }
    $('nav').append(button)
  }
  const groups=['마을','필드','던전' ]
  const maps = records.filter(m=>groups.includes(m.group)).sort((a,b)=>
    groups.indexOf(a.group)-groups.indexOf(b.group) ||
    (a.group==='마을'?a.id.localeCompare(b.id,'en',{numeric:true}):a.name.localeCompare(b.name,lang,{numeric:true})))
  const normalize = s=>s.toLowerCase().replace(/\s/g,'')
  function showCategory(el,m){
    el.textContent=t(m.group)
    if(m.isPKArea && (m.group==='필드'||m.group==='던전')){
      const pk=document.createElement('b')
      pk.className='pk'
      pk.textContent='PK'
      el.append(' ',pk)
    }
  }
  let revision=0, activeCategory
  async function render(){
    const request=++revision
    const query = normalize(search.value)
    const byMonster=mode.value==='monster' && query!==''
    const scope=query?'전체':category
    if(scope!==activeCategory){
      activeCategory=scope
      for(const b of $('nav').children)b.setAttribute('aria-pressed',b.dataset.category===scope)
      showFilters(scope)
    }
    const grouped=scope==='던전' && filters.던전==='던전별'
    const matches=new Map()
    if(byMonster){
      const terms=search.value.trim().toLowerCase().split(/\s+/)
      const matchesName=name=>{
        const value=normalize(name || '')
        return terms.every(term=>value.includes(term))
      }
      try{
        const data=await loadMonsters()
        if(request!==revision)return
        for(const [id,m] of Object.entries(data.monsters)){
          const names=[...Object.values(m.name),...Object.values(m.aliases||{})].flat()
          if(names.some(matchesName)){
            matches.set(id,local(m.name))
          }
        }
      }catch(error){
        if(request===revision){
          $('#count').textContent=t('지도 목록')
          $('#list').textContent=t('불러오기 실패')
        }
        return
      }
    }
    const rows=maps.filter(m=>(scope==='전체'||m.group===scope) &&
      (scope!=='마을'||filters.마을==='전체'||towns.get(m.id)===filters.마을) &&
      (!grouped||floor(m)===1) &&
      (byMonster?m.monsterIds?.some(id=>matches.has(id)):Object.values(m.names).flat().some(n=>normalize(n).includes(query))))
    $('#count').textContent=t('지도 목록')+'  ·  '+rows.length
    $('#list').replaceChildren(...rows.map(m=>{
      const b=document.createElement('button')
      b.setAttribute('aria-current',current===m || (grouped && current?.group==='던전' && dungeon(current)===dungeon(m)))
      const img=new Image()
      img.loading='lazy'
      img.alt=''
      img.src=base+'thumbs/'+m.id+'.webp'
      const tag=document.createElement('span')
      showCategory(tag,m)
      const name=document.createElement('div')
      name.textContent=m.name
      if(byMonster){
        const monsters=document.createElement('small')
        monsters.className='matchedMonsters'
        monsters.textContent=m.monsterIds.filter(id=>matches.has(id)).map(id=>matches.get(id)).join(' · ')
        name.append(monsters)
      }
      if(m.group==='마을'){
        const nation=document.createElement('small')
        nation.dataset.country=towns.get(m.id)
        nation.textContent=t(nation.dataset.country)
        name.append(nation)
      }else if(m.entryText){
        const level=document.createElement('small')
        level.className='entry'
        level.textContent=m.entryText
        name.append(level)
      }
      b.append(img,name,tag)
      b.onclick=()=>openMap(m.id)
      return b
    }))
    if(!rows.length) $('#list').textContent=t('검색 결과가 없습니다')
  }
  search.oninput=render
  document.addEventListener('mapchange',({detail:m})=>{
    current=m
    close()
    $('h1').textContent=m.name+m.entrySuffix
    if(m.group==='마을'){
      const nation=document.createElement('span')
      nation.dataset.country=towns.get(m.id)
      nation.textContent=t(nation.dataset.country)
      $('h1').append(nation)
    }
    showCategory($('#group'),m)
    const world=m.id==='world'
    $('#layers').hidden=!world && !m.portals?.length
    $('#dots').parentElement.hidden=world
    $('#levels').parentElement.hidden=world
    $('#dots').checked=layers.entrances
    $('#levels').checked=layers.levels
    $('#labels').checked=world?layers.worldLabels:layers.labels
    const levels=m.group==='던전'?maps.filter(other=>other.group==='던전' && dungeon(other)===dungeon(m)).sort((a,b)=>floor(a)-floor(b)):[]
    floors.hidden=!levels.length
    floors.replaceChildren(...levels.map(level=>new Option(floor(level)+t('층')+level.entrySuffix,level.id,false,m===level)))
    select.hidden=!m.facilities?.length
    select.replaceChildren(new Option(t('시설 선택'),''))
    const names=[...new Set(m.facilities?.map(p=>p.name))]
    const groups=[
      names.filter(n=>n.endsWith('길드')).sort((a,b)=>a.localeCompare(b,'ko')),
      ['무기','갑옷','방패','옷','신발'],
      ['약국','잡화'],
      ['은행','창고'],
      ['여관']
    ]
    const known=new Set(groups.flat())
    groups.push(names.filter(n=>!known.has(n)))
    for(const group of groups){
      const available=group.filter(n=>names.includes(n))
      if(!available.length) continue
      if(select.options.length>1) select.append(document.createElement('hr'))
      for(const n of available) select.add(new Option(local(m.facilities.find(p=>p.name===n).names)||n,n))
    }
    select.value=m.id===saved.map && names.includes(saved.facility)?saved.facility:''
    if(select.value) setSettings({facility:select.value})
    saved={}
    persist()
    render()
    if(!document.body.classList.contains('phone'))$('#list [aria-current=true]')?.scrollIntoView({block:'nearest'})
  })
  mountMobile(setTray)
  render()
  return records.find(m=>m.id===saved.map && m.group!=='시설')?.id
}
