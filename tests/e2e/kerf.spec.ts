import {test,expect,type Page} from '@playwright/test';
async function settleMotion(page:Page){await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});}
test('PASS and HOLD receipts, screenshots, and mobile',async({page})=>{
 await page.goto('/quote');await expect(page.getByRole('heading',{name:'A second look before you swap.'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Live',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Fixture Demo',exact:true}).click();
 await page.getByRole('button',{name:'Check Once',exact:true}).click();
 await expect(page.getByText('Simulated step advanced',{exact:true})).toBeVisible();
 await expect(page.getByText('WITHIN_THRESHOLD',{exact:true}).first()).toBeVisible();
 await settleMotion(page);await page.screenshot({path:'docs/screenshots/01-fixture-pass.png',fullPage:true});
 await page.getByLabel('Reproducible scenario').selectOption('hold');await page.getByRole('button',{name:'Check Once',exact:true}).click();
 await expect(page.getByText('Simulated step did not advance',{exact:true})).toBeVisible();await expect(page.getByText('SHORTFALL_EXCEEDED',{exact:true}).first()).toBeVisible();
 await settleMotion(page);await page.screenshot({path:'docs/screenshots/02-fixture-hold.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await expect(page.getByRole('button',{name:'Check Once',exact:true})).toBeVisible();await settleMotion(page);await page.screenshot({path:'docs/screenshots/03-mobile-hold.png',fullPage:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 for(const metric of await page.locator('.metrics strong').all()) expect((await metric.boundingBox())!.height).toBeLessThan(50);
});
test('Watch locks proposal, Stop cancels, and page exit stops requests',async({page})=>{
 await page.goto('/quote');await page.getByRole('button',{name:'Fixture Demo',exact:true}).click();await page.getByRole('button',{name:'Start Watch'}).click();await expect(page.getByText('Simulated step advanced',{exact:true})).toBeVisible();await expect(page.getByLabel('You propose to swap')).toBeDisabled();await page.getByRole('button',{name:'Stop Watch'}).click();await expect(page.getByLabel('You propose to swap')).toBeEnabled();
 await page.getByRole('button',{name:'Start Watch'}).click();await expect(page.getByText('Simulated step advanced',{exact:true})).toBeVisible();await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await expect(page.getByRole('button',{name:'Start Watch'})).toBeVisible();
});
test('Live mode never falls back to synthetic data',async({page})=>{
 await page.goto('/quote');await page.getByRole('button',{name:'Live',exact:true}).click();await page.getByRole('button',{name:'Check Once',exact:true}).click();await expect(page.getByRole('heading',{name:/PASS|HOLD/,exact:true})).toBeVisible({timeout:20000});await expect(page.locator('.receipt .section-title')).toContainText('Live');await expect(page.locator('.receipt')).not.toContainText('Synthetic');await settleMotion(page);await page.screenshot({path:'docs/screenshots/04-live-check.png',fullPage:true});
});

test('API rejects malformed inputs and cannot accept a client advancement flag',async({request})=>{
 for(const body of [{amount:'0',mode:'fixture',threshold:'2'},{amount:'1',mode:'fixture',threshold:'2',advanced:true},{amount:'1',mode:'unknown',threshold:'2'}]){
 const r=await request.post('/api/check',{data:body});expect(r.status()).toBe(400);expect(await r.json()).toHaveProperty('error');
 }
 const r=await request.post('/api/check',{data:{amount:'1',mode:'fixture',scenario:'hold',threshold:'2'}});expect(await r.json()).toMatchObject({decision:'HOLD',advanced:false});
});

test('checking motion preserves controls and respects reduced motion',async({page})=>{
 let release!:()=>void;
 const gate=new Promise<void>(r=>{release=r;});
 await page.route('**/api/check',async route=>{await gate;await route.continue();});
 await page.goto('/quote');
 await page.getByRole('button',{name:'Fixture Demo',exact:true}).click();
 await page.getByRole('button',{name:'Check Once',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Taking a second look…'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Checking sources…'})).toBeDisabled();
 await expect(page.locator('.source-lens')).toHaveClass(/is-checking/);
 await expect(page.locator('.scan-sweep')).toHaveCSS('animation-name','scan-sweep');
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator('.scan-sweep')).toHaveCSS('animation-name','none');
 await expect(page.locator('.lens-orbit')).toHaveCSS('animation-name','none');
 release();
 await expect(page.getByText('Simulated step advanced',{exact:true})).toBeVisible();
 await expect(page.getByRole('img',{name:/Relative estimated USDC output/})).toBeVisible();
 await expect(page.locator('.reference-bar')).toHaveCSS('animation-name','none');
});

test('source evidence and timestamp disclosure work on tablet',async({page})=>{
 await page.setViewportSize({width:820,height:1180});
 await page.goto('/quote');
 await page.getByRole('button',{name:'Fixture Demo',exact:true}).click();
 await page.getByRole('button',{name:'Check Once',exact:true}).click();
 await expect(page.getByText('Simulated step advanced',{exact:true})).toBeVisible();
 const sources=page.getByRole('complementary',{name:'Source evidence status'});
 await expect(sources.getByText('Received',{exact:true})).toHaveCount(2);
 await expect(sources).toContainText('Within policy');
 await page.locator('.receipt-evidence summary').click();
 await expect(page.getByText('SOL last trade (provider)',{exact:true})).toBeVisible();
 await expect(page.getByText('USDC last trade (provider)',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 for(const metric of await page.locator('.metrics strong').all()) expect((await metric.boundingBox())!.height).toBeLessThan(60);
});
