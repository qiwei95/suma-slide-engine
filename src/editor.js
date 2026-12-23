// Release changes per page; actor notes never enter the visual channel.
const pageCode=()=>thisRow().slide.code
const currMap=()=>studio.pages[pageCode()]||{}
let active=null,editorOn=false
function visuals(){
 const maps={}
 for(const [code,map] of Object.entries(studio.pages)){
  maps[code]=Object.fromEntries(Object.entries(map).map(([key,v])=>[key,key.startsWith('i')?studio.assets[v.value]:v.value]))
 }
 return maps
}
function studentHTML(){
 return source.replace('id="visuals3">{}<\/script>',()=> 'id="visuals3">'+JSON.stringify(visuals()).replaceAll('<','\\u003c')+'<\/script>')
}
const screen3=()=>frame.contentWindow.SumaVisual
function projectChanges(){
 const data=visuals()
 screen3()?.paint(data);tell('visuals',data)
 peek.contentWindow?.SumaVisual?.paint(data)
}
function take(row=thisRow()){
 const code=row.slide.code
 const notes=Object.fromEntries(items.filter(r=>r.slide.code===code&&draft[r.id]).map(r=>[r.id,draft[r.id]]))
 return {code,notes,map:studio.pages[code]||{}}
}
function updateCount(){
 const count=studio.versions.filter(v=>v.code===pageCode()).length
 $('#vCount3').textContent=count?String(count):''
}
function checkpoint(name,auto=false,row=thisRow()){
 const snap=take(row)
 const latest=studio.versions.find(v=>v.code===snap.code)
 if(!auto&&studio.versions.filter(v=>!v.auto).length>=180)throw Error('已存 180 个命名版本。请先导出讲师台，再移除不需要的版本。')
 if(auto&&latest&&JSON.stringify(latest.notes)===JSON.stringify(snap.notes)&&JSON.stringify(latest.map)===JSON.stringify(snap.map))return
 const versions=[{...snap,name,time:Date.now(),auto},...studio.versions]
 // Retain named versions, plus up to twelve automatic saves per page.
 const counts={}
 const keep=versions.filter(v=>!v.auto||(counts[v.code]=(counts[v.code]||0)+1)<=12)
 while(keep.length>200){
  const i=keep.findLastIndex(v=>v.auto)
  if(i<=0)throw Error('版本数量已达到上限。请先导出讲师台备份。')
  keep.splice(i,1)
 }
 const next=trimAssets({...studio,versions:keep})
 validateStudio(next,items)
 studio=next;updateCount()
}
function toggleTools(on){
 $('#tools3').hidden=!on
 if(!on)setEditing(false)
}
function pageTools(){
 updateCount()
 const code=pageCode()
 const display=Object.keys(currMap()).length
 $('#tip3').textContent=display?'这页有 '+display+' 项画面修改。点击文字或图片继续编辑。':'点击文字或图片直接改。共享内容会同步到本页其他动画步骤。'
 if(screen3())screen3().paint(visuals())
}
function setEditing(on){
 cancelSelection();editorOn=on
 frame.contentDocument?.documentElement.classList.toggle('editable3',on)
 $('#tip3').hidden=!on
 $('#draw3').setAttribute('aria-pressed',String(on))
 $('#draw3').textContent=on?'完成画面':'编辑画面';icon($('#draw3'),on?'done':'pen')
 pageTools()
}
$('#draw3').onclick=()=>{if(readyToLeaveField())setEditing(!editorOn)}
function installEditing(){
 const doc=frame.contentDocument
 const style=doc.createElement('style')
 style.textContent='.editable3 .stage,.editable3 .stage *{pointer-events:auto!important;cursor:text!important}.editable3 .stage:before,.editable3 .stage:after,.editable3 .stage *:before,.editable3 .stage *:after{pointer-events:none!important}.editable3 img{cursor:pointer!important}.editable3 [data-hit3]{outline:2px dashed #409ff9!important;outline-offset:2px}.editable3 [data-current3]{outline:2px solid #ffb63d!important;outline-offset:2px}'
 doc.head.append(style)
 doc.documentElement.classList.toggle('editable3',editorOn)
 let hover=null,rows=null
 const locate=e=>{
  const list=rows||screen3()?.scan()||[]
  const matches=list.filter(r=>r.host===e.target)
  if(matches.length===1)return matches[0]
  // A line with a mark, bold word or <br> keeps separate text nodes and animation.
  const range=doc.createRange()
  return (matches.length?matches:list).find(r=>{
   if(!r.host.isConnected||r.host.closest('[hidden]'))return false
   if(r.image)return false
   range.selectNodeContents(r.node)
   return [...range.getClientRects()].some(b=>e.clientX>=b.left-1&&e.clientX<=b.right+1&&e.clientY>=b.top-3&&e.clientY<=b.bottom+3)
  })
 }
 doc.addEventListener('pointermove',e=>{
  if(!editorOn)return
  rows=screen3()?.scan()
  const r=locate(e)
  if(hover!==r){hover?.host.removeAttribute('data-hit3');hover=r;hover?.host.setAttribute('data-hit3','')}
  rows=null
 })
 doc.addEventListener('pointerleave',()=>{hover?.host.removeAttribute('data-hit3');hover=null})
 doc.addEventListener('click',e=>{
  if(!editorOn)return
  e.stopImmediatePropagation();e.preventDefault()
  const r=locate(e)
  if(active&&r!==active&&active.latest!==(visuals()[pageCode()]?.[active.key]??active.base)){notice('请先应用或取消正在预览的修改。');return}
  if(r&&r!==active)selectNode(r)
 },true)
 doc.addEventListener('keydown',e=>{
  if(!editorOn)return
  if(e.key==='Escape'){setEditing(false);return}
  if(active&&['ArrowLeft','ArrowRight','Enter',' ','PageDown','PageUp'].includes(e.key)){e.stopImmediatePropagation();e.preventDefault()}
 },true)
}
function readyToLeaveField(){
 if(active&&active.latest!==(visuals()[pageCode()]?.[active.key]??active.base)){
  notice('画面有修改，请先点「应用」或「取消」。');return false
 }
 return true
}
function cancelSelection(){
 if(active){active.host.removeAttribute('data-current3');active=null;screen3()?.paint(visuals())}
 $('#inspect3').hidden=true;$('#thumb3').removeAttribute('src')
}
function selectNode(r){
 cancelSelection()
 active=r;r.host.setAttribute('data-current3','')
 $('#field3').textContent=r.image?'替换图片':'编辑投影片文字'
 $('#inspect3').hidden=false;$('#text3').hidden=r.image;$('#image3').hidden=!r.image
 $('#warn3').className='';$('#warn3').textContent=r.image?'支持 JPG、PNG、WebP，保留原来的图片位置。':'先看左边的画面，按应用后才会同步到投影。'
 $('#use3').disabled=false
 $('#reset3').disabled=!currMap()[r.key]
 if(r.image)$('#thumb3').src=r.latest
 else{$('#text3').value=r.latest;$('#text3').focus({preventScroll:true});$('#text3').select()}
 if(matchMedia('(max-width:1000px)').matches)$('#inspect3').scrollIntoView({block:'nearest'})
}
function testField(value){
 if(!active)return
 const data=visuals();(data[pageCode()]??={})[active.key]=value
 screen3().paint(data)
 const el=active.host,b=el.getBoundingClientRect(),win=frame.contentWindow
 const overflow=b.right>win.innerWidth+2||b.left< -2||b.bottom>win.innerHeight+2||b.top< -2||el.clientWidth&&el.scrollWidth>el.clientWidth+2||el.clientHeight&&el.scrollHeight>el.clientHeight+4
 const rule=courseInfo.limits.find(r=>el.closest(r.selector))
 const ad=rule?el.closest(rule.selector):el.closest('[data-limit]')
 const limit=rule?.max||Number(ad?.dataset.limit)||Infinity
 const n=ad?Array.from(ad.textContent).length:0
 $('#warn3').textContent=ad&&n>limit?'已超出 '+(n-limit)+' 个字符，最多 '+limit+' 个。':overflow?'文字可能超出范围，请检查排版。':ad?n+' / '+limit+' 个字符':active.image?'已预览图片，点应用后才会保存。':'点应用后才会同步到投影。'
 $('#warn3').className=overflow||n>limit?'error':''
 $('#use3').disabled=!value.trim()||n>limit
}
$('#text3').oninput=e=>testField(e.target.value)
$('#text3').onkeydown=e=>{
 if(e.isComposing)return
 if(e.key==='Escape'){e.stopPropagation();cancelSelection()}
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('#use3').click()
}
$('#pickImage3').onclick=()=>$('#img3').click()
$('#img3').onchange=async e=>{
 const f=e.target.files[0],ref=active;e.target.value=''
 if(!f||!ref)return
 try{
  if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2200000)throw Error('请选择 2.2 MB 以内的 JPG、PNG 或 WebP。')
  const reader=new FileReader()
  const url=await new Promise((ok,fail)=>{reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(f)})
  const img=new Image();img.src=url;await img.decode()
  if(active!==ref)return
  $('#thumb3').src=url;testField(url)
 }catch(err){$('#warn3').textContent=err.message||'图片打不开，请换一张。';$('#warn3').className='error'}
}
$('#close3').onclick=$('#cancel3').onclick=cancelSelection
$('#reset3').onclick=()=>{
 if(active.image)$('#thumb3').src=active.base
 else $('#text3').value=active.base
 testField(active.base)
}
function trimAssets(state){
 const assets={}
 for(const map of [...Object.values(state.pages),...state.versions.map(v=>v.map)]){
  for(const [k,v] of Object.entries(map))if(k[0]==='i')assets[v.value]=state.assets[v.value]
 }
 return {...state,assets}
}
$('#use3').onclick=()=>{
 if(!active||!active.host.isConnected)return
 const row=active,key=row.key,code=pageCode()
 const value=row.image?$('#thumb3').src:$('#text3').value
 if(value===(visuals()[code]?.[key]??row.base)){cancelSelection();return}
 const prev=studio
 try{
  checkpoint(row.image?'换图前':'修改画面前',true)
  const map={...currMap()},assets={...studio.assets}
  if(value===row.base)delete map[key]
  else{
   const val=row.image?crypto.randomUUID():value
   if(row.image)assets[val]=value
   map[key]={value:val,label:row.image?row.host.alt||'图片':row.base}
  }
  const next=trimAssets({...studio,assets,pages:{...studio.pages,[code]:map}})
  validateStudio(next,items)
  if(!modeServer&&JSON.stringify(next).length>3600000)throw Error('离线存储空间有限，请先保存新版讲师台，使用本机版继续。')
  studio=next;queue();cancelSelection();projectChanges();pageTools();notice('本页画面已更新')
 }catch(e){studio=prev;$('#warn3').textContent=e.message}
}
// Version comparison and non-destructive per-page restore.
const when3=time=>new Date(time).toLocaleString('zh-CN',{hour12:false})
function showVersions(){
 if(!readyToLeaveField())return
 cancelSelection()
 const code=pageCode(),rows=studio.versions.filter(v=>v.code===code)
 $('#versions3 .locator3').textContent=thisRow().slide.prefix+'　'+thisRow().slide.title
 $('#name3').value=''
 $('#historyTip3').textContent='保存本页的画面和所有步骤的讲稿。恢复前会保留当前版本。'
 $('#list3').replaceChildren()
 for(const v of [...rows,{code,name:'课程原版',map:{},notes:{},time:0}]){
  const line=make('div'),text=make('div'),b=make('button','对照')
  line.className='entry3'
  text.append(make('strong',v.name),make('small',v.time?when3(v.time)+(v.auto?' · 自动保存':' · 手动保存'):'随课件提供'))
  b.onclick=()=>compareVersion(v)
  line.append(text,b)
  if(v.time){
   const remove=make('button','移除')
   remove.className='remove3'
   remove.title='从历史中移除「'+v.name+'」'
   remove.onclick=()=>{
    if(!confirm('移除「'+v.name+'」？当前画面和讲稿会保留，移除的版本无法恢复。'))return
    studio=trimAssets({...studio,versions:studio.versions.filter(item=>item!==v)})
    updateCount();queue();showVersions()
   }
   line.append(remove)
  }
  $('#list3').append(line)
 }
 if(!$('#versions3').open)$('#versions3').showModal()
}
$('#history3').onclick=showVersions
$('#saveForm3').onsubmit=e=>{
 e.preventDefault()
 if(!$('#versions3 .locator3').textContent.startsWith(thisRow().slide.prefix)){$('#versions3').close();notice('当前页已经变化，请重新选择。');return}
 try{
  checkpoint($('#name3').value.trim()||'备课版本 '+when3(Date.now()))
  queue();showVersions();$('#historyTip3').textContent='已加入版本列表。'
 }catch(e){$('#historyTip3').textContent=e.message}
}
function compareVersion(v){
 const old=take(),diff=$('#changes3')
 diff.replaceChildren();$('#review3 .locator3').textContent=v.code+'　'+v.name
 const originalImages=new Map(screen3().scan().filter(r=>r.image).map(r=>[r.key,r.base]))
 function add(label,a,b,image=false){
  if(a===b)return
  const pair=make('div'),section=make('section')
  section.append(make('strong',label));pair.className='pair3'
  for(const [title,val] of [['现在',a],['要恢复的版本',b]]){
   const col=make('div');col.append(make('b',title))
   if(image&&val){const img=make('img');img.src=val;img.alt=title+' · '+label;col.append(img)}
   else col.append(document.createTextNode(image?'课程原图':val||'（空白）'))
   pair.append(col)
  }
  section.append(pair);diff.append(section)
 }
 for(const key of new Set([...Object.keys(old.map),...Object.keys(v.map)])){
  const a=old.map[key],b=v.map[key],img=key.startsWith('i'),original=(a||b).label
  if(img){
   const url=entry=>entry?studio.assets[entry.value]:originalImages.get(key)||''
   add('图片 · '+original,url(a),url(b),true)
  }else add('投影片文字',a?.value??original,b?.value??original)
 }
 for(const r of items.filter(r=>r.slide.code===v.code)){
  const a=current(r,old.notes),b=current(r,v.notes)
  for(const [key,name] of [['say','讲稿'],['cue','动作提示'],['brief','修改要求']])add(r.part.title+' · '+name,a[key],b[key])
 }
 $('#return3').disabled=!diff.childNodes.length
 if(!diff.childNodes.length)diff.append(make('p','这一版和当前内容相同。'))
 $('#return3').onclick=()=>{
  if(pageCode()!==v.code){$('#review3').close();$('#versions3').close();notice('页面已变，请重新选择。');return}
  try{checkpoint('恢复「'+v.name.slice(0,60)+'」之前',true)}
  catch(err){$('#review3 .locator3').textContent=err.message;return}
  const notes={...draft}
  for(const id of Object.keys(old.notes))delete notes[id]
  Object.assign(notes,v.notes)
  studio={...studio,pages:{...studio.pages,[v.code]:v.map}}
  draft=notes;undoStack=[];lastEdit=''
  queue();projectChanges();refresh();pageTools()
  $('#review3').close();$('#versions3').close();notice('已恢复本页，其他页面保持不变。')
 }
 $('#review3').showModal()
}
// Audio stays on this Mac. Dictation, instruction and adoption are separate actions.
let recorder3,stream3,clock3,job3,voiceRow,mode3=false,voiceOriginal
const voice=$('#voice3')
function msg3(text,error=false){$('#voiceStatus3').textContent=text;$('#voiceStatus3').className=error?'error':''}
function modeVoice(v){
 mode3=v;$('#dictate3').setAttribute('aria-pressed',String(!v));$('#instruct3').setAttribute('aria-pressed',String(v))
 $('#transcript3').placeholder=v?'例如，把这段缩短到 20 秒，保留原来的例子。':'按开始录音，讲完按停止。转写后可以先纠正专有名词。'
 $('#rewrite3').textContent=v?'按要求改稿':'AI 整理';icon($('#rewrite3'),'spark')
 $('#verbatim3').hidden=v
}
function busyVoice(busy){
 $('#compare3').disabled=busy||$('#suggest3').hidden||!$('#answer3').value.trim()
 $('#answer3').disabled=busy
 for(const el of ['#record3','#audio3','#rewrite3'])$(el).disabled=busy||!modeServer
 for(const el of ['#instruct3','#dictate3','#transcript3','#verbatim3'])$(el).disabled=busy
}
function stopMedia(){
 clearInterval(clock3);stream3?.getTracks().forEach(t=>t.stop());stream3=null
 $('#record3').textContent='开始录音';icon($('#record3'),'mic');$('#record3').classList.remove('recording')
}
function resetAnswer(){
 $('#suggest3').hidden=true;$('#compare3').disabled=true;$('#answer3').value=''
}
$('#dictate3').onclick=()=>{modeVoice(false);resetAnswer()}
$('#instruct3').onclick=()=>{modeVoice(true);resetAnswer()}
let voiceSession=0
$('#voiceBtn3').onclick=()=>{
 if(!readyToLeaveField())return
 voiceSession++;cancelSelection();voiceRow=thisRow();voiceOriginal=current(voiceRow,draft).say
 $('#voice3 .locator3').textContent=voiceRow.slide.prefix+'　'+voiceRow.part.title
 $('#transcript3').value='';resetAnswer();modeVoice(false);stopMedia();busyVoice(false)
 $('#time3').textContent='最长 90 秒'
 msg3(modeServer?'录音和改稿都在这台 Mac 上处理。只有点击录音才会开启麦克风。':'请双击「启动讲师台.command」使用本机语音和 AI。离线版可以直接粘贴口述内容。')
 voice.showModal()
}
voice.addEventListener('close',()=>{
 voiceSession++;job3?.abort();job3=null
 if(recorder3&&recorder3.state!=='inactive'){recorder3.onstop=null;recorder3.stop()}
 recorder3=null;stopMedia()
})
async function localAI(path,body){
 const request=new AbortController()
 job3=request
 const response=await fetch(path,{method:'POST',headers:{'Content-Type':path==='/rewrite'?'application/json':'application/octet-stream','X-Suma-Session':seed.session},body,signal:request.signal})
 if(request!==job3||!voice.open)throw new Error('录音已取消')
 if(response.status===413)throw Error('录音过大。请选 12 MB 以内的文件。')
 if(response.status===403)throw Error('服务已重启，请备份改动并重新打开讲师台。')
 const data=await response.json()
 if(!response.ok)throw Error(data.error||'本机处理失败，可以手动输入。')
 return data.text
}
async function transcribe(file){
 if(!voice.open||!file)return
 busyVoice(true);msg3('Whisper 正在本机转写…')
 try{
  if(file.size>12582912)throw Error('录音过大。请选 12 MB 以内的文件。')
  const transcript=await localAI('/transcribe',file)
  $('#transcript3').value=transcript;resetAnswer();msg3('请检查人名、英文和数字，再让 AI 改稿。')
 }catch(e){if(voice.open)msg3(e.message,true)}
 finally{busyVoice(false)}
}
$('#record3').onclick=async()=>{
 if(recorder3?.state==='recording'){recorder3.stop();return}
 busyVoice(true)
 try{
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('请用 Chrome 打开本机地址，或选择录音文件。')
  const session=voiceSession
  const stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(session!==voiceSession||!voice.open){stream.getTracks().forEach(t=>t.stop());return}
  stream3=stream
  const rec=new MediaRecorder(stream),clips=[]
  recorder3=rec
  rec.ondataavailable=e=>{if(e.data.size)clips.push(e.data)}
  rec.onstop=()=>{if(recorder3!==rec||session!==voiceSession)return;stopMedia();transcribe(new Blob(clips,{type:rec.mimeType}))}
  rec.start(500);const start=Date.now()
  $('#record3').disabled=false;$('#record3').textContent='停止录音';$('#record3').classList.add('recording')
  msg3('正在录音，点停止后转成文字。')
  clock3=setInterval(()=>{
   const n=Math.floor((Date.now()-start)/1000)
   $('#time3').textContent=n+' / 90 秒'
   if(n>=89&&rec.state==='recording')rec.stop()
  },300)
 }catch(e){stopMedia();busyVoice(false);msg3('麦克风没有开启。请在 Chrome 允许麦克风，或选一段录音。',true)}
}
$('#audio3').onclick=()=>$('#file3').click()
$('#file3').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)transcribe(file)}
$('#transcript3').oninput=resetAnswer
function propose(text){
 $('#answer3').value=text;$('#suggest3').hidden=false;$('#compare3').disabled=!text.trim()
 $('#answer3').scrollIntoView({block:'nearest'})
}
$('#verbatim3').onclick=()=>{const text=$('#transcript3').value;if(!text.trim())return msg3('请先录音或输入口述内容。',true);propose(text)}
$('#rewrite3').onclick=async()=>{
 const transcript=$('#transcript3').value.trim()
 if(!transcript)return msg3('请先录音或输入口述内容。',true)
 busyVoice(true);resetAnswer();msg3('本机 AI 正在整理…')
 try{
  const text=await localAI('/rewrite',JSON.stringify({transcript,instruction:mode3,original:mode3?voiceOriginal:''}))
  propose(text);msg3('请核对语气、数字和专有名词。建议稿还没有写入。')
 }catch(e){if(voice.open)msg3(e.message,true)}
 finally{busyVoice(false)}
}
$('#answer3').oninput=e=>$('#compare3').disabled=!e.target.value.trim()
$('#compare3').onclick=()=>{
 const say=$('#answer3').value.trim()
 if(!say||say===current(voiceRow,draft).say)return msg3('与现有讲稿一致。')
 voice.close();compareRows([{row:voiceRow,say,cue:current(voiceRow,draft).cue}])
}
// Require a decision on a live preview before local navigation or export.
document.addEventListener('click',event=>{
 if(!active||!event.target.closest('#teach,#next,#prev,#ahead,#restart,#track,#line,.step:not(#now),#directory,#files,#pick'))return
 if(!readyToLeaveField()){event.preventDefault();event.stopImmediatePropagation()}
},true)
$('#draw3').title='开启后，点投影片里的文字或图片'
if(location.search.includes('prep'))setMode(true)
