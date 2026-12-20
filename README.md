# GODIUS Map Viewer

[가디우스 맵 뷰어 열기](https://gd-fandev.github.io/gd-map-search/)

(주)플레인월드와 무관한 비공식 팬메이드 도구입니다. 사용된 가디우스 게임 소재의 모든 권리는 (주)플레인월드에 있습니다.

## GitHub Pages

`main`의 public 폴더만 `git subtree push --prefix public origin gh-pages`로 게시한다. Pages의 원본은 gh-pages 브랜치의 루트다.
공개 사이트에서는 [지도 링크](https://gd-fandev.github.io/gd-map-search/?map=eback1f)와 [임베드 링크](https://gd-fandev.github.io/gd-map-search/?embed=eback1f)에 쿼리 매개변수를 사용한다.

## 로컬 실행

Python 3에서 start.bat 또는 `python serve.py`로 로컬 실행한다. 기본 지도는 밀리타드다.
브라우저에서 http://127.0.0.1:8765/ 를 연다.

| 경로 | 기능 |
| --- | --- |
| / 또는 /map/carl1f | 목록과 검색, 지도 탐색 |
| /map/world | 월드맵 |
| /embed 또는 /embed/carl1f | 가디내비용 지도 영역 |

웹 서버에 옮길 때 public을 루트로 쓰고 /map/{id}, /embed, /embed/{id}를 /index.html로 내부 연결한다.
기본 실행은 이 PC에서만 접속할 수 있다. 가디내비의 실행 파일이나 서버에 의존하지 않는다.

## 같은 네트워크에서 미리보기

신뢰할 수 있는 공유기에 연결된 PC에서 PowerShell로 `.\preview-lan.ps1`을 실행한다. 표시된 주소를 같은 네트워크의 휴대폰에서 연다.
여러 어댑터가 있으면 `python -B preview_lan.py 192.168.1.10/24`처럼 실제 PC의 사설 IPv4 주소와 서브넷 접두사를 지정한다.
미리보기는 해당 주소의 TCP 8766에서 같은 서브넷에 public 파일을 제공한다. 인증이 없으므로 테스트가 끝나면 Ctrl+C로 종료한다.

## 임베드 연동

페이지의 viewerready 이벤트 이후 또는 window.viewer가 존재할 때 같은 페이지에서 호출한다.

```js
viewer.setMap('1_militard')
viewer.setSettings({entrances:true, facility:'여관', player:true})
viewer.setPosition(72,72)
```

지도 ID는 public/maps.json의 id를 사용한다. 지도 변경 시 위치와 선택 시설을 초기화한다.
위치가 없으면 setPosition(null,null)을 호출한다. 좌표 변환이 없는 지도에서는 위치를 표시하지 않는다.
OCR과 클라이언트 연결은 호스트가 담당한다.

## 데이터와 검증

일반 지도 110개, 실내 시설 28개, 월드맵 1개를 한국어 이미지 기준으로 복사했다.
가디내비의 지도 설정과 도감 색상, icons/godinavi/map.jpg를 사용했다.
Pillow가 설치된 Python으로 `python import_maps.py ../godimap`을 실행하면 지도 목록과 이미지, 썸네일을 다시 생성한다. 직접 수정한 파일은 먼저 백업한다.
목적지 ID 600에 해당하는 길드전투장 이미지는 원본에 없어 입구만 표시한다.
로컬 서버를 실행한 뒤 Playwright와 Chromium이 있는 환경에서 `node check.cjs`로 확인한다. SHELL_EXE 환경 변수로 Chromium 경로를 지정할 수 있다.

## 지도 목록과 표시

시설 일러스트는 임베드와 자산에만 유지한다. 마을 국가는 월드맵 regions의 faction을 따른다.
리버티항구는 원본에 시설 좌표가 없다. 던전은 ID 끝의 층 번호로 묶으며 단층 지도도 목록에 유지한다.
임베드에서 입구와 이름을 구분할 때는 viewer.setSettings({entrances:true,labels:false})처럼 두 값을 전달한다.

## 지형과 입구 연결 근거

라비린토스미로의 게임 ID는 601이고 이름 키는 UI_RUNTIME_MAPINFO_NAME_602다.
클뜯과 godius_client 양쪽의 base/map/event0005.fld가 동일하며 기존 지도와 통로 배치를 대조했다.
map0601.atr 및 직접 파일명 매핑은 확인되지 않았다. event0005.atr 크기는 480×464이고 FLD는 464×464이므로 플레이어 좌표 변환은 설정하지 않는다.
Pillow 환경에서 python -B render_terrain.py 후 python -B import_maps.py ../godimap 순으로 갱신한다.
인접 godius_client/base와 New_gdnv/tools의 렌더러를 읽는다. 원래의 JPG와 빨간 표식은 maps/other/maze1.jpg에 보존한다.

portal_pairs.py는 원본에 도착 타일이 없는 문제를 보완한다. 같은 지역 사이의 여러 문은 좌표 분포가 넓은 축의 순서로 대응시킨다.
레므리아평원, 발디움, 카스웰의 가까운 중복 표본 세 개는 뷰어 목록에서만 통합한다.
중앙평원에서 중평지하전투장으로 가는 네 지점은 map0000.atr의 이벤트 묶음을 기준으로 두 지도의 화면상 같은 방향끼리 연결한다.
강조 표시와 왕복 검사는 뷰어의 대응 관계만 검증한다. 실제 게임 서버의 도착 좌표는 별도 확인이 필요하다.

## 입장 레벨

지도 갱신 시 인접 GD_MONSTER/gd-monster-index/data.json의 maps[].entry를 지도 ID로 연결한다.
levelRange는 몬스터 서식 레벨이므로 입장 조건으로 사용하지 않는다. 상한이 없으면 하한만 표시한다.
라비린토스미로는 도감에 없어 공식 가이드의 미로 입장 조건을 사용한다. 확인되지 않은 값은 표시하지 않는다.
일반 필드의 공통 조건인 Lv 6 이상은 데이터에 유지하고 목록에서 생략한다.

## 보기 설정

일반 뷰어는 godius.viewer.preferences.v1 키에 마지막 지도와 시설, 분류, 국가 및 던전 필터, 입구·라벨·입장레벨 표시 여부를 저장한다.
월드맵 라벨은 별도로 저장한다. 루트 주소에서는 마지막 지도를 열고, 지도별 URL이 있으면 해당 주소를 우선한다.
임베드는 일반 뷰어의 저장 설정을 읽지 않는다. viewer.setSettings({levels:true})로 입장레벨을 표시할 수 있다.

## 몬스터와 언어

일반 뷰어는 가디내비의 monsterIds 순서로 카드와 속성, 마법 아이콘을 표시한다.
PC에서는 오른쪽에 몬스터 목록을 표시한다. 폭 850px 이하 또는 터치 중심 기기의 폭 1024px 이하에서는 하단 메뉴로 전환한다.
모바일에서는 지도 검색, 몬스터, 표시 설정을 세로 화면 하단 또는 가로 화면 오른쪽 패널에서 연다. 손잡이를 탭하면 패널이 닫힌다. 위아래로 끌거나 방향키로 크기를 조절한다.
지도는 한 손가락으로 이동하고 두 손가락 또는 두 번 탭으로 확대한다. 라벨이 꺼진 입구는 첫 탭으로 확인하고 두 번째 탭으로 이동한다.
모바일 뒤로가기는 상세창, 패널, 이전 지도 순서로 동작한다. 하단 메뉴를 바꾸면 현재 패널을 교체한다.
몬스터 카드를 선택하면 도감 상세창이 열린다. 스크롤 중에도 우측 상단 닫기 버튼이 유지된다. 출현 지역을 선택하면 해당 지도로 이동한다.
맵 또는 몬스터 검색어를 입력하면 전체 탭에서 검색한다. 검색어를 지우면 이전 탭과 필터를 복원한다.
몬스터 검색은 공백으로 나눈 검색어가 한 이름이나 별칭에 순서와 관계없이 모두 포함된 몬스터를 찾는다. 지도 이름 아래에 해당 지역에서 일치한 몬스터 이름을 표시하고, 던전별 보기에서도 실제 출현 층을 표시한다.
export_detail.py는 재생성 시 ../GD_MONSTER/gd-monster-index의 도감 템플릿과 스타일, 데이터를 사용한다.
import_maps.py 실행 시 export_monsters.py가 필요한 몬스터와 아이콘을 public/monsters로 복사한다.
지도별 목록이 없으면 버튼을 숨기고, 목록의 열림 상태는 다음 지도에서도 유지한다.

기본 언어는 브라우저의 지원 언어 우선순위를 따른다. 중국어는 대만 번체를 사용하고 지원 언어가 없으면 영어로 표시한다.
사용자 선택은 godius.viewer.language에 보관한다. 언어별 지도와 시설 이름은 기존 가디내비 자료를 사용한다.
로컬 서버 실행 중 node check.cjs, node check-monsters.cjs, node check-search.cjs, node check-mobile.cjs, node check-panels.cjs, node check-back.cjs, node check-language.cjs로 검증한다.
