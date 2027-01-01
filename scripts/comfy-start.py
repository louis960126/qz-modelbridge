"""Windows starter for an explicitly chosen, already installed local ComfyUI.

Run using the Python interpreter belonging to that trusted installation.
Neither web input nor downloaded weights can select an executable.
"""
from contextlib import contextmanager
from pathlib import Path
from ctypes import wintypes as w
import argparse
import ctypes as c
import json
import os
import socket
import subprocess as sp
import sys
import tempfile
import time
import urllib.request

HERE = Path(__file__).resolve().parent

class LocalOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise RuntimeError('ComfyUI redirected a local request. 本機服務重新導向，已停止。')

HTTP = urllib.request.build_opener(urllib.request.ProxyHandler({}), LocalOnly())

def trusted_directory(raw):
    if str(raw).startswith(('\\\\', '//')) or not raw.is_absolute():
        raise RuntimeError('Use a local absolute folder. 請選擇本機完整路徑。')
    resolved = raw.resolve(strict=True)
    if not resolved.is_dir() or raw != resolved:
        raise RuntimeError('Linked directories are unsupported. 請選擇未經連結的本機資料夾。')
    return resolved

def find_engine(given):
    if given:
        options = [Path(given)]
    else:
        # Common portable and venv layouts. Search only next to the interpreter.
        exe = Path(sys.executable)
        options = [p / 'ComfyUI' for p in exe.parents[1:4]]
        if len(exe.parents) > 2:
            options.append(exe.parents[2])
    for root in options:
        if (root / 'main.py').is_file() and (root / 'comfy' / 'cli_args.py').is_file():
            return trusted_directory(root)
    raise RuntimeError('Cannot find ComfyUI. 請用 ComfyUI 的 Python 執行，或以 --home 指定主程式資料夾。')

def port_for_session():
    # Do not share or stop an existing instance. Allow other tools to use 8188.
    for number in (8188, 0):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
                s.bind(('127.0.0.1',number))
                return s.getsockname()[1]
        except OSError:
            pass
    raise RuntimeError('No local port available. 找不到可使用的本機連接埠。')

def ready(child, port):
    url = 'http://127.0.0.1:'+str(port)+'/system_stats'
    until = time.monotonic() + 150
    while time.monotonic() < until:
        if child.poll() is not None:
            raise RuntimeError('ComfyUI exited. 請檢查 ComfyUI 版本、Python 和顯示卡，或先手動啟動它，再開啟 ModelBridge。')
        try:
            with HTTP.open(url, timeout=2) as response:
                record = json.loads(response.read(256*1024))
                if response.url == url and record.get('system',{}).get('comfyui_version') and child.poll() is None:
                    return
        except (OSError, ValueError):
            pass
        time.sleep(.4)
    raise RuntimeError('ComfyUI startup timed out. 服務啟動逾時，未派出任何工作。')

def stop(child):
    if child is not None and child.poll() is None:
        child.terminate()
        try:child.wait(10)
        except sp.TimeoutExpired:
            child.kill()
            child.wait()

@contextmanager
def owned_engine(command,folder,env):
    # Only the ComfyUI process created below belongs to this Windows job.
    # Closing the launcher window must not leave a hidden GPU server behind.
    class Limits(c.Structure):
        _fields_=[('process_time',c.c_longlong),('job_time',c.c_longlong),('flags',w.DWORD),
                  ('min_ws',c.c_size_t),('max_ws',c.c_size_t),('active',w.DWORD),
                  ('affinity',c.c_size_t),('priority',w.DWORD),('class_',w.DWORD)]
    class Extended(c.Structure):
        _fields_=[('basic',Limits),('io',c.c_ulonglong*6),('memory',c.c_size_t*4)]
    lib=c.WinDLL('kernel32',use_last_error=True)
    def bind(name,result,*args):
        fn=getattr(lib,name);fn.restype=result;fn.argtypes=args;return fn
    create=bind('CreateJobObjectW',w.HANDLE,c.c_void_p,w.LPCWSTR)
    close=bind('CloseHandle',w.BOOL,w.HANDLE)
    configure=bind('SetInformationJobObject',w.BOOL,w.HANDLE,c.c_int,c.c_void_p,w.DWORD)
    attach=bind('AssignProcessToJobObject',w.BOOL,w.HANDLE,w.HANDLE)
    end_all=bind('TerminateJobObject',w.BOOL,w.HANDLE,w.UINT)
    query=bind('QueryInformationJobObject',w.BOOL,w.HANDLE,c.c_int,c.c_void_p,w.DWORD,c.c_void_p)
    class Accounting(c.Structure):
        _fields_=[('times',c.c_longlong*4),('faults',w.DWORD),('total',w.DWORD),('active',w.DWORD),('terminated',w.DWORD)]
    job=create(None,None)
    if not job:raise RuntimeError('無法建立獨立的繪圖工作。')
    child=None
    try:
        info=Extended();info.basic.flags=0x2000
        if not configure(job,9,c.byref(info),c.sizeof(info)):raise RuntimeError('無法設定關閉時釋放顯示卡。')
        child=sp.Popen(command,cwd=folder,env=env,creationflags=sp.CREATE_NO_WINDOW,stdin=sp.DEVNULL,stdout=sp.DEVNULL,stderr=sp.DEVNULL)
        if not attach(job,int(child._handle)):raise RuntimeError('無法管理這次啟動的繪圖程序。')
        yield child
    finally:
        try:
            # A Windows venv may run a short launcher plus its own Python child.
            # Wait for both to release the working directory before cleanup.
            end_all(job,0)
            stop(child)
            state=Accounting()
            limit=time.monotonic()+10
            while time.monotonic()<limit:
                if query(job,1,c.byref(state),c.sizeof(state),None) and not state.active:break
                time.sleep(.08)
        finally:close(job)

