"""No hardware access. Substitute SDL entry points and inspect the condition data."""
from feedback import Feedback,SPRING,DAMPER,FRICTION,Condition,profile
import ctypes as C
import time
from types import SimpleNamespace
class Fake(Feedback):
    def __init__(self,fail=False):
        self.ptr=self.device=None
        self.last=0;self.effects={}
        self.log={};self.runs=[];self.destroyed=[]
        self.fail=fail
    def open(self,i):
        self.ptr=1;self.device=i;self.support=SPRING|DAMPER|FRICTION
    def HapticNewEffect(self,ptr,e):
        return C.cast(e,C.POINTER(Condition)).contents.type
    def HapticUpdateEffect(self,ptr,i,e):
        if self.fail:raise RuntimeError('simulated driver error')
        self.log[i]=Condition.from_buffer_copy(C.string_at(e,C.sizeof(Condition)))
        return 0
    def HapticRunEffect(self,ptr,i,num):
        self.runs.append((i,num));return 0
    def HapticStopEffect(self,ptr,i):pass
    def HapticDestroyEffect(self,ptr,i):self.destroyed.append(i)
    def HapticClose(self,ptr):pass
if __name__=='__main__':
    sticks={1:SimpleNamespace(get_name=lambda:'Thrustmaster Advance Racer')}
    def msg(v=0):return (time.monotonic(),1,v,.15,.4,.4,0)
    idle=profile(0,0,1,1);moving=profile(4,0,1,1)
    assert idle[SPRING]==(0,0) and moving[SPRING][0]>0
    assert moving[DAMPER][0]<idle[DAMPER][0] and moving[FRICTION][0]<idle[FRICTION][0]
    assert moving==profile(-4,0,1,1)
    for reason in ('off','stale','disconnect','error'):
        f=Fake(reason=='error');f.tick(None,sticks)
        assert not f.runs
        f.tick(msg(3),sticks)
        if reason=='error':
            assert f.failed and not f.ptr and not f.runs
        else:
            assert len(f.runs)==3
            for k,e in f.log.items():
                assert e.type==k and e.direction.type==3 and e.length==230
                assert 0<e.left_sat[0]==e.right_sat[0]<=.14*65535
                assert 0<e.left_coeff[0]==e.right_coeff[0]<.38*32767
            if reason=='off':f.tick(None,sticks)
            if reason=='disconnect':f.tick(msg(),{})
            if reason=='stale':f.tick((time.monotonic()-1,*msg()[1:]),sticks)
            assert not f.ptr and len(f.destroyed)==3
    print('SDL mock passed: resistance, centering, caps, switch-off, timeout, disconnect, driver failure')
