const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)]
const pristine='<!doctype html>\n'+document.documentElement.outerHTML
const slides=JSON.parse($('#course').textContent), thumbs=JSON.parse($('#images').textContent)
const items=indexCourse(slides),frame=$('#deck'),seed=JSON.parse($('#initial').textContent)
const modeServer=!!seed.session&&location.hostname==='127.0.0.1'
const draftKey='suma:course:'+courseInfo.id+':'+(seed.id||'main')
const ui={
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8',history:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2',spark:'M10 2l2.5 7L20 12l-7.5 2.5L10 22l-2.5-7.5L1 12l6.5-3ZM19 2v5m-2.5-2.5h5',
 lecture:'M3 4h18v12H3z M12 16v5m-4 0h8M8 12l3-3 2 2 3-4',
 pen:'m15 5 4 4M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1Z',
 project:'M3 4h18v13H3z M12 17v4m-4 0h8M7 10h9m-3-3 3 3-3 3',
 play:'M6 4v16l13-8Z',pause:'M7 5v14m10-14v14',reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 folder:'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z M2 10h20',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 left:'m14 6-6 6 6 6',right:'m10 6 6 6-6 6',down:'m6 9 6 6 6-6',
 notes:'M6 3h14v18H6z M3 7h5m-5 5h5m-5 5h5m3-10h5m-5 5h5m-5 5h3',
 undo:'M8 4 3 9l5 5M4 9h11a6 6 0 0 1 0 12h-4',
 copy:'M9 9h12v12H9z M15 5V3H3v12h2',
 x:'M6 6l12 12M6 18 18 6',
 page:'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6m-6 4h6',
 download:'M3 15v5h18v-5M12 3v12m-5-5 5 5 5-5',upload:'M3 15v5h18v-5M12 15V3m-5 5 5-5 5 5',
 shade:'M3 5h18v14H3zM3 3l18 18',done:'m4 12 5 5L20 6'
}
function icon(el,name){
 el.querySelector('svg')?.remove()
 el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+ui[name]+'"/></svg>')
}
$$('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
function make(tag,text){const node=document.createElement(tag);if(text!=null)node.textContent=text;return node}
let noticeTimer
function notice(msg){
 clearTimeout(noticeTimer)
 $('#notice').hidden=false;$('#notice').textContent=msg
 noticeTimer=setTimeout(()=>$('#notice').hidden=true,3400)
}
let pos=0,st=0,editing=false,type=28,rev=seed.rev||0,draft=validateDraft(seed.draft||{},items)
let studio=validateStudio(seed.studio||{pages:{},assets:{},versions:[]},items)
let changed=0,saved=0,writing=false,pending,failed=false,blocked=false,undoStack=[],lastEdit='',lastTime=0
const stored=()=>modeServer?'已存到电脑':'已存到浏览器'
function status(msg,bad=false){
 $('#save').textContent=msg;$('#save').className=bad?'fail':''
 $('#save').title=bad?'请先从文件菜单导出备份。点此重试。':modeServer?'已保存到本机工作稿':'同一浏览器、同一文件路径可继续编辑'
}
if(!modeServer){
 try{
  const v=localStorage.getItem(draftKey)
  if(v){const data=JSON.parse(v);draft=validateDraft(data.draft,items);studio=validateStudio(data.studio,items);rev=data.rev}
  localStorage.setItem(draftKey+':check','1');localStorage.removeItem(draftKey+':check')
 }catch{blocked=true;status('未保存，请导出',true)}
}
if(!blocked)status(rev||seed.id?stored():modeServer?'本机备课':'离线版')
function conflict(){
 blocked=true
 status('版本冲突，请导出',true)
 notice('已保留当前画面。请先导出讲稿，重新打开后再导入比对。')
}
async function persist(){
 clearTimeout(pending)
 if(writing||changed===saved||blocked)return
 const batch=changed
 writing=true
 try{
  const snapshot=JSON.stringify({rev:rev+1,draft,studio})
  if(modeServer){
   const r=await fetch('/notes',{method:'POST',headers:{'Content-Type':'application/json','X-Suma-Session':seed.session},body:snapshot})
   if(r.status===409){conflict();return}
   if(!r.ok)throw Error('save')
   rev=(await r.json()).rev
  }else{
   const old=JSON.parse(localStorage.getItem(draftKey)||'{"rev":0}')
   if(old.rev!==rev){conflict();return}
   localStorage.setItem(draftKey,snapshot)
   rev++
  }
  failed=false;saved=batch;status(stored())
 }catch{failed=true;status('未保存，点此重试',true)}
 finally{writing=false;if(!failed&&!blocked&&changed!==saved)persist()}
}
function queue(){
 changed++
 if(blocked)return
 status('保存中…')
 clearTimeout(pending)
 if(modeServer)pending=setTimeout(persist,320)
 else persist()
}
$('#save').onclick=()=>blocked?openFiles():persist()
window.addEventListener('storage',e=>{
 if(!modeServer&&e.key===draftKey&&e.newValue){
  if(changed!==saved||document.activeElement?.tagName==='TEXTAREA'){conflict();return}
  try{const obj=JSON.parse(e.newValue);draft=validateDraft(obj.draft,items);studio=validateStudio(obj.studio,items);rev=obj.rev;undoStack=[];cancelSelection();projectChanges();refresh();status(stored())}catch{conflict()}
 }
})
window.addEventListener('beforeunload',e=>{
 if(changed===saved)return
 persist()
 if(changed!==saved){e.preventDefault();e.returnValue=true}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
function commit(next,kind,combine=false){
 validateDraft(next,items)
 if(!combine||lastEdit!==kind||Date.now()-lastTime>=2400){undoStack.push({before:draft,pos});if(undoStack.length>35)undoStack.shift()}
 lastTime=Date.now();lastEdit=kind
 draft=next;queue();editState()
}
const thisRow=()=>items[pos]
function editState(){
 const row=thisRow(),note=current(row,draft)
 $('#restore').disabled=note.say===row.part.say&&note.cue===row.part.cue
 $('#undo').disabled=!undoStack.length
 $('#chars').textContent=Array.from(note.say).length+' 字，约 '+spell(seconds(row))
 $('#tasks').disabled=!items.some(r=>draft[r.id]?.brief?.trim())
}
for(const [field,id] of [['say','scriptText'],['cue','cueText'],['brief','brief']]){
 const el=$('#'+id)
 el.oninput=()=>{
  if(lastEdit!==thisRow().id+'-'+field)try{checkpoint('手动改稿前',true)}catch(err){el.value=current(thisRow(),draft)[field];notice(err.message);return}
  const next={...draft}
  updateEntry(next,thisRow(),{[field]:el.value})
  try{commit(next,thisRow().id+'-'+field,true)}
  catch(err){el.value=current(thisRow(),draft)[field];notice(err.message)}
 }
 el.onblur=()=>{lastEdit='';persist()}
}
$('#restore').onclick=()=>{
 const row=thisRow()
 if(!confirm('恢复这一步的原始讲稿和画面动作？你写给 AI 的要求会保留。'))return
 try{checkpoint('恢复原稿前',true)}catch(err){notice(err.message);return}
 const next={...draft}
 updateEntry(next,row,{say:row.part.say,cue:row.part.cue});commit(next,'restore')
 refresh();notice('已恢复这一步的原稿，可以撤销。')
}
$('#undo').onclick=()=>{
 const old=undoStack.pop();if(!old)return
 lastEdit='';draft=old.before;queue()
 if(pos!==old.pos)jump(old.pos)
 else refresh()
 notice('已撤销上一次修改')
}
function setMode(on,focus=false){
 if(!on&&!readyToLeaveField())return
 toggleTools(on);editing=on
 document.body.classList.toggle('preparing',on)
 $('#teach').setAttribute('aria-pressed',String(!on));$('#prep').setAttribute('aria-pressed',String(on))
 $('#read').hidden=on;$('#write').hidden=!on
 refresh();settle();loadPeek()
 if(on&&focus)$('#scriptText').focus({preventScroll:true})
}
$('#teach').onclick=()=>setMode(false)
$('#prep').onclick=()=>setMode(true)
$('#add').onclick=()=>setMode(true,true)
function resize(delta){
 type=Math.max(20,Math.min(48,type+delta))
 document.documentElement.style.setProperty('--type',type+'px')
 $('#smaller').disabled=type<=20;$('#bigger').disabled=type>=48
 try{localStorage.setItem('suma:script-size',type)}catch{}
 settle()
}
// The whole course is one script. The current step sits in its own place among the others.
const paper=$('.paper'),nowBox=$('#now'),calm=matchMedia('(prefers-reduced-motion:reduce)')
let held=null,drawn
// Paragraph breaks stay in the text (hidden), so copying, searching and caret positions still match the notes.
function write(el,text){
 el.replaceChildren(...text.split(/(\n\s*\n)/).map((t,i)=>{const node=make(i%2?'s':'p',t);node.hidden=!!(i%2);return node}))
}
const blocks=items.map((row,i)=>{
 if(!row.k){const head=make('h3',row.slide.title);head.className='pageHead';head.append(make('small'));$('#ahead').before(head)}
 const box=make('section'),side=make('div'),name=make('button',row.part.title)
 box.className='step';side.className='side';name.title='跳到这一步'
 side.append(name,make('p'));box.append(side,make('div'))
 box.onclick=e=>{
  if(!editing&&e.target!==name||!getSelection().isCollapsed)return
  held=editing?{i,at:document.caretRangeFromPoint?.(e.clientX,e.clientY)}:null
  jump(i)
 }
 $('#ahead').before(box)
 return box
})
function fill(){
 if(drawn===draft)return
 drawn=draft
 items.forEach((row,i)=>{
  const {say,cue}=current(row,draft)
  blocks[i].querySelector('p').textContent=cue;write(blocks[i].lastChild,say)
 })
 $$('.pageHead small').forEach((el,n)=>el.textContent='约 '+spell(total(items.filter(r=>r.index===n))))
}
// Read near the top with the last line still in sight. A long step moves up so its gold line stays visible.
function aim(){
 const view=paper.clientHeight,spare=view-nowBox.offsetHeight-$('#ahead').offsetHeight-12
 return paper.scrollTop+nowBox.getBoundingClientRect().top-paper.getBoundingClientRect().top-Math.max(0,Math.min(view*.16,spare))
}
const settle=()=>paper.scrollTo({top:aim(),behavior:'instant'})
new ResizeObserver(()=>{if(!editing)settle()}).observe(paper)
function place(){
 const box=blocks[pos]
 if(box.nextSibling===nowBox)return
 const top=box.getBoundingClientRect().top
 blocks.forEach((b,i)=>{b.hidden=b===box;b.classList.toggle('past',i<pos)})
 box.after(nowBox,$('#ahead'))
 // Nothing moves under the eyes first; then the script glides to the reading line.
 paper.scrollBy({top:nowBox.getBoundingClientRect().top-top,behavior:'instant'})
 if(held?.i===pos){
  const field=$('#scriptText'),{at}=held
  field.focus({preventScroll:true})
  const part=at?.startContainer.parentNode
  if(part?.parentNode===box.lastChild){
   let n=at.startOffset
   for(let el=part.previousSibling;el;el=el.previousSibling)n+=el.textContent.length
   field.setSelectionRange(n,n)
  }
 }else{
  const y=aim()
  paper.scrollTo({top:y,behavior:calm.matches||Math.abs(y-paper.scrollTop)>paper.clientHeight?'instant':'smooth'})
 }
 held=null
}
function refresh(){
 updateCount();fill()
 const row=thisRow(),note=current(row,draft)
 $('#label').textContent=row.part.title
 write($('#speech'),note.say);$('#welcome').hidden=!!note.say.trim()
 $('#add').lastChild.textContent=pos===0?'写开场白':'添加讲稿'
 $('#cue').textContent=note.cue;$('.cuebox').hidden=!note.cue.trim()
 $('#scriptText').value=note.say;$('#cueText').value=note.cue;$('#brief').value=note.brief
 $('.collab').hidden=!note.brief
 editState();place();pace()
}
try{type=Number(localStorage.getItem('suma:script-size'))||28}catch{}
resize(0)
$('#smaller').onclick=()=>resize(-2);$('#bigger').onclick=()=>resize(2)
function cover(index){
 const img=make('img');img.alt='';img.loading='eager'
 img.src=thumbs[index]
 return img
}
for(const [index,s] of slides.entries()){
 $('#pick').add(new Option(s.prefix+'　'+s.title,String(index)))
}
function search(){
 const query=$('#query').value.toLowerCase().trim(),filter=$('#filter').value,results=$('#results')
 results.replaceChildren()
 for(const [i,slide] of slides.entries()){
  let rows=items.filter(r=>r.index===i)
  if(filter==='changed'&&!Object.keys(studio.pages[slide.code]||{}).length)rows=rows.filter(r=>draft[r.id]?.say!==undefined||draft[r.id]?.cue!==undefined)
  if(filter==='brief')rows=rows.filter(r=>draft[r.id]?.brief?.trim())
  if(!rows.length)continue
  const match=(slide.prefix+' '+slide.title+' '+slide.code).toLowerCase().includes(query)
  if(!match)rows=rows.filter(r=>[r.id,r.part.title,...Object.values(current(r,draft))].join(' ').toLowerCase().includes(query))
  if(!rows.length)continue
  const row=rows[0],b=make('button'),line=make('span')
  line.append(make('b',slide.title),make('small',slide.prefix+'　'+(query&&!match||filter!=='all'?row.part.title:slide.parts.length+' 步')))
  b.append(cover(i),line)
  if(studio.pages[slide.code]&&Object.keys(studio.pages[slide.code]).length) b.append(make('em','已改画面'))
  else if(rows.some(r=>draft[r.id]?.brief?.trim()))b.append(make('em','有修改要求'))
  else if(rows.some(r=>draft[r.id]))b.append(make('em','已改稿'))
  b.setAttribute('aria-current',String(thisRow().index===i))
  b.onclick=()=>{$('#outline').close();jump(slide.start+row.k)}
  results.append(b)
 }
 if(!results.childElementCount)results.append(make('p','没有符合条件的投影片。试试另一个关键词或切换到全部页面。'))
}
$('#query').oninput=search;$('#filter').onchange=search
$('#query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#results button')?.click()}
$('#directory').onclick=()=>{
 $('#query').value='';$('#filter').value='all';search()
 $('#outline').showModal();$('#query').focus()
 $('#results [aria-current=true]')?.scrollIntoView({block:'nearest'})
}
$$('[data-dismiss]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
function openFiles(){
 $('#fileError').textContent=''
 $('#storageInfo').textContent=blocked?'暂时无法保存。请先下载最新讲师台或导出讲稿。':modeServer?'讲稿和修改要求会保存在这台电脑的「课程工作稿」文件夹。':'改动保存在当前浏览器。换电脑、换文件路径或清除浏览数据前，请先保存新版讲师台。'
 $('#briefsMd').disabled=!items.some(r=>draft[r.id]?.brief?.trim())
 $('#filebox').showModal()
}
$('#files').onclick=openFiles
function download(name,content,type='text/markdown'){
 const url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}))
 const a=make('a');a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
 $('#filebox').close()
}
$('#portable').onclick=()=>{
 const data={id:crypto.randomUUID(),draft,studio}
 const html=pristine.replace(/(<script type="application\/json" id="initial">)[^<]*/,(_,open)=>open+JSON.stringify(data).replaceAll('<','\\u003c'))
 download(courseInfo.id+'-讲师台.html',html,'text/html')
}
$('#audience').onclick=()=>download(courseInfo.id+'-学员放映.html',studentHTML(),'text/html')
$('#pageMd').onclick=()=>download(courseInfo.id+'-'+thisRow().slide.code+'-讲师稿.md',markdown(items.filter(r=>r.index===thisRow().index),draft))
$('#allMd').onclick=()=>download(courseInfo.id+'-完整讲师稿.md',markdown(items,draft))
$('#tasks').onclick=$('#briefsMd').onclick=()=>{
 const todo=items.filter(r=>draft[r.id]?.brief?.trim())
 if(todo.length)download(courseInfo.id+'-修改清单.md',todo.map(r=>requestFor(r,draft)).join('\n---\n\n'))
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);notice('已复制')}
 catch{$('#copyBody').value=text;$('#fallback').showModal();$('#copyBody').select()}
}
$('#toAI').onclick=()=>{$('.collab').hidden=!$('.collab').hidden;$('#brief').focus()}
$('#share').onclick=()=>copy(requestFor(thisRow(),draft)+'\n请把改好的口述稿单独放在一个代码块里，方便我复制到讲师台。')
let pasteRow
$('#paste').onclick=()=>{
 pasteRow=thisRow()
 $('#pInfo').textContent=pasteRow.slide.prefix+' · '+pasteRow.part.title
 $('#newSay').value='';$('#reviewOne').disabled=true
 $('#pasteBox').showModal();$('#newSay').focus()
}
$('#newSay').oninput=()=>$('#reviewOne').disabled=!$('#newSay').value.trim()||$('#newSay').value===current(pasteRow,draft).say
$('#reviewOne').onclick=()=>{
 $('#pasteBox').close()
 compareRows([{row:pasteRow,say:$('#newSay').value.trim(),cue:current(pasteRow,draft).cue}])
}
$('#loadMd').onclick=()=>$('#importFile').click()
let changes=[]
function compareRows(rows){
  changes=[];$('#diff').replaceChildren()
  for(const change of rows){
   const {row}=change,old=current(row,draft)
   if(old.say===change.say&&old.cue===change.cue)continue
   const box=make('label'),check=make('input'),both=make('section')
   check.type='checkbox';check.checked=true;box.className='change'
   box.append(check,make('b',row.id+'　'+row.part.title))
   for(const [title,data] of [['当前讲稿',old],['导入讲稿',change]]){
    const col=make('div');col.append(make('h3',title),make('p',data.say||'（空白）'))
    if(old.cue!==change.cue)col.append(make('h3','画面动作'),make('p',data.cue))
    both.append(col)
   }
   box.append(both);$('#diff').append(box)
   changes.push({change,check})
  }
  if(!changes.length){if($('#filebox').open)$('#fileError').textContent='讲稿内容相同，无需修改。';else notice('讲稿内容相同，无需修改。');return}
  $('#ctitle').textContent='核对 '+changes.length+' 处修改'
  $('#filebox').close();$('#compare').showModal()
}

