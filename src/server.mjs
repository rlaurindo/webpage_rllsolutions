import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { email, services } from './content.mjs';

const root = resolve('dist');
const siteOrigin = process.env.SITE_ORIGIN || 'http://localhost:4173';
const limits = new Map();
const windowMs = 10 * 60 * 1000;
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.xml':'application/xml','.txt':'text/plain','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};

export function valid(fields) {
  const {name='', email='', company='', budget='', message='', privacy, service, locale, website} = fields;
  return name.trim().length > 0 && name.length <= 100 && email.length <= 254 &&
    /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) && company.length <= 120 &&
    budget.length <= 80 && message.trim().length >= 10 && message.length <= 4000 &&
    privacy === 'yes' && ['pt','en'].includes(locale) && !website &&
    ['other', ...services.map((_,n)=>String(n))].includes(service);
}

async function submit(req, res) {
  const send = (status, ok = false) => {
    res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify({ok}));
  };
  if (req.method !== 'POST') return send(405);
  if (req.headers.origin !== siteOrigin) return send(403);
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type'] || '')) return send(415);
  const now = Date.now();
  for (const [ip, entry] of limits) if (entry.until <= now) limits.delete(ip);
  const ip = req.socket.remoteAddress;
  if (!limits.has(ip) && limits.size >= 10000) return send(429);
  const entry = limits.get(ip) || {until:now+windowMs, count:0};
  if (++entry.count > 5) return send(429);
  limits.set(ip,entry);
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 48000) {
      res.setHeader('Connection','close');
      return send(413);
    }
    chunks.push(chunk);
  }
  const fields = Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString('utf8')));
  if (!valid(fields)) return send(400);
  if (!process.env.RESEND_API_KEY || !process.env.CONTACT_FROM) return send(503);
  const {name, email:replyTo, company, budget, message, service, locale} = fields;
  const serviceName = service === 'other' ? 'Outro / Other' : services[Number(service)][locale==='en'?1:0][1];
  try {
    const delivery = await fetch('https://api.resend.com/emails',{
      method:'POST',
      headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},
      signal:AbortSignal.timeout(10000),
      body:JSON.stringify({from:process.env.CONTACT_FROM,to:[email],reply_to:replyTo,
        subject:'RLL Solutions — Website enquiry',
        text:[name,replyTo,company,serviceName,budget,locale,'',message].join('\n')})
    });
    const result = delivery.ok ? await delivery.json() : null;
    return result?.id ? send(200,true) : send(502);
  } catch {
    return send(502);
  }
}

export function makeServer() {
  return createServer(async (req,res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://www.zaask.pt; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if (path === '/api/contact') return await submit(req,res);
      if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
      if (/^\/rll-solutions-portfolio\/?$/.test(path)) {
        res.writeHead(301,{Location:'/pt/projetos/'}).end();
        return;
      }
      const file = resolve(root,'.'+path+(extname(path)?'':(path.endsWith('/')?'':'/')+'index.html'));
      if (!file.startsWith(root+sep)) { res.writeHead(403).end(); return; }
      let payload, status = 200, type = types[extname(file)] || 'application/octet-stream';
      try {
        payload = await readFile(file);
      } catch {
        status = 404;
        type = types['.html'];
        payload = await readFile(resolve(root,path.startsWith('/en/')?'en/404/index.html':'404.html'));
      }
      res.writeHead(status,{'Content-Type':type,'Content-Length':payload.length,'Cache-Control':type.startsWith('image/')?'public, max-age=86400':'no-cache'});
      res.end(req.method === 'HEAD' ? undefined : payload);
    } catch {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === resolve('src/server.mjs')) {
  makeServer().listen(Number(process.env.PORT || 4173), process.env.BIND_HOST || '127.0.0.1', () => {
    console.log('RLL Solutions: '+siteOrigin);
  });
}
