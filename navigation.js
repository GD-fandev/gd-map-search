export const base=new URL('.',import.meta.url).pathname
const query=()=>new URLSearchParams(location.search)
export const embed=base==='/'?location.pathname.split('/')[1]==='embed':query().has('embed')
export const route=()=>base==='/'?location.pathname.split('/')[2]:query().get(embed?'embed':'map')
export const mapURL=id=>base==='/'?'/map/'+id:base+'?map='+encodeURIComponent(id)

// Each mobile panel adds one entry. Switching tabs replaces that entry.
let pendingMap
export function selectPanel(panel){
  const state=history.state||{}
  if(!panel){
    if(state.panel)history.back()
    return
  }
  const next={...state,panel,monster:null}
  if(state.panel)history.replaceState(next,'')
  else history.pushState(next,'')
}
export function pushDetail(id){
  if(history.state?.panel==='mobs')history.pushState({...history.state,monster:id},'')
}
export function navigateMap(id,arrival){
  const commit=()=>history.replaceState({arrival},'',mapURL(id))
  if(history.state?.monster){
    // Remove the detail entry, then reuse the list entry for the destination.
    pendingMap=commit
    history.back()
  }else if(history.state?.panel)commit()
  else history.pushState({arrival},'',mapURL(id))
}
export function syncOverlay(sameMap=true){
  if(pendingMap){
    pendingMap()
    pendingMap=null
    return true
  }
  if(!sameMap||!document.body.classList.contains('phone'))return false
  const {panel='',monster=null}=history.state||{}
  document.dispatchEvent(new CustomEvent('overlaychange',{detail:{panel,monster}}))
  return true
}