$('#importFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
  if(file.size>5000000)throw Error('文件过大，请选择讲师台导出的 Markdown。')
  const rows=parseMarkdown(await file.text(),items)
  compareRows(rows)
 }catch(err){$('#fileError').textContent=err.message}
}
$('#apply').onclick=()=>{
 const selected=changes.filter(e=>e.check.checked)
 if(!selected.length){$('#compare').close();return}
 const next={...draft}
 for(const {change:{row,say,cue}} of selected)updateEntry(next,row,{say,cue})
 try{for(const row of new Map(selected.map(e=>[e.change.row.index,e.change.row])).values())checkpoint('采用改稿前',true,row)
 commit(next,'import')}catch(err){$('#ctitle').textContent=err.message;return}
 $('#compare').close();setMode(true)
 const {row}=selected[0].change;jump(row.slide.start+row.k);notice('已采用 '+selected.length+' 处修改，可在备课模式撤销。')
}
// Speaking time comes from the script: a Han character or digit counts once, an English word twice.
const beats=text=>(text.match(/[\u3400-\u9fff]|\d|[A-Za-z']+/g)||[]).reduce((n,w)=>n+(/[A-Za-z]/.test(w)?2:1),0)
const seconds=row=>Math.max(3,beats(current(row,draft).say)/230*60)
const total=rows=>rows.reduce((n,r)=>n+seconds(r),0)
const spell=s=>s<90?Math.max(5,Math.round(s/5)*5)+' 秒':Math.round(s/60)+' 分钟'
let elapsed=0,since=null,spoken=0,minute=0
const taught=()=>(elapsed+(since===null?0:performance.now()-since))/1000
// After three minutes the forecast follows how fast this lesson is really going.
const speed=()=>taught()>180&&spoken>60?Math.max(.4,Math.min(4,taught()/spoken)):1
const moduleOf=slide=>slide.code.split('-')[0]
function pace(){
 const here=thisRow(),rows=items.filter(r=>moduleOf(r.slide)===moduleOf(here.slide)),pages=[...new Set(rows.map(r=>r.slide))]
 const left=total(rows.slice(rows.indexOf(here)))*speed()
 $('#module').textContent='Module '+moduleOf(here.slide).slice(1)+'　第 '+(pages.indexOf(here.slide)+1)+' / '+pages.length+' 页'
 $('#finish').textContent=since===null?'照稿讲还要约 '+spell(left):'这个 Module 约 '+new Date(Date.now()+left*1000).toLocaleTimeString('en-MY',{hour:'numeric',minute:'2-digit'})+' 讲完'
 $('#line').replaceChildren(...pages.map(s=>{
  const own=rows.filter(r=>r.slide===s),time=total(own),b=make('button')
  b.style.flexGrow=time
  b.style.setProperty('--done',s===here.slide?total(own.slice(0,here.k+1))/time:Number(s.start<here.slide.start))
  b.title=s.title+'，约 '+spell(time);b.setAttribute('aria-label',b.title);b.setAttribute('aria-current',String(s===here.slide))
  b.onclick=()=>jump(s.start)
  return b
 }))
}
function tick(){
 const s=Math.floor(taught())
 $('#timer time').textContent=[...(s>=3600?[Math.floor(s/3600)]:[]),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')
 if(since!==null&&Math.floor(Date.now()/20000)!==minute){minute=Math.floor(Date.now()/20000);pace()}
}
$('#timer').onclick=()=>{
 if(since===null)since=performance.now()
 else{elapsed+=performance.now()-since;since=null}
 icon($('#timer'),since===null?'play':'pause')
 $('#timer').title=since===null?'继续计时':'暂停计时';$('#timer').classList.toggle('active',since!==null);tick();pace()
}
$('#resetTimer').onclick=()=>{elapsed=spoken=0;if(since!==null)since=performance.now();tick();pace()}
setInterval(tick,500)
function readHash(){
 const target=location.hash.slice(1)
 const idx=items.findIndex(({slide,k})=>target===slide.key+(k?'-'+(k+1):''))
 return Math.max(0,idx)
}
function jump(i){
 if(!readyToLeaveField()){$('#pick').value=String(thisRow().index);if(ready){remotePos=pos;tell('jump',pos)}return}
 frame.contentWindow.dispatchEvent(new CustomEvent('suma:jump',{detail:Math.max(0,Math.min(items.length-1,i))}))
}
const source=$('#source').content.querySelector('iframe').getAttribute('srcdoc')
let projector=null,peerUrl='',channel='',watchClose=null,remotePos=null,ready=false
function tell(type,n){
  if(ready&&projector&&!projector.closed)projector.postMessage({channel,type,n},'*')
}
let black=false
function shade(value){
 black=value
 $('#blank').setAttribute('aria-pressed',String(black))
 $('#blank').textContent=black?'恢复投影':'暂黑'
 icon($('#blank'),'shade')
 if(ready)tell('shade',Number(value))
 $('.stageWrap').classList.toggle('dark',value)
 $('#hint').classList.toggle('live',value)
 if(ready)$('#hint').textContent=value?'学员现在看到黑屏。':'投影正在同步。按 B 暂黑。'
}
$('#blank').onclick=()=>shade(!black)
function disconnected(note){
  $('#exitCast').hidden=$('#stopCast').hidden=true
  $('#blank').hidden=true
  shade(false)
  clearInterval(watchClose)
  if(peerUrl)URL.revokeObjectURL(peerUrl)
  projector=null;peerUrl='';channel='';remotePos=null;ready=false
  $('#cast').dataset.linked='false'
  $('#cast span').textContent='打开投影'
  $('#hint').textContent=note
}
function syncScreen(){
  if(ready&&remotePos!==pos){remotePos=pos;tell('jump',pos)}
}
window.addEventListener('message',e=>{
  if(!projector||e.source!==projector||e.data?.channel!==channel)return
  const {type,n}=e.data
  if(!Number.isInteger(n)||n<0||(type==='position'||type==='ready')&&n>=items.length)return
  if(type==='ready'){
    ready=true;remotePos=n;$('#blank').hidden=false
    $('#exitCast').hidden=$('#stopCast').hidden=false
    $('#cast').dataset.linked='true'
    $('#cast span').textContent='切到投影'
    $('#hint').textContent='投影已同步。拖到第二屏，在那边按 F 全屏。'
    syncScreen()
  }else if(type==='fullscreen'){
    $('#hint').dataset.error='false'
    $('#hint').textContent=n?'投影已全屏，正在同步。按 B 暂黑，按 Esc 退出全屏。':'投影已退出全屏，仍在同步。'
  }else if(type==='notFull'||type==='exitError'){
    $('#hint').dataset.error='true'
    $('#hint').textContent='若投影仍占满屏幕，请用窗口左上角的绿色按钮退出，或点「关闭投影」保留进度。'
  }else if(type==='shade'){shade(Boolean(n))
  }else if(type==='demo'){
    frame.contentWindow.dispatchEvent(new CustomEvent('suma:mirror',{detail:n}))
  }else if(type==='position'){
    remotePos=n
    if(n!==pos)jump(n)
  }
})
function startProjection(){
  if(projector&&!projector.closed){projector.focus();return}
  const nextChannel=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  // Use a normal tab. A browser popup with restricted chrome can reject fullscreen on macOS.
  const projection=studentHTML().replace('<html ','<html data-start="'+pos+'" data-channel="'+nextChannel+'" ').replace(/<title>.*?<\/title>/,()=>'<title>'+document.querySelector('title').innerHTML.split(' · SUMA 讲师台')[0]+' · 学员投影</title>')
  const nextUrl=URL.createObjectURL(new Blob([projection],{type:'text/html;charset=UTF-8'}))
  const nextWindow=window.open(nextUrl,'_blank')
  if(!nextWindow){
    URL.revokeObjectURL(nextUrl)
    $('#hint').textContent='浏览器拦截了投影窗口。请允许此页弹出窗口后重试。'
    $('#hint').dataset.error='true'
    return
  }
  disconnected('正在打开投影窗口…')
  $('#hint').dataset.error='false'
  projector=nextWindow;peerUrl=nextUrl;channel=nextChannel
  watchClose=setInterval(()=>{if(!projector||projector.closed)disconnected('投影窗口已关闭。可以从当前这一步重新打开。')},600)
  projector.focus()
}
$('#cast').onclick=startProjection
$('#exitCast').onclick=()=>tell('exitFull',0)
$('#stopCast').onclick=()=>{
  if(projector&&!projector.closed)projector.close()
  disconnected('已关闭学员投影。重新打开时从当前这一步继续。')
}
function replayCover(){
  frame.contentWindow.dispatchEvent(new frame.contentWindow.Event('suma:cover'))
  tell('cover',0)
}
// A silent second copy of the student page stays one step ahead.
const peek=$('#peek'),wide=matchMedia('(min-width:1001px)')
function whenReady(doc,then){
 const check=()=>{const el=doc.querySelector('main[data-position]');if(el){wait.disconnect();then(el)}}
 const wait=new MutationObserver(check)
 wait.observe(doc,{childList:true,subtree:true});check()
}
const silent='<style>*,:before,:after{animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}</style><script>addEventListener("play",e=>{e.target.muted=true;e.target.pause()},true);window.AudioContext=class extends AudioContext{constructor(...a){super(...a);this.suspend();this.resume=async()=>{}}}<\/script>'
function loadPeek(){
 if(peek.srcdoc||editing||!wide.matches||!$('main[data-ready]'))return
 peek.onload=()=>whenReady(peek.contentDocument,()=>{peek.contentWindow.SumaVisual?.paint(visuals());lookAhead()})
 peek.srcdoc=studentHTML().replace(/<head[^>]*>/,head=>head+silent)
}
wide.onchange=loadPeek
function lookAhead(){
 const more=pos<items.length-1
 $('#peekLabel').textContent=!more?'已经是最后一步':items[pos+1].k?'按下一步，学员会看到':'翻到下一页，学员会看到'
 $('#peekWrap').classList.toggle('end',!more)
 if(more&&peek.srcdoc)peek.contentWindow.dispatchEvent(new CustomEvent('suma:jump',{detail:pos+1}))
}
function render(){
 const el=frame.contentDocument.querySelector('main[data-position]')
 if(!el)return
 const last=pos
 pos=Number(el.dataset.position)
 if(pos===last+1){
  if(ready&&since===null&&!elapsed)$('#timer').click()
  else if(since!==null)spoken+=seconds(items[last])
 }
 syncScreen()
 cancelSelection();const {slide,index,part,k}=items[pos]
 which=index;st=slide.start
 $('#pick').value=String(index)
 $('#where').textContent=(index+1)+' / '+slides.length
 const upcoming=items[pos+1]
 $('#ahead').hidden=!upcoming
 $('#upLabel').textContent=upcoming?.k?'按下一步':'翻到下一页'
 lastEdit='';refresh();pageTools();lookAhead()
 const hint=frame.contentDocument.querySelector(courseInfo.copySelector||'[data-copy]')?.textContent
 const copyHint=$('#copyHint')
 copyHint.hidden=!hint;copyHint.textContent='复制示例';icon(copyHint,'copy')
 copyHint.onclick=async()=>{
   try{await navigator.clipboard.writeText(hint);copyHint.textContent='已复制'}
   catch{window.prompt('复制示例',hint)}
 }

 $('#count').textContent=(k+1)+' / '+slide.parts.length
 $('#prev').disabled=!pos;$('#next').disabled=pos===items.length-1
 $('#next span').textContent=k===slide.parts.length-1?(pos===items.length-1?'已结束':'下一页'):'下一步'
 $('#track').replaceChildren(...slide.parts.map((p,i)=>{
   const b=document.createElement('button');b.title=p.title;b.setAttribute('aria-label',p.title)
   b.className=i<k?'past':'';b.setAttribute('aria-current',String(i===k));b.onclick=()=>jump(slide.start+i);return b
 }))
 history.replaceState(null,'','#'+slide.key+(k?'-'+(k+1):''))
}
function replay(){
 if(!pos)replayCover();else if(pos===st){frame.contentWindow.dispatchEvent(new frame.contentWindow.Event('suma:replay'));tell('replay',pos)}else jump(st)
}
$('#restart').onclick=replay
$('#pick').onchange=e=>{jump(slides[Number(e.target.value)].start);e.target.blur()}
$('#prev').onclick=()=>jump(pos-1)
$('#ahead').onclick=$('#next').onclick=()=>jump(pos+1)
window.addEventListener('hashchange',()=>jump(readHash()))
// After a mouse click the keyboard goes back to turning pages.
document.addEventListener('click',e=>{if(e.detail)e.target.closest?.('button')?.blur()})
window.addEventListener('keydown',e=>{
 if(e.isComposing||document.querySelector('dialog[open]'))return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();persist();notice('讲稿会自动保存。可从「文件」导出。');return}
 if(ready&&e.key==='Escape'){tell('exitFull',0);return}
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return
 if(e.key.toLowerCase()==='b'&&ready&&!e.repeat){shade(!black);return}
 if(e.key==='/'||e.key.toLowerCase()==='g'){e.preventDefault();$('#directory').click();return}
 if([' ','Enter'].includes(e.key)&&e.target.closest('button,a'))return
 if(['ArrowRight','PageDown',' ','Enter'].includes(e.key))jump(pos+1)
 else if(['ArrowLeft','PageUp'].includes(e.key))jump(pos-1)
 else if(e.key==='Home'){jump(0);replayCover()}
 else if(e.key==='End')jump(items.length-1)
 else if(e.key.toLowerCase()==='r')replay()
 else return
 e.preventDefault()
})
frame.onload=()=>{
 installEditing();frame.contentWindow.addEventListener('keydown',e=>{
   if(ready&&e.key==='Escape')tell('exitFull',0)
   if(ready&&e.key.toLowerCase()==='b'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat)shade(!black)
 })
 frame.contentWindow.addEventListener('suma:demo',e=>tell('demo',e.detail))
 whenReady(frame.contentDocument,el=>{
  const start=readHash()
  $('main').dataset.ready=''
  new MutationObserver(render).observe(el,{attributes:true,attributeFilter:['data-position']})
  render()
  if(start)jump(start)
  setTimeout(loadPeek,300)
 })
}
