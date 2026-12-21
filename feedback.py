"""Opt-in, short-lived native SDL2 DirectInput condition effects. No rumble fallback."""
import ctypes as C
import math
import time
from pathlib import Path

U16,I16,U32=C.c_uint16,C.c_int16,C.c_uint32
SPRING,DAMPER,FRICTION=128,256,1024
class Direction(C.Structure):
    _fields_=[('type',C.c_uint8),('dir',C.c_int32*3)]
class Condition(C.Structure):
    _fields_=[('type',U16),('direction',Direction),('length',U32),('delay',U16),
              ('button',U16),('interval',U16),('right_sat',U16*3),('left_sat',U16*3),
              ('right_coeff',I16*3),('left_coeff',I16*3),('deadband',U16*3),('center',I16*3)]
class Effect(C.Union):
    _fields_=[('condition',Condition),('space',C.c_uint64*32)]
assert C.sizeof(Condition)==68 and Condition.right_sat.offset==30

def profile(speed,brake,effort,centering):
    speed=min(6,abs(speed))
    rolling=1-math.exp(-speed/1.6)
    # Absolute fractions of nominal device output; restrained, independent caps.
    return {SPRING:(centering*.38*rolling,centering*.14*rolling),
            DAMPER:(effort*(.32-.18*rolling),effort*(.072-.031*rolling)),
            FRICTION:(effort*(.043-.032*rolling)*(1+.12*brake),effort*.05)}

class Feedback:
    def __init__(self,pg):
        self.ptr=None
        self.effects={}
        self.device=None
        self.last=0
        self.error=''
        self.state='未启用'
        self.sdl=None
        try:
            self.sdl=C.CDLL(str(Path(pg.__file__).parent/'SDL2.dll'))
            def bind(name,ret,*args):
                f=getattr(self.sdl,'SDL_'+name)
                f.argtypes=args
                f.restype=ret
                setattr(self,name,f)
            ptr=C.c_void_p
            bind('GetError',C.c_char_p)
            bind('InitSubSystem',C.c_int,U32)
            bind('JoystickFromInstanceID',ptr,C.c_int32)
            bind('JoystickIsHaptic',C.c_int,ptr)
            bind('HapticOpenFromJoystick',ptr,ptr)
            bind('HapticQuery',U32,ptr)
            bind('HapticNewEffect',C.c_int,ptr,C.POINTER(Effect))
            bind('HapticUpdateEffect',C.c_int,ptr,C.c_int,C.POINTER(Effect))
            bind('HapticRunEffect',C.c_int,ptr,C.c_int,U32)
            bind('HapticStopEffect',C.c_int,ptr,C.c_int)
            bind('HapticDestroyEffect',None,ptr,C.c_int)
            bind('HapticClose',None,ptr)
            self.check(self.InitSubSystem(0x1000))
        except Exception as e:
            self.error=str(e)
            self.sdl=None

    def check(self,value):
        if value<0: raise RuntimeError(self.GetError().decode(errors='replace'))
        return value

    def capable(self,i):
        j=self.JoystickFromInstanceID(i) if self.sdl else None
        return bool(j and self.JoystickIsHaptic(j)==1)

    def close(self):
        if self.ptr:
            for eid,_ in self.effects.values():
                self.HapticStopEffect(self.ptr,eid)
                self.HapticDestroyEffect(self.ptr,eid)
            self.HapticClose(self.ptr)
        self.effects.clear()
        self.ptr=self.device=None
        self.last=0
        self.state='未启用'

    def open(self,i):
        if not self.capable(i): raise RuntimeError('未检测到力反馈接口')
        self.ptr=self.HapticOpenFromJoystick(self.JoystickFromInstanceID(i))
        if not self.ptr:self.check(-1)
        self.device=i
        self.support=self.HapticQuery(self.ptr)
        if self.support & (SPRING|DAMPER)!=(SPRING|DAMPER):
            raise RuntimeError('驱动未提供弹簧和阻尼效果')

    def tick(self,command,sticks):
        now=time.monotonic()
        if not command or now-command[0]>.32 or command[1] not in sticks:
            if self.ptr:self.close()
            if not command:self.failed=False
            return
        if getattr(self,'failed',False) or now-self.last<.072:return
        _,i,speed,brake,effort,centering,zero=command
        try:
            if self.device!=i:
                self.close()
                if not any(k in sticks[i].get_name().lower() for k in ('thrustmaster','t598')):raise RuntimeError('设备不匹配')
                self.open(i)
            values=profile(speed,brake,effort,centering)
            for k,(coef,sat) in values.items():
                if not k & self.support:continue
                effect=Effect()
                e=effect.condition
                e.type=k
                e.length=230
                e.direction.type=3
                e.right_coeff[0]=e.left_coeff[0]=int(32767*coef)
                e.right_sat[0]=e.left_sat[0]=int(65535*sat)
                if k==SPRING:
                    e.center[0]=int(zero*32767)
                    e.deadband[0]=280
                if k not in self.effects:
                    eid=self.HapticNewEffect(self.ptr,C.byref(effect))
                    if eid<0 and k==FRICTION:
                        self.support &= ~FRICTION
                        continue
                    self.effects[k]=(self.check(eid),0)
                eid,start=self.effects[k]
                self.check(self.HapticUpdateEffect(self.ptr,eid,C.byref(effect)))
                if now-start>.11:
                    self.check(self.HapticRunEffect(self.ptr,eid,1))
                    self.effects[k]=(eid,now)
            self.last=now
            self.state='运行中 · 回正 + 阻尼'+(' + 摩擦' if FRICTION & self.support else '')
            self.error=''
        except Exception as exc:
            self.close()
            self.failed=True
            self.error=str(exc) or '驱动拒绝执行'
            self.state='已停止'

