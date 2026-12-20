const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.SHELL_EXE||undefined})
 try{
 for(const [width,height] of [[390,780],[780,390],[1280,800]]){
  const mobile=width<1000
  const p=await browser.newPage({locale:'ko-KR',isMobile:mobile,hasTouch:mobile,viewport:{width,height}})
  p.setDefaultTimeout(4000)
  const base='http://127.0.0.1:8765/map/'
  if(mobile){
   await p.goto(base+'southwest')
   await p.evaluate(()=>{
     window.hits=[]
     document.addEventListener('click',e=>{
       if(e.target.closest('#list button,.monsterCard,.pin'))hits.push(e.target.outerHTML)
     },true)
   })
   for(const tab of ['mobs','search','settings']){
    for(const full of [false,true]){
     await p.tap('[data-tab='+tab+']')
     await p.waitForTimeout(230)
     if(full)await p.locator('#grip').press('ArrowUp')
     await p.tap('#grip')
     await p.waitForTimeout(80)
     assert(await p.locator('#sheet').isHidden())
     assert.equal(p.url(),base+'southwest')
     assert.deepEqual(await p.evaluate(()=>window.hits),[])
    }
   }
  }
  await p.goto(base+'eback4f')
  await p.click(mobile?'[data-tab=mobs]':'#monsterToggle')
  await p.locator('.monsterCard').filter({has:p.locator('img[src$="/poison-dragon.png"]')}).click()
  await p.waitForSelector('#detail[open]')
  const close=p.locator('#detail #close')
  const start=await close.boundingBox()
  const dialog=p.locator('#detail')
  assert(await dialog.evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop>0}))
  const end=await close.boundingBox()
  assert(Math.abs(start.y-end.y)<1 && end.y>=0 && end.y+end.height<=height)
  if(mobile)await p.touchscreen.tap(end.x+22,end.y+22)
  else await p.mouse.click(end.x+22,end.y+22)
  assert(await dialog.isHidden())
  assert.equal(p.url(),base+'eback4f')
  console.log(width,'OK')
  await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
