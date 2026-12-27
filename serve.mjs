import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,sep,extname} from 'node:path'
const base=fileURLToPath(new URL('.',import.meta.url))
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'}
export function start(port=0){
 const service=http.createServer(async(req,res)=>{
  try{
   let path=decodeURIComponent(new URL(req.url,'http://local').pathname)
   if(path==='/')path='/index.html'
   const file=resolve(base,'.'+path)
   if(!file.startsWith(base)||!mime[extname(file)]||path.includes('..'))throw Error()
   const data=await readFile(file)
   res.writeHead(200,{'Content-Type':mime[extname(file)]+'; charset=utf-8','Cache-Control':'no-store'});res.end(data)
  }catch{res.writeHead(404);res.end()}
 })
 return new Promise((ok,fail)=>service.once('error',fail).listen(port,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+service.address().port
  console.log('Serving',url); ok({service,url})
 }))
}
if(process.argv[1]===fileURLToPath(import.meta.url))await start(Number(process.argv[2]||0))
