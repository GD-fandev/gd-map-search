const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.SHELL_EXE||undefined})
 try{
 const errors=[]
 for(const [locale,code,town] of [['ko-KR','ko','타페리'],['ja-JP','ja','タペリ'],['zh-TW','zh-TW','塔佩里'],['en-US','en','Taperi']]){
   const p=await b.newPage({locale,viewport:{width:1280,height:800}})
   p.setDefaultTimeout(4500)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   const base='http://127.0.0.1:8765'
   await p.goto(base+'/map/1_militard')
   await p.waitForSelector('h1 span')
   const footer=await p.innerText('footer')
   assert.equal(footer.split('PlayinWorld').length-1,code==='ko'?0:2)
   assert.equal(footer.split('(주)플레인월드').length-1,code==='ko'?2:0)
   assert.equal(await p.inputValue('#language'),code)
   assert.equal(await p.innerText('h1 span'),town)
   assert(await p.evaluate(()=>document.querySelector('#world').offsetWidth<=document.querySelector('.worldRow').offsetWidth*2/3))
   assert.equal(await p.locator('#language option').count(),4)
   assert(await p.locator('#monsterToggle').isHidden())
   await p.selectOption('#shops','여관')
   assert.equal(await p.locator('.shop.selected b').first().innerText(),await p.innerText('#shops option:checked'))
   await p.waitForTimeout(150)
   if(code==='ko')await p.screenshot({path:'town.png'})
   for(const [id,country] of [['6_pagohol','벨크'],['11_liberty','중립']]){
     await p.goto(base+'/map/'+id)
     await p.waitForSelector('h1 span')
     assert.equal(await p.getAttribute('h1 span','data-country'),country)
   }
   await p.goto(base+'/map/eback1f')
   await p.click('#monsterToggle')
   await p.locator('.monsterCard').first().click()
   await p.waitForSelector('#detail[open]')
   assert.doesNotMatch(await p.innerText('#detailBody'),/undefined|레벨 입력 전|레벨 미입력|レベル未入力|Level not set|尚未輸入等級/)
   assert.equal(await p.locator('.habitat > div > :not(strong)').count(),0)
   assert.match(await p.locator('.habitat strong').first().innerText(),/Lv 70/)
   assert.match(await p.locator('.habitat small').first().innerText(),/Lv 87/)
   await p.click('#detail #close')
   await p.mouse.move(0,0)
   if(code==='en')await p.screenshot({path:'monsters-en.png'})
   await p.setViewportSize({width:375,height:740})
   await p.click('[data-tab=mobs]')
   const clipped=await p.evaluate(async()=>{
     const maps=await (await fetch('/maps.json')).json()
     const failures=[]
     for(const map of maps.filter(m=>m.monsterIds)){
       history.replaceState(null,'','/map/'+map.id)
       window.dispatchEvent(new PopStateEvent('popstate'))
       await new Promise(resolve=>requestAnimationFrame(resolve))
       if(document.querySelector('#sheet').hidden)document.querySelector('[data-tab=mobs]').click()
       await new Promise(resolve=>requestAnimationFrame(resolve))
       if(!document.querySelector('.monsterCard'))throw Error(map.id)
       for(const card of document.querySelectorAll('.monsterCard')){
         const info=card.querySelector('.monsterInfo')
         if(info.offsetHeight>card.clientHeight-10 || card.scrollWidth>card.clientWidth+1)failures.push(info.firstChild.textContent)
       }
     }
     return [...new Set(failures)]
   })
   console.log(code,clipped)
   assert.equal(clipped.length,0)
   await p.goto(base+'/map/eback1f')
   await p.click('#searchTab')
   assert(await p.locator('aside').evaluate(el=>el.scrollWidth<=el.clientWidth))
   await p.click('[data-tab=settings]')
   const next=code==='en'?'ja':'en'
   await p.selectOption('#language',next)
   await p.waitForFunction(c=>document.documentElement.lang===c,next)
   await p.reload()
   await p.click('[data-tab=mobs]')
   await p.waitForSelector('.monsterCard')
   assert.equal(await p.inputValue('#language'),next)
   assert.equal(await p.inputValue('#floors'),'eback1f')
   console.log(locale,'OK')
   await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
