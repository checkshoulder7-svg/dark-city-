# Playing in the same room: every phone is a browser of its own on a network of its own, on a Wi-Fi without internet (room.sh), and what one phone shows is what the other one's camera sees.
# bash tests/room.sh up; python3 tests/room.py [scenes,...]; bash tests/room.sh down
# Without the lab, or with PLAIN=1 in front, the phones are all in one computer's browser, and the scenes about networks are left out. `met` needs the online test server and only works that way.
import sys,base64,time,subprocess,os; from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); LAB=os.path.exists('/tmp/room/chrome-a.sh') and not os.environ.get('PLAIN'); W,H=390,760; bad=0; E=[]
def ok(c,t):
    global bad; bad+=not c; print(('ok   ' if c else 'BAD  ')+t,flush=True); return c
def net(*a): subprocess.run(['bash',HERE+'/room.sh',*a],check=True)
CAM="""(()=>{const c=document.createElement('canvas');c.width=1280;c.height=960;const x=c.getContext('2d');let i=null;const d=()=>{x.fillStyle='#3a3a40';x.fillRect(0,0,1280,960);if(!i)return;x.save();x.translate(640,480);x.rotate(.06);const h=820,w=h*i.width/i.height;x.drawImage(i,-w/2,-h/2,w,h);x.restore()};d();setInterval(d,50);navigator.mediaDevices.getUserMedia=async()=>{window.__asked=(window.__asked||0)+1;return c.captureStream(20)};window.__see=src=>{if(!src){i=null;return}const n=new Image();n.src=src;return new Promise(r=>n.onload=()=>{i=n;d();r()})}})()"""
SIGHT="(()=>{let v='visible';Object.defineProperty(document,'visibilityState',{get:()=>v});window.__put=x=>{v=x;document.dispatchEvent(new Event('visibilitychange'))}})();"
KIND="Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget,{type:sessionStorage.net||'%s'}),configurable:true});"
class Phone:
    def __init__(s,p,n,name,flags=(),kind='wifi',port=8123,extra=''):
        s.p,s.n,s.name=p,n,name; s.b=p.chromium.launch(executable_path=f'/tmp/room/chrome-{n}.sh' if LAB else '/usr/bin/google-chrome',args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',*flags])
        s.c=s.b.new_context(viewport={'width':W,'height':H},device_scale_factor=2,has_touch=True,is_mobile=True,permissions=['camera']); s.c.add_init_script('window.CL_STILL=1;'+CAM+';'+SIGHT+(KIND%kind)+extra); s.url=f'http://localhost:{port}/'; s.new('?server=http://localhost:1')
    def new(s,at=''): # the page, fresh, the way it is after the phone threw it away
        if hasattr(s,'g'): s.g.close()
        s.g=s.c.new_page(); s.g.on('pageerror',lambda e:E.append(s.name+': '+str(e))); s.g.goto(s.url+(at or '?server=http://localhost:1')); s.g.wait_for_selector('#nm') if ':8124' in s.url else s.g.wait_for_function('window.__cl'); return s
    def js(s,x): return s.g.evaluate(x)
    def tap(s,a): s.g.wait_for_selector(f'[data-a="{a}"]',timeout=9000); s.g.wait_for_timeout(380); s.g.click(f'[data-a="{a}"]')
    def until(s,x,t=9): # seconds until this is so, or None
        t0=time.time()
        while time.time()-t0<t:
            try:
                if s.js(x): return round(time.time()-t0,1)
            except Exception: pass # the page is just being loaded again
            time.sleep(.05)
    def named(s): s.g.fill('#nm',s.name); s.js('document.activeElement.blur()')
    def see(s,o): # this phone's camera is pointed at the code on that one
        if o is None: return s.js('__see(null)')
        q=o.g.locator('.qr').bounding_box(); k=q['width']*.1; x,y=max(0,q['x']-k),max(0,q['y']-k)
        s.js("__see('data:image/png;base64,%s')"%base64.b64encode(o.g.screenshot(clip={'x':x,'y':y,'width':min(W-x,q['width']+2*k),'height':min(H-y,q['height']+2*k)})).decode())
    def host(s): s.tap('lan'); s.tap('lan-host'); s.g.wait_for_selector('.qr',timeout=15000)
    def scan(s,o): # joins, up to the moment its camera sees the other phone's code
        if s.js("__cl.screen")=='home': s.tap('lan')
        s.see(None); s.tap('lan-join'); s.g.wait_for_function("__cl.screen==='scan'&&document.querySelector('video')&&document.querySelector('video').videoWidth",timeout=12000); s.see(o); return time.time()
    def title(s): return s.g.inner_text('h2') if s.g.locator('h2').count() else ''
    def text(s): return ' '.join(s.g.inner_text('#app').split())
    def close(s): s.b.close()
IN="__cl.link&&__cl.link.kind==='guest'&&__cl.S&&['lobby','game'].includes(__cl.screen)"
def first(h,f): # two phones that have never met
    h.see(None); f.scan(h); t=time.time(); a=f.until("document.querySelector('.qr')",6); ok(a is not None and f.title()=='Show them this',f'{f.name} is new to {h.name}: shows a code of its own after {a} s'); b=h.until("__cl.screen==='scan'",8); ok(b is not None,f'{h.name} notices and opens the camera by itself after {b} s'); h.see(f); c=f.until(IN,9); return ok(c is not None,f'and with the second scan {f.name} is in after {c} s')
def again(h,f,what='knows them'): # one scan
    f.scan(h); c=f.until(IN,9); return ok(c is not None,f'{h.name} {what}: {f.name} is in with one scan after {c} s')
def code(h): h.g.wait_for_selector('.qr',timeout=12000); time.sleep(.3)
def play(P,n=14): # everybody plays for a while
    for _ in range(n*6):
        for q in P: q.js("(()=>{const S=__cl.S;if(!S||S.phase!=='play')return;const c=S.players[S.turn],d=S.dues[0],me=__cl.you,s=a=>__cl.link.send({t:'a',a});if(d&&d.who===me)return s({t:'settle'});if(S.claims&&S.claims.some(x=>x.to===me))return s({t:'collect',id:S.claims.find(x=>x.to===me).id});if(S.auction)return s({t:'nobid'});if(c.id!==me)return;s({t:{roll:'roll',buy:'buy',manage:'end'}[S.step]||'end'})})()")
        time.sleep(.08)
same=lambda P:len({q.js('JSON.stringify([__cl.S.seq,__cl.S.players.map(p=>p.cash)])') for q in P})==1

def s_day(p): # a whole evening on one Wi-Fi
    a,b,c=[Phone(p,n,x) for n,x in (('a','Ana'),('b','Bo'),('c','Cy'))]; [q.named() for q in (a,b,c)]
    a.host(); ok(a.js("__cl.link.kind")=='lan','no internet, so the phones connect directly'); ok('Same room' in a.text(),'the host is told what to do on the other phone')
    first(a,b); ok(a.until("document.querySelector('.qr')&&document.querySelectorAll('.increw span').length===2",4) is not None,'the host sees who is in, and has a new code up for the next one'); a.g.screenshot(path='/tmp/room/in.png')
    first(a,c); a.until("document.querySelectorAll('.increw span').length===3",4); a.tap('lan-back'); a.tap('start'); [q.g.wait_for_selector('#dock',timeout=9000) for q in (a,b,c)]; play((a,b,c)); time.sleep(3); ok(same((a,b,c)),f"they play, and it's the same game on all three (step {a.js('__cl.S.seq')})")
    ok([len(q.js("JSON.parse(localStorage['cl.crew']||'[]')")) for q in (a,b,c)]==[2,2,2],'everybody knows everybody now')
    # one of them loses the game, and the others play on while it comes back
    me=b.js('__cl.you'); b.new(); a.g.wait_for_timeout(1500); a.js("__cl.A.menu()"); a.tap('lan-add'); code(a); q=a.js('__cl.inv.code'); play((c,),4); a.js("__cl.link.send({t:'a',a:{t:'roll'}})"); time.sleep(1); ok(a.js('__cl.inv&&__cl.inv.code')==q and a.js("!!document.querySelector('.qr')"),'the code stays up while the game goes on')
    again(a,b); ok(b.js('__cl.you')==me and b.js("__cl.S.phase")=='play','back in the same seat, in the middle of the game'); ok(a.until("__cl.screen==='game'",4) is not None,'and the host is back in the game by itself')
    # the phone that hosts loses the page: everybody has to come back
    n=a.js('__cl.S.seq'); a.new(); t=a.until("document.querySelector('.qr')",9); ok(t is not None and a.js('__cl.S.seq')>=n,f'the host comes back to the game with the code up after {t} s'); ok(b.until("document.querySelector('[data-a=rejoin]')",45) is not None,'the others are told the host is gone, with a button to scan again')
    b.see(None); b.g.click('[data-a=rejoin]'); b.g.wait_for_function("__cl.screen==='scan'&&document.querySelector('video')&&document.querySelector('video').videoWidth",timeout=15000); b.see(a); t=b.until(IN,9); ok(t is not None,f'Bo is back with one scan after {t} s'); time.sleep(1.2); code(a); c.js("__cl.A['leave-now']()"); again(a,c); a.until("__cl.screen==='game'",5); play((a,b,c),5); time.sleep(3); ok(same((a,b,c)),'and the game goes on')
    # the next evening, other way round
    for q in (b,c,a): q.js("__cl.A['leave-now']()")
    time.sleep(.6); b.g.wait_for_selector('.home'); b.host(); again(b,a); time.sleep(1.2); code(b); again(b,c); ok(b.js('__cl.S.players.length')==3,'next time somebody else hosts, and one scan each is enough'); [q.close() for q in (a,b,c)]
def s_mobile(p): # mobile data left on, which is what Android does on a Wi-Fi without internet
    a,b=Phone(p,'a','Ana'),Phone(p,'b','Bo',kind='cellular'); [q.named() for q in (a,b)]; net('mobile','b')
    try:
        a.host(); b.scan(a); t=b.until("document.querySelector('.steps')",14); x=b.text(); ok(t is not None and x.index('This phone is on mobile data')<x.index('Wi‑Fi keeps phones apart'),f'nothing gets through, and after {t} s Bo is told to turn mobile data off'); b.g.screenshot(path='/tmp/room/mobile.png')
    finally: net('nomobile','b')
    b.js("navigator.connection.type='wifi';navigator.connection.dispatchEvent(new Event('change'))"); t=b.until("document.querySelector('.qr')",15); ok(t is not None,f'mobile data off, and it carries on by itself after {t} s'); a.until("__cl.screen==='scan'",9); a.see(b); t=b.until(IN,9); ok(t is not None,f'in after {t} s'); b.close(); a.close()
    a,b=Phone(p,'a','Ana',kind='cellular'),Phone(p,'b','Bo'); [q.named() for q in (a,b)]; a.host(); ok('Turn mobile data off' in a.text(),'a host on mobile data is warned before anybody scans'); a.g.screenshot(path='/tmp/room/warn.png'); q=a.js('__cl.inv.code'); a.js("navigator.connection.type=sessionStorage.net='wifi';navigator.connection.dispatchEvent(new Event('change'))"); ok(a.until(f"document.querySelector('.qr')&&__cl.inv&&__cl.inv.code!=={q!r}&&!document.querySelector('.warn')",9) is not None,'turned off: there is a new code and the warning is gone'); first(a,b); a.close(); b.close()
def s_wait(p): # slow people
    a,b=Phone(p,'a','Ana'),Phone(p,'b','Bo'); [q.named() for q in (a,b)]; a.host(); time.sleep(200); f=b; f.scan(a); ok(f.until("document.querySelector('.qr')",6) is not None,'a code that has been up for more than three minutes still works'); a.until("__cl.screen==='scan'",9); time.sleep(75); a.see(b); t=b.until(IN,9); ok(t is not None,f'and it was scanned back after more than a minute: in after {t} s'); a.close(); b.close()
def s_crowd(p): # everybody scans at the same moment, which is what people do
    a,b,c=[Phone(p,n,x) for n,x in (('a','Ana'),('b','Bo'),('c','Cy'))]; [q.named() for q in (a,b,c)]; a.see(None); a.host()
    for q in (b,c): q.tap('lan'); q.see(None); q.tap('lan-join'); q.g.wait_for_function("__cl.screen==='scan'&&document.querySelector('video')&&document.querySelector('video').videoWidth",timeout=12000)
    b.see(a); c.see(a); [q.until("document.querySelector('.qr')",6) for q in (b,c)]; t=a.until("__cl.screen==='scan'",8); ok(t is not None,f'two new phones at once: the camera opens after {t} s'); a.see(b); t=b.until(IN,9); time.sleep(1.3); ok(t is not None and a.js("__cl.screen")=='scan' and 'next one' in a.text(),f'Bo is in after {t} s, and the camera stays on for the next one'); a.g.screenshot(path='/tmp/room/next.png'); a.see(c); t=c.until(IN,9); ok(t is not None,f'Cy is in after {t} s'); t=a.until("__cl.screen==='lan'&&document.querySelector('.qr')&&document.querySelectorAll('.increw span').length===3",5); ok(t is not None,'then the code comes back, with all three on it')
    a.js("__cl.A['leave-now']()"); [q.g.wait_for_selector('.home',timeout=9000) for q in (a,b,c)]; a.host()
    for q in (b,c): q.tap('lan'); q.see(None); q.tap('lan-join'); q.g.wait_for_function("__cl.screen==='scan'&&document.querySelector('video')&&document.querySelector('video').videoWidth",timeout=12000)
    b.see(a); c.see(a); t=[q.until(IN,9) for q in (b,c)]; ok(None not in t,f'next time, both at once with one scan each: in after {t} s'); time.sleep(1.5); ok(a.js("__cl.screen")=='lan' and a.js('__cl.S.players.length')==3 and a.js("!!document.querySelector('.qr')"),'and the host has the code up all along'); [q.close() for q in (a,b,c)]
def s_mix(p): # the wrong code at the wrong moment
    a,b,c=[Phone(p,n,x) for n,x in (('a','Ana'),('b','Bo'),('c','Cy'))]; [q.named() for q in (a,b,c)]; a.host(); first(a,c); c.js("__cl.A['leave-now']()"); time.sleep(1.5); code(a)
    b.scan(a); b.until("document.querySelector('.qr')",6); a.until("__cl.screen==='scan'",8); a.js("__cl.A['lan-back']()"); time.sleep(.5); a.tap('lan-add'); code(a); a.see(None); a.tap('lan-scan'); time.sleep(.6); a.see(b); t=a.until("document.querySelector('#toast').innerText.includes('older code')",6); ok(t is not None and a.js("!!document.querySelector('.qr')"),'the host started over in between: told to let them scan the new code')
    a.see(None); b.js("__cl.A.lan()"); b.scan(a); b.until("document.querySelector('.qr')",6); time.sleep(.3); c.g.wait_for_selector('.home'); c.scan(a) if a.js("!!document.querySelector('.qr')") else None; t=c.until(IN,9); ok(t is not None,f'a new phone and one it knows scan the same code: the one it knows is in after {t} s'); a.until("__cl.screen==='scan'",8); a.see(b); t=b.until(IN,9); ok(t is not None,f'and the new one is scanned back, without having to start over: in after {t} s'); a.close(); b.close(); c.close()
def s_fresh(p): # after a look at the phone's settings, or with "Show a new code", the page starts again and the game it was setting up is still there
    a,b=Phone(p,'a','Ana'),Phone(p,'b','Bo'); [q.named() for q in (a,b)]; a.host(); a.tap('lan-back'); a.g.wait_for_selector('.seats'); a.tap('bot'); a.until('__cl.S.players.length===2',4); a.js("__cl.link.send({t:'a',a:{t:'opts',o:{timer:60}}})"); a.tap('lan-add'); code(a); old=a.js('__cl.inv.code'); a.js('window.__same=1')
    a.tap('stuck'); a.g.wait_for_selector('.steps'); a.tap('lan-again'); t=a.until(f"!window.__same&&document.querySelector('.qr')&&__cl.inv&&__cl.inv.code!=={old!r}",12); ok(t is not None and a.js('[__cl.S.players.length,__cl.S.opts.timer]')==[2,60],f'"Show a new code": a fresh page after {t} s, with the computer player and the timer still there')
    old=a.js('__cl.inv.code'); a.js('window.__same=1'); a.js("__put('hidden')"); time.sleep(4.6); a.js("__put('visible')"); t=a.until(f"!window.__same&&document.querySelector('.qr')&&__cl.inv&&__cl.inv.code!=={old!r}",12); ok(t is not None and a.js('[__cl.S.players.length,__cl.S.opts.timer]')==[2,60],f'back from the settings: the same, after {t} s'); first(a,b); time.sleep(1.5); code(a)
    old=a.js('__cl.inv.code'); a.js('window.__same=1'); a.js("__put('hidden')"); time.sleep(4.6); a.js("__put('visible')"); t=a.until(f"document.querySelector('.qr')&&__cl.inv&&__cl.inv.code!=={old!r}",12); ok(t is not None and a.js('window.__same')==1 and a.js('__cl.S.players.filter(p=>!p.bot&&!p.away).length')==2,'with somebody in already there is only a new code, and nobody is thrown out'); a.close(); b.close()
def s_link(p): # the host's code, read by the phone's own camera: that opens the page with the code in its address
    a,b,c=[Phone(p,n,x) for n,x in (('a','Ana'),('b','Bo'),('c','Cy'))]; [q.named() for q in (a,b)]; a.host(); first(a,b); b.js("__cl.A['leave-now']()"); time.sleep(1.5); code(a)
    h=a.js('__cl.inv.code'); h=h[h.index('#'):]; b.new(h); t=b.until(IN,9); ok(t is not None,f'a phone it knows opens the link: in after {t} s without a tap'); ok(b.js('location.hash')=='','and the code is gone from the address'); time.sleep(1.3); code(a); a.see(None)
    h=a.js('__cl.inv.code'); h=h[h.index('#'):]; c.new(h); ok(c.until("document.querySelector('[data-a=near-go]')",6) is not None,'somebody who has never opened the game is asked for a name first'); c.g.screenshot(path='/tmp/room_name.png'); c.g.fill('#nm','Cy'); c.tap('near-go'); ok(c.until("document.querySelector('.qr')",8) is not None,'then shows a code'); a.until("__cl.screen==='scan'",8); a.see(c); t=c.until(IN,9); ok(t is not None,f'in after {t} s')
    time.sleep(1.5); b.js("__cl.A['leave-now']()"); time.sleep(.8); code(a); h=a.js('__cl.inv.code'); b.js(f"location.hash={h[h.index('#'):]!r}"); t=b.until(IN,9); ok(t is not None,f'with the game already open it works too: in after {t} s'); [q.close() for q in (a,b,c)]
def s_met(p): # playing one game online is enough to know each other
    a,b=Phone(p,'a','Ana'),Phone(p,'b','Bo'); [q.new('?server=http://localhost:8787') for q in (a,b)]; [q.named() for q in (a,b)]; a.host(); ok(a.js('__cl.link.kind')=='online','with internet it is an online game'); b.scan(a); t=b.until("__cl.link&&__cl.link.kind==='online'&&__cl.screen==='lobby'",9); ok(t is not None,f'in with one scan after {t} s'); ok(a.until("document.querySelectorAll('.increw span').length===2",4) is not None,'and the host sees it'); time.sleep(.5)
    ok([len(q.js("JSON.parse(localStorage['cl.crew']||'[]')")) for q in (a,b)]==[1,1],'both phones remember each other'); b.js("__cl.A['leave-now']()"); time.sleep(.5); a.tap('direct'); ok(a.until("__cl.link&&__cl.link.kind==='lan'&&document.querySelector('.qr')",9) is not None,'"No internet?" turns it into a direct game'); again(a,b); a.close(); b.close()
    a,b,c=[Phone(p,n,x) for n,x in (('a','Ana'),('b','Bo'),('c','Cy'))]; [q.new('?server=http://localhost:8787') for q in (a,b,c)]; [q.named() for q in (a,b,c)]; a.host(); b.scan(a); b.until("__cl.screen==='lobby'",9); a.tap('direct'); ok(a.until("document.querySelector('.sheet')",3) is not None and 'scan again' in a.text(),'with somebody in already it asks first'); a.g.screenshot(path='/tmp/room_sure.png'); a.tap('shut'); ok(a.js("__cl.link.kind")=='online' and a.js("!!document.querySelector('.qr')"),'"Stay online" changes nothing'); a.tap('lan-back'); a.g.wait_for_selector('.seats'); a.tap('scan-me'); a.g.wait_for_selector('.qr'); c.scan(a); ok(c.until("__cl.screen==='lobby'&&__cl.S.players.length===3",9) is not None,'the code is there from the waiting room too'); a.tap('lan-back'); a.tap('start'); ok(None not in [q.until("__cl.screen==='game'",9) for q in (a,b,c)],'and the game starts for everybody'); [q.close() for q in (a,b,c)]
    a=Phone(p,'a','Ana'); a.new('?server=http://localhost:1&g=ABCD') if a.named() else None; a.js("localStorage['cl.name']=JSON.stringify('Ana')"); a.new('?server=http://localhost:1&g=ABCD'); ok(a.until("document.querySelector('[data-a=lan-join]')",10) is not None and 'may have no internet' in a.text(),'a phone without internet that scanned an online code is told so'); ok(a.js("!document.querySelector('#net')"),'with nothing lying over it'); a.g.screenshot(path='/tmp/room_noint.png'); a.close()
    a=Phone(p,'a','Ana',extra="window.WebSocket=class extends EventTarget{constructor(){super();this.readyState=3;setTimeout(()=>this.onclose&&this.onclose({}),50)}close(){}send(){}};"); a.new('?server=http://localhost:8787'); a.named(); a.tap('lan'); a.tap('lan-host'); ok(a.until("document.querySelector('[data-a=direct-now]')",12) is not None and a.js("!document.querySelector('#net')"),'a host whose line to the server stays dead is offered to do without it'); a.g.screenshot(path='/tmp/room_nosrv.png'); a.tap('direct-now'); ok(a.until("__cl.link&&__cl.link.kind==='lan'&&document.querySelector('.qr')",9) is not None,'and that gives a code'); a.close()
def s_both(p): # both phones host, and the scanner is pointed at that
    a,b=Phone(p,'a','Ana'),Phone(p,'b','Bo'); [q.named() for q in (a,b)]; a.host(); b.host(); a.see(b); a.tap('lan-scan'); ok(a.until("document.querySelector('#toast').innerText.includes('hosting too')",6) is not None,'two hosts: told that one of them joins'); a.close(); b.close()
def s_names(p): # a browser that won't let a page choose the names of its connection, which Chrome has announced
    a,b=Phone(p,'a','Ana'),Phone(p,'b','Bo',flags=('--force-fieldtrials=WebRTC-NoSdpMangleUfrag/Enabled/',)); [q.named() for q in (a,b)]; a.host(); first(a,b); time.sleep(1); b.js("__cl.A['leave-now']()"); time.sleep(1); code(a); first(a,b); a.close(); b.close()
def s_old(p): # one phone still has an older version: bash tests/room.sh serve a FOLDER_OF_THE_OLD_SITE 8124
    a,b=Phone(p,'a','Ana',port=8124),Phone(p,'b','Bo'); [q.named() for q in (a,b)]; a.tap('lan'); a.tap('lan-host'); a.tap('lan-add'); a.g.wait_for_selector('.qr'); time.sleep(.3); b.scan(a); b.until("document.querySelector('.qr')",6); a.see(b); a.g.click('[data-a=lan-scan]'); t=b.until(IN,12); ok(t is not None,f'a host with version 28 lets version 29 in, with two scans, after {t} s'); a.close(); b.close()
def s_17(p): # what Android 17 with Chrome is told. (It can't be blocked here for real: a phone that can't be reached stands in for it)
    U="const v=navigator.userAgentData;Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36'});Object.defineProperty(navigator,'userAgentData',{value:{brands:[{brand:'Google Chrome',version:'159'}],getHighEntropyValues:async()=>({platformVersion:'17.0.0',fullVersionList:[{brand:'Google Chrome',version:'159.0.1.2'}]})}});"
    a,b=Phone(p,'a','Ana'),Phone(p,'b','Bo',extra=U); [q.named() for q in (a,b)]; a.host(); net('mobile','b')
    try: b.scan(a); b.until("document.querySelector('.steps')",14); x=b.text(); ok('Android 17 keeps Chrome off the Wi‑Fi until you allow it. In your phone’s settings: Apps, Chrome, Permissions, Nearby devices, Allow' in x and x.index('Android 17')<x.index('Mobile data is still on'),'Android 17: told first where to allow it'); b.g.screenshot(path='/tmp/room/17.png'); b.js("navigator.clipboard.writeText=async t=>{window.__c=t}"); b.tap('lan-facts'); time.sleep(.4); print('     '+b.js('__c').replace('\n','\n     '))
    finally: net('nomobile','b')
    a.close(); b.close()
S={k[2:]:v for k,v in list(globals().items()) if k.startswith('s_')}
if __name__=='__main__':
    with sync_playwright() as p:
        for k in (sys.argv[1].split(',') if len(sys.argv)>1 else ['day','crowd','mix','fresh','link','both','names',*(['mobile','17'] if LAB else ['met']),'wait']):
            print('--',k,flush=True)
            try: S[k](p)
            except Exception as e: ok(False,f'{k}: {str(e)[:300]}')
    ok(not E,f'no errors on any page {E[:4]}'); print('all good' if not bad else f'{bad} BAD')
