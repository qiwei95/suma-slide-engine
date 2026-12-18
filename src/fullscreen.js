// A direct gesture in the audience window is required on some browsers.
function projectionScreen(report){
 const doc=document,root=document.documentElement
 const standalone=window.top===window
 const layer=document.createElement('div')
 layer.id='projection-tools'
 layer.innerHTML='<button type="button" id="project-full" title="全屏 / 退出全屏 (F)">全屏  F</button><div id="full-help" role="status" hidden></div>'
 const button=layer.querySelector('button'),help=layer.querySelector('div')
 if(standalone)document.body.appendChild(layer)
 let timer=0
 const full=()=>!!(document.fullscreenElement||doc.webkitFullscreenElement)
 const hide=()=>{layer.classList.remove('show');help.hidden=true}
 const show=(ms=2400)=>{
   clearTimeout(timer);layer.classList.add('show')
   timer=window.setTimeout(hide,ms)
 }
 const wake=()=>{if(help.hidden&&!full())show()}
 const change=()=>{
   help.hidden=true
   button.textContent=full()?'退出全屏  F':'全屏  F'
   report('fullscreen',Number(full()))
   show(full()?1800:2600)
 }
 const fallback=()=>{
   help.textContent=full()?'按 Esc 退出。也可在讲师台点「关闭投影」，当前进度会保留。':/Mac/i.test(navigator.platform)?'浏览器未进入全屏。请按 ⌃⌘F，或用窗口左上角的绿色按钮。':'浏览器未进入全屏。请按 F11 或在讲师台重开投影。'
   help.hidden=false;show(8500)
 }
 const exit=async()=>{
   if(!full()){report('notFull',0);return}
   try{await (doc.exitFullscreen||doc.webkitExitFullscreen).call(doc)}
   catch{report('exitError',0);fallback()}
 }
 const toggle=async()=>{
   if(!standalone)return

   try{
     if(full())await exit()
     else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
   }catch{fallback()}
 }
 button.onclick=e=>{e.stopPropagation();button.blur();void toggle()}
 const pointer=()=>{if(help.hidden)show()}
 if(standalone){
   document.addEventListener('fullscreenerror',fallback);document.addEventListener('webkitfullscreenerror',fallback)
   document.addEventListener('fullscreenchange',change);document.addEventListener('webkitfullscreenchange',change)
   window.addEventListener('resize',wake)
   window.addEventListener('pointermove',pointer)
   window.addEventListener('focus',wake)
   if(root.dataset.channel)show(5000)
 }
 return {toggle,exit,full,remove(){
   clearTimeout(timer);layer.remove()
   window.removeEventListener('resize',wake);window.removeEventListener('pointermove',pointer);window.removeEventListener('focus',wake)
   document.removeEventListener('fullscreenerror',fallback);document.removeEventListener('webkitfullscreenerror',fallback)
   document.removeEventListener('fullscreenchange',change);document.removeEventListener('webkitfullscreenchange',change)
 }}
}
