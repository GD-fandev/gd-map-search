const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.SHELL_EXE || undefined})
 try{
 const base='http://127.0.0.1:8765'
 const errors=[]
 for(const mobile of [false,true]){
  const p=await browser.newPage({locale:"ko-KR",viewport:mobile?{width:390,height:780}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(4000)
  await p.goto(base+'/map/eback1f')
  const toggle=p.locator(mobile?'[data-tab=mobs]':'#monsterToggle')
  if(!mobile)assert.equal(await toggle.innerText(),'몬스터 보기')
  await toggle.click()
  await p.waitForSelector('.monsterCard')
  if(!mobile)assert.equal(await toggle.innerText(),'닫기')
  assert.equal(await p.locator('.monsterCard').count(),4)
  const cards=p.locator('.monsterCard')
  const r=await toggle.boundingBox()
  const list=p.locator('#monsterList')
  const frame=await list.boundingBox()
  const map=await p.locator('#stage').boundingBox()
  const first=await cards.first().boundingBox(),second=await cards.nth(1).boundingBox()
  if(!mobile)assert(r.x+r.width<=frame.x+1)
  assert.equal(await cards.first().locator('strong').innerText(),'아크데몬')
  assert(await cards.first().evaluate(el=>el.querySelector('.monsterSprite').getBoundingClientRect().right<el.querySelector('.monsterInfo').getBoundingClientRect().left))
  if(mobile){
    assert(frame.y>=map.y+map.height-1)
    assert(second.x===first.x && second.y>first.y)
  }else{
    assert(frame.x>=map.x+map.width-1)
    assert.equal(frame.height,map.height)
    assert(second.y>first.y && second.x===first.x)
    assert(first.y<r.y)
  }
  if(!mobile)await cards.first().hover()
  assert.equal(await p.locator('#monsterTip,.attributeName').count(),0)
  if(mobile)await cards.first().tap()
  else await cards.first().click()
  await p.waitForSelector('#detail[open]')
  assert.equal(await p.innerText('#detailTitle'),'아크데몬')
  assert.equal(await p.locator('.habitat').count(),8)
  assert((await p.innerText('#detailBody')).includes('악마의뿔'))
  await p.screenshot({path:mobile?'detail-mobile.png':'detail.png'})
  if(mobile)await p.locator('#detail #close').tap()
  else await p.keyboard.press('Escape')
  assert(await p.locator('#detail').isHidden())
  await p.waitForTimeout(200)
  await p.screenshot({path:mobile?'monsters-mobile.png':'monsters.png'})
  if(!mobile)await p.mouse.move(100,100)
  await p.selectOption('#floors','eback2f')
  assert(await p.locator('#detail').isHidden())
  await p.reload()
  if(mobile)await toggle.tap()
  await p.waitForSelector('.monsterCard')
  if(!mobile)assert.equal(await toggle.innerText(),'닫기')
  if(mobile){
    await p.goto(base+'/map/southwest')
    await toggle.tap()
    await p.waitForSelector('.monsterCard')
    assert.equal(await cards.count(),11)
    const c=await p.context().newCDPSession(p)
    const rect=await list.boundingBox()
    const drag=(type,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:150,y}]:[]})
    const before=await p.locator('#plane').getAttribute('style')
    await drag('touchStart',rect.y+220)
    for(let y=200;y>10;y-=15)await drag('touchMove',rect.y+y)
    await drag('touchEnd')
    await p.waitForFunction(()=>document.querySelector('#monsterList').scrollTop>100)
    assert(await list.evaluate(el=>el.scrollLeft===0 && el.scrollWidth<=el.clientWidth))
    assert.equal(await p.locator('#plane').getAttribute('style'),before)
    await toggle.tap()
    await p.locator('#monsterList').waitFor({state:'hidden'})
    await p.reload()
    assert.equal(await toggle.getAttribute('aria-expanded'),'false')
    await toggle.tap()
    await p.waitForSelector('.monsterCard')
    await toggle.tap()
    await p.locator('#monsterList').waitFor({state:'hidden'})
  }else{
    await p.goto(base+'/map/southwest')
    await p.waitForSelector('.monsterCard')
    assert(await list.evaluate(el=>el.scrollHeight>el.clientHeight))
    await list.hover()
    await p.mouse.wheel(0,500)
    await p.waitForFunction(()=>document.querySelector('#monsterList').scrollTop>0)
    await toggle.click()
    assert(await list.isHidden())
    await toggle.click()
    const report=await p.evaluate(async()=>{
      const records=await (await fetch('/maps.json')).json()
      const data=await (await fetch('/monsters/index.json')).json()
      const checked=new Set()
      let maps=0
      for(const m of records){
        if(m.group==='시설')continue
        history.replaceState(null,'','/map/'+m.id)
        window.dispatchEvent(new PopStateEvent('popstate'))
        await new Promise(resolve=>requestAnimationFrame(resolve))
        const cards=[...document.querySelectorAll('.monsterCard')]
        if(!m.monsterIds){
          if(cards.length||!document.querySelector('.monsterDock').hidden)throw Error(m.id)
          continue
        }
        maps++
        if(cards.length!==m.monsterIds.length)throw Error(m.id)
        for(const [i,card] of cards.entries()){
          const id=m.monsterIds[i]
          if(card.querySelector('.monsterSprite').alt!==data.monsters[id].name.ko)throw Error(id)
          if(!checked.has(id))await Promise.all([...card.querySelectorAll('img')].map(img=>img.decode()))
          checked.add(id)
        }
      }
      return [maps,checked.size]
    })
    console.log('maps, monsters',report)
    assert.equal(report[0],97)
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
 console.log('desktop and mobile OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
