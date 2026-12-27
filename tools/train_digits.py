# model.js の重みを作り直すスクリプト。mnist.npz と同じフォルダーで実行し、model.json を model.js の MODEL に入れる（要 tensorflow scipy pillow）
import numpy as np,base64,json,os
os.environ['TF_CPP_MIN_LOG_LEVEL']='3'
import tensorflow as tf
from PIL import Image,ImageDraw
from scipy.ndimage import affine_transform
from multiprocessing import Pool
def arc(cx,cy,rx,ry,a,b,n=14):
    t=np.radians(np.linspace(a,b,n));return [(cx+rx*np.cos(x),cy+ry*np.sin(x)) for x in t]
G={0:[[arc(.5,.5,.32,.48,-90,-450,24)],[arc(.5,.5,.4,.46,-70,-440,24)]],
1:[[[(.5,0),(.5,1)]],[[(.3,.22),(.52,0),(.52,1)]],[[(.55,0),(.45,1)]]],
2:[[arc(.48,.28,.33,.27,-170,30)+[(.2,.98),(.85,.98)]],[arc(.48,.28,.33,.27,-170,40)+[(.35,.8),(.15,.95),(.3,.85),(.5,.95),(.85,.93)]]],
3:[[arc(.45,.25,.3,.24,-160,80)+arc(.45,.73,.35,.26,-80,150)]],
4:[[[(.45,0),(.1,.65),(.9,.65)],[(.62,.35),(.62,1)]],[[(.6,0),(.08,.68),(.92,.68)],[(.6,0),(.6,1)]],[[(.25,.05),(.2,.55),(.85,.55)],[(.7,.05),(.68,1)]]],
5:[[[(.25,.03),(.22,.45)]+arc(.45,.68,.35,.29,-130,140),[(.25,.03),(.82,.03)]],[[(.8,.03),(.25,.03),(.22,.45)]+arc(.45,.68,.35,.29,-130,140)]],
6:[[[(.62,0),(.35,.25),(.2,.55)]+arc(.48,.71,.29,.27,-180,-540,20)],[[(.45,0),(.22,.4)]+arc(.48,.71,.29,.27,-190,-530,20)]],
7:[[[(.15,.3),(.15,.04),(.82,.04),(.62,.4),(.5,1)]],[[(.15,.28),(.17,.02)],[(.17,.04),(.85,.04),(.55,.5),(.48,1)]],[[(.12,.04),(.85,.04),(.45,1)]],[[(.13,.25),(.13,.05),(.8,.05),(.78,.3),(.6,1)]]],
8:[[ [(.72,.12)]+arc(.5,.25,.25,.23,-40,-270,12)+arc(.5,.73,.31,.26,-90,270,20)+arc(.5,.25,.25,.23,90,-40,10)],[arc(.5,.25,.25,.24,90,450,18)+arc(.5,.73,.31,.26,-90,270,20)]],
9:[[arc(.48,.28,.3,.27,-20,-380,20)+[(.76,.5),(.7,1)]],[arc(.48,.28,.3,.27,-20,-380,20)+[(.78,.2),(.76,.6),(.4,1)]]]}
def smooth(p,r):
    p=np.array(p,float);p+=r.normal(0,.022,p.shape)
    if len(p)<3:return p
    q=[p[0]]
    for i in range(1,len(p)-1):q+= [p[i]*.75+p[i-1]*.25,p[i]*.75+p[i+1]*.25]
    return np.array(q+[p[-1]])
