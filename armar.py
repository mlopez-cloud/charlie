"""Arma index.html con pagina.html, guion.js, juegos.js, vida.js y robot/charlie.py compilado.  Necesita: pip install pybricksdev"""
import asyncio, base64, hashlib, pathlib, tempfile
from pybricksdev.compile import compile_multi_file

lee = lambda n: pathlib.Path(n).read_text(encoding="utf-8")
robot = lee("robot/charlie.py")
version = hashlib.sha256(robot.encode()).hexdigest()[:8]      # si el robot ya tiene esta version, no se vuelve a cargar
with tempfile.TemporaryDirectory() as d:
    f = pathlib.Path(d, "charlie.py")
    f.write_text(robot.replace("@@VERSION@@", version), encoding="utf-8")
    b = asyncio.run(compile_multi_file(str(f), (6, 3)))
t = lee("pagina.html").replace("@@GUION@@", lee("guion.js") + lee("juegos.js") + lee("vida.js"))
t = t.replace("@@PROGRAMA@@", base64.b64encode(b).decode()).replace("@@VERSION@@", version)
assert "@@" not in t
pathlib.Path("index.html").write_text(t, encoding="utf-8", newline="\n")
print("programa", len(b), "bytes", version, "; pagina", len(t))
