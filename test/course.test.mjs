import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,readFile,writeFile,symlink} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {once} from 'node:events'
import {compile} from '../src/build.mjs'
import {parseMarkdown} from '../src/notebook.mjs'
import {serve} from '../src/server.mjs'
const cli=resolve('bin/slides.mjs')
const call=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'})
await mkdir('.work',{recursive:true})
const tmp=await mkdtemp(resolve('.work','unit-'))
const file=(dir,item)=>readFile(join(dir,item),'utf8')
const write=(dir,item,o)=>writeFile(join(dir,item),JSON.stringify(o))
const spec={format:1,id:'lesson-a',title:'Lesson & <intro>',slides:[{title:'A',number:110,steps:[{name:'Hello',heading:'<script> & $1',say:'PRIVATE SPEAKER',cue:'PRIVATE CUE'},{name:'Next',heading:'Second'}]}]}
async function init(data=spec){
 const dir=await mkdtemp(join(tmp,'course-'))
 await write(dir,'course.json',data)
 return dir
}
test('new course has no dependency on another course, refuses existing folders',async()=>{
 const dir=join(tmp,'new-course')
 assert.equal(call('new',dir,'--title','A new lesson').status,0)
 const before=await file(dir,'course.json')
 assert.notEqual(call('new',dir,'--title','Overwritten').status,0)
 assert.equal(await file(dir,'course.json'),before)
 assert.equal(call('build',dir).status,0)
 const [p,t,s]=await Promise.all(['dist/index.html','dist/lecturer/index.html','dist/讲师稿.md'].map(f=>file(dir,f)))
 for(const body of [p,t,s])assert.doesNotMatch(body,/OpenAI Ads|ChatGPT Ads|suma-ads:|M05-S17/)
 assert.match(t,/AI 语音改稿/)
 assert.doesNotMatch(p,/AI 语音改稿|id="course"|id="initial"/)
})
test('multi-step notes, three-digit page ID, escaped text and isolation',async()=>{
 const dir=await init(),out=await compile(dir)
 assert.equal(out.items[1].id,'M01-S110-T02')
 assert.doesNotMatch(out.projection,/PRIVATE SPEAKER|PRIVATE CUE|<script> &/)
 assert.match(out.projection,/&lt;script&gt; &amp; \$1/)
 assert.equal(parseMarkdown(out.notes,out.items).length,2)
 const second=await compile(await init({...spec,id:'lesson-b'}))
 assert.throws(()=>parseMarkdown(out.notes,second.items),/另一门课程/)
})
test('independent review, separate slide files and custom CSS',async()=>{
 const dir=await init()
 await Promise.all([write(dir,'slide.json',{title:'Review',steps:[{name:'试讲',heading:'试讲专用画面-Q7'}]}),writeFile(join(dir,'motion.css'),'.stage h1{color:gold}')])
 await write(dir,'course.review.json',{...spec,css:'motion.css',slides:['slide.json']})
 assert.equal(call('build',dir,'--review').status,0)
 const review=await file(dir,'review-dist/lecturer/index.html')
 assert.match(review,/review-lesson-a/)
 assert.match(review,/试讲专用画面-Q7/)
 assert.match(review,/color:gold/)
 assert.doesNotMatch((await compile(dir)).instructor,/试讲专用画面-Q7/)
})
test('check rejects invalid numbering and out-of-folder source files',async()=>{
 const dup=await init({...spec,slides:[spec.slides[0],spec.slides[0]]})
 await assert.rejects(compile(dup),/页码重复/)
 const bad=await init({...spec,id:'../escape'})
 await assert.rejects(compile(bad),/唯一 id/)
 const dir=await init({...spec,slides:['outside.json']})
 await symlink(join(dup,'course.json'),join(dir,'outside.json'))
 await assert.rejects(compile(dir),/课程目录/)
})
test('local API refuses foreign origin, stale revisions, and writes a private draft',async()=>{
 const dir=await init()
 const server=await serve(await compile(dir))
 try{
 if(!server.listening)await once(server,'listening')
 const origin='http://127.0.0.1:'+server.address().port
 const html=await (await fetch(origin+'/')).text()
 const {session}=JSON.parse(html.match(/id="initial">([^<]*)</)[1])
 const post=opts=>fetch(origin+'/notes',{method:'POST',headers:{'Content-Type':'application/json','X-Suma-Session':session,origin,...opts},body:JSON.stringify({rev:1,draft:{'M01-S110-T01':{say:'edited'}},studio:{versions:[],assets:{},pages:{}}})})
 assert.equal((await post({origin:'https://example.invalid'})).status,403)
 assert.equal((await post({'X-Suma-Session':'no'})).status,403)
 assert.equal((await post()).status,200)
 assert.equal((await post()).status,409)
 assert.equal(JSON.parse(await file(dir,'课程工作稿/lesson-a/current.json')).rev,1)
 assert.equal(call('build',dir,'--draft').status,0)
 assert.match(await file(dir,'draft-dist/讲师稿.md'),/edited/)
 assert.doesNotMatch(await file(dir,'draft-dist/index.html'),/edited|PRIVATE SPEAKER/)
 }finally{server.close()}
})
