// One offline page to watch a whole course, choose between two designs and answer once.
import {readFile} from 'node:fs/promises'
import {compile,safe} from './build.mjs'
export async function pickPage(directory,manifest){
 const main=await compile(directory,manifest)
 const pairs=main.pages.some(p=>p.versions>1)?await compile(directory,manifest,1):null
 const start=(bundle,key)=>bundle.items.findIndex(r=>r.slide.key===key)
 const pages=main.pages.map(({key,rev})=>{
  const rows=main.items.filter(r=>r.slide.key===key),other=pairs?.pages.find(p=>p.key===key)
  return {key,title:rows[0].slide.title,start:start(main,key),revs:other?[rev,other.rev]:[rev],two:other?start(pairs,key):null,
   steps:rows.map(({part:{title,cue,say}})=>({title,cue,say}))}
 })
 const args={TITLE:main.course.title.replaceAll('&','&amp;').replaceAll('<','&lt;'),PAGES:safe({id:main.course.id,title:main.course.title,pages}),A:safe(main.projection),B:safe(pairs?.projection??'')}
 const template=await readFile(new URL('./pick.html',import.meta.url),'utf8')
 return {...main,pages,html:template.replace(/@@([A-Z]+)@@/g,(_,key)=>args[key])}
}
