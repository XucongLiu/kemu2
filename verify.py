import subprocess,sys,time
p=subprocess.Popen([sys.executable,'-X','utf8','wheel.py','--silent'])
try:
    time.sleep(2)
    if p.poll() is None:subprocess.run(['node','connector-test.cjs'],check=True,timeout=45)
finally:p.terminate();p.wait()
