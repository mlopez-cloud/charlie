"""Corre robot/charlie.py en la computadora con piezas simuladas y tiempo acelerado.  python pruebas/robot.py"""
import builtins, pathlib, sys, types
AQUI = pathlib.Path(__file__).resolve().parent
FUENTE = compile((AQUI.parent / "robot/charlie.py").read_text(encoding="utf-8"), "charlie.py", "exec")


class Todo:                                     # nombres como Port.A o Side.TOP
    def __init__(self, n): self.n = n
    def __getattr__(self, k): return self.n + "." + k
    def __call__(self, *a): return a


def corre(guion, hasta=20000, inclina=None, cable=None):
    """guion: [(ms, 'orden')]. Regresa (salida [(ms, texto)], sonidos, motores)."""
    m = {"t": 0}
    sale, suena, motores = [], [], {}
    cola = sorted([(t, l + "\n") for t, l in guion] + [(t, "P\n") for t in range(0, hasta, 1000)], key=lambda x: x[0])
    letras = []

    class Motor:
        def __init__(self, p): self.a = 0.0; self.v = 0; self.meta = None; self.cambio = 0; self.lim = 500 if p == "Port.D" else 1e9; motores[p[-1]] = self
        def corre(self):
            dt = (m["t"] - self.cambio) / 1000; self.cambio = m["t"]
            n = self.a + self.v * dt
            if self.meta is not None and (n - self.meta) * self.v >= 0 and self.v: n, self.v, self.meta = self.meta, 0, None
            self.tope = abs(n) >= self.lim; self.a = max(-self.lim, min(self.lim, n))
        def angle(self): self.corre(); return round(self.a)
        def run(self, v): self.corre(); self.v, self.meta = v, None
        def stop(self):
            if cable and m["t"] > cable: raise OSError()
            self.run(0)
        def run_target(self, v, g, s=None, w=True): self.corre(); self.meta = g; self.v = v if g > self.a else -v if g < self.a else 0
        def run_angle(self, v, g, s=None, w=True): self.run_target(v, self.a + g)
        def done(self): self.corre(); return self.v == 0
        def stalled(self): self.corre(); return self.tope and self.v != 0
        def settings(self, v): pass

    def giro():                                 # grados por segundo segun las piernas
        return (0, 0, -(motores["A"].v + motores["C"].v) * -0.5) if motores else (0, 0, 0)

    def acel():
        if cable and m["t"] > cable: raise OSError()
        return (9800, 0, 0) if inclina and inclina[0] <= m["t"] < inclina[1] else (0, 0, 9800)

    hub = types.SimpleNamespace(
        imu=types.SimpleNamespace(acceleration=acel, angular_velocity=giro),
        speaker=types.SimpleNamespace(beep=lambda f, d: suena.append((m["t"], f if d else 0)), volume=lambda v: None),
        display=types.SimpleNamespace(icon=lambda x: sale.append((m["t"], "CARA")), char=lambda c: sale.append((m["t"], "LETRA " + c)),
                                      off=lambda: sale.append((m["t"], "NEGRO")), orientation=lambda x: None),
        light=types.SimpleNamespace(on=lambda c: None), battery=types.SimpleNamespace(voltage=lambda: 8000),
        buttons=types.SimpleNamespace(pressed=lambda: set()))
    ids = {"A": 75, "B": 75, "C": 75, "D": 75, "E": 62, "F": 61}
    espera = lambda ms: m.__setitem__("t", m["t"] + ms)

    def hay(_):
        while cola and cola[0][0] <= m["t"]: letras.extend(cola.pop(0)[1])
        return bool(letras)
    mod = {
        "pybricks": {}, "pybricks.hubs": {"InventorHub": lambda: hub},
        "pybricks.iodevices": {"PUPDevice": lambda p: types.SimpleNamespace(info=lambda: {"id": ids[p[-1]]})},
        "pybricks.parameters": {k: Todo(k) for k in ("Button", "Color", "Direction", "Port", "Side", "Stop")},
        "pybricks.pupdevices": {"Motor": Motor, "ColorSensor": lambda p: types.SimpleNamespace(color=lambda: None, hsv=lambda: types.SimpleNamespace(h=0, s=0, v=0)),
                                "UltrasonicSensor": lambda p: types.SimpleNamespace(distance=lambda: 2000, lights=types.SimpleNamespace(on=lambda x: None))},
        "pybricks.tools": {"Matrix": lambda x: x, "StopWatch": lambda: types.SimpleNamespace(time=lambda: m["t"]), "wait": espera},
        "uselect": {"poll": lambda: types.SimpleNamespace(register=lambda x: None, poll=hay)},
        "usys": {"stdin": types.SimpleNamespace(read=lambda n: letras.pop(0))}}
    for n, d in mod.items():
        sys.modules[n] = types.ModuleType(n); sys.modules[n].__dict__.update(d)
    exec(FUENTE, {"__name__": "x", "print": lambda *a: sale.append((m["t"], " ".join(map(str, a))))})
    return sale, suena, motores


