import json,urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor as T
U={'User-Agent':'Mozilla/5.0'}
g=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=U),timeout=60).read()
def one(n):
    try:
        f=json.loads(g('https://api.polyhaven.com/files/'+n))['gltf']['1k']['gltf'];os.makedirs(n+'/textures',exist_ok=True);open(n+'/m.gltf','wb').write(g(f['url']))
        for p,q in f['include'].items():os.makedirs(os.path.dirname(n+'/'+p) or n,exist_ok=True);open(n+'/'+p,'wb').write(g(q['url']))
        return n,'ok'
    except Exception as e:return n,str(e)[:100]
print(list(T(6).map(one,sys.argv[1:])))
