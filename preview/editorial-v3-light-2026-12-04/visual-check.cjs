const {chromium}=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=__dirname,web=path.join(root,'public_html'),shots=path.join(root,'screenshots');
fs.mkdirSync(shots,{recursive:true});
const server=http.createServer((req,res)=>{let f=path.join(web,decodeURIComponent(req.url.split('?')[0]));if(req.url==='/')f=path.join(web,'index.html');if(!f.startsWith(web)){res.writeHead(403);res.end();return;}fs.readFile(f,(err,b)=>{if(err){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.json':'application/json','.ttf':'font/ttf'})[path.extname(f)]||'application/octet-stream');res.end(b);});});
async function main(){
await new Promise(r=>server.listen(8127,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 await page.emulateMedia({reducedMotion:'reduce'}); const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',route=>route.fulfill({json:{ready:false}}));
 await page.goto('http://127.0.0.1:8127/');await page.addStyleTag({content:'html{scroll-behavior:auto!important}'});
 await page.evaluate(()=>document.fonts.ready); await page.screenshot({path:path.join(shots,'01-cover.png')});
 await page.selectOption('#industry','beauty');await page.click('#next-step');
 for(const [k,v]of Object.entries({purchases:200,revenue:400000,capacity:250}))await page.fill('#input-'+k,String(v));
 await page.click('#next-step');
 for(const [k,v]of Object.entries({targetPurchases:240,targetTicket:2200}))await page.fill('#input-'+k,String(v));
 await page.selectOption('#data-source','estimate');await page.check('#confirm');await page.click('#calculate-button');await page.click('[data-goal="1"]');
 await page.locator('#goal-plan').screenshot({path:path.join(shots,'02-plan-desktop.png')});
 await page.locator('#consultation').screenshot({path:path.join(shots,'03-consultation-desktop.png')});
 const evidence={syntheticOnly:true,networkSubmissions:0,desktopOverflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),plan:await page.locator('#goal-plan').innerText(),contact:await page.locator('#consultation-link').getAttribute('href'),planContact:await page.locator('.plan-cta-inline').getAttribute('href'),errors};
 for(const width of [390,320,768]){await page.setViewportSize({width,height:844});await page.locator('#goal-plan').scrollIntoViewIfNeeded();evidence['overflow'+width]=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);if(width===390){await page.locator('#goal-plan').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'})); await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))); await page.screenshot({path:path.join(shots,'04-plan-mobile.png')});await page.locator('#consultation').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'})); await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))); await page.screenshot({path:path.join(shots,'05-consultation-mobile.png')});}}
 fs.writeFileSync(path.join(root,'visual-check.json'),JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence,null,2));
}finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e.message);server.close();process.exitCode=1;});



