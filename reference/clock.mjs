document.getElementById('scene').innerHTML=await (await fetch('./inputs/tide.svg')).text()
const $=id=>document.getElementById(id)
const media=matchMedia('(prefers-reduced-motion: reduce)')
const circumference=$('ring').getTotalLength()
let rate=1,cut=false,resume=false,drag=null
let p=25,phase=0,playing=false,last=0
function paint(){
 const shown=media.matches&&playing?Math.floor(p):p
 const value=Math.round(shown*10)/10
 $('scene').setAttribute('aria-valuenow',value)
 $('ring').setAttribute('stroke-dasharray',shown*circumference/100+' '+circumference)
 $('hand').setAttribute('transform','rotate('+shown*3.6+' 180 180)')
 $('water').setAttribute('transform','translate(0 '+(317-2.74*shown)+')')
 $('water').style.visibility=shown===0?'hidden':'visible'
 $('front').setAttribute('x',-phase)
 $('back').setAttribute('x',phase-60)
 $('reading').textContent=Math.round(shown)+'%'
 $('slide').value=value
 if(document.activeElement!==$('num'))$('num').value=value
 $('state').textContent=cut?'连接中断':p===100?'同步完成':playing?'正在同步':p===0?'等待同步':'已暂停'
 $('motion').textContent=media.matches?'减弱动效 · 静态读数':'动态潮汐　/　基准 20 s'
 $('shoal').setAttribute('transform','translate('+(15*(1-Math.cos(phase*Math.PI/60)))+' 0)')
 $('volume').textContent=Number((value*2).toFixed(1))+' MB'
 $('rate').textContent=(playing?rate*10:0)+' MB/s'
 $('eta').textContent=p===100?'0 s':playing?((100-value)/5/rate).toFixed(1)+' s':'—'
 $('cut').textContent=cut?'重新连接':'中断连接'
 $('cut').setAttribute('aria-pressed',cut)
 $('toggle').disabled=cut
 $('toggle').textContent=cut?'已断开':p===100?'再次播放':playing?'暂停':p===0?'开始同步':'继续同步'
}
function set(v){p=Math.min(100,Math.max(0,v));if(p===100)playing=false;last=performance.now();paint()}
function play(){if(cut)return;if(p===100){p=0;phase=0}playing=!playing;last=performance.now();paint()}
$('toggle').onclick=play
$('reset').onclick=()=>{playing=false;phase=0;cut=false;resume=false;set(0)}
$('slide').oninput=e=>set(e.target.valueAsNumber)
$('num').onchange=e=>{const v=e.target.valueAsNumber;if(Number.isFinite(v))set(v);e.target.value=Math.round(p*10)/10}
$('num').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
for(const btn of document.querySelectorAll('#presets button'))btn.onclick=()=>set(parseFloat(btn.textContent))
$('cut').onclick=()=>{
 if(!cut){resume=playing;cut=true;playing=false}
 else{cut=false;playing=resume&&p<100;resume=false}
 last=performance.now();paint()
}
for(const btn of document.querySelectorAll('#speed button'))btn.onclick=()=>{
 rate=Number(btn.dataset.rate)
 for(const b of document.querySelectorAll('#speed button'))b.setAttribute('aria-pressed',b===btn)
 last=performance.now();paint()
}
const dial=$('scene'),svg=dial.querySelector('svg')
function scrub(e){
 const q=svg.getBoundingClientRect()
 const x=e.clientX-q.x-q.width/2,y=e.clientY-q.y-q.height/2
 if(Math.hypot(x,y)<q.width*.24)return
 let n=((Math.atan2(x,-y)/Math.PI*50)+100)%100
 if(drag===null&&p>=98&&n<=1.5)n=100
 if(drag===null&&p<=2&&n>=98.5)n=0
 if(drag!==null&&Math.abs(n-drag)>50)n=drag>50?100:0
 set(Math.round(n*10)/10);drag=p
}
svg.onpointerdown=e=>{if(e.isPrimary){svg.setPointerCapture(e.pointerId);drag=null;scrub(e)}}
svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))scrub(e)}
svg.onlostpointercapture=()=>drag=null
dial.onkeydown=e=>{
 const target={ArrowLeft:p-1,ArrowDown:p-1,ArrowUp:p+1,ArrowRight:p+1,Home:0,End:100}
 if(e.key in target){e.preventDefault();set(target[e.key])}
}
media.onchange=()=>{phase=0;paint()}
function tick(now){
 if(playing){
  const dt=Math.max(0,now-last);last=now
  p=Math.min(100,p+dt*rate/200)
  if(!media.matches)phase=(phase+dt*.035)%120
  if(p===100)playing=false
  if(!media.matches||!playing||Number($('scene').getAttribute('aria-valuenow'))!==Math.floor(p))paint()
 }
 requestAnimationFrame(tick)
}
paint();requestAnimationFrame(tick)
