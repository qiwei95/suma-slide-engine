#!/usr/bin/env node
import {mkdir,writeFile,copyFile,chmod,realpath,rename} from 'node:fs/promises'
import {join,dirname,basename,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {compile,validId,safe,courseFile} from '../src/build.mjs'
import {serve} from '../src/server.mjs'
import {markdown,validateDraft} from '../src/notebook.mjs'
import {validateStudio} from '../src/state.mjs'
const engine=dirname(dirname(fileURLToPath(import.meta.url)))
const usage='SUMA Slide Engine 1.0\n  new <folder> --title "Course title" [--id slug]\n  check <folder> [--review]\n  serve <folder> [--open] [--review]\n  build <folder> [--draft | --review]'
const {values,positionals:[command,dir,...extra]}=parseArgs({allowPositionals:true,options:{
 title:{type:'string'},id:{type:'string'},open:{type:'boolean'},help:{type:'boolean'},draft:{type:'boolean'},review:{type:'boolean'}
}})
const ignore='课程工作稿/\n.work/\n.env\n.env.*\n*.swp\n.DS_Store\nnode_modules/\n*.wav\n*.aiff\n*.webm\n*.m4a\ndist/\nreview-dist/\ndraft-dist/\ncourse.review.json\n'
async function create(folder){
 const id=values.id||basename(folder),title=values.title?.trim()
 if(!validId(id)||!title||/[\r\n]/.test(title))throw Error('请填一行课程名，并用小写英文、数字和连字符作为目录名或 --id')
 const course={format:1,id,title,slides:[{module:1,number:1,title,layout:'cover',steps:[{name:'开场',heading:title,say:'',cue:''}]}]}
 await mkdir(dirname(folder),{recursive:true})
 await mkdir(folder)
 const write=(f,s)=>writeFile(join(folder,f),s,{flag:'wx'})
 await Promise.all([
   mkdir(join(folder,'assets')),
   write('course.json',JSON.stringify(course,null,2)+'\n'),
   write('.gitignore',ignore),write('.stignore',ignore),
   write('README.md','# '+title+'\n\n## 课程\n\n本目录独立维护画面、图片和分步讲稿，使用 SUMA Slide Engine 1.x。\n\n## 使用\n\n在 Mac 双击 [启动讲师台.command](启动讲师台.command)。引擎装在工作区的 tools/suma-slide-engine 时，可从课程目录运行以下命令。\n\n    node ../../tools/suma-slide-engine/bin/slides.mjs serve .\n\n## 文件\n\n- course.json 保存课程内容。\n- assets 存放图片。\n- 课程工作稿由讲师台在本机生成，保留在本机。\n\n## 来源与验证\n\n使用[共用引擎](https://github.com/qiwei95/suma-slide-engine)生成。仅有初始封面，讲师确认后再编入课程。见 [验证记录](VERIFY.md)。\n'),
   copyFile(join(engine,'src/launch.command'),join(folder,'启动讲师台.command'))
 ])
 await chmod(join(folder,'启动讲师台.command'),0o755)
 await compile(folder)
 await write('VERIFY.md','# 课程验证\n\n'+new Date().toISOString()+' 创建初始课程。已验证 course.json 和封面编译。尚未核对画面、讲稿、投影或语音。\n')
 console.log('Created '+id+' · '+folder)
}
async function publish(bundle){
 const {root,course,items}=bundle
 let {projection,instructor,notes}=bundle
 if(values.draft){
   const record=JSON.parse(await courseFile(root,'课程工作稿/'+course.id+'/current.json'))
   if(record.courseId!==course.id)throw Error('课程 ID 不匹配')
   const draft=validateDraft(record.draft,items)
   const studio=validateStudio(record.studio,items)
   const visible={}
   for(const [id,map] of Object.entries(studio.pages)){
    visible[id]=Object.fromEntries(Object.entries(map).map(([key,p])=>[key,key.startsWith('i')?studio.assets[p.value]:p.value]))
   }
   projection=projection.replace('id="visuals3">{}</script>',()=> 'id="visuals3">'+safe(visible)+'</script>')
   instructor=instructor.replace('id="initial">{}</script>',()=> 'id="initial">'+safe({id:'draft-'+record.rev,draft,studio})+'</script>')
   notes=markdown(items,draft)
 }
 const out=join(root,values.draft?'draft-dist':values.review?'review-dist':'dist')
 await mkdir(out,{recursive:true})
 if(await realpath(out)!==out)throw Error('输出目录不能是链接')
 const dir=join(out,'lecturer')
 await mkdir(dir,{recursive:true})
 if(await realpath(dir)!==dir)throw Error('输出目录不能是链接')
 const write=async(target,body)=>{
   const tmp=target+'.'+process.pid+'.tmp'
   await writeFile(tmp,body,{flag:'wx'})
   await rename(tmp,target)
 }
 await Promise.all([write(join(out,'index.html'),projection),write(join(dir,'index.html'),instructor),write(join(out,'讲师稿.md'),notes)])
 console.log('Built '+out)
}
async function main(){
 if(values.help||!command){console.log(usage);return}
 if(!dir||extra.length||!['new','check','build','serve'].includes(command))throw Error(usage)
 if((values.draft&&(command!=='build'||values.review))||(values.open&&command!=='serve')||(command==='new'&&values.review))throw Error(usage)
 const folder=resolve(dir)
 if(command==='new')return create(folder)
 const bundle=await compile(folder,values.review?'course.review.json':'course.json')
 console.log(bundle.course.id+' · '+bundle.slideCount+' slides · '+bundle.items.length+' steps')
 if(command==='serve')await serve(bundle,values)
 if(command==='build')await publish(bundle)
}
main().catch(e=>{console.error(e.code==='EEXIST'?'目标已存在，未覆盖。请用 check 检查已有课程或选择新目录。':e.message);process.exitCode=1})
