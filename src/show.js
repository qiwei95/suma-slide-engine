// The student document carries only display content. No speaker data crosses this channel.
;(()=>{
 const main=document.querySelector('main')
 const pages=[...document.querySelectorAll('template[data-step]')]
 const channel=document.documentElement.dataset.channel
 const notify=(type,n)=>{
   if(channel&&opener&&!opener.closed)opener.postMessage({channel,type,n},'*')
 }
 const screen=projectionScreen(notify)
 let pos=-1,blank=false,live=null
 const files=new Map()
 // Media is stored once and shared by every scene that uses it.
 function fileUrl(path){
   if(!files.has(path)){
    const holder=[...document.querySelectorAll('script[data-file]')].find(s=>s.dataset.file===path)
    const bytes=Uint8Array.from(atob(holder.textContent),c=>c.charCodeAt(0))
    files.set(path,URL.createObjectURL(new Blob([bytes],{type:holder.dataset.type})))
   }
   return files.get(path)
 }
 function showStep(stage,k){
   stage.dataset.step=k
   for(const el of stage.querySelectorAll('[data-from],[data-until]'))el.toggleAttribute('hidden',k<Number(el.dataset.from??0)||k>Number(el.dataset.until??Infinity))
 }
 function mount(n){
   live?.stop?.();live=null
   const {page,part,same}=pages[n].dataset,first=pages.find(t=>t.dataset.page===page)
   main.replaceChildren((same?first:pages[n]).content.cloneNode(true))
   const stage=main.querySelector('.stage.scene')
   if(!stage)return
   for(const el of stage.querySelectorAll('[data-media]'))el.src=fileUrl(el.dataset.media)
   const listeners=[]
   showStep(stage,Number(part))
   const stop=window.SumaScenes?.[stage.dataset.key]?.(stage,fn=>listeners.push(fn))
   live={page,stop,go:(k,from)=>{showStep(stage,k);listeners.forEach(fn=>fn(k,from))}}
   listeners.forEach(fn=>fn(Number(part),-1))
 }
 const route=()=>Math.max(0,pages.findIndex(t=>t.dataset.step===location.hash.slice(1)))
 function paint(n,remote=false,force=false){
   if(!Number.isInteger(n))return
   n=Math.max(0,Math.min(n,pages.length-1))
   if(n===pos&&!force){if(!remote)notify('position',pos);return}
   const {page,part,step}=pages[n].dataset
   const from=pages[pos]?.dataset.part
   pos=n
   if(live?.page===page&&!force)live.go(Number(part),Number(from))
   else mount(n)
   main.dataset.slide=page
   main.dataset.part=part
   main.dataset.position=pos
   window.SumaVisual?.paint()
   if(!channel&&window===window.top)try{history.replaceState(null,'','#'+step)}catch{}
   if(!remote)notify('position',pos)
 }
 function shade(on){
   blank=on;main.hidden=on
   document.body.style.background=on?'black':''
 }
 const replay=()=>paint(pos-Number(pages[pos].dataset.part),true,true)
 window.addEventListener('suma:jump',e=>paint(e.detail,true))
 window.addEventListener('suma:cover',()=>paint(0,true,true))
 window.addEventListener('suma:replay',replay)
 window.addEventListener('hashchange',()=>paint(route()))
 window.addEventListener('message',e=>{
   if(!channel||e.source!==opener||e.data?.channel!==channel)return
   const {type,n}=e.data
   if(type==='jump')paint(n,true)
   if(type==='cover'||type==='replay')replay()
   if(type==='shade')shade(n===1)
   if(type==='exitFull')void screen.exit()
 })
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.isComposing)return
   const k=e.key.toLowerCase()
   if(e.target.closest('a,button')&&[' ','enter'].includes(k)||e.target.closest('input,select,textarea'))return
   if(['arrowright','pagedown','enter',' '].includes(k))paint(pos+1)
   else if(['arrowleft','pageup'].includes(k))paint(pos-1)
   else if(k==='home')paint(0,false,true)
   else if(k==='end')paint(pages.length-1)
   else if(k==='r'){replay();notify('position',pos)}
   else if(k==='f'||e.code==='KeyF')void screen.toggle()
   else if(k==='escape'&&screen.full())void screen.exit()
   else if(k==='b'&&channel){shade(!blank);notify('shade',Number(blank))}
   else return
   e.preventDefault()
 })
 main.addEventListener('click',e=>{if(!e.target.closest('button,a,input,select,textarea,label,[data-stay]'))paint(pos+1)})
 paint(channel?Number(document.documentElement.dataset.start):route(),true)
 notify('ready',pos)
})()
