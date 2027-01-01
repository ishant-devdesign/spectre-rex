/** Local-only browser QA using an in-memory PostgreSQL wire fixture.
 * No database schema is run, no real account/credentials, no external HTTP.
 * Build the actual site first, then:
 * SRX_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs SRX_CHROMIUM=/path/to/chromium node --experimental-strip-types tests/configured-socials.browser.mjs
 */
import assert from 'node:assert/strict';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {rm,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DEFAULT_SITE_SETTINGS} from '../src/lib/site-settings-model.ts';
const root=fileURLToPath(new URL('../',import.meta.url)),capture=process.env.SRX_CAPTURE_DIR;
const defaultSettings=DEFAULT_SITE_SETTINGS;
const snake=s=>s.replace(/[A-Z]/g,c=>'_'+c.toLowerCase());
const text=s=>Buffer.from(String(s)+'\0'),i16=n=>{const b=Buffer.alloc(2);b.writeInt16BE(n);return b},i32=n=>{const b=Buffer.alloc(4);b.writeInt32BE(n);return b};
const message=(t,...bs)=>{const body=Buffer.concat(bs);return Buffer.concat([Buffer.from(t),i32(body.length+4),body])};
const complete=()=>message('C',text('SELECT 1')),ready=()=>message('Z',Buffer.from('I'));
const mismatch=()=>message('E',Buffer.from('S'),text('ERROR'),Buffer.from('C'),text('42703'),Buffer.from('M'),text('column "threads_url" does not exist'),Buffer.from([0]));
const cstr=(buf,at=0)=>{const end=buf.indexOf(0,at);return [buf.toString('utf8',at,end),end+1]};
const values={
 ...Object.fromEntries(Object.entries(defaultSettings).map(([k,v])=>[snake(k),typeof v==='boolean'?(v?'t':'f'):v])),
 instagram_url:'https://www.instagram.com/fixture_studio/',
 threads_url:'https://www.threads.com/@fixture_studio',
 youtube_url:'https://www.youtube.com/@fixture_studio',
 linkedin_url:'https://www.linkedin.com/company/fixture-studio',
 x_url:'https://x.com/fixture_legacy_never_publish'
};
function describe(query){
 const match=/select\s+([\s\S]+?)\s+from\s+(?:(?:"public"\.)?"site_settings"|site_settings\b)/i.exec(query);
 if(!match)return [];
 return match[1].split(',').map(piece=>[...piece.matchAll(/"([^"]+)"/g)].at(-1)?.[1]).filter(Boolean);
}
function rowDescription(columns){return message('T',i16(columns.length),...columns.map(name=>Buffer.concat([text(name),i32(0),i16(0),i32(name==='show_signal_dates'?16:25),i16(name==='show_signal_dates'?1:-1),i32(-1),i16(0)])))}
function dataRow(columns,row){return message('D',i16(columns.length),...columns.map(name=>{const b=Buffer.from(row[name]??'');return Buffer.concat([i32(b.length),b])}))}
async function fakePg(mode){
 const reads=[],writes=[],connections=new Set(),row={...values};
 if(mode==='partial')row.linkedin_url='';
 if(mode==='invalid')row.linkedin_url='https://linkedin.com.evil.example/company/fixture';
 if(mode==='empty')for(const k of ['instagram_url','threads_url','youtube_url','linkedin_url'])row[k]='';
 const server=net.createServer(socket=>{
  connections.add(socket);socket.on('close',()=>connections.delete(socket));socket.on('error',()=>{});
  let buffer=Buffer.alloc(0),started=false,failed=false;const statements=new Map(),portals=new Map();
  const send=(...data)=>socket.write(Buffer.concat(data));
  const observe=query=>{
   if(/\b(?:update|insert|delete|alter|drop|truncate)\b/i.test(query))writes.push(query);
   if(/\bselect\b.+?\bsite_settings\b/is.test(query))reads.push(query);
  };
  function fail(){failed=true;send(mismatch())}
  socket.on('data',chunk=>{
   buffer=Buffer.concat([buffer,chunk]);
   while(buffer.length>=4){
    if(!started){
     const len=buffer.readInt32BE(0);if(buffer.length<len)return;
     const protocol=buffer.readInt32BE(4);buffer=buffer.subarray(len);
     if(protocol===80877103){socket.write('N');continue}
     if(protocol!==196608){socket.end();return}
     started=true;send(message('R',i32(0)),message('S',text('server_version'),text('16.0')),message('S',text('client_encoding'),text('UTF8')),message('K',i32(10),i32(20)),ready());continue;
    }
    if(buffer.length<5)return;
    const t=String.fromCharCode(buffer[0]),len=buffer.readInt32BE(1);if(buffer.length<len+1)return;
    const body=buffer.subarray(5,len+1);buffer=buffer.subarray(len+1);
    if(t==='X'){socket.end();return}
    if(t==='S'){failed=false;send(ready());continue}
    if(failed)continue;
    if(t==='P'){
     const [name,at]=cstr(body),[query]=cstr(body,at);observe(query);
     if(mode==='legacy'&&/threads_url/.test(query)){fail();continue}
     statements.set(name,query);send(message('1'));
    }else if(t==='B'){
     const [portal,at]=cstr(body),[statement]=cstr(body,at);portals.set(portal,statements.get(statement)??'');send(message('2'));
    }else if(t==='D'){
     const kind=String.fromCharCode(body[0]),[name]=cstr(body,1),query=(kind==='P'?portals:statements).get(name)??'',cols=describe(query);
     if(kind==='S')send(message('t',i16(0)));
     send(cols.length?rowDescription(cols):message('n'));
    }else if(t==='E'){
     const [name]=cstr(body),query=portals.get(name)??'',cols=describe(query);
     if(cols.length)send(dataRow(cols,row),complete());else send(message('C',text('SELECT 0')));
    }else if(t==='Q'){
     const [query]=cstr(body);observe(query);if(mode==='legacy'&&/threads_url/.test(query)){send(mismatch(),ready());continue}
     const cols=describe(query);if(cols.length)send(rowDescription(cols),dataRow(cols,row),complete(),ready());else send(message('C',text('SELECT 0')),ready());
    }else if(t==='C')send(message('3'));
   }
  });
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 return{url:'postgresql://fixture:fixture@127.0.0.1:'+server.address().port+'/fixture?sslmode=disable',reads,writes,setMode:next=>{mode=next},close:async()=>{for(const c of connections)c.destroy();await new Promise(r=>server.close(r))}};
}
const {chromium}=await import(process.env.SRX_PLAYWRIGHT_MODULE??'playwright');
const browser=await chromium.launch({executablePath:process.env.SRX_CHROMIUM,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
if(capture)await mkdir(capture,{recursive:true});
const envFor=db=>({...process.env,DATABASE_URL:db,NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_ANON_KEY:'',SUPABASE_SERVICE_ROLE_KEY:'',RESEND_API_KEY:''});
async function waitServer(url,errors){for(let i=0;i<100;i++){try{if((await fetch(url+'/robots.txt')).ok)return}catch{}await new Promise(r=>setTimeout(r,250))}throw Error('Fixture Next server not ready: '+errors.join('').slice(-4000))}
let checks=0;const check=(name,value)=>{assert.ok(value,name);console.log('PASS',name);checks++};
try{
 for(const mode of process.env.SRX_ADMIN_ONLY==='1'?[]:['empty','partial','legacy','invalid']){
  const fixture=await fakePg(mode),port=39515,host='http://127.0.0.1:'+port,errors=[];
  // Only generated Next data cache in this isolated QA checkout.
  await rm(path.join(root,'.next/cache/fetch-cache'),{force:true,recursive:true});
  const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{cwd:root,env:envFor(fixture.url),stdio:['ignore','pipe','pipe']});
  server.stdout.on('data',x=>errors.push(x.toString()));server.stderr.on('data',x=>errors.push(x.toString()));
  try{
   await waitServer(host,errors);
   for(const [device,w,h] of [['desktop',1440,900],['mobile',390,844]]){
    const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'reduce',deviceScaleFactor:1});
    await page.route('**/*',r=>r.request().url().startsWith(host+'/')?r.continue():r.abort());
    await page.goto(host+'/',{waitUntil:'domcontentloaded',timeout:60000});
    const consent=page.getByRole('button',{name:'Necessary only',exact:true});if(await consent.count()){await consent.click();await consent.waitFor({state:'hidden'})}
    const footer=page.locator('footer');await footer.waitFor();
    const expected=mode==='empty'?[]:mode==='legacy'?[['Instagram',values.instagram_url],['YouTube',values.youtube_url],['LinkedIn',values.linkedin_url]]:[['Instagram',values.instagram_url],['Threads',values.threads_url],['YouTube',values.youtube_url]];
    const group=footer.locator('[aria-label="Social profiles"]');
    if(expected.length){await group.waitFor({timeout:15000});await group.scrollIntoViewIfNeeded()}
    const links=await group.locator('a').evaluateAll(els=>els.map(e=>({name:e.getAttribute('aria-label'),href:e.getAttribute('href'),target:e.target,rel:e.rel,box:e.getBoundingClientRect().toJSON()})));
    check(mode+' '+device+' only configured, valid social links',JSON.stringify(links.map(e=>[e.name,e.href]))===JSON.stringify(expected));
    check(mode+' '+device+' zero placeholders / X and empty group absent',await footer.locator('[href^="https://x.com/"],[href^="https://twitter.com/"],[title="Coming soon"],[aria-label*="coming soon"]').count()===0&&(expected.length?await group.count()===1:await group.count()===0));
    const schemas=await page.locator('script[type="application/ld+json"]').allTextContents(),organization=schemas.map(x=>JSON.parse(x)).find(x=>x['@type']==='Organization');
    check(mode+' '+device+' actual Organization sameAs matches exact visible links',expected.length?JSON.stringify(organization.sameAs)===JSON.stringify(expected.map(e=>e[1])):!Object.hasOwn(organization,'sameAs'));
    check(mode+' '+device+' actual bounds and safe new-tab rel',links.every((x,i)=>x.target==='_blank'&&x.rel==='noopener noreferrer'&&x.box.x>=0&&x.box.right<=w&&x.box.width===40&&x.box.height===40&&(!i||x.box.left>=links[i-1].box.right)));
    if(capture){if(expected.length)await group.screenshot({path:path.join(capture,mode+'-'+device+'.png')});else{await footer.getByText(defaultSettings.footerTagline,{exact:true}).scrollIntoViewIfNeeded();await footer.getByText(defaultSettings.footerTagline,{exact:true}).locator('..').screenshot({path:path.join(capture,mode+'-'+device+'.png')})}}
    await page.close();
   }
   check(mode+' actual DB query excludes X, no mutation',fixture.reads.length>0&&fixture.reads.every(q=>!q.includes('x_url'))&&fixture.writes.length===0);
   if(mode==='legacy')check('undefined threads column triggers fallback read of existing settings',fixture.reads.some(q=>q.includes('threads_url'))&&fixture.reads.some(q=>!q.includes('threads_url')));
   const sitemap=await fetch(host+'/sitemap.xml');check(mode+' sitemap remains operational',sitemap.status===200&&sitemap.headers.get('cache-control')==='no-store');
  }catch(e){console.log('LOCAL SERVER DIAGNOSTICS',JSON.stringify({mode,reads:fixture.reads,writes:fixture.writes,logs:errors.join('').slice(-4000)}));throw e}
  finally{if(server.exitCode===null){server.kill('SIGTERM');await new Promise(r=>server.once('exit',r));}await fixture.close();}
 }
 console.log(checks+' actual production website social-link checks passed');
 if(process.env.SRX_ADMIN_QA==='1'){
  // Temporary test-only route in this disposable checkout. It renders the
  // actual settings form and DB read result, but never alters the production
  // admin route or its real server-action authorization.
  const fixtureDir=path.join(root,'src/app/srx-local-social-qa');
  await mkdir(fixtureDir);
  await writeFile(path.join(fixtureDir,'page.tsx'),`import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";
import { readSiteSettingsForAdmin } from "@/lib/site-settings";
export const dynamic = "force-dynamic";
export default async function LocalSocialQA() {
 const data=await readSiteSettingsForAdmin();
 return <main className="min-h-svh bg-night p-10 text-paper"><div data-qa-state={data.state}><SiteSettingsForm initial={data.settings} writable={data.state==="ready"} /></div></main>;
}
`);
  const fixture=await fakePg('partial'),host='http://127.0.0.1:39516',logs=[];
  const server=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--webpack','-H','127.0.0.1','-p','39516'],{cwd:root,env:envFor(fixture.url),stdio:['ignore','pipe','pipe']});
  server.stdout.on('data',x=>logs.push(x.toString()));server.stderr.on('data',x=>logs.push(x.toString()));
  try{
   await waitServer(host,logs);const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
   page.on('dialog',dialog=>dialog.accept());await page.route('**/*',r=>r.request().url().startsWith(host+'/')?r.continue():r.abort());
   await page.goto(host+'/srx-local-social-qa',{waitUntil:'domcontentloaded',timeout:90000});
   await page.locator('[data-qa-state="ready"]').waitFor({timeout:30000});
   const threads=page.getByLabel('Threads',{exact:true}),ig=page.getByLabel('Instagram',{exact:true}),yt=page.getByLabel('YouTube',{exact:true}),li=page.getByLabel('LinkedIn',{exact:true});
   check('actual admin form displays four independent optional fields, no legacy X',await threads.inputValue()===values.threads_url&&await ig.inputValue()===values.instagram_url&&await yt.inputValue()===values.youtube_url&&await li.inputValue()===''&&await page.locator('input[name="xUrl"],input[name="x_url"]').count()===0);
   check('all four social input fields optional, not required',await threads.getAttribute('required')===null&&await ig.getAttribute('required')===null&&await yt.getAttribute('required')===null&&await li.getAttribute('required')===null);
   await page.waitForFunction(()=>{const e=document.getElementById('settings-threadsUrl');return e&&Object.keys(e).some(k=>k.startsWith('__reactProps$')&&typeof e[k]?.onChange==='function')},{},{timeout:30000});
   await threads.fill('https://www.threads.com/@another_fixture');await page.getByRole('button',{name:'Save settings'}).waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Save settings')&&!b.disabled),{},{timeout:10000});check('actual editable Threads changes can be explicitly saved',await page.getByRole('button',{name:'Save settings'}).isEnabled()&&await threads.inputValue()==='https://www.threads.com/@another_fixture');
   if(capture){await threads.scrollIntoViewIfNeeded();await threads.locator('xpath=../../..').screenshot({path:path.join(capture,'admin-social-fields.png')})}
   await page.getByRole('button',{name:'Discard edits'}).click();check('discard restores configured Threads value',await threads.inputValue()===values.threads_url);
   await threads.fill('');check('blanking a configured link is a valid editable optional field',await threads.evaluate(el=>el.validity.valid)&&await page.getByRole('button',{name:'Save settings'}).isEnabled());
   await page.getByRole('button',{name:'Save settings'}).click();
   await page.getByText(/Not authorised/).waitFor({timeout:30000});
   check('unauthenticated real server action rejects before any DB write',fixture.writes.length===0);
   fixture.setMode('legacy');
   await page.goto(host+'/srx-local-social-qa',{waitUntil:'domcontentloaded'});await page.locator('[data-qa-state="migration-required"]').waitFor({timeout:30000});
   check('pre-migration admin retains existing readable settings, blank Threads and disabled saving',await ig.inputValue()===values.instagram_url&&await yt.inputValue()===values.youtube_url&&await threads.inputValue()===''&&await threads.isDisabled()&&await page.getByRole('button',{name:'Save settings'}).isDisabled());
   check('admin read and auth paths never query/write the legacy X field',fixture.reads.every(q=>!q.includes('x_url'))&&fixture.writes.length===0);
   await page.close();
  }catch(e){console.log('LOCAL ADMIN DIAGNOSTICS',JSON.stringify({reads:fixture.reads,writes:fixture.writes,logs:logs.join('').slice(-4000)}));throw e}
  finally{if(server.exitCode===null){server.kill('SIGTERM');await new Promise(r=>server.once('exit',r));}await fixture.close();await rm(fixtureDir,{recursive:true,force:true});}
  console.log(checks+' total actual public/admin browser checks passed');
 }
}finally{await browser.close()}
