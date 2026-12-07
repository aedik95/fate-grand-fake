const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const createMatchmaking = require('./matchmaking.cjs');
const {createUsage} = require('./usage.cjs');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2',
 '.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.svg':'image/svg+xml'};

async function body(req) {
 let bytes = 0;
 const chunks = [];
 for await (const chunk of req) {
  bytes += chunk.length;
  if (bytes>4096) throw Error('요청이 너무 큽니다.');
  chunks.push(chunk);
 }
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function mediaRange(value,length) {
 const match = /^bytes=(\d*)-(\d*)$/.exec(value || '');
 if (!match || !match[1] && !match[2]) return null;
 const start = match[1] ? Number(match[1]) : Math.max(0,length-Number(match[2]));
 const end = match[1] && match[2] ? Math.min(length-1,Number(match[2])) : length-1;
 return {start,end};
}

function createServer({rules,bases,version,web=path.join(__dirname,'public'),timing,usageLog}) {
 const matchmaking = createMatchmaking(rules,bases,timing);
 const usage = createUsage({write:usageLog});
 const fileRoot = path.resolve(web);
 const json = (res,status,data) => {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff',
   'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type, Authorization',
   'Access-Control-Allow-Methods':'GET, POST, OPTIONS'});
  res.end(JSON.stringify(data));
 };
 const service = http.createServer({requestTimeout:10000,headersTimeout:8000,maxHeaderSize:8192},async (req,res) => {
  try {
   const url = new URL(req.url,'http://localhost');
   if (url.pathname==='/health') return json(res,200,{status:'ok',version});
   if (url.pathname==='/api/usage') {
    if (req.method!=='POST' || !req.headers.origin || new URL(req.headers.origin).host!==req.headers.host) return json(res,403,{});
    const sample = await body(req);
    return usage.record(sample || {}) ? json(res,204,{}) : json(res,400,{});
   }
   if (url.pathname.startsWith('/api/chess/')) {
    if (req.method==='OPTIONS') return json(res,204,{});
    if (url.pathname==='/api/chess/queue' && req.method==='POST') {
     const request = await body(req);
     if (request.version!==version) return json(res,409,{error:'멀티플레이 클라이언트 업데이트가 필요합니다.'});
     if (typeof request.name!=='string') return json(res,400,{error:'진영 이름을 확인해 주세요.'});
     const key = matchmaking.join(request.name);
     return json(res,200,{key,...matchmaking.view(key)});
    }
    let key = /^Bearer ([\w-]{32})$/.exec(req.headers.authorization || '')?.[1];
    if (url.pathname==='/api/chess/leave' && req.method==='POST') {
     if (!key) {
      const request = await body(req);
      if (typeof request.key==='string' && /^[\w-]{32}$/.test(request.key)) key=request.key;
     }
     return key ? json(res,200,matchmaking.leave(key)) : json(res,401,{error:'매칭 세션을 확인할 수 없습니다.'});
    }
    if (!key) return json(res,401,{error:'매칭 세션을 확인할 수 없습니다.'});
    let accepted;
    if (url.pathname==='/api/chess/action' && req.method==='POST') {
     const command = await body(req);
     accepted = matchmaking.act(key,command);
    } else if (url.pathname!=='/api/chess/state' || req.method!=='GET') {
     return json(res,404,{error:'요청을 찾을 수 없습니다.'});
    }
    const state = matchmaking.view(key);
    return state ? json(res,200,{accepted,...state}) : json(res,410,{error:'매칭 세션이 종료됐습니다.'});
   }
   if (req.method!=='GET' && req.method!=='HEAD') return json(res,405,{error:'지원하지 않는 요청입니다.'});
   const relative = url.pathname==='/' ? 'index.html' : ['/simulacra','/chess'].includes(url.pathname) ? 'chess.html' : decodeURIComponent(url.pathname).slice(1);
   const file = path.resolve(fileRoot,relative), ext = path.extname(file);
   if (!file.startsWith(fileRoot+path.sep) || !types[ext]) return json(res,404,{error:'파일이 없습니다.'});
   const info = await fs.promises.stat(file).catch(() => null);
   if (!info?.isFile()) return json(res,404,{error:'파일이 없습니다.'});
   const media = types[ext].startsWith('audio/');
   const range = media ? mediaRange(req.headers.range,info.size) : null;
   const headers = {'Content-Type':types[ext],'Content-Length':info.size,'X-Content-Type-Options':'nosniff',
    'Cache-Control':ext==='.html'?'no-cache':'public, max-age=3600'};
   if (media) headers['Accept-Ranges'] = 'bytes';
   if (range) {
    const {start,end} = range;
    if (start>end || start>=info.size) {
     res.writeHead(416,{'Content-Range':'bytes */'+info.size}).end();
     return;
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
    headers['Content-Length'] = end-start+1;
   }
   res.writeHead(range?206:200,headers);
   if (req.method==='HEAD') return res.end();
   fs.createReadStream(file,range || undefined).on('error',()=>res.destroy()).pipe(res);
  } catch (error) {
   if (!res.headersSent && !res.destroyed) json(res,400,{error:'요청을 처리하지 못했습니다.'});
  }
 });
 const heartbeat = setInterval(() => matchmaking.tick(),250);
 const usageTimer = setInterval(()=>usage.sample(matchmaking.participation()),5000);
 heartbeat.unref();
 usageTimer.unref();
 service.on('close',() => { clearInterval(heartbeat); clearInterval(usageTimer); });
 return service;
}

if (require.main===module) {
 const data = require('./data.json');
 const content = require('./fate-chess-content.js')(data.catalog,data.lore,data.kits,u=>data.stars[u.assetId]);
 const rules = require('./fate-chess-rules.js')(content);
 const port = Number(process.env.PORT || 8787);
 createServer({rules,bases:data.bases,version:data.version,usageLog:line=>process.stdout.write(line+'\n')}).listen(port,process.env.HOST || '0.0.0.0',() => {
  process.stdout.write('Fate Chess '+data.version+' listening on '+port+'\n');
 });
}
module.exports = createServer;
