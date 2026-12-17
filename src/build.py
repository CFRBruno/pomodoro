# Gera ../index.html a partir dos pedaços em src/ (uso: python3 src/build.py)
import json,os
d=os.path.dirname(os.path.abspath(__file__))
p=lambda n:open(os.path.join(d,n),encoding='utf8').read()
raw=p('emoji.txt')
js=p('p3a.js')+p('p3b.js')+p('p3c.js')
js=js.replace('<script>\n"use strict";','<script>\n"use strict";\nconst EMO_RAW='+json.dumps(raw,ensure_ascii=False).replace('</','<\\/')+';',1)
open(os.path.join(d,'..','index.html'),'w',encoding='utf8').write(p('p1.html')+p('p2.html')+js)
