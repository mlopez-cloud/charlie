"""Arma index.html con pagina.html, guion.js y robot/charlie.py compilado.  Necesita: pip install pybricksdev"""
import asyncio, base64, pathlib
from pybricksdev.compile import compile_multi_file

lee = lambda n: pathlib.Path(n).read_text(encoding="utf-8")
b = asyncio.run(compile_multi_file("robot/charlie.py", (6, 3)))
t = lee("pagina.html").replace("@@GUION@@", lee("guion.js")).replace("@@PROGRAMA@@", base64.b64encode(b).decode())
assert "@@" not in t
pathlib.Path("index.html").write_text(t, encoding="utf-8", newline="\n")
print("programa", len(b), "bytes; pagina", len(t))
