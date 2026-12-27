# writing a letter and a public notice, and reading one, in Safari's engine (run under xvfb-run)
import sys, time, os
sys.path.insert(0,os.path.dirname(__file__)); from wk import WK
SET=open(os.path.join(os.path.dirname(__file__),'post_set.js')).read().strip()
k=WK(390,844); bad=[]
def ok(c,t,x=''): print(('ok   ' if c else 'BAD  ')+t+('' if c else f'  {x}')); (None if c else bad.append(t))
def wait(c,t=30):
    e=time.time()+t
    while time.time()<e:
        if k.js('return !!('+c+')'): return True
        time.sleep(.2)
    return False
txt=lambda q: k.js(f"const e=document.querySelector('{q}');return e?e.innerText.trim():''"); tap=lambda q: (wait(f"document.querySelector('{q}')",9),time.sleep(.5),k.click(q),time.sleep(.3))
try:
    k.go('http://localhost:8123/'); ok(wait('window.__cl&&__cl.world',90),'the game starts'); k.js("window.CL_STILL=1;window.__e=[];addEventListener('error',e=>__e.push(e.message));addEventListener('unhandledrejection',e=>__e.push(String(e.reason)));return 1"); time.sleep(2); k.type('#nm','Sam'); k.click('[data-a=solo]'); wait("document.querySelector('[data-a=start]:not([disabled])')"); time.sleep(.6); k.click('[data-a=start]'); wait("document.querySelector('#dock')"); time.sleep(2); k.js(f"({SET})();return 1"); wait('!__cl.busy'); time.sleep(.8)
    ok(wait("document.querySelector('#nw .lt')",9),'a letter waits as an envelope'); tap('#nw .lt'); ok('Team up against Bob' in txt('.sheet .airm p'),'a tap opens it'); k.shot('/tmp/wk_read.png') if hasattr(k,'shot') else None; tap('#sh [data-a=write]'); ok(k.js("return document.activeElement.id")=='wr','writing back starts on the paper'); k.type('#wr','Deal. You pay for dinner.'); time.sleep(.3); ok(k.js("return document.querySelector('#wr').value")=='Deal. You pay for dinner.' and not k.js("return document.querySelector('#sh [data-a=post]').disabled"),'typing works'); k.shot('/tmp/wk_write.png') if hasattr(k,'shot') else None; tap('#sh [data-a=post]'); ok(wait("!document.querySelector('.sheet')",9) and k.js('return __cl.post.length')==3,'and it is sent'); ok(wait("!document.querySelector('#nw .lt')",9),'the envelope is gone')
    tap('[data-a=saymenu]'); k.shot('/tmp/wk_say.png') if hasattr(k,'shot') else None; tap('.posts [data-a=notice]'); ok('Print it for $250K' in txt('.sheet') and 'Costs $250K' in ' '.join(txt('.sheet').split()),'the notice says what it costs'); k.type('#wr','Free drinks in Paris'); time.sleep(.3); k.shot('/tmp/wk_notice.png') if hasattr(k,'shot') else None; c=k.js('return __cl.S.players.find(p=>p.id===__cl.you).cash'); tap('#sh [data-a=print-ad]'); ok(wait("(document.querySelector('#fx .paper')||{innerText:''}).innerText.includes('Free drinks in Paris')",9),'it is printed'); time.sleep(.5); k.shot('/tmp/wk_card.png') if hasattr(k,'shot') else None; ok(k.js('return __cl.S.players.find(p=>p.id===__cl.you).cash')==c-250,'and costs 250'); ok(wait("document.querySelector('#nw .nt')",12),'then it is a mark at the top left'); time.sleep(4); tap('#nw .nt'); ok('Free drinks in Paris' in txt('#sh .paper'),'that opens it again')
    E=[e for e in k.js('return window.__e') if 'ResizeObserver loop' not in e] # that one only says a measurement waits for the next frame
    ok(not E,'no errors',E)
finally: k.close()
print('all good' if not bad else f'{len(bad)} BAD'); sys.exit(1 if bad else 0)
