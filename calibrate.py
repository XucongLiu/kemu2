from wheel import *
last={}
start=time.monotonic()
while time.monotonic()-start<420:
    for j in sample():
        if 'Thrustmaster' not in j['id']:continue
        for i,x in enumerate(j['axes']):
            if i not in last or abs(last[i]-x)>.35:
                print(round(time.monotonic()-start,1),i,x,flush=True)
                last[i]=x
    time.sleep(.025)