@contextmanager
def session_folder(base):
    import shutil
    # Own exactly this new directory, never remove a caller-supplied directory.
    folder=Path(tempfile.mkdtemp(dir=base,prefix='qz-comfy-'))
    if folder.parent!=base or not folder.name.startswith('qz-comfy-') or folder.resolve(strict=True)!=folder:
        raise RuntimeError('無法核對本次專用暫存目錄。')
    identity=folder.stat()
    try:
        yield folder
    finally:
        # The Windows file system may still hold the child's current directory
        # for a short time after JobObject reports no remaining processes.
        for retry in range(40):
            if not folder.exists():break
            if (folder.is_symlink() or getattr(folder,'is_junction',lambda:False)() or folder.resolve(strict=True)!=folder or
                not os.path.samestat(identity,folder.stat())):
                raise RuntimeError('暫存目錄已變更，保留原檔以免誤刪。')
            try:
                shutil.rmtree(folder)
                break
            except OSError as e:
                if getattr(e,'winerror',None) not in (5,32,145) or retry==39:
                    raise RuntimeError('本次服務已關閉，暫存目錄仍在使用中。請稍後再清理。') from None
                time.sleep(.15)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--home',help='Absolute directory containing ComfyUI main.py')
    parser.add_argument('--models-dir',help='Existing local models directory')
    parser.add_argument('--no-open',action='store_true',help='Print the URL without opening a browser')
    parser.add_argument('--offline',action='store_true',help='Also prevent ModelBridge checking or downloading weights')
    parser.add_argument('--check',action='store_true',help='Check paths without starting any application')
    args=parser.parse_args()
    if os.name!='nt' or sys.version_info<(3,10):
        raise RuntimeError('This starter needs Windows and Python 3.10+. 本啟動器限 Windows 與 Python 3.10 以上。')
    engine=find_engine(args.home)
    models=trusted_directory(Path(args.models_dir) if args.models_dir else engine/'models')
    if models.name.lower()!='models':
        raise RuntimeError('Select the models directory. 請選擇 models 資料夾。')
    app=HERE/'QZ ModelBridge.exe'
    if not app.is_file() and HERE.name=='scripts':
        app=HERE.parent/'dist'/'QZ ModelBridge.exe'
    if not app.is_file():
        raise RuntimeError('Missing executable. 請先解壓縮完整套件，原始碼請先建置。')
    if args.check:
        print('ModelBridge + ComfyUI paths OK. 已核對執行檔和模型資料夾，未啟動服務。',flush=True)
        return
    port=port_for_session()
    print('Starting local ComfyUI on 127.0.0.1:'+str(port)+'  啟動中，請保留此視窗。',flush=True)
    base=Path(tempfile.gettempdir()).resolve(strict=True)
    with session_folder(base) as folder:
        for k in ('user','input','output','temp'):
            (folder/k).mkdir()
        keep={'systemroot','windir','systemdrive','path','pathext','programfiles','programfiles(x86)','programw6432','comspec','processor_architecture','number_of_processors','os'}
        env={k:v for k,v in os.environ.items() if k.lower() in keep}
        env.update({k:str(folder/'user') for k in ['USERPROFILE','HOME','APPDATA','LOCALAPPDATA']})
        env.update(USERNAME='ModelBridge',USER='ModelBridge',TEMP=str(folder/'temp'),TMP=str(folder/'temp'),
                   HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',PYTHONNOUSERSITE='1',PYTHONUTF8='1',
                   PYTHONDONTWRITEBYTECODE='1',PIP_NO_INDEX='1',HF_HUB_DISABLE_TELEMETRY='1')
        cmd=[sys.executable,'-B',str(engine/'main.py'),'--listen','127.0.0.1','--port',str(port),
             '--offline','--disable-auto-launch','--disable-all-custom-nodes','--disable-assets','--disable-metadata','--cache-none',
             '--base-directory',str(folder),'--models-directory',str(models),'--user-directory',str(folder/'user'),
             '--output-directory',str(folder/'output'),'--input-directory',str(folder/'input'),'--temp-directory',str(folder/'temp'),
             '--database-url','sqlite:///:memory:','--reserve-vram','1.5']
        with owned_engine(cmd,folder,env) as child:
            ready(child,port)
            print('Ready. 在「一鍵製片」輸入描述或選擇照片。儲存成片後，按工作台內的「結束程式」。',flush=True)
            flags=(['--no-open'] if args.no_open else [])+(['--offline'] if args.offline else [])
            bridge=sp.Popen([str(app),'--comfy-port',str(port),'--models-dir',str(models)]+flags,cwd=app.parent)
            try:
                reported=False
                while bridge.poll() is None:
                    if child.poll() is not None and not reported:
                        print('ComfyUI stopped. 先保存瀏覽器內的成果，再結束並重開工作台。',flush=True)
                        reported=True
                    time.sleep(.45)
                if bridge.wait()!=0:
                    raise RuntimeError('ModelBridge exited unexpectedly. 工作台未正常結束。')
            finally:
                stop(bridge)
    print('Closed. 本次工作台與繪圖服務已關閉，已安裝的模型保留。',flush=True)

if __name__=='__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('已停止本次工作。',flush=True)
        sys.exit(130)
    except RuntimeError as e:
        print(str(e),flush=True)
        sys.exit(1)
    except Exception as e:
        print('Cannot start. 請檢查完整套件、ComfyUI 與本機資料夾。',type(e).__name__,flush=True)
        sys.exit(1)
