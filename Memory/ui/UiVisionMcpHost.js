// Snapshot of tools/UiVisionMcpHost.js
// Source fetched from GitHub main on 2026-12-26.
// Keep the token value out of source control; only the local token-file path is used.
'use strict';
const {spawn} = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8766;
const MCP_PORT = 50888;
const state = path.join(process.env.LOCALAPPDATA,'ChatShell','UiVisionMcp');
const token = fs.readFileSync(path.join(state,'host-token.txt'),'utf8').trim();
const logFile = path.join(state,'host.log');

let ready = false, initError = null, toolNames = [], lastStatus = null;
let seq = 0, buffer = '';
const pending = new Map();

function log(s) {
  fs.appendFileSync(logFile, new Date().toISOString()+' '+s+'\r\n');
}
function rpc(method, params={}) {
  const id = ++seq;
  return new Promise((resolve,reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('MCP timeout: '+method));
    }, 60000);
    pending.set(id,{resolve,reject,timer});
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
  });
}
function notify(method,params={}) {
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method,params})+'\n');
}
function receive(chunk) {
  buffer += chunk.toString();
  const lines = buffer.split(/\r?\n/);
  buffer = lines.pop();
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const m = JSON.parse(line);
      if (m.id !== undefined && pending.has(m.id)) {
        const p = pending.get(m.id);
        clearTimeout(p.timer);
        pending.delete(m.id);
        if (m.error) p.reject(new Error(JSON.stringify(m.error)));
        else p.resolve(m.result);
      }
    } catch(e) { log('STDOUT_PARSE '+e.message); }
  }
}

const child = spawn('npx.cmd',['-y','uivision-mcp-bridge'],{
  shell:true, windowsHide:true, stdio:['pipe','pipe','pipe'],
  env:{...process.env,UIVISION_MCP_PORT:String(MCP_PORT)}
});
child.stdout.on('data',receive);
child.stderr.on('data',d=>log('MCP '+d.toString().trim()));
child.on('error',e=>{initError=e.message;ready=false;log('SPAWN_ERROR '+e.message);});
child.on('exit',(c,s)=>{ready=false;log('MCP_EXIT '+c+' '+s);});

async function callTool(name,args={}) {
  if (!ready) throw new Error(initError || 'MCP server is not ready');
  return await rpc('tools/call',{name,arguments:args});
}

async function initialize() {
  try {
    const init = await rpc('initialize',{
      protocolVersion:'2025-03-26',
      capabilities:{},
      clientInfo:{name:'ChatShell-UiVision-Adapter',version:'1.0.0'}
    });
    notify('notifications/initialized');
    const list = await rpc('tools/list',{});
    toolNames = (list.tools || []).map(x=>x.name);
    ready = true;
    log('MCP_READY '+JSON.stringify(init.serverInfo||{}));
    log('TOOLS '+toolNames.join(','));
    lastStatus = await callTool('bridge_status',{});
    log('INITIAL_STATUS '+JSON.stringify(lastStatus));
  } catch(e) {
    initError=e.message;
    log('INIT_ERROR '+e.stack);
  }
}

function send(res,code,obj) {
  const data=JSON.stringify(obj);
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8',
    'Content-Length':Buffer.byteLength(data)});
  res.end(data);
}

const server=http.createServer(async(req,res)=>{
  if (req.method==='GET' && req.url==='/health') {
    return send(res,200,{ready,port:PORT,mcpPort:MCP_PORT,
      error:initError,tools:toolNames,lastStatus});
  }
  if (req.headers['x-uivision-token']!==token)
    return send(res,401,{error:'Unauthorized'});

  if (req.method==='GET' && req.url==='/tools') {
    try { return send(res,200,await rpc('tools/list',{})); }
    catch(e) { return send(res,503,{error:e.message}); }
  }

  if (req.method==='POST' && req.url==='/call') {
    let body='';
    req.on('data',d=>{
      body+=d;
      if(body.length>1000000) req.destroy();
    });
    req.on('end',async()=>{
      try {
        const x=JSON.parse(body||'{}');
        if(typeof x.name!=='string') throw new Error('Tool name required');
        const result=await callTool(x.name,x.arguments||{});
        if(x.name==='bridge_status') lastStatus=result;
        return send(res,200,{result});
      } catch(e) { return send(res,500,{error:e.message}); }
    });
    return;
  }
  send(res,404,{error:'Not found'});
});

server.listen(PORT,'127.0.0.1',()=>{
  log('HTTP_READY 127.0.0.1:'+PORT);
  initialize();
});
