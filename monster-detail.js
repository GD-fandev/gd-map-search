import {base} from './navigation.js'
import {lang,t as ui} from './language.js'
import {messages} from './monsters/i18n.mjs'
import {localizedName,admission} from './monsters/model.mjs'
import {createRenderer} from './monsters/template.js'

const labels={
  en:{aliases:'Aliases',attack:'Attack',weakness:'Weakness',magic:'Magic',drops:'Drops',habitats:'Habitats',places:' maps',habitatLevel:'Habitat level',entry:'Entry level',unset:'Level not set',above:'+',unused:'None',used:'Yes',unknown:'Unknown',unrecorded:'Not recorded',notes:'Notes',boarding:'Boarding'},
  'zh-TW':{aliases:'別名',attack:'攻擊屬性',weakness:'弱點',magic:'使用魔法',drops:'掉落物品',habitats:'出現地區',places:'處',habitatLevel:'棲息地等級',entry:'入場等級',unset:'尚未輸入等級',above:'以上',unused:'不使用',used:'使用',unknown:'未確認',unrecorded:'未記錄',notes:'備註',boarding:'登船條件'}
}
const t=key=>(messages[lang]||labels[lang])[key]
export async function createDetail(openMap){
  const response=await fetch(base+'monsters/detail.json')
  if(!response.ok)throw Error(response.status)
  const data=await response.json()
  for(const m of Object.values(data.monsters))m.image=base+m.image.slice(1)
  const index=rows=>new Map(rows.map(row=>[row.id,row]))
  const catalogs=Object.fromEntries(Object.entries(data.catalogs).map(([key,rows])=>[key,index(rows)]))
  const render=createRenderer({t,lang,catalogs,maps:index(data.maps),name:m=>localizedName(m,lang),admission,level:()=>null})
  const host=document.createElement('div')
  host.id='monsterDetails'
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>
    #detail{padding-top:0;scroll-padding-top:52px;overscroll-behavior:contain;max-height:88dvh}
    #detail .dialogTop{position:sticky;top:0;z-index:1;background:inherit;padding:4px 0;margin:0}
    #detail #close{width:44px;height:44px;line-height:1;padding:0;color:var(--gold)}
  </style><dialog id="detail" aria-labelledby="detailTitle">
    <div class="dialogTop"><button id="back" hidden></button><button id="close">✕</button></div>
    <div id="detailBody"></div></dialog>`
  const dialog=root.querySelector('dialog')
  const close=root.querySelector('#close')
  close.setAttribute('aria-label',ui('닫기'))
  function dismiss(){
    if(history.state?.monster)history.back()
    dialog.close()
  }
  close.onclick=dismiss
  dialog.oncancel=e=>{e.preventDefault();dismiss()}
  document.addEventListener('overlaychange',e=>{if(!e.detail.monster)dialog.close()})
  dialog.onclick=e=>{
    const link=e.target.closest('[data-region]')
    if(link){dialog.close();openMap(link.dataset.region);return}
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dismiss()
  }
  document.addEventListener('mapchange',()=>dialog.close())
  document.body.append(host)
  const css=document.createElement('link')
  css.rel='stylesheet'
  css.href=base+'monsters/detail.css'
  await new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=reject;root.prepend(css)})
  return id=>{
    root.querySelector('#detailBody').innerHTML=render(data.monsters[id])
    dialog.showModal()
    dialog.scrollTop=0
    root.querySelector('#detailTitle').focus({preventScroll:true})
  }
}
