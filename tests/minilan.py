# minimizing in a same Wi-Fi game (no server at all): minilan.py [seconds,...] [guest,host,killhost]
import sys,time; from playwright.sync_api import sync_playwright; from freeze import Phone; from mini import st,msg,talks
bad=0
def ok(c,t):
    global bad; bad+=not c; print(('ok   ' if c else 'BAD  ')+t,flush=True)
A=sys.argv[1:]; secs=[int(x) for x in (A[0] if A else '8,40,150').split(',')]; who=(A[1] if len(A)>1 else 'guest,host,killhost').split(',')
def add(h,g):
    h.js("void __cl.A['lan-add']()"); h.g.wait_for_function("document.querySelector('.qr')&&__cl.inv",timeout=15000); c=h.js('__cl.inv.code'); g.js("void __cl.A['lan-join']()"); g.g.wait_for_function("!!__cl.scan.got",timeout=9000); time.sleep(.5); g.js(f"__cl.scan.got({c!r}).then(()=>1)"); g.g.wait_for_function("__cl.inv&&document.querySelector('.qr')"); r=g.js('__cl.inv.code'); h.js("void __cl.A['lan-scan']()"); time.sleep(.5); h.js(f"__cl.scan.got({r!r}).then(()=>1)"); g.g.wait_for_selector('.seats',timeout=15000); h.js("__cl.A['lan-back']()"); h.g.wait_for_selector('.seats')
def once(h,g): # they know each other: one code is enough
    c=h.js('__cl.inv.code'); g.g.wait_for_function("!!(window.__cl&&__cl.scan.got)",timeout=15000); time.sleep(.5); g.js(f"__cl.scan.got({c!r}).then(()=>1)")
def table(p):
    h,g=Phone(p,'Ann').open(),Phone(p,'Bob').open()
    for x,n in ((h,'Ann'),(g,'Bob')): x.g.fill('#nm',n); x.js("document.activeElement.blur()"); x.js("__cl.A.lan()")
    h.js("__cl.A['lan-direct']()"); add(h,g); h.js("document.querySelector('[data-a=start]').click()"); [x.g.wait_for_selector('#dock') for x in (h,g)]; time.sleep(1.5); return h,g
if __name__=='__main__':
    with sync_playwright() as p:
        for w in who:
            for s in secs:
                h,g=table(p); me,ot=(g,h) if w=='guest' else (h,g); print(f'-- {w} away {s} s'); b=ot.js(st); me.away(); time.sleep(min(3,s)); print('     the other phone:',repr(msg(ot))); time.sleep(max(0,s-3)); print('     and then:',repr(msg(ot)),repr(ot.js("(document.querySelector('#net')||{}).textContent||''")))
                if w=='killhost':
                    me.killed(); me.open(); t=me.until("__cl.S&&__cl.S.phase==='play'&&__cl.screen==='lan'&&document.querySelector('.qr')",12); ok(t is not None,f'the host is straight back in the game, with the code up, after {t} s'); t=ot.until("document.querySelector('[data-a=rejoin]')",45); ok(t is not None,'the other phone is told, with a button to scan again'); ot.js("setTimeout(()=>__cl.A.rejoin())"); time.sleep(1.5); once(me,ot); t=ot.until("__cl.S&&__cl.S.phase==='play'&&__cl.screen==='game'",12); ok(t is not None,f'and is back with that one scan'); t=me.until("__cl.screen==='game'",6); ok(t is not None,'the host goes on by itself'); h.close(); g.close(); continue
                me.back(); r=talks(me,ot,6); ok(r is not None and r<6,f'talking again after {r} s, nothing scanned'); r=talks(ot,me,6); ok(r is not None and r<6,f'and the other way after {r} s'); time.sleep(.8); q=me.js(st); ok(q['seq']==ot.js(st)['seq'] and not any(q['away']) and all(x.js("__cl.screen=='game'&&!document.querySelector('#net')") for x in (h,g)),'same table on both, nobody marked away')
                T=h if h.js("__cl.S.players[__cl.S.turn].id===__cl.you") else g; n=T.js('__cl.S.seq'); T.js("__cl.S.step==='roll'&&__cl.link.send({t:'a',a:{t:'roll'}})"); time.sleep(1); ok(h.js('__cl.S.seq')==g.js('__cl.S.seq') and (h.js('__cl.S.seq')>n or h.js('__cl.S.step')!='roll'),'and the game goes on'); ok(not h.errs and not g.errs,'no errors '+str(h.errs+g.errs)); h.close(); g.close()
    print('all good' if not bad else f'{bad} BAD')
