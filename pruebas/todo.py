"""Pasa todas las pruebas: python pruebas/todo.py (o solo algunas: python pruebas/todo.py rutinas nube)."""

import pathlib
import subprocess
import sys
import time

AQUI = pathlib.Path(__file__).resolve().parent
NO = {"comun", "navegador", "todo"}
nombres = sys.argv[1:] or sorted(f.stem for f in AQUI.glob("*.py") if f.stem not in NO)
mal = []
for n in nombres:
    t = time.time()
    r = subprocess.run([sys.executable, str(AQUI / f"{n}.py")], capture_output=True, text=True)
    bien = r.returncode == 0
    print(f"{'OK ' if bien else 'MAL'} {n:12} {r.stdout.count('OK  '):3} comprobaciones  {time.time() - t:4.0f} s")
    if not bien:
        mal.append(n)
        lineas = [x for x in r.stdout.splitlines() if x.startswith("MAL")] + r.stderr.splitlines()[-4:]
        print("\n".join("      " + x[:300] for x in lineas))
print("\nTodo bien." if not mal else "\nFallan: " + ", ".join(mal))
sys.exit(1 if mal else 0)
