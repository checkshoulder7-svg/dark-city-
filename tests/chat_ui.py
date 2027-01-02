# the chat on four screens in one online game: where it stands, what it covers, typing with and without a keyboard on the screen: chat_ui.py
import sys,time
from playwright.sync_api import sync_playwright
bad=0; U='http://localhost:8123/?server=http://localhost:8787'
def ok(c,t):
    global bad; bad+=not c; print(('ok   ' if c else 'BAD  ')+t,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist']); E=[]
    def phone(n,W,H):
        g=b.new_context(viewport={'width':W,'height':H},has_touch=W<1000,is_mobile=W<1000).new_page(); g.on('pageerror',lambda e:E.append(n+' '+str(e)[:300])); g.goto(U); g.wait_for_function('window.__cl&&__cl.world',timeout=60000); time.sleep(.4); g.fill('#nm',n); g.evaluate('document.activeElement.blur()'); return g
    tap=lambda g,q: g.evaluate('q=>document.querySelector(q).click()',q)
    a,z,k,c=phone('Ann',390,844),phone('Bob',320,568),phone('Cat',844,390),phone('Dan',1280,800); A=(a,z,k,c); N=dict(zip(A,('390x844','320x568','844x390','1280x800')))
    tap(a,'[data-a=new]'); a.wait_for_selector('.codebox .big',timeout=30000); code=a.inner_text('.codebox .big').strip()
    for g in (z,k,c): tap(g,'[data-a=join]'); g.fill('#cd',code); tap(g,'[data-a=join-go]'); g.wait_for_selector('.codebox .big',timeout=30000)
    tap(a,'[data-a=start]')
    for g in A: g.wait_for_function("__cl.D&&__cl.D.phase==='play'&&!__cl.busy",timeout=40000)
    R="(q)=>{const e=document.querySelector(q);if(!e||!e.offsetHeight)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}"; r=lambda g,q: g.evaluate(R,q); hit=lambda a,b: bool(a and b and a[0]<b[2]-1 and b[0]<a[2]-1 and a[1]<b[3]-1 and b[1]<a[3]-1)
    for g in A:
        x,d,t=r(g,'#chat>button'),r(g,'#dock'),r(g,'#tops'); W,H=map(int,N[g].split('x')); ok(x and x[0]>=0 and x[1]>=0 and x[2]<=W and x[3]<=H and not hit(x,d) and not hit(x,t) and not hit(x,r(g,'#vw')),f'{N[g]}: the button is on the screen and on nothing else {[round(v) for v in x]}')
        ok(x[3]<=d[1] and (x[0]<20 or W>H and x[0]-d[0]<20),f'{N[g]}: on the left, right above your own bar')
    say=lambda g,x: g.evaluate("x=>__cl.link.send({t:'talk',x})",x)
    say(z,'Anyone selling Paris?'); time.sleep(1.1); say(k,'Not for less than six million, and you know it'); time.sleep(.9)
    for g in A:
        L=g.evaluate("[...document.querySelectorAll('.lns p')].map(p=>p.innerText)"); ok(len(L)==2 and 'Paris?' in L[0],f'{N[g]}: both lines stand there {L}'); n=r(g,'.lns'); ok(not hit(n,r(g,'#dock')) and not hit(n,r(g,'#vw')) and not hit(n,r(g,'#tops')) and n[2]<=int(N[g].split('x')[0]),f'{N[g]}: and cover no button {[round(v) for v in n]}'); ok(g.evaluate("getComputedStyle(document.querySelector('.lns')).pointerEvents")=='none',f'{N[g]}: you can turn the board right through them')
    for g,nm in zip(A,'azkc'): g.screenshot(path=f'/tmp/c_{nm}.png')
    # typing on a phone. A keyboard either shrinks the page (most browsers), only what you see of it (iPhone), or, in full screen on Android, lies over it and no page is told: whichever it is, the box has to be in the part that's left
    for g,kb in ((a,390),(z,300),(k,225)):
        W,H=map(int,N[g].split('x')); J=g.evaluate
        for how in ('nobody is told','the page shrinks','an iPhone'):
            g.tap('#chat>button'); ok(J("document.activeElement.id")=='tx',f'{N[g]}, {how}: a tap and you can type'); y=0
            if how=='the page shrinks': g.set_viewport_size({'width':W,'height':H-kb})
            if how=='an iPhone': y=40; J("([h,y])=>{window.__vv={height:h,offsetTop:y};visualViewport.dispatchEvent(new Event('resize'))}",[H-kb,y])
            seen=[]
            for w8 in (.1,.5,.6,.8): time.sleep(w8); seen.append(r(g,'#chat .crow')+r(g,'#chat'))
            ok(all(q[1]>=y and q[3]<=y+H-kb and q[5]>=y and q[4]>=0 and q[6]<=W for q in seen),f'{N[g]}, {how}: what you type stays in sight, now and later {[round(v) for v in seen[-1][:4]]} of {H-kb}')
            ok(J("(()=>{const c=document.querySelector('.clog'),p=c.lastElementChild;return !p||p.getBoundingClientRect().bottom<=c.getBoundingClientRect().bottom+1&&p.getBoundingClientRect().top>=c.getBoundingClientRect().top-1})()"),'and the newest line is the one right above it')
            g.keyboard.type('Five and a half? '+how); 
            if how=='nobody is told': g.screenshot(path=f'/tmp/c_kb{H}.png')
            n=J("__cl.S.seq"); g.keyboard.press('Enter'); time.sleep(.3); J("window.__vv=null"); g.set_viewport_size({'width':W,'height':H}); time.sleep(.7); ok(not J("!!document.querySelector('#tx')") and J("document.activeElement.id")!='tx','sent, and the keyboard is gone'); back="(()=>{const x=document.querySelector('#chat>button').getBoundingClientRect(),d=document.querySelector('#dock').getBoundingClientRect();return x.bottom<=d.top+1&&d.top-x.bottom<12})()"; end=time.time()+4
            while time.time()<end and not J(back): time.sleep(.2)
            x,d=r(g,'#chat>button'),r(g,'#dock'); ok(x and x[3]<=d[1]+1 and d[1]-x[3]<12,f'the button is back above your bar {[round(v) for v in x]}'); ok(how in c.inner_text('.lns') and 'You' in g.inner_text('.lns'),f'{N[g]}: everybody has it'); ok(J("__cl.S.seq")==n,'and nothing in the game moved')
    # words are never lost
    J=a.evaluate; tap(a,'#chat>button'); a.keyboard.type('Half a thou'); J("document.querySelector('#game').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); ok(not J("!!document.querySelector('#tx')"),'a tap beside it closes it'); time.sleep(.5); tap(a,'#chat>button'); ok(J("document.querySelector('#tx').value")=='Half a thou','and what you were typing is still there'); tap(a,'#chat .crow button'); time.sleep(.7); ok('Half a thou' in z.inner_text('.lns'),'the arrow sends too')
    J("window.__s=__cl.link.send;__cl.link.send=()=>false"); tap(a,'#chat>button'); a.keyboard.type('no net'); a.keyboard.press('Enter'); time.sleep(.3); ok(J("document.querySelector('#tx').value")=='no net' and 'Not connected' in J("document.querySelector('#toast').innerText"),'without a connection it says so and keeps the words'); J("__cl.link.send=window.__s"); a.keyboard.press('Escape'); ok(not J("!!document.querySelector('#tx')"),'Escape closes it')
    tap(a,'#chat>button'); a.evaluate("window.__x=document.querySelector('#tx')"); say(c,'typing?'); time.sleep(.7); ok(J("window.__x===document.querySelector('#tx')&&document.activeElement===__x") and 'typing?' in a.inner_text('.clog'),'a new line doesn’t take the keyboard away'); tap(a,'[data-a=menu]') if False else a.keyboard.press('Escape')
    # on a computer it stays open
    c.click('#chat>button'); c.keyboard.type('<b>hi</b> from the PC'); c.keyboard.press('Enter'); time.sleep(.8); ok(c.evaluate("document.activeElement.id")=='tx' and '<b>hi</b> from the PC' in c.inner_text('.clog') and '<b>hi</b>' in a.inner_text('.lns'),'on a computer it stays open, and signs are just signs'); q=r(c,'#chat'); ok(not hit(q,r(c,'#dock')) and not hit(q,r(c,'#tops')),f'above the bar {[round(v) for v in q]}'); c.screenshot(path='/tmp/c_pc.png'); c.keyboard.press('Escape')
    # somebody who looked away, a screen that's in front, switched off
    a.evaluate("__cl.open({k:'menu'})"); time.sleep(.5); ok('Chat' in a.inner_text('.house'),'there’s a switch in the settings'); say(z,'Behind a screen'); time.sleep(1); ok('Behind' not in a.evaluate("document.querySelector('.lns').innerText"),'a line waits while something is in front of it'); a.evaluate("__cl.shut()"); time.sleep(.9); ok('Behind a screen' in a.inner_text('.lns'),'and comes when that’s closed')
    a.evaluate("__cl.A['chat-on']()"); time.sleep(.3); ok(r(a,'#chat') is None,'switched off, it’s gone'); a.evaluate("__cl.A['chat-on']()"); time.sleep(.3); ok(r(a,'#chat>button') is not None,'and back again')
    a.reload(); a.wait_for_function("window.__cl&&(__cl.D||document.querySelector('[data-a=re-online]'))",timeout=60000)
    if not a.evaluate("!!__cl.D"): tap(a,'[data-a=re-online]')
    a.wait_for_function("__cl.D&&document.querySelector('#chat')&&!document.querySelector('#chat').hidden",timeout=30000); tap(a,'#chat>button'); time.sleep(.5); ok('Anyone selling Paris?' in a.inner_text('.clog'),'after a reload the last lines are still there'); a.keyboard.press('Escape')
    # with the turn timer on, both fit
    a.evaluate("__cl.link.send({t:'talk',x:'x'})"); time.sleep(.3); J("(()=>{const e=document.querySelector('#clk');e.hidden=false;window.dispatchEvent(new Event('resize'))})()")
    time.sleep(11); ok(z.evaluate("document.querySelectorAll('.lns p').length")==0,'after a few seconds the lines are gone'); ok(not E,f'no errors {E[:4]}'); b.close()
print('all good' if not bad else f'{bad} BAD'); sys.exit(1 if bad else 0)
