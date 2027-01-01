# arsenal cards: the hand that rises out of the bar, and cards in a trade, on three phones in one online game: cards_ui.py [WxH]
import sys,time
from playwright.sync_api import sync_playwright
W,H=(int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '390x844').split('x')); bad=0; U='http://localhost:8123/?server=http://localhost:8787'
def ok(c,t):
    global bad; bad+=not c; print(('ok   ' if c else 'BAD  ')+t,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist']); E=[]
    def phone(n):
        c=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True); g=c.new_page(); g.on('pageerror',lambda e:E.append(n+' '+str(e)[:300])); g.goto(U); g.wait_for_function('window.__cl&&__cl.world',timeout=60000); time.sleep(.4); g.fill('#nm',n); g.evaluate('document.activeElement.blur()'); return g
    tap=lambda g,q: g.evaluate('q=>document.querySelector(q).click()',q)
    # --- one phone against the computer, with a hand to look at
    a=phone('Ann'); J=a.evaluate; tap(a,'[data-a=solo]'); a.wait_for_selector('[data-a=start]:not([disabled])'); J("__cl.link.send({t:'a',a:{t:'opts',o:{arms:true}}})"); time.sleep(.4); tap(a,'[data-a=start]'); a.wait_for_function("__cl.D&&!__cl.busy&&__cl.G.cur(__cl.D).id===__cl.you&&__cl.D.step==='roll'&&!__cl.D.auction",timeout=90000)
    fix=lambda js: (J("(()=>{const r=__cl.link.room,S=r.S,G=__cl.G,me=__cl.you,o=S.players.find(p=>p.id!==me);"+js+";S.ev=[];S.evMs=0;S.seq++;r.all(Date.now())})()"),time.sleep(.6))
    fix("[2,3,4].forEach(i=>S.lots[i]={o:o.id,l:2,m:false});S.hands[me]=['wreck','umbrella','train'];S.hands[o.id]=['bulb']"); h0=J("document.querySelector('#dock').offsetHeight"); tap(a,'.fan'); time.sleep(1.4)
    R=J("(()=>{const r=e=>{const q=e.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom]},d=r(document.querySelector('#dock'));return {d,c:[...document.querySelectorAll('.held .tk')].map(r),t:r(document.querySelector('#tops'))}})()"); L=R['c']; ok(len(L)==3 and min(x[0] for x in L)>-14 and max(x[2] for x in L)<W+14 and min(x[1] for x in L)>=(-2 if W>H else R['t'][3]-24),f"three cards fan out and fit the screen {[[round(v) for v in x] for x in L]}"); ok(all(x[3]>R['d'][1] and x[1]<R['d'][1] for x in L),'they stand behind the bar with your name and money'); ok('Wrecking crew' in a.inner_text('#dock') and 'Play it' in a.inner_text('#dock'),'the bar says what the card does'); ok(J("(()=>{const q=document.querySelector('#msg');return q.scrollHeight<=q.clientHeight+1&&[...document.querySelectorAll('#dock .btn')].every(e=>e.scrollWidth<=e.clientWidth+1)})()"),'and it all fits in the bar')
    J("window.__k=document.querySelector('.held button')"); hs=[]
    for i in (1,2,0): tap(a,f'.held button:nth-child({i+1})'); time.sleep(.5); hs.append(J("document.querySelector('#dock').offsetHeight"))
    ok(len(set(hs))==1,f'the bar keeps its height from card to card {hs}'); ok(J("window.__k===document.querySelector('.held button')&&__k.className==='on'"),'the cards move, they aren’t drawn again'); a.keyboard.press('Escape'); time.sleep(.6); ok(not J("!!document.querySelector('.held')") and 'Roll' in a.inner_text('.acts') and J("document.querySelector('#dock').offsetHeight")==h0,'Escape puts them back and the bar is as it was')
    tap(a,'.fan'); time.sleep(.9); J("document.querySelector('#shade').click()"); time.sleep(.6); ok(not J("!!document.querySelector('.held')"),'so does a tap beside them'); fix("S.turn=S.players.indexOf(o);S.step='manage'"); tap(a,'.fan'); time.sleep(1); ok(J("document.querySelector('#dock .main').disabled") and 'on your turn' in a.inner_text('#msg'),'on somebody else’s turn you can look, not play'); J("__cl.shut()"); time.sleep(.5)
    fix("S.turn=S.players.findIndex(p=>p.id===me);S.step='roll';S.hands[me]=['wreck']"); tap(a,'.fan'); time.sleep(1); tap(a,'#dock [data-a=t-card]'); time.sleep(.6); tap(a,"[data-a=t-who]"); time.sleep(.5); ok(J("document.querySelectorAll('.tkc.on').length")==1,'Trade puts the card you were looking at in the offer'); J("__cl.shut()"); a.context.close()
    # --- three phones: Ann offers one of hers for one of Bob's, Cat only watches
    a,z,k=phone('Ann'),None,None; tap(a,'[data-a=new]'); a.wait_for_selector('.codebox .big',timeout=30000); code=a.inner_text('.codebox .big').strip(); z,k=phone('Bob'),phone('Cat')
    for g in (z,k): tap(g,'[data-a=join]'); g.fill('#cd',code); tap(g,'[data-a=join-go]'); g.wait_for_selector('.codebox .big')
    a.wait_for_function('__cl.S.players.length==3'); a.evaluate("__cl.link.send({t:'a',a:{t:'opts',o:{arms:true}}})"); a.wait_for_function('__cl.S.opts.arms===true'); tap(a,'[data-a=start]'); [g.wait_for_function("__cl.D&&__cl.D.phase==='play'",timeout=30000) for g in (a,z,k)]
    me={n:g.evaluate('__cl.you') for n,g in (('a',a),('z',z),('k',k))}; ok(a.evaluate('__cl.D.tca')==1,'the server knows cards in a trade'); r=a.evaluate("i=>new Promise(y=>{const was=__cl.S.trades.length;__cl.link.send({t:'a',a:{t:'offer',to:i,give:{cash:100,lots:[],pass:0},get:{cash:0,lots:[],pass:0,cards:['wreck']}}});setTimeout(()=>y([was,__cl.S.trades.length]),900)})",me['z']); ok(r[0]==r[1],'asking for a card by name gets nowhere')
    ok(not E,f'no errors {E[:3]}'); b.close()
print('all good' if not bad else f'{bad} BAD'); sys.exit(1 if bad else 0)
