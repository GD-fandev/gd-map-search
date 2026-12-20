export const languages={ko:'한국어',en:'English',ja:'日本語','zh-TW':'繁體中文'}
const key='godius.viewer.language'
function detect(){
  const override=new URLSearchParams(location.search).get('lang')
  if(Object.hasOwn(languages,override))return override
  try{
    const saved=localStorage.getItem(key)
    if(Object.hasOwn(languages,saved))return saved
  }catch{}
  for(const tag of navigator.languages || [navigator.language]){
    const primary=tag.toLowerCase().split('-')[0]
    if(primary==='zh')return 'zh-TW'
    if(['ko','ja','en'].includes(primary))return primary
  }
  return 'en'
}
export const lang=detect()
document.documentElement.lang=lang
export function chooseLanguage(value){
  const url=new URL(location.href)
  url.searchParams.delete('lang')
  try{localStorage.setItem(key,value)}catch{url.searchParams.set('lang',value)}
  const reload=()=>location.replace(url)
  if(history.state?.panel){
    window.addEventListener('popstate',reload,{once:true})
    history.back()
  }else reload()
}
const strings={
 '표시 설정':['Settings','表示設定','顯示設定'],
 '이전 층':['Previous floor','前の階','上一層'],'다음 층':['Next floor','次の階','下一層'],
 '패널 크기':['Resize panel (↑ ↓)','パネルサイズ (↑ ↓)','面板大小 (↑ ↓)'],
 '가디우스 맵 뷰어 홈':['Godius Map Viewer home','ガディウス マップ ホーム','GODIUS 地圖瀏覽器首頁'],
 '이 도구는 (주)플레인월드와 무관한 비공식 팬메이드 도구입니다. 사용된 가디우스 게임 소재의 모든 권리는 (주)플레인월드에 있습니다.':[
   'This unofficial fan-made tool is unaffiliated with PlayinWorld. All rights to the GODIUS game assets used here belong to PlayinWorld.',
   '本ツールは PlayinWorld とは無関係の非公式ファン制作ツールです。使用したガディウスのゲーム素材に関するすべての権利は PlayinWorld に帰属します。',
   '本工具為玩家自製的非官方工具，與 PlayinWorld 無關。所使用的 GODIUS 遊戲素材之一切權利均歸 PlayinWorld 所有。'],
 '맵':['Map','マップ','地圖'],'몬스터':['Monster','モンスター','怪物'],
 '검색 유형':['Search type','検索対象','搜尋類型'],'몬스터 검색':['Search monsters','モンスター検索','搜尋怪物'],
 '가디우스 맵 뷰어':['Godius Map Viewer','ガディウス マップ','GODIUS 地圖瀏覽器'],
 '목록 닫기':['Close list','一覧を閉じる','關閉清單'],
 '지도 검색':['Search maps','マップ検索','搜尋地圖'],
 '월드맵':['World map','世界地図','世界地圖'],
 '목록 필터':['Filters','絞り込み','篩選'],
 '지도 목록':['Maps','マップ一覧','地圖清單'],
 '입구 표시':['Entrances','入口表示','顯示入口'],
 '라벨 표시':['Labels','ラベル表示','顯示標籤'],
 '입장레벨 표시':['Entry levels','入場レベル','顯示入場等級'],
 '마을 시설':['Town facilities','町の施設','城鎮設施'],
 '시설 선택':['Facilities','施設選択','選擇設施'],
 '층 선택':['Floor','階層選択','選擇樓層'],
 '축소':['Zoom out','縮小','縮小'],'원래 크기':['Reset zoom','等倍','原始大小'],'확대':['Zoom in','拡大','放大'],
 '전체':['All','すべて','全部'],'마을':['Town','町','城鎮'],'필드':['Field','フィールド','野外'],'던전':['Dungeon','ダンジョン','地下城'],
 '던전별':['By dungeon','ダンジョン別','依地下城'],'세계':['World','世界','世界'],
 '타페리':['Taperi','タペリ','塔佩里'],'벨크':['Belk','ベルク','貝爾克'],'중립':['Neutral','中立','中立'],
 '검색 결과가 없습니다':['No maps found','該当なし','查無地圖'],
 ' 이상':['+','以上',' 以上'],'층':['F','階','樓'],
 '지도':['Map','地図','地圖'],'언어':['Language','言語','語言'],
 '몬스터 보기':['Monsters','モンスター','顯示怪物'],'닫기':['Close','閉じる','關閉'],
 '출현 몬스터':['Local monsters','出現モンスター','出現怪物'],
 '공격 속성':['Attack','攻撃属性','攻擊屬性'],'약점 속성':['Weakness','弱点属性','弱點屬性'],'없음':['None','なし','無'],
 '불러오기 실패':['Load failed','読込失敗','載入失敗'],
 '지도를 찾을 수 없습니다':['Map not found','地図が見つかりません','找不到地圖'],
 '지도 이미지를 불러오지 못했습니다':['Map image unavailable','地図画像を読み込めません','無法載入地圖圖片'],
 '지도 목록을 불러오지 못했습니다':['Map list unavailable','地図一覧を読み込めません','無法載入地圖清單']
}
const column=['en','ja','zh-TW'].indexOf(lang)
export const t=s=>strings[s]?.[column]??s
export const local=names=>names?.[lang]||names?.ko
