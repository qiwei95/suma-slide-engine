import {spawn} from 'node:child_process'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import {homedir} from 'node:os'
const here=dirname(fileURLToPath(import.meta.url))
const python=[process.env.SUMA_ASR_PYTHON,resolve(here,'../../asr-mlx/env/bin/python'),join(homedir(),'Desktop/Claude/tools/asr-mlx/env/bin/python')].find(f=>f&&existsSync(f))||'python3'
function run(exe,args,buffer,extra={}){
 return new Promise((resolve,reject)=>{
  const proc=spawn(exe,args,{cwd:here,env:{...process.env,...extra,PATH:process.env.PATH+':'+homedir()+'/.local/bin:/opt/homebrew/bin:/usr/local/bin',HF_HUB_OFFLINE:'1'}})
  let out=''
  const timer=setTimeout(()=>proc.kill('SIGKILL'),90000)
  proc.on('error',reject)
  proc.stdout.setEncoding('utf8')
  proc.stdout.on('data',chunk=>out+=chunk)
  proc.stderr.resume()
  proc.stdin.on('error',()=>{})
  proc.stdin.end(buffer)
  proc.on('close',code=>{
   clearTimeout(timer)
   if(code===23)return reject(Error('declined'))
   if(code||!out.trim()||out.length>18000)reject(Error('unavailable'))
   else resolve(out.trim())
  })
 })
}
let busy=false
export async function processLocal(path,bytes,responder,terms){
 const send=(status,data)=>responder(status,JSON.stringify(data),'application/json')
 if(busy)return send(429,{error:'本机正在处理上一段。稍等一下再试。'})
 busy=true
 try{
  if(path==='/transcribe'){
   if(bytes.length<150)return send(400,{error:'没有收到声音，请重新录一段。'})
   const text=await run(python,['transcribe.py'],bytes,{SUMA_TERMS:terms})
   return send(200,{text})
  }
  const {original,transcript,instruction}=JSON.parse(bytes.toString())
  if(typeof original!=='string'||typeof transcript!=='string'||!transcript.trim()||typeof instruction!=='boolean'||transcript.length>2200||original.length>3200)
    return send(400,{error:'请把改稿要求缩短到 2,200 个字符以内，原稿最多 3,200 个字符。'})
  const text=await run('/usr/bin/swift',['rewrite.swift'],JSON.stringify({original,transcript,instruction}))
  return send(200,{text})
 }catch(err){
  if(err.message==='declined')return send(422,{error:'设备端模型拒绝了这次改写。转写稿已保留，你可以自行修改后采用。'})
  return send(422,{error:path==='/transcribe'?'无法转写。请检查本机 Whisper 环境、声音和时长，也可以直接输入。':'本机 AI 暂时无法处理，请检查 Apple Intelligence，或直接编辑转写稿。'})
 }finally{busy=false}
}
