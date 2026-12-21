import json, os, sys, webbrowser,time,threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base/'.deps'))
os.environ.update(SDL_VIDEODRIVER='dummy',SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS='1',PYGAME_HIDE_SUPPORT_PROMPT='1')
import pygame as pg
pg.display.init()
pg.joystick.init()
from collections import deque
from feedback import Feedback
import math
ff=Feedback(pg)
command=None
sticks={}
pulses={}
sequence=0
def sample():
    global sequence
    for event in pg.event.get():
        if event.type==pg.JOYDEVICEREMOVED:
            if ff.device==event.instance_id:ff.close()
            sticks.pop(event.instance_id,None)
            pulses.pop(event.instance_id,None)
        if event.type==pg.JOYBUTTONDOWN and event.instance_id in pulses:
            sequence+=1
            pulses[event.instance_id].append((sequence,event.button+1))
        if event.type==pg.JOYDEVICEADDED:
            j=pg.joystick.Joystick(event.device_index)
            sticks[j.get_instance_id()]=j
            pulses[j.get_instance_id()]=deque(maxlen=32)
    return [dict(id=j.get_name(),instance=i,haptic=ff.capable(i),feedback=ff.error or ff.state,hat=j.get_hat(0) if j.get_numhats() else (0,0),events=list(pulses[j.get_instance_id()]),axes=[round(j.get_axis(i),5) for i in range(j.get_numaxes())],buttons=[j.get_button(i) for i in range(j.get_numbuttons())]) for i,j in sticks.items()]
for i in range(20):
    data=sample()
    time.sleep(.01)
print(data,flush=True)
PORT=18753
host=f'127.0.0.1:{PORT}'
class Local(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_POST(self):
        global command
        if (self.path!='/feedback' or self.headers.get('Host')!=host or
            self.headers.get('Origin')!='http://'+host or
            self.headers.get('X-Kemu2')!='drive' or self.headers.get('Content-Type')!='application/json'):
            return self.send_error(403)
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=512:raise ValueError()
            d=json.loads(self.rfile.read(n))
            if d.get('enable') is True:
                values=[float(d[k]) for k in ('speed','brake','effort','centering','zero')]
                if not all(math.isfinite(x) and a<=x<=b for x,(a,b) in zip(values,[(-7,7),(0,1),(0,1),(0,1),(-.12,.12)])):
                    raise ValueError()
                command=(time.monotonic(),int(d['instance']),*values)
            else:command=None
        except (ValueError,TypeError,KeyError,AttributeError,OverflowError):
            command=None
            return self.send_error(400)
        self.send_response(204);self.end_headers()
    def do_GET(self):
        if self.headers.get('Host')!=host or self.headers.get('Sec-Fetch-Site','none') not in ('none','same-origin'):
            return self.send_error(403)
        if self.path=='/wheel':
            raw=json.dumps(data).encode();mime='application/json'
        elif self.path.partition('?')[0] in ('/', '/index.html', '/sim.js', '/hud.css', '/driving.css'):
            name = self.path.partition('?')[0][1:] or 'index.html'
            raw = (base / name).read_bytes()
            mime = {'js': 'application/javascript', 'css': 'text/css; charset=utf-8',
                    'html': 'text/html; charset=utf-8'}[name.rsplit('.', 1)[1]]
        else:return self.send_error(404)
        self.send_response(200);self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(raw)));self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY');self.end_headers();self.wfile.write(raw)
if __name__=='__main__':
    http=ThreadingHTTPServer(('127.0.0.1',PORT),Local)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    print('http://'+host+'  Ctrl+C stops the connector.',flush=True)
    if '--silent' not in sys.argv:webbrowser.open('http://'+host)
    try:
        while True:
            data=sample();ff.tick(command,sticks);time.sleep(.008)
    except KeyboardInterrupt:pass
    finally:ff.close();http.shutdown()
