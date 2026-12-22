import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {compile} from '../src/build.mjs'
import {parseSlide} from '../src/scene.mjs'
import {pickPage} from '../src/pick.mjs'

await mkdir('.work',{recursive:true})
const tmp=await mkdtemp(resolve('.work','scene-'))
async function course(files){
 const dir=await mkdtemp(join(tmp,'c-'))
 await mkdir(join(dir,'slides'))
 const slides=Object.keys(files).filter(f=>f.endsWith('.md')).map(f=>'slides/'+f)
 await writeFile(join(dir,'course.json'),JSON.stringify({format:1,id:'scene-test',title:'Scenes',slides}))
 for(const [f,body] of Object.entries(files))await writeFile(join(dir,'slides',f),body)
 return dir
}
const notes='# Budget\ntag: RM100 <一天>\n\n## 开场\n\n> PRIVATE CUE\nSAY ONE\n\n第二段。\n\n## 第二步\n\nSAY TWO\n'
const paired=notes.replace('tag:','scene: m03-11a.html m03-11b.html\ntag:')
test('a Markdown file carries the click names, cue and speech',()=>{
 const s=parseSlide(notes,'slides/m03-11.md')
 assert.deepEqual([s.title,s.module,s.number,s.tag,s.scenes],['Budget',3,11,'RM100 <一天>',['m03-11.html']])
 assert.deepEqual(s.steps,[{name:'开场',cue:'PRIVATE CUE',say:'SAY ONE\n\n第二段。'},{name:'第二步',cue:'',say:'SAY TWO'}])
 assert.throws(()=>parseSlide(notes,'slides/a.md'),/m04-15\.md/)
 assert.throws(()=>parseSlide('# A\n','m01-01.md'),/步骤/)
 assert.throws(()=>parseSlide('# A\nscene: a.html b.html c.html\n\n## x\n','m01-01.md'),/两个版本/)
})
test('a page mounts once, keeps its styles to itself and hides speaker notes',async()=>{
 const html='<style>.bar{color:red}</style>\n<div class="bar" data-until="0">一</div><div data-from="1">二</div>\n<script>onStep(n=>root.title=n)</script>'
 const out=await compile(await course({'m03-11.md':notes,'m03-11.html':html}))
 assert.equal(out.items[1].id,'M03-S11-T02')
 assert.match(out.projection,/@scope \(\.stage\[data-key="m03-11"\]\)/)
 assert.equal(out.projection.match(/class="bar"/g).length,1)
 assert.match(out.projection,/data-same="m03-11"/)
 assert.match(out.projection,/"m03-11":\(root,onStep\)=>\{onStep\(n=>root\.title=n\)/)
 assert.match(out.projection,/RM100 &lt;一天&gt;/)
 assert.doesNotMatch(out.projection,/PRIVATE CUE|SAY ONE|SAY TWO/)
 assert.match(out.notes,/SAY TWO/)
})
test('pages stay offline, inside the course and clear of shared class names',async()=>{
 const build=async html=>compile(await course({'m03-11.md':notes,'m03-11.html':html}))
 await assert.rejects(build('<img src="https://example.com/a.png">'),/离线/)
 await assert.rejects(build('<img src="{{../../x.png}}">'))
 await assert.rejects(build('<template>x</template>'),/template/)
 await assert.rejects(build('<style>.pop{color:red}</style>'),/「pop」.*重名/)
 await build('<style>.popup,.box.in{color:red}</style>')
})
test('two designs share one script, and the first is used until one is chosen',async()=>{
 const files={'m03-10.md':notes,'m03-10.html':'<p>plain</p>','m03-11.md':paired,'m03-11a.html':'<p>AAA</p>','m03-11b.html':'<p>BBB</p>'}
 const dir=await course(files),out=await compile(dir)
 assert.match(out.projection,/AAA/)
 assert.doesNotMatch(out.projection,/BBB/)
 assert.deepEqual(out.pages.map(p=>p.versions),[1,2])
 const second=await compile(dir,'course.json',1)
 assert.equal(second.slideCount,1)
 assert.match(second.projection,/BBB/)
 const before=(await pickPage(dir)).pages
 assert.deepEqual(before.map(p=>[p.key,p.start,p.two]),[['m03-10',0,null],['m03-11',2,0]])
 // Choosing B unchanged keeps its fingerprint, so an approved page is not asked about again.
 await writeFile(join(dir,'slides/m03-11.md'),paired.replace('m03-11a.html ',''))
 const after=(await pickPage(dir)).pages
 assert.deepEqual(after.map(p=>p.revs),[before[0].revs,[before[1].revs[1]]])
 await writeFile(join(dir,'slides/m03-10.html'),'<p>changed</p>')
 assert.notDeepEqual((await pickPage(dir)).pages[0].revs,before[0].revs)
})
