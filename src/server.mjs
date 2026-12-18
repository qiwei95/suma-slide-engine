// Optional loopback-only notebook. The classroom HTML also works by itself.
import http from 'node:http'
import {lstatSync,readFileSync,writeFileSync,existsSync,mkdirSync,renameSync,statSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {processLocal} from './services.mjs'
import {validateStudio} from './state.mjs'
import {validateDraft,markdown,requestFor} from './notebook.mjs'
import {courseFile} from './build.mjs'
export async function serve(bundle,opts={}){
const {course,root:base,instructor:template,items}=bundle
const read=f=>readFileSync(f,'utf8')
const key=()=>randomBytes(18).toString('hex')
const session=key()
const root=join(base,'课程工作稿',course.id)
const inDir=name=>join(root,name)
const currentFile=inDir('current.json')
function checkPaths(){
 for(const dir of [join(base,'课程工作稿'),root,inDir('history'),currentFile]){
   try{if(lstatSync(dir).isSymbolicLink())throw Error('工作稿路径不能使用链接')}catch(err){if(err.code!=='ENOENT')throw err}
 }
}
checkPaths()
const esc=o=>JSON.stringify(o).replaceAll('<','\\u003c')
const terms=[course.brand,course.title,...(course.terms||[])].join('，').slice(0,500)
const sourceId=createHash('sha256').update(template).digest('hex')
let empty={rev:0,draft:{}}
// Read the first available explicitly configured prior draft only on first use.
if(!existsSync(currentFile)){
 for(const legacy of course.importDrafts||[]){
  try{
   const old=JSON.parse(await courseFile(base,legacy))
   empty=validate({rev:0,draft:old.draft,...(old.studio?{studio:old.studio}:{})})
   break
  }catch(e){if(e.code!=='ENOENT')throw e}
 }
}
function validate(o){
 if(o.courseId&&o.courseId!==course.id)throw Error('工作稿属于另一门课')
 if(!Number.isSafeInteger(o.rev)||o.rev<0)throw Error('无效的讲稿版本。')
 validateDraft(o.draft,items)
 if(o.studio)validateStudio(o.studio,items)
 return o
}
function load(){
 checkPaths()
 return existsSync(currentFile)?validate(JSON.parse(read(currentFile))):empty
}
function atomic(file,content){
 const temp=file+'.'+key()+'.tmp'
 writeFileSync(temp,content,{encoding:'utf8',flag:'wx',mode:0o600})
 renameSync(temp,file)
}
function views(draft){
 return {'讲师工作稿.md':markdown(items,draft),'AI-修改清单.md':items.filter(row=>draft[row.id]?.brief?.trim()).map(row=>requestFor(row,draft)).join('\n---\n\n')||'# 暂时没有修改要求\n'}
}
// A new save never rewrites the approved slide files. Back up hand-edited mirrors.
function save(data,old){
 mkdirSync(inDir('history'),{recursive:true,mode:0o700})
 const prefix=new Date().toISOString().replace(/[:.]/g,'-')+'-'+key().slice(0,6)
 const previous=views(old.draft),next=views(data.draft)
 for(const [name,content] of Object.entries(next)){
  const dest=inDir(name),body=existsSync(dest)?read(dest):null
  if(body===content)continue
  if(body!==null&&body!==previous[name])atomic(inDir('history/'+prefix+'-'+name),body)
  atomic(dest,content)
 }
 if(old.rev>0){
  const history=inDir('history'),last=readdirSync(history).filter(s=>s.endsWith('.json')).sort().at(-1)
  if(!last||Date.now()-statSync(join(history,last)).mtimeMs>600000)atomic(join(history,prefix+'.json'),JSON.stringify(old))
 }
 atomic(currentFile,JSON.stringify(data))
}
load()
let origin
const server=http.createServer(async(req,res)=>{
 function end(n,s,type='text/plain'){
  res.writeHead(n,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'})
  res.end(s)
 }
 if('http://'+req.headers.host!==origin||req.headers.origin&&req.headers.origin!==origin)return end(403,'仅限本机')
 try{
  if(req.method==='GET'&&['/','/?prep'].includes(req.url)){
   const data=load()
   return end(200,template.replace('id="initial">{}</script>',()=> 'id="initial">'+esc({...data,session})+'</script>'),'text/html')
  }
  if(req.method!=='POST'||!['/notes','/transcribe','/rewrite'].includes(req.url))return end(404,'')
  if(req.headers.origin!==origin||req.headers['x-suma-session']!==session||req.headers['content-type']!==(req.url==='/transcribe'?'application/octet-stream':'application/json'))return end(403,'')
  const chunks=[];let bytes=0
  for await(const chunk of req){bytes+=chunk.length;if(bytes>(req.url==='/transcribe'?12582912:req.url==='/rewrite'?30000:32000000))return end(413,'');chunks.push(chunk)}
  if(req.url!=='/notes')return await processLocal(req.url,Buffer.concat(chunks),end,terms)
  let data
  try{
   const {rev,draft,studio}=JSON.parse(Buffer.concat(chunks).toString('utf8'))
   data=validate({rev,draft,studio,courseId:course.id,sourceId})
  }catch{return end(400,'无效讲稿')}
  const old=load()
  if(old.rev+1!==data.rev)return end(409,'已有较新的讲稿')
  save(data,old)
  end(200,JSON.stringify({rev:data.rev}),'application/json')
 }catch(err){console.error('工作稿读写失败',err.code||err.name);end(500,'未能保存，请导出备份')}
})
server.listen(0,'127.0.0.1',async()=>{
 origin='http://127.0.0.1:'+server.address().port
 console.log(origin+'/')
 if(opts.open){
  console.log('讲师台已启动。请保留这个终端窗口，结束备课后按 Control + C 关闭。')
  if(process.platform==='darwin'){
   const {execFile}=await import('node:child_process')
   execFile('/usr/bin/open',['-a','Google Chrome',origin+'/?prep'],err=>{if(err)console.log('请用浏览器打开上方链接。')})
  }
 }
})
return server
}
