"""Read the Windows DirectInput effect list. No Acquire, effect creation or motor control."""
from ctypes import (WINFUNCTYPE, POINTER, Structure, WinDLL, byref, c_uint32,
                    c_void_p, c_int, c_ubyte, c_wchar, cast, windll)
from uuid import UUID

D=c_uint32
P=c_void_p
GUID=c_ubyte*16
class Instance(Structure):
    _fields_=[('size',D),('guid',GUID),('product',GUID),('kind',D),('name',c_wchar*260)]
class Effect(Structure):
    _fields_=[('size',D),('guid',GUID),('kind',D),('static',D),('dynamic',D),('name',c_wchar*260)]
def method(p,n,*args):
    vtable=cast(p,POINTER(POINTER(P))).contents
    return WINFUNCTYPE(c_int,P,*args)(vtable[n])
@WINFUNCTYPE(c_int,POINTER(Effect),P)
def effect(e,_):
    print(' ',e.contents.name, UUID(bytes_le=bytes(e.contents.guid)))
    return 1
@WINFUNCTYPE(c_int,POINTER(Instance),P)
def device(d,di):
    print(d.contents.name)
    if 'thrustmaster' in d.contents.name.lower() or 't598' in d.contents.name.lower():
        controller=P()
        hr=method(di,3,P,P,P)(di,byref(d.contents.guid),byref(controller),None)
        if hr:print('CreateDevice',hr);return 1
        try:
            hr=method(controller,19,P,P,D)(controller,effect,None,0)
            if hr:print('EnumEffects',hr)
        finally:method(controller,2)(controller)
    return 1

if __name__=='__main__':
    dinput=WinDLL('dinput8.dll')
    create=dinput.DirectInput8Create
    create.argtypes=[P,D,P,P,P]
    windll.kernel32.GetModuleHandleW.restype=P
    guid=GUID.from_buffer_copy(UUID('bf798031-483a-4da2-aa99-5d64ed369700').bytes_le)
    di=P()
    hr=create(windll.kernel32.GetModuleHandleW(None),0x800,byref(guid),byref(di),None)
    if hr:raise OSError(hr)
    try:method(di,4,D,P,P,D)(di,4,device,di,0x101)
    finally:method(di,2)(di)

