import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {start} from '../serve.mjs'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.argv[3]?pathToFileURL(process.argv[3]):'playwright')
const {service,url}=await start()
const errors=[],dir='check-'+Date.now()
let b
try{
 await mkdir(dir)
 b=await chromium.launch({executablePath:process.argv[2]||undefined,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1120,height:790}})
 console.log('Node',process.version,'Chromium',b.version())
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.route('**/*',r=>{if(r.request().url().startsWith(url+'/'))return r.continue();errors.push('External request');return r.abort()})
 const shot=name=>p.screenshot({path:dir+'/'+name+'.png',fullPage:true})
 await p.goto(url)
 const read=()=>p.evaluate(()=>{
  const e=id=>document.getElementById(id),r=e('ring')
  return {liquid:(317-e('water').transform.baseVal[0].matrix.f)/2.74,
  percent:Number(e('scene').getAttribute('aria-valuenow')),
  arc:parseFloat(r.getAttribute('stroke-dasharray'))/(304*Math.PI)*100,
  phase:e('front').getAttribute('x'),label:e('reading').textContent,
  rotation:e('reading').getCTM().b,state:e('state').textContent}
 })
 const close=(s,v)=>{for(const k of ['arc','liquid','percent'])assert(Math.abs(s[k]-v)<1,k+' '+s[k]);assert.equal(s.rotation,0);assert.equal(s.label,Math.round(v)+'%')}
 const value=async n=>{await p.fill('#num',String(n));await p.press('#num','Enter')}
 await p.waitForSelector('#ring')
 const quarter=await read();close(quarter,25);await shot('quarter')
 assert.throws(()=>close(quarter,75),assert.AssertionError)
 await p.locator('#presets button').nth(3).click()
 const high=await read();close(high,75);await shot('three-quarters')
 console.log('25 / 75 arc',quarter.arc.toFixed(4),high.arc.toFixed(4),'baseline',quarter.liquid.toFixed(4),high.liquid.toFixed(4))
 await p.click('#toggle');await p.waitForTimeout(470);await p.click('#toggle')
 const paused=await read();assert(paused.percent>75&&paused.percent<100)
 await p.waitForTimeout(670);assert.deepEqual(await read(),paused)
 await shot('paused')
 console.log('pause drift 0; wrong expectation rejected')
 await value(120);close(await read(),100);await shot('full')
 await p.click('#toggle');await p.waitForTimeout(320);await p.click('#toggle')
 assert((await read()).percent<10)
 await value(-10);close(await read(),0)
 await value(37.5);close(await read(),37.5)
 const bar=await p.locator('#slide').boundingBox()
 await p.mouse.move(bar.x+bar.width*.375,bar.y+bar.height/2)
 await p.mouse.down();await p.mouse.move(bar.x+bar.width/2,bar.y+bar.height/2,{steps:8});await p.mouse.up()
 const middle=await read();assert(Math.abs(middle.percent-50)<2)
 await p.setViewportSize({width:390,height:844})
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForTimeout(150)
 await p.click('#toggle');const a=await read();await p.waitForTimeout(480);const z=await read()
 assert(z.percent>a.percent);assert.equal(a.phase,z.phase);assert(Number.isInteger(z.percent));close(z,z.percent)
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 await p.click('#toggle');await shot('mobile')
 await p.click('#reset');const empty=await read();close(empty,0);await p.waitForTimeout(250);assert.deepEqual(await read(),empty)
 console.log('PASS clamp 120/-10, replay, decimal, drag, reduced motion, mobile, reset')
 await p.setViewportSize({width:1120,height:790})
 await p.emulateMedia({reducedMotion:'no-preference'})
 const dial=await p.locator('#scene svg').boundingBox()
 const cx=dial.x+dial.width/2,cy=dial.y+dial.height/2,r=dial.width*152/360
 await p.mouse.move(cx+r,cy);await p.mouse.down()
 for(let n=1;n<=16;n++)await p.mouse.move(cx+r*Math.cos(n*Math.PI/16),cy+r*Math.sin(n*Math.PI/16))
 await p.mouse.up();close(await read(),75)
 await p.locator('#scene').press('ArrowLeft');close(await read(),74)
 await p.click('#cut');await p.click('#cut');assert.equal((await read()).state,'已暂停')
 await p.click('[data-rate="2"]');await p.click('#toggle');await p.waitForTimeout(300)
 assert.equal(await p.textContent('#rate'),'20 MB/s')
 await p.click('#cut')
 const offline=await read();assert.equal(offline.state,'连接中断')
 await p.waitForTimeout(400);assert.deepEqual(await read(),offline)
 await shot('disconnected')
 await p.click('#cut');await p.waitForTimeout(370)
 assert((await read()).percent>offline.percent)
 await p.click('#toggle')
 await p.click('[data-rate=".5"]');await p.click('#toggle')
 assert.equal(await p.textContent('#rate'),'5 MB/s')
 await p.click('#reset');assert.equal(await p.textContent('#volume'),'0 MB')
 for(const [key,sign,want] of [['End',-1,98],['Home',1,2]]){
  await p.locator('#scene').press(key)
  await p.mouse.move(cx,cy-r);await p.mouse.down()
  await p.mouse.move(cx+sign*r*Math.sin(.04*Math.PI),cy-r*Math.cos(.04*Math.PI),{steps:3})
  await p.mouse.up()
  close(await read(),want)
 }
 console.log('PASS top seam 100 to 98, 0 to 2')
 console.log('PASS circular scrub 25-75, keyboard 74, offline freeze, reconnect both states, 2x/0.5x telemetry')
 assert.deepEqual(errors,[])
 console.log('PASS browser checks; errors',errors.length)
}finally{await b?.close();service.closeAllConnections();service.close()}
