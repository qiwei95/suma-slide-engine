// Same key and Markdown format on disk and in the standalone lecturer file.
export function indexCourse(slides){
 const all=[]
 for (const [index,slide] of slides.entries()){
  slide.start=all.length
  const [m,s]=slide.prefix.match(/\d{2,}/g)
  slide.code='M'+m+'-S'+s
  slide.parts.forEach((part,k)=>all.push({slide,index,part,k,id:slide.code+'-T'+String(k+1).padStart(2,'0')}))
 }
 return all
}
export function validateDraft(draft,items){
 if(!draft||typeof draft!=='object'||Array.isArray(draft))throw Error('讲稿格式不对')
 const allowed=new Set(items.map(row=>row.id))
 for(const [id,entry] of Object.entries(draft)){
  if(!allowed.has(id)||!entry||Array.isArray(entry)||typeof entry!=='object')throw Error('找不到对应的动画步骤')
  for(const [k,v] of Object.entries(entry)){
   if(!['say','cue','brief'].includes(k)||typeof v!=='string'||v.length>30000)throw Error('请检查字段，每段最多 30,000 个字符')
  }
 }
 if(JSON.stringify(draft).length>1000000)throw Error('讲稿太长，请分段处理')
 return draft
}
export function current(row,draft){
 const edit=draft[row.id]||{}
 return {say:edit.say??row.part.say,cue:edit.cue??row.part.cue,brief:edit.brief??''}
}
export function updateEntry(draft,row,fields){
 const entry={...draft[row.id]}
 for(const [k,v] of Object.entries(fields)){
  if(v===(row.part[k]??''))delete entry[k]
  else entry[k]=v
 }
 if(Object.keys(entry).length)draft[row.id]=entry
 else delete draft[row.id]
}
export function markdown(rows,draft){
 let md=rows.length?'<!-- course-id '+rows[0].slide.courseId+' -->\n\n':''
 for(const r of rows){
  const {slide,part,k,id}=r,{say,cue}=current(r,draft)
  if(!k)md+='# '+slide.prefix+' · '+slide.title+'\n\n'
  md+='<!-- SUMA '+id+' -->\n## '+part.title+'\n\n'+cue.split('\n').map(l=>'> '+l).join('\n')+'\n\n'+say+'\n<!-- /SUMA -->\n\n'
  if(k===slide.parts.length-1&&slide.extra)md+=slide.extra+'\n\n'
 }
 return md
}
export function parseMarkdown(raw,items){
 const s=raw.replace(/\r\n?/g,'\n'), ids=new Set(),result=[]
 const owner=s.match(/^<!-- course-id (.+) -->$/m)?.[1]
 if(owner&&owner!==items[0]?.slide.courseId)throw Error('这份讲稿来自另一门课程，请检查文件。')
 if(s.length>1500000)throw Error('请导入本课件导出的 Markdown 文件。')
 for(const m of s.matchAll(/^<!-- SUMA (M\d{2,}-S\d{2,}-T\d{2,}) -->\n## ([^\n]+)\n\n((?:> [^\n]*\n)+)\n([\s\S]*?)\n<!-- \/SUMA -->$/gm)){
  const [,id,title,notes,say]=m,row=items.find(r=>r.id===id)
  if(!row||ids.has(id)||title!==row.part.title||say.includes('<!-- SUMA '))throw Error('页码、步骤或标题不匹配。请保留原有标记。')
  ids.add(id)
  result.push({row,say,cue:notes.slice(0,-1).split('\n').map(v=>v.slice(2)).join('\n')})
 }
 if(!result.length||result.length!==(s.match(/^<!-- SUMA /gm)||[]).length||result.length!==(s.match(/^<!-- \/SUMA -->/gm)||[]).length)throw Error('无法识别讲稿。请用讲师台导出的 .md 文件，保留每段的 SUMA 标记和标题。')
 return result
}
export function requestFor(r,draft){
 const {say,cue,brief}=current(r,draft)
 return ['# '+r.slide.courseTitle+' · '+r.slide.prefix+' · '+r.slide.title,'',r.id+' ｜ '+r.part.title,'','修改要求','',brief.trim()||'请把这段讲师稿改得更自然，保留我的马来西亚华语和常用英文。','',
 '请先给我修改前后的对照。保留事实、数字、动画顺序和其他页面。涉及投影片时，先给我独立预览，确认后再整合。','', '当前讲稿','',say||'（还没有讲稿）','', '画面动作','',cue,''].join('\n')
}
