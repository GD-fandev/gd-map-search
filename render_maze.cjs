// Render the supplied flattened maze at native resolution with the atlas margin.
const {chromium}=require('playwright')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.SHELL_EXE || undefined})
 try{
   const page=await browser.newPage()
   const source=fs.readFileSync('public/maps/other/maze1.jpg').toString('base64')
   const images=await page.evaluate(async data=>{
     const img=new Image()
     img.src='data:image/jpeg;base64,'+data
     await img.decode()
     if(img.width!==800 || img.height!==400)throw Error('Unexpected maze dimensions')
     const atlas=document.createElement('canvas')
     atlas.width=832
     atlas.height=454
     const ctx=atlas.getContext('2d')
     ctx.fillStyle='#10181e'
     ctx.fillRect(0,0,832,454)
     ctx.translate(15,27)
     ctx.beginPath()
     for(const [x,y] of [[18,197],[401,6],[783,197],[783,202],[401,394],[18,202]])ctx.lineTo(x,y)
     ctx.closePath()
     ctx.clip()
     ctx.drawImage(img,0,0)
     const thumb=document.createElement('canvas')
     thumb.width=144
     thumb.height=79
     thumb.getContext('2d').drawImage(atlas,0,0,144,79)
     return [atlas,thumb].map(c=>c.toDataURL('image/webp',0.98).split(',')[1])
   },source)
   for(const [i,path] of ['maps/rendered','thumbs'].entries())
     fs.writeFileSync('public/'+path+'/maze1.webp',Buffer.from(images[i],'base64'))
 }finally{await browser.close()}
})()