def norm(strokes,w=2.3):
    a=np.concatenate(strokes);lo,hi=a.min(0),a.max(0);s=18/max(hi-lo);K=8
    im=Image.new('L',(28*K,28*K));d=ImageDraw.Draw(im);off=(28-(hi-lo)*s)/2
    for st in strokes:
        q=[tuple(((p-lo)*s+off)*K) for p in st];d.line(q,fill=255,width=int(w*K),joint='curve')
        for x,y in q:d.ellipse((x-w*K/2,y-w*K/2,x+w*K/2,y+w*K/2),fill=255)
    x=np.asarray(im.resize((28,28),Image.BOX),float)/255
    yy,xx=np.mgrid[:28,:28];m=x.sum();dy=int(round(13.5-(x*yy).sum()/m));dx=int(round(13.5-(x*xx).sum()/m))
    return np.roll(x,(dy,dx),(0,1))
def syn(a):
    seed,n=a;r=np.random.default_rng(seed);X=[];Y=[];
    for _ in range(n):
        d=int(r.integers(10));g=G[d][r.integers(len(G[d]))];th=r.normal(0,.13);sh=r.normal(0,.15);sx=r.uniform(.6,1.2)
        M=np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]])@np.array([[sx,sh],[0,1]])
        X.append(norm([smooth(s,r)@M.T for s in g],r.uniform(1.7,3)));Y.append(d)
    return np.array(X,'float32'),np.array(Y)
if __name__=='__main__':
    z=np.load('mnist.npz');xt,yt,xs,ys=z['x_train']/255.,z['y_train'],z['x_test']/255.,z['y_test']
    with Pool(4) as p:
        S=p.map(syn,[(i,3000) for i in range(16)]);V=syn((999,3000))
    X=np.concatenate([xt]+[s[0] for s in S]).astype('float32')[...,None];Y=np.concatenate([yt]+[s[1] for s in S])
    L=tf.keras.layers
    m=tf.keras.Sequential([L.Input((28,28,1)),L.Conv2D(8,5,2,activation='relu'),L.Conv2D(24,3,2,activation='relu'),L.Conv2D(32,3,activation='relu'),L.Flatten(),L.Dropout(.15),L.Dense(10)])
    aug=tf.keras.Sequential([L.RandomRotation(.035,fill_mode='constant'),L.RandomTranslation(.06,.06,fill_mode='constant'),L.RandomZoom(.12,.12,fill_mode='constant')])
    ds=tf.data.Dataset.from_tensor_slices((X,Y)).shuffle(110000).batch(256).map(lambda a,b:(aug(a,training=True),b),4).prefetch(4)
    E=9;m.compile(tf.keras.optimizers.Adam(tf.keras.optimizers.schedules.CosineDecay(4e-3,E*(len(X)//256))),tf.keras.losses.SparseCategoricalCrossentropy(from_logits=True),metrics=['accuracy'])
    m.fit(ds,epochs=E,verbose=2)
    ls=[];buf=b''
    for w in m.get_weights():
        s=float(np.abs(w).max()/127);q=np.round(w/s).astype('int8');ls.append([list(w.shape),s]);buf+=q.tobytes()
    m.set_weights([np.frombuffer(buf,'int8')[sum(int(np.prod(a[0])) for a in ls[:i]):][:int(np.prod(l[0]))].reshape(l[0])*l[1] for i,l in enumerate(ls)])
    print('mnist',(m.predict(xs[...,None],verbose=0).argmax(1)==ys).mean(),'syn',(m.predict(V[0][...,None],verbose=0).argmax(1)==V[1]).mean())
    json.dump({'t':[l[0] for l in ls],'s':[round(l[1],8) for l in ls],'d':base64.b64encode(buf).decode()},open('model.json','w'))
    k=500;json.dump({'x':[[round(float(v),3) for v in a.ravel()] for a in xs[:k]],'y':ys[:k].tolist()},open('test.json','w'))
    # 書き順つきの合成ストローク（JS の前処理もふくめて確認する）
    r=np.random.default_rng(5);O=[]
    for _ in range(600):
        d=int(r.integers(10));g=G[d][r.integers(len(G[d]))];O.append([d,[(smooth(s,r)*[r.uniform(60,100),120]+15).round(1).tolist() for s in g]])
    json.dump(O,open('strokes.json','w'))