mal = 0
def ok(nombre, bien, extra=""):
    global mal
    mal += not bien
    print("ok   " if bien else "FALLA", nombre, "" if bien else extra)
def cuando(sale, texto): return next((t for t, x in sale if x == texto), None)
def otros(s): return [x for x in s if x[1][:2] not in ("T ", "CA")]


s, _, mo = corre([(100, "1 h")])
ok("busca topes y queda en medio", cuando(s, "f 1") and abs(mo["D"].a) < 5, otros(s))
s, _, mo = corre([(100, "1 q 90 200 1")])
ok("giro termina", cuando(s, "f 1") and cuando(s, "f 1") < 5000, otros(s))
s, so, _ = corre([(100, "1 m 523 300 659 300 784 300"), (400, "2 n 880 200")])
ok("nota durante melodia contesta las dos", cuando(s, "f 1") and cuando(s, "f 2"), otros(s))
s, _, _ = corre([(100, "1 b cucaracha"), (900, "2 n 880 200")])
ok("nota durante baile contesta", cuando(s, "f 2") and cuando(s, "f 2") < 3000 and cuando(s, "f 1"), otros(s))
s, so, _ = corre([(100, "1 m 523 200 0 100 659 200")])
ok("el silencio de la melodia es silencio", 0 in [f for _, f in so[:3]] and so[1][1] == 0, so[:5])
s, _, _ = corre([(100, "1 t 3"), (200, "2 c " + "9" * 25)])
ok("cara despues de texto se queda", cuando(s, "f 1") and not cuando(s, "NEGRO"), otros(s))
s, _, _ = corre([(100, "1 t HOLA"), (300, "2 t A")])
ok("dos textos contestan los dos", cuando(s, "f 1") and cuando(s, "f 2"), otros(s))
s, _, mo = corre([(5000, "1 b estrellita")], inclina=(2000, 9e9))
ok("acostado no baila", cuando(s, "f 1") and cuando(s, "f 1") < 5500 and cuando(s, "ladeado"), otros(s))
s, _, mo = corre([(1000, "1 w 300 300 9000")], inclina=(3000, 9e9))
ok("si se cae se detiene y avisa primero", cuando(s, "ladeado") and [x for _, x in otros(s)].index("ladeado") < [x for _, x in otros(s)].index("f 1") and mo["A"].v == 0, otros(s))
s, _, _ = corre([(1000, "1 w 300 300 9000")], cable=3000)
ok("cable suelto termina sin tronar", any("cable" in x for _, x in s), otros(s))
s, _, mo = corre([(100, "1 w 300 300 60000")], hasta=3000)
ok("sin senal se detiene y termina", mo["A"].v == 0 and mo["A"].a < 2200, mo["A"].a)
s, _, mo = corre([(100, "1 h"), (9000, "2 p 100 900"), (9200, "3 a -700 500"), (11000, "4 p 50 900"), (13000, "0 c " + "0" * 25)])
ok("brazos contestan siempre", all(cuando(s, f"f {i}") for i in (2, 3, 4)) and abs(mo["D"].a) < 5, otros(s))
ok("orden 0 no contesta", not cuando(s, "f 0"))
print("FALLAS " + str(mal) if mal else "TODO BIEN")
sys.exit(bool(mal))
