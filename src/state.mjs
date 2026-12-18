import {validateDraft} from './notebook.mjs'
export function validateStudio(x,items){
 if(!x||!x.pages||!Array.isArray(x.versions)||!x.assets||x.versions.length>200)throw Error('版本数据异常或已到 200 个版本，请先导出备份。')
 const codes=new Set(items.map(r=>r.slide.code))
 const checkMap=m=>m&&typeof m==='object'&&!Array.isArray(m)
 if(!checkMap(x.pages)||!checkMap(x.assets))throw Error('画面数据格式错误')
 for(const [key,url] of Object.entries(x.assets)){
  if(!/^[a-z0-9-]{36}$/.test(key)||typeof url!=='string'||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url))throw Error('图片格式错误')
 }
 function page(code,map){
  if(!codes.has(code)||!checkMap(map))throw Error('投影片编号不匹配')
  for(const [k,p] of Object.entries(map)){
   if(!/^[it][\d.]+-[a-z0-9]+$/.test(k)||!p||typeof p.value!=='string'||typeof p.label!=='string'||p.label.length>8000||p.value.length>8000||k[0]==='i'&&!Object.hasOwn(x.assets,p.value))throw Error('这项编辑无效')
  }
 }
 for(const [code,map] of Object.entries(x.pages))page(code,map)
 for(const v of x.versions){
  if(!v||typeof v.name!=='string'||v.name.length>140||!Number.isSafeInteger(v.time)||!checkMap(v.notes))throw Error('版本信息不完整')
  page(v.code,v.map)
  validateDraft(v.notes,items.filter(r=>r.slide.code===v.code))
 }
 if(JSON.stringify(x).length>23000000)throw Error('工作稿太大，请先导出并精简图片。')
 return x
}
