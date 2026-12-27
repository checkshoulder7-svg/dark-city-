# The connection code (src/rtc.js) by itself, on the Wi-Fi without internet of room.sh: who gets in with one scan, and what happens when everybody scans at the same moment
# bash tests/room.sh up; python3 tests/rtc.py [part of a name]
import sys,time,os; from playwright.sync_api import sync_playwright
F='http://localhost:8123/version.json'; SRC=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../src/rtc.js')).read(); bad=0; only=sys.argv[1] if len(sys.argv)>1 else ''
REFUSE='--force-fieldtrials=WebRTC-NoSdpMangleUfrag/Enabled/'
def ok(c,t):
    global bad; bad+=not c; print(('ok   ' if c else 'BAD  ')+t,flush=True)
LOAD="src=>import(URL.createObjectURL(new Blob([src],{type:'text/javascript'}))).then(m=>{window.R=m;window.L=[];window.T0=performance.now();window.log=(...a)=>L.push(Math.round(performance.now()-T0)+' '+a.join(' '))})"
MADE_UP="n=>[...Array(n)].map(()=>{let s='';for(const b of crypto.getRandomValues(new Uint8Array(32)))s+=String.fromCharCode(b);return btoa(s).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=/g,'')})"
def go(name,friends=1,known=(),names=None,others=0,refuse='',wait=0,back=(),after=2.5):
    # friends: how many knock at once. known: which of them the host has met. names: which of them think so (the same ones, normally). others: how many more it has met, all ahead of them. back: whose codes it scans back, in that order
    if only not in name: return
    names=known if names is None else names
    with sync_playwright() as p:
        def browser(n,args=[]): return p.chromium.launch(executable_path=f'/tmp/room/chrome-{n}.sh',args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']+args)
        def page(b,n): g=b.new_context(permissions=['camera']).new_page(); g.on('pageerror',lambda e:print('   ERR',n,str(e)[:200])); g.goto(F); g.evaluate(LOAD,SRC); return g
        A=browser('a',[REFUSE] if 'host' in refuse else []); BC=[browser(n,[REFUSE] if 'friend' in refuse else []) for n in 'bc'[:min(2,friends)]]; h=page(A,'host'); P=[page(BC[i%len(BC)],f'friend {i}') for i in range(friends)]
        fp=[g.evaluate("R.who().then(x=>x.fp)") for g in P]; K=h.evaluate(MADE_UP,others)+[fp[i] for i in known]
        code=h.evaluate("async k=>{window.IN=[];window.i=await R.invite(k,x=>log('says',x),d=>{IN.push(d);log('in');d.ch.send('welcome');d.ch.onmessage=e=>log('got',e.data)});return i.code}",K); time.sleep(1+wait); t0=h.evaluate("performance.now()-T0")
        J="async([s,names,n])=>{const o=R.read(s);window.o=o;window.go=async names=>{window.k=await R.knock(o,names);k.ch.then(c=>{log('in');c.onmessage=e=>log('got',e.data);c.send('hello '+n)});return k.code};return go(names)}"
        for i,g in enumerate(P): g.evaluate(f"([s,names,n])=>{{window.r=({J})([s,names,n])}}",[code,i in names,i]) # all at once, nobody waits for anybody
        t=time.time(); time.sleep(after); got=lambda i:P[i].evaluate("L.some(x=>x.includes('got welcome'))") and h.evaluate(f"L.some(x=>x.includes('got hello {i}'))")
        want=[i for i in known if i in names and refuse!='friend']; ok(all(got(i) for i in want),f"{name}: {len(want)} of {friends} in with one scan"+(f", after {max(float(P[i].evaluate('L.find(x=>x.includes(`got welcome`))').split()[0]) for i in want)-min(float(P[i].evaluate('L.length&&L[0]').split()[0]) for i in want):.0f} ms apart" if want and all(got(i) for i in want) else '')+f" | host {h.evaluate('L')[:9]} {h.evaluate('i.about()')}")
        for i in back:
            if i in names and not refuse: P[i].evaluate("async()=>{k.end();window.r=go(false);await r}"); time.sleep(1.2) # it thought the host knew it: gives up on that and shows its code
            r=h.evaluate("async s=>!!await i.answer(R.read(s))",P[i].evaluate("window.r")); time.sleep(1.5)
            if refuse=='host' and want: ok(not r and not got(i),'     friend 1 is told to scan the next code: this one had only one door'); continue
            ok(r and got(i),f"     friend {i} scanned back, {h.evaluate('i.waiting()')} more waiting"); 
            if not got(i): print('       ',h.evaluate('L')[-6:],h.evaluate('i.about()'),P[i].evaluate('L'),P[i].evaluate('k.heard()'),P[i].evaluate('[k.pc.iceConnectionState,k.pc.connectionState]'))
        if want and not back: ok(h.evaluate('i.waiting()')==0 and not h.evaluate("L.some(x=>x.includes('stranger'))"),'     and nobody is taken for a stranger')
        still=[i for i in want if not P[i].evaluate("k.pc.connectionState==='connected'")]; ok(not still,'     everybody who was in still is') if back and want else None
        for b in [A,*BC]: b.close()
        return code
c=go('one friend it knows',1,[0]); print('     ',c and len(c),c)
go('the last of sixteen',1,[0],others=15); go('two it knows',2,[0,1]); go('five it knows',5,range(5)); go('five of sixteen',5,range(5),others=11,after=4)
go('one it knows and one new',2,[0],back=[1],after=5); go('three new ones',3,back=[2,0,1],after=2); go('six new ones, one more than there are doors',6,back=range(6))
go('thought it was known, but it is not',1,[],names=[0],back=[0],others=2); go('a friend whose browser refuses the names',2,[0,1],refuse='friend',back=[0,1]); go('a host whose browser refuses them, so there is only one door',2,[0],refuse='host',back=[1])
go('a code that has been up for a while',2,[0],wait=100,back=[1]); print('all good' if not bad else f'{bad} BAD')
