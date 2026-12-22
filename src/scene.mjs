// A free page is two files: notes in Markdown, one click per "## step", and a hand-made
// HTML scene. A scene mounts once, then only its step changes, so motion can continue.
import {basename} from 'node:path'
const MEDIA={'.mp4':'video/mp4','.webm':'video/webm','.m4a':'audio/mp4','.mp3':'audio/mpeg'}
// Class names that scene.css already styles.
const SHARED=/(?:^|[},;\s])\.(at|ah|in|pop|draw|h|c|mono)\s*[{,]/
function parseStep(part){
 const [name,...lines]=part.split('\n'),isCue=l=>/^>( |$)/.test(l)
 return {name:name.trim(),cue:lines.filter(isCue).map(l=>l.slice(2)).join('\n'),
  say:lines.filter(l=>!isCue(l)).join('\n').trim().replace(/\n{3,}/g,'\n\n')}
}
export function parseSlide(source,file){
 const id=basename(file).match(/^m(\d+)-(\d+)\.md$/)
 if(!id)throw Error(file+' 的文件名要像 m04-15.md')
 const [head,...parts]=source.replace(/\r\n?/g,'\n').split(/^## /m)
 const field=name=>head.match(new RegExp('^'+name+': (.+)$','m'))?.[1].trim()
 const title=head.match(/^# (.+)$/m)?.[1].trim()
 if(!title||!parts.length)throw Error(file+' 需要「# 标题」和至少一个「## 步骤」')
 const scenes=field('scene')?.split(/\s+/)??[basename(file,'.md')+'.html']
 if(scenes.length>2)throw Error(file+' 的 scene 最多写两个版本')
 return {title,tag:field('tag'),scenes,module:+id[1],number:+id[2],steps:parts.map(parseStep)}
}
const take=(source,tag)=>{
 const found=[]
 const rest=source.replace(new RegExp('<'+tag+'>([\\s\\S]*?)<\\/'+tag+'>','g'),(_,body)=>{found.push(body);return ''})
 return {rest,body:found.join('\n').trim()}
}
export async function buildScene(source,key,{loadImage,loadMedia}){
 if(/<\/?template\b/i.test(source))throw Error(key+' 画面里不能使用 template')
 if(/(?:src|href)\s*=\s*["']?\s*(?:https?:)?\/\/|url\(\s*["']?\s*(?:https?:)?\/\/|@import/i.test(source))throw Error(key+' 要能离线播放，请把素材放进课程目录')
 const css=take(source,'style'),js=take(css.rest,'script')
 const clash=css.body.match(SHARED)
 if(clash)throw Error(key+' 的 class「'+clash[1]+'」和共用样式重名，请换一个名字')
 const media={}
 let html=js.rest.trim()
 for(const [,path] of [...html.matchAll(/src="\{\{([^}]+)\}\}"/g)]){
  const type=MEDIA[path.slice(path.lastIndexOf('.')).toLowerCase()]
  if(type)media[path]={type,data:await loadMedia(path)}
  const value=type?'data-media="'+path+'"':'src="'+await loadImage(path)+'"'
  html=html.replace('src="{{'+path+'}}"',()=>value)
 }
 if(html.includes('{{'))throw Error(key+' 的素材请写成 src="{{assets/文件名}}"')
 const style=css.body?'<style>@scope (.stage[data-key="'+key+'"]) {\n'+css.body+'\n}</style>':''
 return {html:style+html,script:js.body?JSON.stringify(key)+':(root,onStep)=>{'+js.body+'\n}':'',media}
}
