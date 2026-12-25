from urllib.request import Request, urlopen
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]/'frontend/public/fonts'
root.mkdir(parents=True,exist_ok=True)
url='https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:ital,wght@0,400;0,500;0,600;0,650;1,400;1,500&display=swap'
css=urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read().decode()
for i,url in enumerate(dict.fromkeys(re.findall(r'url\((https://[^)]+)\)',css))):
 name=f'font-{i}.'+('woff2' if '.woff2' in url else 'ttf')
 (root/name).write_bytes(urlopen(url,timeout=30).read())
 css=css.replace(url,'/fonts/'+name)
(root/'fonts.css').write_text(css)
for family,path in [('DM-Sans','dmsans'),('Fraunces','fraunces')]:
 (root/(family+'-OFL.txt')).write_bytes(urlopen('https://raw.githubusercontent.com/google/fonts/main/ofl/'+path+'/OFL.txt',timeout=30).read())
print('Downloaded fonts and open font licenses.')
