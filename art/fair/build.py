# The two-page fairness check for the owner's friends ("Get me this in a pdf. I won a few too many games need to prove myself"). First prep.py (fonts, picture from skyline.js), then this. Its figures come from tests/thousand.mjs, tests/people.mjs and tests/even.mjs on version 33
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import json, base64
from playwright.sync_api import sync_playwright
D=json.load(open('people.json')); HOST,REST,GREY='#c98a45','#5b8bd0','#747186'; INK,SOFT,LINE='#d8d3dc','#a5a1b1','#2a2c38'
W=452
def bar(x,y,w,h,c): # square where it starts, rounded where it ends
    r=min(4,w/2); return f'<path fill="{c}" d="M{x} {y}h{w-r:.2f}a{r} {r} 0 0 1 {r} {r}v{h-2*r}a{r} {r} 0 0 1 -{r} {r}h-{w-r:.2f}z"/>'
def col(x,base,w,h,c):
    r=min(3,h/2); return f'<path fill="{c}" d="M{x:.2f} {base:.2f}v-{h-r:.2f}a{r} {r} 0 0 1 {r} -{r}h{w-2*r}a{r} {r} 0 0 1 {r} {r}v{h-r:.2f}z"/>'
def txt(x,y,s,c=INK,a='start',z=13,w=400): return f'<text x="{x:.1f}" y="{y:.1f}" fill="{c}" text-anchor="{a}" font-size="{z}" font-weight="{w}">{s}</text>'
def rows(L,top,even,name,unit='',label=128,room=262,step=21,h=12): # horizontal bars, all from one line, with a dashed line where dead even would be
    y=22; out=[]; k=room/top
    for item in L:
        if item is None: y+=10; continue
        n,v,s,c=item; out.append(txt(label-12,y+h/2+4.6,n,INK,'end')+bar(label,y,v*k,h,c)+txt(label+v*k+(even-v)*k*(v<even and (even-v)*k<34)+9,y+h/2+4.8,s,INK,'start',13,600)); y+=step
    H=y-(step-h)+6; x=label+even*k
    return f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{name}"><line x1="{label}" y1="18" x2="{label}" y2="{H}" stroke="{LINE}"/>'+''.join(out)+f'<line x1="{x:.1f}" y1="16" x2="{x:.1f}" y2="{H}" stroke="{SOFT}" stroke-width="1.5" stroke-dasharray="6 4"/>'+txt(x,11,f'Even: {even}{unit}',SOFT,'middle',12)+'</svg>'
wins=rows([('Host',253,'253',HOST),('Others, on average',249,'249',REST),None,('Went first',259,'259',GREY),('Went second',239,'239',GREY),('Went third',253,'253',GREY),('Went last',249,'249',GREY)],300,250,'Wins out of 1,000 games. Host 253, the others 249 on average. Went first 259, second 239, third 253, last 249. Even would be 250.')
rent=rows([('Every time',30.3,'30%',HOST),('9 times in 10',26.2,'26%',HOST),('3 times in 4',18.8,'19%',HOST),('Half the time',7.2,'7%',HOST)],36,25,'Games won by how often you catch your rent. Every time 30%, 9 in 10 26%, 3 in 4 19%, half the time 7%. Even is 25%.','%')
def dice():
    H,base,top=156,131,.18; k=(base-6)/top; L=34; g=(W-L)/11; o=[]
    for t in (0,.05,.10,.15): y=base-t*k; o.append(f'<line x1="{L}" y1="{y:.1f}" x2="{W}" y2="{y:.1f}" stroke="{LINE}" stroke-width="1"/>'+txt(L-8,y+4,f'{round(t*100)}%',SOFT,'end',11.5))
    for i in range(11):
        c=L+g*(i+.5); a,b=D['d'][0][i]/D['rolls'][0],D['d'][1][i]/D['rolls'][1]; p=(6-abs(i-5))/36
        o.append(col(c-13,base,12,a*k,HOST)+col(c+1,base,12,b*k,REST)+f'<line x1="{c-17:.1f}" y1="{base-p*k:.1f}" x2="{c+17:.1f}" y2="{base-p*k:.1f}" stroke="#f1ead9" stroke-width="1.5"/>'+txt(c,base+18,str(i+2),INK,'middle',12.5))
    return f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="How often each total from 2 to 12 comes up, for the host, for everyone else and for perfect dice. All three match to within a tenth of a percent.">'+''.join(o)+'</svg>'
