import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { email, origin, services, projects } from './content.mjs';
import { about } from './about.mjs';

const serviceImages = [
  ['web',1380,776], ['software',1440,1080], ['automation',1440,810], ['performance',1440,960], ['data',1440,1080]
];

const locales = ['pt', 'en'];
const paths = {
  home: ['',''], services:['servicos','services'], projects:['projetos','projects'],
  about:['sobre','about'], contact:['contactos','contact'], privacy:['privacidade','privacy'],
  cookies:['cookies','cookies'], missing:['404','404'], insights:['insights','insights']
};
const url = (key, i) => '/' + locales[i] + '/' + (paths[key][i] ? paths[key][i] + '/' : '');
services.forEach((pair, n) => { paths['s'+n] = pair.map(([slug],i) => paths.services[i]+'/'+slug); });
projects.forEach(([slug], n) => { paths['p'+n] = paths.projects.map(base => base+'/'+slug); });
const keys = Object.keys(paths).filter(key => key !== 'insights');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save = async (path, content) => {
  await mkdir(dirname('dist/'+path), {recursive:true});
  await writeFile('dist/'+path, content);
};
const images = new Map();
await mkdir('dist/media', {recursive:true});
for (const name of new Set(['rll-logo-wall', ...projects.flatMap(project => project[2])])) {
  const file = await readFile('assets/'+name+'.png');
  images.set(name,[file.readUInt32BE(16),file.readUInt32BE(20)]);
  await writeFile('dist/media/'+name+'.png',file);
}
await copyFile('src/site.css','dist/site.css');
await copyFile('src/client.js','dist/client.js');
await copyFile('assets/rll-brand-wide.jpg','dist/media/rll-brand-wide.jpg');
await copyFile('assets/rll-footer.png','dist/media/rll-footer.png');
for (const image of serviceImages.filter(Boolean)) {
  const file = 'service-'+image[0]+'.jpg';
  await copyFile('assets/'+file,'dist/media/'+file);
}
await copyFile('assets/rll-icon.png','dist/media/rll-icon.png');
const picture = (name, alt, priority = false) => {
  const [w,h] = images.get(name);
  return `<img src="/media/${name}.png" width="${w}" height="${h}" alt="${escape(alt)}" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
};

for (const [i, locale] of locales.entries()) {
  const t = (pt,en) => i ? en : pt;
  const lang = t('pt-PT','en');
  const nav = {home:t('Início','Home'),services:t('Serviços','Services'),projects:t('Projetos','Projects'),about:t('Sobre','About'),contact:t('Contactos','Contact'),privacy:t('Privacidade','Privacy'),cookies:'Cookies'};
  const link = (key,label=nav[key]) => `<a href="${url(key,i)}">${label}</a>`;
  const action = (key,label=nav[key]) => `<a class="button" href="${url(key,i)}">${label}</a>`;
  const intro = (title,desc) => `<div class="intro"><h1>${title}</h1><p>${desc}</p></div>`;
  const section = (title,body) => `<section class="section"><h2>${title}</h2>${body}</section>`;
  const contact = action('contact',t('Falar sobre um projeto','Discuss a project'));
  const title = {};
  const description = {};
  const body = {};
  const define = (key,name,summary,content) => {
    title[key]=name; description[key]=summary; body[key]=content;
  };
  const examples = i ? [
    'For a business site, we organise the pages around what visitors need to find, from service details to a clear way to get in touch.',
    'When several people maintain the same spreadsheet, we map who enters, approves and reads each record before designing the workflows.',
    'For a report assembled by hand every week, we identify the source data, define when to generate it and make failed runs visible to the team.',
    'Before a launch or a busy period, we reproduce key journeys at realistic traffic levels and identify which operations slow down first.',
    'When teams report conflicting numbers, we agree what each metric means and reconcile it against the underlying records before presenting it.'
  ] : [
    'Num site empresarial, organizamos as páginas em torno do que o visitante precisa de encontrar, desde a descrição dos serviços até ao contacto.',
    'Quando várias pessoas atualizam a mesma folha de cálculo, identificamos quem regista, aprova e consulta a informação antes de desenhar os fluxos.',
    'Para um relatório preparado manualmente todas as semanas, identificamos as fontes, definimos quando deve ser gerado e tornamos as falhas visíveis à equipa.',
    'Antes de um lançamento ou de um pico de utilização, simulamos os fluxos principais com volumes realistas para identificar onde surgem as primeiras demoras.',
    'Quando as equipas chegam a números diferentes, definimos o significado de cada indicador e comparamos os resultados com os registos de origem.'
  ];
  const catalogue = (expanded = false) => `<ul class="catalogue">${services.map((pair,n) => {
    const [,name,summary,uses] = pair[i];
    return `<li><h3>${link('s'+n,name)}</h3><div><p>${summary}</p>${expanded?`<p>${uses} ${examples[n]}</p>`:''}</div></li>`;
  }).join('')}</ul>`;
  const serviceVisual = n => {
    const image = serviceImages[n];
    if (!image) return '';
    const [name,width,height] = image;
    return `<figure class="service-image"><img src="/media/service-${name}.jpg" width="${width}" height="${height}" alt="" decoding="async"></figure>`;
  };
  const showcase = (indices, priority = false) => `<div class="showcase">${indices.map((n,j) => {
    const [,name,assets] = projects[n];
    const [category,summary] = projects[n][3+i];
    const focus = n===2 ? assets[1] : assets[0];
    return `<article class="project-${n}"><a href="${url('p'+n,i)}"><div class="project-visual">${picture(focus,name+' · '+summary,priority && j===0)}${n===1?picture(assets[1],t('Relatório de faturação da Elite Barber','Elite Barber billing report')):''}</div><div class="project-copy"><p class="meta">${category}</p><h3>${name}</h3><p>${summary}</p><span class="case-link">${t('Ver estudo de caso','Read case study')}</span></div></a></article>`;
  }).join('')}</div>`;
  const headline = t('Tecnologia à medida do seu negócio.','Technology built around your business.');
  const positioning = t('Criamos websites e aplicações de gestão e automatizamos tarefas repetitivas para libertar tempo na sua equipa.','We build websites and business applications and automate repetitive tasks so your team has more time for its work.');
  const studio = t('Estúdio independente de engenharia de software e soluções digitais.','Independent software engineering and digital solutions studio.');
  define('home',headline,positioning,`<section class="home-hero"><div>${intro(headline,positioning)}${contact}</div><div class="hero-index"><p>${t('Como podemos ajudar','How we can help')}</p>${[0,1,2].map(n=>link('s'+n,services[n][i][1])).join('')}</div></section>
    ${section(t('Projeto em destaque','Featured project'),showcase([0],true))}
    ${section(t('Outros projetos','Selected projects'),showcase([1,2])+link('projects',t('Ver todos os projetos','View all projects')))}
    ${section(nav.services,catalogue())}${section('RLL Solutions',`<p>${studio}</p>${link('about')}${contact}`) }`);
  const serviceLead = t('Do desenvolvimento web à análise de desempenho, escolha o serviço que responde ao seu problema.','From web development to performance assessment, find the service that fits your needs.');
  define('services',nav.services,serviceLead,intro(nav.services,serviceLead)+catalogue(true)+contact);
  services.forEach((pair,n) => {
    const [,name,summary,uses,deliverables] = pair[i];
    define('s'+n,name,summary,`<div class="service-lead ${serviceImages[n]?'with-image':''}">${intro(name,summary)}${serviceVisual(n)}</div>
      <div class="service-detail variant-${n}">
        ${section(t('Quando faz sentido','When it helps'),`<p>${uses}</p><p>${examples[n]}</p>`)}
        ${section(t('Abordagem e entregáveis','Approach and deliverables'),`<p>${deliverables}</p>`)}
      </div>${contact}`);
  });
  const projectLead = t('Sistemas de gestão, aplicações e painéis apresentados através das suas interfaces.','Management systems, applications and dashboards shown through their interfaces.');
  define('projects',nav.projects,projectLead,intro(nav.projects,projectLead)+showcase(projects.map((_,n)=>n),true));
  projects.forEach(([,name,assets],n) => {
    const [category,summary,challenge,solution] = projects[n][3+i];
    define('p'+n,name,summary,`<p class="meta">${category}</p>${intro(name,summary)}
      <figure>${picture(assets[0],name+' · '+summary,true)}<figcaption>${summary}</figcaption></figure>
      ${challenge && solution ? `<div class="columns">${section(t('Contexto e desafio','Context and challenge'),'<p>'+challenge+'</p>')}
      ${section(t('Solução e funcionalidades','Solution and features'),'<p>'+solution+'</p>')}</div>` : ''}
      ${assets.slice(1).map(asset => `<figure>${picture(asset,name+' · '+t('Vista complementar','Additional application view'))}</figure>`).join('')}
      ${section(t('Serviço relacionado','Related service'),link(n===3?'s4':n>=5?'s0':'s1',services[n===3?4:n>=5?0:1][i][1]))}${contact}`);
  });
  const profile = about[i];
  const paragraphs = items => items.map(item => `<p>${escape(item)}</p>`).join('');
  define('about',profile.title,profile.intro[0],`<article class="about">
    <header class="about-intro"><h1>${profile.title}</h1><h2>${profile.headline}</h2><div>${paragraphs(profile.intro)}</div></header>
    ${profile.sections.map(([heading,...items]) => `<section class="about-row"><h2>${heading}</h2><div>${paragraphs(items)}</div></section>`).join('')}
    <section class="about-row"><h2>${profile.principleHeading}</h2><dl class="principles">
      ${profile.principles.map(([name,detail]) => `<div><dt>${name}</dt><dd>${detail}</dd></div>`).join('')}
    </dl></section>
    <section class="about-closing"><div><h2>${profile.closing}</h2><p>${profile.invitation}</p></div>${contact}</section>
  </article>`);
  const lead = t('Conte-nos o que pretende resolver e em que ponto está o projeto.','Tell us what you need to solve and where the project stands today.');
  const input = (name,label,attributes='') => `<label>${label}<input name="${name}" ${attributes}></label>`;
  define('contact',nav.contact,lead,intro(nav.contact,lead)+`<div class="columns contact">
    <aside><h2>${t('Contacto direto','Direct contact')}</h2><p><a href="mailto:${email}">${email}</a></p><p><a href="https://wa.me/351965695323">WhatsApp · +351 965 695 323</a></p></aside>
    <form action="/api/contact" method="post" data-contact>
    <input type="hidden" name="locale" value="${locale}">
    ${input('name',t('Nome','Name'),'required maxlength="100" autocomplete="name"')}
    ${input('email','Email','type="email" required maxlength="254" autocomplete="email"')}
    ${input('company',t('Empresa (opcional)','Company (optional)'),'maxlength="120" autocomplete="organization"')}
    <label>${t('Serviço de interesse','Service of interest')}<select name="service" required><option value="">${t('Selecione','Select')}</option>${services.map((pair,n)=>`<option value="${n}">${pair[i][1]}</option>`).join('')}<option value="other">${t('Outro','Other')}</option></select></label>
    ${input('budget',t('Orçamento (opcional)','Budget (optional)'),'maxlength="80"')}
    <label>${t('Descrição do projeto','Project description')}<textarea name="message" rows="6" required minlength="10" maxlength="4000"></textarea></label>
    <div hidden><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <label class="check"><input type="checkbox" name="privacy" value="yes" required><span>${t('Li a política de privacidade.','I have read the privacy policy.')} ${link('privacy')}</span></label>
    <button class="button">${t('Enviar pedido','Send enquiry')}</button><p role="status" data-status></p>
    </form></div>`);
  const privacy = t('Como tratamos os dados enviados através do site.','How we handle information submitted through the website.');
  define('privacy',nav.privacy,privacy,intro(nav.privacy,privacy)+`<div class="prose">${t(
    '<h2>Pedidos de contacto</h2><p>A RLL Solutions utiliza o nome, o email e a descrição do projeto para responder ao seu pedido. Empresa e orçamento são opcionais. Evite incluir dados sensíveis no formulário.</p><h2>Envio e conservação</h2><p>Quando o formulário está ativo, o serviço de envio Resend encaminha o pedido para a caixa de correio da RLL Solutions. O endpoint limita pedidos repetidos por endereço IP temporariamente em memória. Os pedidos são conservados pelo tempo necessário para responder e gerir a relação com o cliente.</p><h2>Pedidos relativos aos seus dados</h2>',
    '<h2>Enquiries</h2><p>RLL Solutions uses your name, email and project description to respond to your enquiry. Company and budget are optional. Please leave sensitive information out of the form.</p><h2>Delivery and retention</h2><p>When the form is enabled, Resend delivers enquiries to the RLL Solutions mailbox. The endpoint temporarily limits repeated requests by IP address in memory. Enquiries are kept for as long as needed to respond and manage the customer relationship.</p><h2>Requests about your information</h2>')}
    <p><a href="mailto:${email}">${email}</a></p><p>${t('O selo Zaask no rodapé é carregado a partir da Zaask. O seu navegador contacta esse serviço externo para obter a imagem.','The footer badge is loaded from Zaask. Your browser contacts that external service to fetch the image.')}</p><p>${link('cookies')}</p></div>`);
  const cookies = t('O que este site guarda no navegador e como alterar a sua escolha.','What this website stores in your browser and how to change your choice.');
  define('cookies','Cookies',cookies,intro('Cookies',cookies)+`<div class="prose"><p>${t('Este site guarda a escolha de cookies e o idioma escolhido no armazenamento local do navegador. Não utiliza cookies de publicidade nem de análise. As preferências ficam guardadas até as alterar ou limpar os dados do site.','This website stores your cookie choice and selected language in your browser’s local storage. It uses no advertising or analytics cookies. Preferences remain until you change them or clear site data.')}</p><button class="button" data-preferences>${t('Rever preferências','Review preferences')}</button></div>`);
  const missing = t('A página não foi encontrada.','The page could not be found.');
  define('missing',t('Página não encontrada','Page not found'),missing,intro(title.missing || '404',missing)+action('home',t('Voltar ao início','Return home')));

  for (const key of keys) {
    const parent = /^s\d/.test(key) ? 'services' : /^p\d/.test(key) ? 'projects' : null;
    const canonical = origin+url(key,i);
    const org = {'@type':'Organization','@id':origin+'/#organization',name:'RLL Solutions',url:origin,logo:origin+'/media/rll-logo-wall.png',contactPoint:{'@type':'ContactPoint',email,contactType:'sales',availableLanguage:['pt-PT','en']}};
    const trail = [ ['home',nav.home], ...(parent?[[parent,nav[parent]]]:[]), [key,title[key]] ];
    const schema = [org,{'@type':'WebSite',url:origin,name:'RLL Solutions',inLanguage:lang}];
    if (parent==='services') schema.push({'@type':'Service',name:title[key],description:description[key],provider:{'@id':org['@id']}});
    if (key!=='home') schema.push({'@type':'BreadcrumbList',itemListElement:trail.map(([id,name],n)=>({'@type':'ListItem',position:n+1,name,item:origin+url(id,i)}))});
    const logo = `<a class="logo" href="${url('home',i)}"><img src="/media/rll-footer.png" width="640" height="267" alt="RLL Solutions"></a>`;
    const footerLogo = `<a class="logo" href="${url('home',i)}"><img src="/media/rll-footer.png" width="640" height="267" alt="RLL Solutions" loading="lazy"></a>`;
    const languages = `<nav class="languages" aria-label="${t('Idioma','Language')}">${locales.map((code,n)=>`<a href="${url(key,n)}" lang="${code}" data-language="${code}" ${n===i?'aria-current="true"':''}>${code.toUpperCase()}</a>`).join('')}</nav>`;
    await save(url(key,i).slice(1)+'index.html',`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title[key])} | RLL Solutions</title><meta name="description" content="${escape(description[key])}">
