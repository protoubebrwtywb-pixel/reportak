import {chromium,webkit,devices} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {unzipSync} from 'fflate'
import {example} from '../src/physics.js'
const host=process.env.REPORT_URL
const server=host?null:await preview({base:'/reportak/',build:{outDir:'docs'},preview:{host:'127.0.0.1',port:4891}})
const url=host||server.resolvedUrls.local[0]
console.log(url)
await fs.mkdir('qa/e2e',{recursive:true})
for(const mobile of [false,true]){
  const tag=mobile?'mobile':'desktop'
  const browser=await (mobile?webkit:chromium).launch(mobile?{}:process.env.PW_CHROME?{channel:'chrome'}:{})
  const ctx=await browser.newContext({...(mobile?devices['iPhone 13']:{viewport:{width:1440,height:960}}),acceptDownloads:true,locale:'ar-IQ'})
  const page=await ctx.newPage()
  const errors=[],requests=[]
  page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
  page.on('request',r=>{if(r.url().startsWith('http'))requests.push([r.url(),r.method()])})
  page.setDefaultTimeout(16000)
  const shot=async name=>page.screenshot({path:'qa/e2e/'+tag+name+'.png',fullPage:true,scale:'css'})
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  const wait=async()=>{await page.waitForFunction(()=>document.querySelector('#page').width>800&&!document.querySelector('#busy').textContent);await fit()}
  async function save(id){
    const event=page.waitForEvent('download')
    await page.locator('#'+id).click()
    const download=await event
    const path='qa/e2e/'+tag+'-'+id+(id==='archive'?'.zip':'.pdf')
    await download.saveAs(path)
    console.log(tag,id,download.suggestedFilename())
    return fs.readFile(path)
  }
  try{
    await page.goto(url);await wait()
    await shot('')
    await page.locator('#help').click()
    await page.locator('#info [data-close]').click()
    await page.locator('#next').click()
    await page.waitForSelector('#problem')
    await page.fill('[name=student]','نور أحمد علي')
    await page.fill('[name=supervisor]','Dr. Layla Al-Ali')
    await page.fill('[name=group]','ب')
    await page.click('#shuffle');await wait()
    await page.click('#next')
    await page.fill('#times tr:first-child .time >> nth=0','٤٠٫١')
    await page.click('#next');await page.waitForSelector('#problem')
    await page.click('[data-mode=example]');await wait()
    await shot('-example')
    await page.click('[data-mode=own]')
    const fields=page.locator('#times .time')
    assert.equal(await fields.first().inputValue(),'٤٠٫١')
    for(const [i,t] of example.flat().entries())if(i)await fields.nth(i).fill(String(t))
    await wait()
    assert.match(await page.textContent('#summary'),/979.94/)
    await page.click('#next')
    await page.waitForSelector('#ready');await wait()
    await shot('-download')
    await page.click('#show');await page.click('#zoom [data-move="1"]')
    await page.waitForFunction(()=>document.querySelector('#zoom .counter').textContent.startsWith('2'))
    await page.click('#magnify');await page.click('#zoom [data-close]')
    const en=await save('english'),ar=await save('arabic'),bundle=unzipSync(await save('archive'))
    for(const pdf of [en,ar]){
      assert.equal(pdf.subarray(0,4).toString(),'%PDF')
      assert.ok(Object.values(bundle).some(b=>pdf.equals(b)))
    }
    await page.click('#copy')
    await page.waitForFunction(()=>document.querySelector('#copy').textContent.includes('تم')||!document.querySelector('#manualCopy').hidden)
    await page.click('#back')
    const lengths=page.locator('#times .length')
    await lengths.first().fill('١٢٥٫٥')
    await page.click('#addRow')
    assert.equal(await lengths.count(),7)
    await page.click('#next');await page.waitForSelector('#problem')
    await lengths.last().fill('0');await page.click('#next')
    assert.match(await page.textContent('#problem'),/طولاً/)
    await lengths.last().fill('32.25')
    await fields.nth(12).fill('22.8');await fields.last().fill('22.9')
    await page.click('#times tr:nth-child(2) button')
    assert.equal(await lengths.nth(1).inputValue(),'80')
    await page.click('#undoRow')
    assert.equal(await fields.nth(2).inputValue(),'38')
    await page.click('#addSheet')
    assert.equal(await fields.first().inputValue(),'')
    await lengths.first().fill('47')
    await page.selectOption('#sheet','1')
    assert.equal(await lengths.first().inputValue(),'١٢٥٫٥')
    assert.equal(await fields.last().inputValue(),'22.9')
    await page.click('[data-mode=example]')
    assert.equal(await lengths.count(),6)
    await page.click('[data-mode=own]')
    assert.equal(await lengths.count(),7)
    await wait();await shot('-custom')
    await page.click('#next');await page.waitForSelector('#ready')
    assert.match(await page.textContent('#message'),/متوسط/)
    await page.click('#back')
    await page.selectOption('#sheet','2')
    assert.equal(await lengths.first().inputValue(),'47')
    page.once('dialog',d=>d.dismiss())
    await page.click('#removeSheet')
    assert.equal(await lengths.first().inputValue(),'47')
    page.once('dialog',d=>d.accept())
    await page.click('#removeSheet')
    assert.equal(await lengths.first().inputValue(),'١٢٥٫٥')
    await page.click('[data-mode=empty]')
    assert.equal(await fields.first().inputValue(),'')
    assert.equal(await lengths.first().inputValue(),'١٢٥٫٥')
    if(mobile){
      await page.setViewportSize({width:320,height:780});await fit();await shot('-small')
    }
    await page.click('#next')
    await page.waitForSelector('#ready')
    assert.match(await page.textContent('#message'),/فارغ/)
    await page.click('#reset');await page.waitForSelector('#identity');await wait()
    assert.equal(await page.inputValue('[name=student]'),'')
    assert.equal(await lengths.count(),6)
    assert.equal(await lengths.first().inputValue(),'100')
    if(mobile)for(const width of [320,375,430,768]){
       await page.setViewportSize({width,height:780});await fit()
    }
    assert.deepEqual(errors,[])
    assert.ok(requests.every(([path,method])=>path.startsWith(url)&&method==='GET'&&!path.includes('?')))
    console.log(tag,'OK',requests.length)
  }catch(e){
    await shot('-error')
    console.error(tag,await page.locator('#busy').textContent(),await page.locator('#problem').textContent())
    throw e
  }finally{await browser.close()}
}
await server?.close()
