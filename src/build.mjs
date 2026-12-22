import {readFile,realpath} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {dirname,join,extname,resolve,relative,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
import {indexCourse,markdown} from './notebook.mjs'
import {parseSlide,buildScene} from './scene.mjs'
const here=dirname(fileURLToPath(import.meta.url))
const load=(file,encoding='utf8')=>readFile(join(here,file),encoding)
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const safe=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,10)
const pad=n=>String(n).padStart(2,'0')
const need=(test,msg)=>{if(!test)throw Error(msg)}
function label(v,name){
 need(typeof v==='string'&&v.trim()&&!/[\r\n]/.test(v),name+' 需要一行文字')
 return v.trim()
}
function stepText(v,name){
 need(typeof v==='string'&&v.length<=30000&&!v.includes('<!-- SUMA ')&&!v.includes('<!-- /SUMA -->'),name+' 需要文字，且保留讲稿标记')
 return v.replace(/\r\n?/g,'\n')
}
export const validId=v=>typeof v==='string'&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)&&v.length<=80
async function inside(root,path){
 need(typeof path==='string'&&path.length>0&&!isAbsolute(path),'请使用课程目录中的相对路径')
 const target=await realpath(resolve(root,path))
 const rel=relative(root,target)
 need(rel&&!rel.startsWith('..')&&!isAbsolute(rel),'文件必须位于课程目录内')
 return target
}
export const courseFile=async(root,path)=>readFile(await inside(root,path),'utf8')
async function image(root,path){
 const ext=extname(path).toLowerCase(),mime={'.jpg':'jpeg','.jpeg':'jpeg','.png':'png','.webp':'webp'}[ext]
 need(mime,'图片须使用 JPG、PNG 或 WebP')
 const bytes=await readFile(await inside(root,path))
 const type=bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':bytes[0]===255&&bytes[1]===216?'jpeg':bytes[0]===137&&bytes.toString('ascii',1,4)==='PNG'?'png':''
 need(type===mime&&bytes.length<=8000000,'请检查图片的格式和大小，最多 8 MB')
 return 'data:image/'+mime+';base64,'+bytes.toString('base64')
}
async function media(root,path){
 const bytes=await readFile(await inside(root,path))
 need(bytes.length<=40000000,path+' 超过 40 MB，请先压缩')
 return bytes.toString('base64')
}
async function readSlide(root,entry){
 if(typeof entry!=='string')return entry
 const source=await courseFile(root,entry)
 return entry.endsWith('.md')?{...parseSlide(source,entry),folder:dirname(entry)}:JSON.parse(source)
}
// The first step carries the page. Later steps only mark a click on the same page.
async function scenePage(root,course,slide,index,logo,version){
 const source=await courseFile(root,join(slide.folder,slide.scenes[version]))
 const scene=await buildScene(source,slide.key,{loadImage:path=>image(root,path),loadMedia:path=>media(root,path)})
 const header='<header data-static><img src="'+logo+'" alt="'+escape(course.brand)+'"><span>Module '+pad(slide.module)+'　·　'+escape(slide.title)+'</span>'+(slide.tag?'<span class="tag">'+escape(slide.tag)+'</span>':'')+'</header>'
 return {...scene,frames:slide.steps.map((_,k)=>'<template data-step="'+slide.key+(k?'-'+(k+1):'')+'" data-page="'+(index+1)+'" data-part="'+k+'"'+
  (k?' data-same="'+slide.key+'"></template>':'><div class="stage scene" data-motion="none" data-key="'+slide.key+'">'+header+scene.html+'</div></template>'))}
}
// Scripts and media are stored once per course, outside the slide templates.
function sceneAssets(result){
 const scripts=result.map(r=>r.script).filter(Boolean).join(',\n').replaceAll('</script','<\\/script')
 const files=Object.entries(Object.assign({},...result.map(r=>r.media)))
 return files.map(([path,f])=>'<script type="application/octet-stream" data-file="'+escape(path)+'" data-type="'+f.type+'">'+f.data+'</script>').join('')+
 (scripts?'<script>window.SumaScenes={'+scripts+'}</script>':'')
}
function thumb(s,theme){
 const title=Array.from(s.title)
 const line=(from,count)=>escape(title.slice(from,from+count).join('')+(from&&title.length>from+count?'…':''))
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="'+theme.navy+'"/><path d="M25 57h51" stroke="'+theme.gold+'" stroke-width="4"/><g fill="white" font-family="sans-serif" font-weight="600" font-size="22"><text x="23" y="96">'+line(0,11)+'</text><text x="23" y="128">'+line(11,10)+'</text></g></svg>'
 return 'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
}
const motif='<svg viewBox="0 0 600 600" class="lines" aria-hidden="true" fill="none">'+Array.from({length:25},(_,i)=>'<ellipse cx="300" cy="300" rx="'+(80+i*8)+'" ry="258" transform="rotate('+i*5+' 300 300)" stroke="'+(i===6?'var(--gold)':'#88cbff')+'" stroke-width="'+(i===6?2:1)+'" opacity="'+(i===6?.98:.28)+'"/>').join('')+'</svg>'
async function stage(root,course,slide,step,k,index,logo){
 const v={...slide,...step}
 const kind=v.layout||(v.image?'image':v.items?'compare':'focus')
 const motion=v.motion||(v.items?'wipe':'rise')
 need(['cover','focus','image','compare','sequence'].includes(kind),'不支持的 layout '+kind)
 need(['rise','wipe','fade','none'].includes(motion),'不支持的 motion '+motion)
 const text=(field,fallback='')=>escape(v[field]??fallback)
 const attr=(slot)=>' data-field="'+slot+'"'
 const foot=kind==='cover'?'':escape(course.title)
 let extra='',picture=''
 if(kind==='compare'||kind==='sequence'){
   need(Array.isArray(v.items)&&v.items.length>=1&&v.items.length<=5,slide.title+' 的 items 需要 1 至 5 项')
   const count=v.show??v.items.length
   need(Number.isInteger(count)&&count>0&&count<=v.items.length,'show 超出范围')
   need(v.active===undefined||Number.isInteger(v.active)&&v.active>=1&&v.active<=count,'active 超出范围')
   extra='<div class="choices">'+v.items.map((item,i)=>{
     label(item.title,'item.title')
     if(i>=count)return '<section style="visibility:hidden" aria-hidden="true"></section>'
     return '<section class="'+(i+1===(v.active??count)?'active':'')+'"><strong'+attr(20+2*i)+'>'+escape(item.title)+'</strong>'+(item.text?'<p'+attr(21+2*i)+'>'+escape(item.text)+'</p>':'')+'</section>'
   }).join('')+'</div>'
 }else if(kind==='image'){
   need(v.image,slide.title+' 缺少 image')
   picture='<figure class="'+(v.crop?'crop':'')+'"><img'+attr(6)+' src="'+await image(root,v.image)+'" alt="'+text('alt',slide.title)+'"></figure>'
 }
 for(const field of ['heading','label','accent','text','alt'])if(v[field]!==undefined)need(typeof v[field]==='string',field+' 须为文字')
 const heading=text('heading',slide.title)
 const body='<div class="content">'+(v.label?'<div class="kicker"'+attr(1)+'>'+text('label')+'</div>':'')+
 '<h1><span'+attr(2)+'>'+heading+'</span>'+(v.accent?'<em'+attr(3)+'>'+text('accent')+'</em>':'')+'</h1>'+
 (v.text?'<p'+attr(4)+(v.copy?' data-copy':'')+'>'+text('text')+'</p>':'')+extra+'</div>'
 const tag=slide.key+(k?'-'+(k+1):'')
 return '<template data-step="'+tag+'" data-page="'+(index+1)+'" data-part="'+k+'"><div class="stage '+kind+'" data-motion="'+motion+'" data-key="'+slide.key+'">'+
 '<header data-static><img src="'+logo+'" alt="'+escape(course.brand)+'"><span>'+escape(slide.prefix)+'</span><small>'+pad(index+1)+' / '+pad(course.slides.length)+'</small></header>'+
 (kind==='cover'?motif:'')+body+picture+(foot?'<footer data-static>'+foot+'</footer>':'')+'</div></template>'
}
async function native(root,course,logo,font,version){
 need(Array.isArray(course.slides)&&course.slides.length,'课程至少需要一页')
 const theme={navy:'#08244a',blue:'#07569c',gold:'#ffb63d',...course.theme}
 const colors=['navy','blue','gold'].map(k=>{need(/^#[a-f0-9]{6}$/i.test(theme[k]),'theme.'+k+' 需要 #RRGGBB');return '--'+k+':'+theme[k]}).join(';')
 const [css,scene,controls,fs,show,custom,all]=await Promise.all([
  load('show.css'),load('scene.css'),load('fullscreen.css'),load('fullscreen.js'),load('show.js'),
  course.css?courseFile(root,course.css):'',
  Promise.all(course.slides.map(s=>readSlide(root,s)))
 ])
 need(!/<\/style|@import|url\s*\(/i.test(custom),'自订 CSS 只用于本地样式和动画，请使用 image 加入图片')
 // Version 1 holds only the pages that offer a second design.
 const raw=version?all.filter(s=>s.scenes?.[version]):all
 const result=await Promise.all(raw.map(async(s,i)=>{
   const m=s.module??1,n=s.number??(i+1)
   for(const x of [m,n])need(Number.isSafeInteger(x)&&x>0&&x<=9999,'module、number 应为 1 至 9999')
   const title=label(s.title,'slide.title')
   need(Array.isArray(s.steps)&&s.steps.length>0,title+' 需要 steps')
   const key='m'+pad(m)+'-'+pad(n)
   const prefix='Module '+pad(m)+' · Slide '+pad(n)
   const parts=s.steps.map((step,k)=>({title:label(step.name??(k?'第 '+k+' 下':'开场'),'step.name'),cue:stepText(step.cue??'','cue'),say:stepText(step.say??'','say')}))
   const full={...s,title,key,prefix,module:m}
   const built=s.scenes?await scenePage(root,course,full,i,logo,version):{frames:await Promise.all(s.steps.map((step,k)=>stage(root,course,full,step,k,i,logo)))}
   const frames=built.frames.join('')
   return {slide:{title,key,prefix,parts},page:{key,versions:s.scenes?.length??1,rev:digest([title,s.tag,parts,built.html??s,built.script,built.media])},frames,script:built.script,media:built.media,thumbnail:s.thumbnail?await image(root,s.thumbnail):thumb({title},theme)}
 }))
 const html='<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>'+escape(course.title)+' · 学员投影</title><style>@font-face{font-family:Hanken;src:url(data:font/woff2;base64,'+font+') format("woff2");font-weight:100 900}:root{'+colors+'}\n'+css+'\n'+scene+'\n'+controls+'\n'+custom+'</style></head><body><main tabindex="0" aria-label="'+escape(course.title)+'"></main>'+result.map(r=>r.frames).join('')+sceneAssets(result)+'<script>'+fs+'\n'+show+'</script></body></html>'
 return {slides:result.map(r=>r.slide),images:result.map(r=>r.thumbnail),pages:result.map(r=>r.page),html}
}
// A trusted prior release with a custom animated player may keep its existing visuals.
async function standalone(root,config){
 const [doc,html]=await Promise.all([courseFile(root,config.lecturer),courseFile(root,config.student)])
 const block=id=>JSON.parse(doc.split('id="'+id+'">')[1].split('</script>')[0])
 const slides=block('course'), images=block('images').map(v=>'data:image/jpeg;base64,'+v)
 need(slides.length&&slides.length===images.length&&html.includes('</body>')&&!html.includes('id="initial">')&&!html.includes('id="course">')&&!html.includes('id="visuals3">'),'请提供未嵌入讲稿的原始学员版和配套讲师版')
 return {slides,images,html,pages:slides.map((s,i)=>({key:s.key,versions:1,rev:digest([s.parts,images[i]])}))}
}
export async function compile(directory,manifest='course.json',version=0){
 const root=await realpath(directory)
 const course=JSON.parse(await courseFile(root,manifest))
 need(course.format===1&&validId(course.id),'请检查课程 format 和唯一 id')
 if(manifest==='course.review.json'){
   course.id='review-'+course.id
   course.importDrafts=[]
 }
 course.title=label(course.title,'title')
 course.brand=label(course.brand??'SUMA College','brand')
 const [logo,font,template,css,theme,app,editor,player,notebook,state]=await Promise.all([
   course.logo?image(root,course.logo):load('suma-college.webp','base64').then(v=>'data:image/webp;base64,'+v),
   load('hanken.woff2','base64'),...['lecturer.html','lecturer.css','studio.css','lecturer.js','editor.js','player.js','notebook.mjs','state.mjs'].map(f=>load(f))
 ])
 const {slides,images,html,pages}=course.standalone?await standalone(root,course.standalone):await native(root,course,logo,font,version)
 for(const slide of slides){slide.courseTitle=course.title;slide.courseId=course.id}
 const items=indexCourse(slides)
 const codes=slides.map(s=>s.code)
 need(new Set(codes).size===codes.length&&new Set(slides.map(s=>s.key)).size===slides.length,'页码重复。请保持 module 和 number 组合唯一')
 const limits=course.limits||[]
 for(const r of limits)need(/^\.[a-zA-Z][\w-]*$/.test(r.selector)&&Number.isInteger(r.max)&&r.max>0,'limits 需要 .class 和正整数 max')
 const meta={id:course.id,title:course.title,limits,copySelector:course.standalone?.copySelector}
 const projection=html.replace('</body>',()=>'<script type="application/json" id="visuals3">{}</script><script>'+player.replace('__CODES__',safe(codes))+'</script></body>')
 const lib=notebook.replace(/^export /gm,'')+'\n'+state.replace(/^import .*\n/,'').replace(/^export /gm,'')
 const args={CSS:css+'\n'+theme,LOGO:logo,BRAND:escape(course.brand),TITLE:escape(course.title),META:safe(meta),FONT:font,SLIDES:safe(slides),IMAGES:safe(images),LIB:lib,APP:app,EDITOR:editor,PORTAL:escape(projection)}
 const instructor=template.replace(/@@([A-Z]+)@@/g,(_,key)=>{need(Object.hasOwn(args,key),'缺少模板变量 '+key);return args[key]})
 return {course,slideCount:slides.length,items,pages,root,projection,instructor,notes:markdown(items,{})}
}
