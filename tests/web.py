"""Offline smoke test for the packaged page. Requires Playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os,json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1280,'height':760})
 p.set_default_timeout(25000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
 def act(name):
  p.locator('[data-a="'+name+'"]').first.click()
 def state():
  return json.loads(p.evaluate("localStorage.getItem('iron-circuit.foundry.1')"))
 def screen(name):
  if os.getenv("CAPTURE"):
   p.wait_for_timeout(600);p.screenshot(path='/tmp/'+name+'.jpg',quality=94)
 p.route('**/*',lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:5173/') else r.abort())
 p.goto('http://127.0.0.1:5173/')
 expect(p.locator('h1')).to_have_text('黄蜂')
 screen('garage')
 act('next');expect(p.locator('h1')).to_have_text('磐石')
 act('build');act('minus:0');act('plus:1');act('saveBuild')
 assert state()['cfg']['slots']==[1,2,1]
 act('tactic');act('plan:1');act('dodge:2');act('rule:1')
 act('lab');expect(p.locator('#trials .row')).to_have_count(4,timeout=15000)
 screen('trial')
 act('chooseTrial:0');act('savePlan')
 assert state()['cfg']['rule']==1 and state()['cfg']['plan']==1
 print('garage, build and strategy trials passed')
 act('league');act('rival:2');act('launch')
 act('pause');t=p.locator('#clock').inner_text();p.wait_for_timeout(400);assert t==p.locator('#clock').inner_text()
 act('view');act('speed');act('speed');act('speed');act('pause')
 expect(p.locator('[data-a=speed]')).to_have_text('8×')
 p.wait_for_timeout(1250);screen('field')
 expect(p.locator('.result')).to_be_visible(timeout=35000)
 screen('results')
 initial=state()
 assert initial['games']==1 and initial['xp']>0
 firstscore=p.locator('.outcome strong').inner_text()
 p.locator('.event').first.click()
 expect(p.locator('#seek')).to_be_visible()
 p.locator('#seek').fill('140')
 act('events');act('close');act('finish')
 assert state()==initial
 print('natural finish, replay seek and event selection passed')
 act('rematch');act('finish')
 assert p.locator('.outcome strong').inner_text()==firstscore
 expect(p.locator('.measure')).to_contain_text('净胜分变化 0')
 assert state()['games']==1 and len(state()['log'])==2 and state()['xp']==initial['xp']
 act('adjust');act('plan:2');act('savePlan');act('launch');act('finish')
 recs=state()['log']
 assert len(recs)==3 and recs[0]['seed']==recs[2]['seed'] and recs[0]['cfg']['plan']==2 and not recs[0]['official']
 act('back')
 act('maps');act('chooseMap:2')
 assert state()['map']==2
 p.reload()
 expect(p.locator('.map')).to_contain_text('赤砂电站')
 act('history');act('log:2');expect(p.locator('.battleStatus')).to_contain_text('废铸造厂');act('finish')
 assert p.locator('.outcome strong').inner_text()==firstscore and state()['games']==1
 act('back')
 print('practice, same seed, adjustments and local persistence passed')
 p.set_viewport_size({'width':390,'height':844})
 act('profile');act('close')
 act('settings');act('toggle:fast');act('toggle:reduced');act('close')
 act('maps');act('rules');expect(p.locator('.mapPic')).to_be_visible();act('close')
 act('launch');act('pause')
 screen('vertical')
 act('quit');act('back')
 assert state()['games']==1 and state()['fast']
 act('audio');assert state()['muted']
 assert not errors,errors
 b.close()
 print('mobile controls, settings, exit and zero browser errors passed')