assert max(abs(D['d'][j][i]/D['rolls'][j]-(6-abs(i-5))/36) for j in (0,1) for i in range(11))<.001
assert D['M']==20000 and round(100*D['host']/D['M'],1)==25.1 and round(D['pips'][0]/D['rolls'][0],2)==round(D['pips'][1]/D['rolls'][1],2)==7.0 and round(sum(D['rolls'])/1e6,1)==2.8
stats=[('Length','usually 33 rounds, from 16 to 76'),('First full set','usually round 9'),('First player out','usually round 23'),('Rent collected','80% of the time, 91% of the money'),('Biggest rent','usually $32.5M, record $160M'),('Average game','7.7 trades, 7.3 auctions, 7.7 skyscrapers'),('News in a game','about 15 good stories, 2.5 bad'),('Leader goes on to win','30% after round 10, 61% after round 20'),('Best city','Rio, $9.7M in rent a game'),('Best and worst sets','Fiesta $22.4M, Northern lights $6.0M')]
html=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Nightopoly fairness check</title><meta name="description" content="Every seat in Nightopoly has the same chance"><style>{open('fonts.css').read()}
@page{{size:528px 816px;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}html,body{{background:#0a0b11;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
body{{font:400 14.4px/1.46 Overpass;color:{INK}}}svg{{display:block;font-family:Overpass}}
.pg{{position:relative;width:528px;height:816px;padding:0 38px;overflow:hidden;break-after:page;background:#0a0b11}}.pg:last-child{{break-after:auto}}
.sky{{position:absolute;left:0;top:0;width:528px;height:auto;display:block}}h1{{font:600 45px/.98 Shoulders;color:#e4d8c7;letter-spacing:.003em}}h2{{font:600 25px/1.05 Shoulders;color:#e4d8c7;letter-spacing:.006em}}
.one h1{{padding-top:116px;position:relative}}.deck{{margin-top:9px;font-size:15.2px;color:#c3bdc9}}section{{margin-top:18px}}section p{{margin-top:4px}}svg{{margin-top:10px}}b{{font-weight:600;color:#ece4d8}}
.key{{display:flex;gap:18px;margin-top:9px;font-size:13px;color:{INK}}}.key span{{display:flex;align-items:center;gap:7px}}.key i{{width:12px;height:12px;border-radius:3px}}.key i.l{{height:1.5px;width:18px;border-radius:0;background:#f1ead9}}
table{{border-collapse:collapse;width:100%;margin-top:5px}}td{{padding:2px 0 .8px;border-bottom:1px solid #1d1f29;vertical-align:top;font-size:13.6px;line-height:1.36}}td:first-child{{color:{SOFT};width:158px;padding-right:10px}}tr:last-child td{{border-bottom:0}}
.note{{font-size:13.2px;line-height:1.42;color:{SOFT}}}</style></head><body>
<div class="pg one"><img class="sky" alt="The city in the middle of the Nightopoly board at night" src="data:image/jpeg;base64,{base64.b64encode(open('sky.jpg','rb').read()).decode()}">
<h1>Every seat in Nightopoly has the same chance</h1><p class="deck">The host\u2019s seat too. Checked over 21,000 simulated games.</p>
<section><h2>Who wins</h2><p>1,000 games: the host and three computers, all equally good.</p>{wins}
<p style="margin-top:12px">Then 20,000 more, set up as four people with no computer players. <b>The host won 25.1% of those.</b> Even is 25%.</p></section>
<section><h2>The dice</h2><p>2.8 million rolls, averaging 7.00 for the host and everyone else.</p><div class="key"><span><i style="background:{HOST}"></i>Host</span><span><i style="background:{REST}"></i>Everyone else</span><span><i class="l"></i>Perfect dice</span></div>{dice()}</section></div>
<div class="pg"><section style="margin-top:30px"><h2>What does win games</h2><p><b>Catching rent.</b> Nobody pays until the owner asks. Games won against three computers, by how often you catch yours:</p>{rent}
<p style="margin-top:10px"><b>Streaks.</b> When four equal players play five games, somebody wins three or more of them 41% of the time, by luck alone.</p></section>
<section><h2>How the 1,000 games went</h2><table>{''.join(f"<tr><td>{a}</td><td>{b}</td></tr>" for a,b in stats)}</table></section>
<section><h2>The one uneven rule</h2><p>Whoever is last gets a double payday, and sometimes $2M from the news. It only ever helps whoever is behind.</p></section>
<section><h2>How it was checked</h2><p class="note">Claude, the AI that built the game, read the code for anything that treats one player differently, then simulated these games on version 33, the live one, on December 28, 2026. The host sets the game up and can start a rematch, nothing in between. Online, the server rolls the dice. In the same room, the host\u2019s phone rolls them for everyone, with the same code. This checks the game, not the players.</p></section></div></body></html>'''
open('index.html','w').write(html)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':528,'height':816}); g.goto('file://'+os.getcwd()+'/index.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(300)
    for i,(h,s) in enumerate(g.evaluate("[...document.querySelectorAll('.pg')].map(p=>{const l=p.lastElementChild.getBoundingClientRect(),q=p.getBoundingClientRect();return [Math.round(l.bottom-q.top),p.scrollHeight]})")): print('page',i+1,'content ends at',h,'of 816')
    g.pdf(path='Nightopoly fairness check.pdf',width='5.5in',height='8.5in',print_background=True,prefer_css_page_size=True,tagged=True,outline=True); b.close()