<link rel="canonical" href="${canonical}">${key==='missing'?'<meta name="robots" content="noindex">':''}
${locales.map((_,n)=>`<link rel="alternate" hreflang="${n?'en':'pt-PT'}" href="${origin+url(key,n)}">`).join('')}
<link rel="alternate" hreflang="x-default" href="${origin+url(key,0)}">
<meta property="og:type" content="website"><meta property="og:title" content="${escape(title[key])}"><meta property="og:description" content="${escape(description[key])}"><meta property="og:url" content="${canonical}"><meta property="og:locale" content="${t('pt_PT','en_GB')}"><meta property="og:image" content="${origin}/media/${parent==='projects'?projects[Number(key.slice(1))][2][0]:'rll-logo-wall'}.png">
<link rel="icon" href="/media/rll-icon.png"><link rel="stylesheet" href="/site.css"><script defer src="/client.js"></script>
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':schema}).replace(/</g,'\\u003c')}</script></head><body>
<a class="skip" href="#main">${t('Saltar para o conteúdo','Skip to content')}</a>
<header><div class="mast wrap">${logo}<nav class="primary" aria-label="${t('Navegação principal','Main navigation')}">${Object.keys(nav).slice(0,5).map(id=>`<a href="${url(id,i)}" ${id===key?'aria-current="page"':''}>${nav[id]}</a>`).join('')}</nav>${languages}</div></header>
<main class="wrap" id="main">${key==='home'?'':`<nav class="crumb" aria-label="${t('Localização','Breadcrumb')}">${trail.slice(0,-1).map(([id,name])=>link(id,name)).join(' / ')} / <span aria-current="page">${title[key]}</span></nav>`}${body[key]}</main>
<footer><div class="wrap foot">${footerLogo}<div><a href="mailto:${email}">${email}</a><p><a href="https://www.instagram.com/rllsolutions/">Instagram · @rllsolutions</a></p><p>© ${new Date().getFullYear()} RLL Solutions</p></div><div>${link('privacy')} · ${link('cookies')}<p><button class="plain" data-preferences>${t('Preferências de cookies','Cookie preferences')}</button></p></div><a class="zaask-link" href="https://www.zaask.pt/user/rllautomations"><img src="https://www.zaask.pt/widget?user=1055511&amp;widget=review" referrerpolicy="no-referrer" alt="RLL Solutions na Zaask"><span>${t('Perfil Zaask','Zaask profile')}</span></a></div></footer>
<section class="cookie" data-cookie hidden aria-label="${t('Preferências de cookies','Cookie preferences')}"><p>${t('Guardamos a sua escolha de cookies e idioma neste navegador.','We remember your cookie and language choices in this browser.')} ${link('cookies',t('Ler política de cookies','Read cookie policy'))}</p><button type="button" class="button" data-choice="accepted">${t('Aceitar cookies','Accept cookies')}</button><button type="button" class="button secondary" data-choice="declined">${t('Recusar opcionais','Decline optional cookies')}</button></section>
</body></html>`);
  }
}
await save('404.html',await readFile('dist/pt/404/index.html'));
await save('index.html','<!doctype html><html lang="pt-PT"><meta charset="utf-8"><noscript><meta http-equiv="refresh" content="0;url=/pt/"></noscript><link rel="canonical" href="'+origin+'/pt/"><title>RLL Solutions</title><a href="/pt/">RLL Solutions em português</a><script src="/redirect.js"></script></html>');
await copyFile('src/redirect.js','dist/redirect.js');
await save('_redirects','/rll-solutions-portfolio/ /pt/projetos/ 301\n');
await save('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
await save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+keys.filter(k=>k!=='missing').flatMap(key=>locales.map((_,i)=>`<url><loc>${origin+url(key,i)}</loc>${locales.map((_,n)=>`<xhtml:link rel="alternate" hreflang="${n?'en':'pt-PT'}" href="${origin+url(key,n)}"/>`).join('')}</url>`)).join('')+'</urlset>');
