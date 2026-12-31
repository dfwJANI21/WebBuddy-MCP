import http from 'node:http';
import fs from 'node:fs';
const mime={html:'text/html; charset=utf-8',woff2:'font/woff2',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png',mp4:'video/mp4',js:'text/javascript',css:'text/css',txt:'text/plain'};
http.createServer((req,res)=>{
 const path=req.url.split('?')[0].replace(/^\/$/,'/index.html');
 const type=mime[path.split('.').pop()];
 if(!type||!/^\/(media\/)?[a-zA-Z0-9-]+\.\w+$/.test(path)){res.writeHead(404);return res.end()}
 const url=new URL('./site'+path,import.meta.url);
 const size=fs.statSync(url,{throwIfNoEntry:false})?.size;
 if(!size){res.writeHead(404);return res.end()}
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
 const start=Number(range?.[1]||0),end=Math.min(size-1,Number(range?.[2]||size-1));
 if(start>end){res.writeHead(416);return res.end()}
 res.writeHead(range?206:200,{'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':end-start+1,...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})});
 fs.createReadStream(url,{start,end}).pipe(res);
}).listen(47832,'127.0.0.1',()=>console.log('http://127.0.0.1:47832/'));
