#!/usr/bin/env python3
"""Pack a built .app into a .dmg (ISO 9660 + Rock Ridge, which macOS mounts natively).
Works on Linux or macOS. Usage: make_dmg.py "dist/GMT World Clock.app" "dist/GMT World Clock.dmg"
Requires: pip install pycdlib"""
import os, sys, pycdlib

app, out = sys.argv[1], sys.argv[2]
name = os.path.basename(app)
iso = pycdlib.PyCdlib()
iso.new(interchange_level=4, rock_ridge='1.09', joliet=3, vol_ident='GMT World Clock')
n = [0]
def nm():
    n[0] += 1
    return "F%05d" % n[0]
def add_dir(local, isop, rrname, jol):
    iso.add_directory(isop, rr_name=rrname, joliet_path=jol, file_mode=0o040755)
    for e in sorted(os.listdir(local)):
        lp = os.path.join(local, e); ip = isop + "/" + nm(); jp = jol + "/" + e
        if os.path.isdir(lp):
            add_dir(lp, ip, e, jp)
        else:
            mode = 0o100755 if os.access(lp, os.X_OK) else 0o100644
            iso.add_file(lp, iso_path=ip + ";1", rr_name=e, joliet_path=jp, file_mode=mode)
add_dir(app, "/APP", name, "/" + name)
readme = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dmg-readme.txt")
iso.add_file(readme, iso_path="/README.TXT;1", rr_name="Read Me.txt", joliet_path="/Read Me.txt", file_mode=0o100644)
iso.add_symlink(symlink_path="/APPLICAT", rr_symlink_name="Applications", rr_path="/Applications")
if os.path.exists(out): os.remove(out)
iso.write(out); iso.close()
print("wrote", out, os.path.getsize(out), "bytes")
