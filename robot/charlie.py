# Lo que corre dentro de Charlie (Pybricks). Recibe ordenes de la pagina, una por linea:
#   <numero> <orden> <datos...>      y contesta "f <numero>" cuando termina.
# Nada bloquea: todo avanza en el ciclo principal, para que "detener" siempre funcione.
from pybricks.hubs import InventorHub
from pybricks.iodevices import PUPDevice
from pybricks.parameters import Color, Direction, Port, Side, Stop
from pybricks.pupdevices import ColorSensor, Motor, UltrasonicSensor
from pybricks.tools import Matrix, StopWatch, wait
from uselect import poll
from usys import stdin

hub = InventorHub()
PUERTOS = {"A": Port.A, "B": Port.B, "C": Port.C, "D": Port.D, "E": Port.E, "F": Port.F}
LADOS = (Side.TOP, Side.RIGHT, Side.BOTTOM, Side.LEFT)
motores, ojos, ojo_color = {}, None, None
for letra, puerto in PUERTOS.items():
    try:
        tipo = PUPDevice(puerto).info()["id"]
        if tipo == 62:
            ojos = UltrasonicSensor(puerto)
        elif tipo == 61:
            ojo_color = ColorSensor(puerto)
        elif tipo in (48, 49, 65, 75, 76):
            motores[letra] = Motor(puerto)
    except OSError:
        pass

reloj = StopWatch()
teclas = poll()
teclas.register(stdin)
COLORES = ((Color.RED, "rojo"), (Color.YELLOW, "amarillo"), (Color.GREEN, "verde"),
           (Color.BLUE, "azul"), (Color.WHITE, "blanco"))

# pierna derecha, su sentido, pierna izquierda, su sentido, brazos
der, sder, izq, sizq, brazos = "A", 1, "C", -1, "D"

DO, RE, MI, FA, SOL, LA, SIB, DO2, RE2 = 523, 587, 659, 698, 784, 880, 932, 1047, 1175
_A = ((DO, 1), (DO, 1), (SOL, 1), (SOL, 1), (LA, 1), (LA, 1), (SOL, 2),
      (FA, 1), (FA, 1), (MI, 1), (MI, 1), (RE, 1), (RE, 1), (DO, 2))
_B = ((SOL, 1), (SOL, 1), (FA, 1), (FA, 1), (MI, 1), (MI, 1), (RE, 2))
# nombre: (milisegundos por pulso, pulsos por paso, notas)
BAILES = {
    "cucaracha": (190, 3, ((DO, 1), (DO, 1), (DO, 1), (FA, 3), (LA, 2), (DO, 1), (DO, 1), (DO, 1), (FA, 3), (LA, 3),
                  (FA, 2), (FA, 1), (MI, 1), (MI, 1), (RE, 1), (RE, 1), (DO, 4),
                  (DO, 1), (DO, 1), (DO, 1), (MI, 3), (SOL, 2), (DO, 1), (DO, 1), (DO, 1), (MI, 3), (SOL, 3),
                  (DO2, 2), (RE2, 1), (DO2, 1), (SIB, 1), (LA, 1), (SOL, 1), (FA, 4))),
    "estrellita": (380, 2, _A + _B + _B + _A),
    "navidad": (260, 2, ((MI, 1), (MI, 1), (MI, 2), (MI, 1), (MI, 1), (MI, 2), (MI, 1), (SOL, 1), (DO, 1), (RE, 1), (MI, 4),
                (FA, 1), (FA, 1), (FA, 1), (FA, 1), (FA, 1), (MI, 1), (MI, 2),
                (SOL, 1), (SOL, 1), (FA, 1), (RE, 1), (DO, 4))),
}
PASOS = ((60, -60), (-60, 60), (45, 45), (60, -60), (70, 0), (0, 70), (-60, 60))
CARAS = ("0000009090000009000909990", "0909099999999990999000900")

camina_fin = camina_id = None
giros = {}                  # motor: (numero de orden, hora limite)
suena_fin = suena_id = None
letras, letras_id, letra_sig = "", None, 0
baile = None
brazo_fin = None
imagen = None


def di(numero):
    if numero:
        print("f", numero)


def dibuja(puntos):
    global imagen
    imagen = Matrix([[int(puntos[f * 5 + c]) * 100 // 9 for c in range(5)] for f in range(5)])
    hub.display.icon(imagen)


def suena(frecuencia, ms):
    global suena_fin
    if frecuencia:
        hub.speaker.beep(frecuencia, -1)
    suena_fin = reloj.time() + ms


def calla():
    global suena_fin
    suena_fin = None
    hub.speaker.beep(500, 0)


def para_piernas():
    for p in (der, izq):
        if p in motores:
            motores[p].stop()


def camina(d, i):
    if der in motores:
        motores[der].run(d * sder)
    if izq in motores:
        motores[izq].run(i * sizq)


def gira(numero, letra, grados, velocidad):
    if letra not in motores or not grados:
        return di(numero)
    if letra in giros:
        di(giros[letra][0])
    velocidad = max(50, min(1000, abs(velocidad)))
    motores[letra].run_angle(velocidad, grados, Stop.COAST, False)
    giros[letra] = (numero, reloj.time() + abs(grados) * 2000 // velocidad + 1200)


def para_todo():
    global camina_fin, camina_id, suena_id, letras, letras_id, baile, brazo_fin
    for m in motores.values():
        m.stop()
    pendientes = [camina_id, suena_id, letras_id] + [g[0] for g in giros.values()] + [baile and baile["id"]]
    camina_fin = camina_id = suena_id = letras_id = baile = None
    brazo_fin = None
    letras = ""
    giros.clear()
    calla()
    for p in pendientes:
        di(p)


def orden(partes):
    global camina_fin, camina_id, suena_id, letras, letras_id, letra_sig, baile, brazo_fin
    global der, sder, izq, sizq, brazos
    n, o, d = partes[0], partes[1], partes[2:]
    if o == "s":
        para_todo()
        di(n)
    elif o == "w":                       # caminar: derecha, izquierda (grados/s), milisegundos
        if baile:
            para_todo()
        di(camina_id)
        camina(int(d[0]), int(d[1]))
        camina_id, camina_fin = n, reloj.time() + int(d[2])
    elif o == "a":                       # brazos libres: velocidad, milisegundos
        if baile:
            para_todo()
        if brazos in motores:
            if brazos in giros:
                di(giros.pop(brazos)[0])
            motores[brazos].run(int(d[0]))
            brazo_fin = reloj.time() + int(d[1])
        di(n)
    elif o == "g":                       # girar un motor: puerto, grados, velocidad
        gira(n, d[0], int(d[1]), int(d[2]))
    elif o == "c":                       # cara: 25 numeros del 0 al 9
        letras = ""
        dibuja(d[0])
        di(n)
    elif o == "t":                       # texto, una letra a la vez
        letras, letras_id, letra_sig = " ".join(d), n, 0
    elif o == "n":                       # nota: frecuencia, milisegundos
        di(suena_id)
        suena_id = n
        suena(int(d[0]), int(d[1]))
    elif o == "v":
        hub.speaker.volume(int(d[0]))
        di(n)
    elif o == "l":                       # luz del boton: tono, saturacion, brillo
        hub.light.on(Color(int(d[0]), int(d[1]), int(d[2])))
        di(n)
    elif o == "o":                       # luces de los ojos: 4 brillos
        if ojos:
            ojos.lights.on([int(x) for x in d])
        di(n)
    elif o == "b" and d[0] in BAILES:
        para_todo()
        pulso, cada, notas = BAILES[d[0]]
        baile = {"id": n, "pulso": pulso, "cada": cada * pulso, "notas": notas, "i": 0, "sig": reloj.time(),
                 "paso": reloj.time(), "k": 0, "casa": {p: m.angle() for p, m in motores.items()}}
    elif o == "r":
        hub.display.orientation(LADOS[int(d[0]) % 4])
        if imagen:
            hub.display.icon(imagen)
        di(n)
    elif o == "k":
        para_todo()
        der, sder, izq, sizq, brazos = d[0], int(d[1]), d[2], int(d[3]), d[4]
        di(n)
    else:
        di(n)


def avanza_baile(t):
    global baile
    b = baile
    if t >= b["sig"]:
        if b["i"] >= len(b["notas"]):
            baile = None
            calla()
            for p in (der, izq, brazos):
                if p in motores:
                    motores[p].run_target(300, b["casa"][p], Stop.COAST, False)
            dibuja(CARAS[1])
            return di(b["id"])
        nota, dura = b["notas"][b["i"]]
        suena(nota, dura * b["pulso"] - 25)
        b["sig"] += dura * b["pulso"]
        b["i"] += 1
    if t >= b["paso"]:
        k, casa = b["k"], b["casa"]
        d, i = PASOS[k // 2 % len(PASOS)]
        if k % 2:                        # el segundo tiempo de cada paso regresa a su lugar
            d = i = 0
        for p, g in ((der, d * sder), (izq, i * sizq)):
            if p in motores:
                motores[p].run_target(400, casa[p] + g, Stop.COAST, False)
        if brazos in motores and motores[brazos].done():
            motores[brazos].run_target(700, casa[brazos] + (0 if k % 2 else 150), Stop.COAST, False)
        dibuja(CARAS[k // 2 % 2])
        b["k"] += 1
        b["paso"] += b["cada"]


def lee_color():
    if not ojo_color:
        return "-", 0, 0, 0
    c, x = ojo_color.color(), ojo_color.hsv()
    for color, nombre in COLORES:
        if c == color:
            return nombre, x.h, x.s, x.v
    return "nada", x.h, x.s, x.v


hub.speaker.volume(50)
hub.display.orientation(LADOS[1])
dibuja(CARAS[0])
base = hub.imu.acceleration()
base = [base[i] for i in range(3)]


def inclinacion():
    a = hub.imu.acceleration()
    p = sum([a[i] * base[i] for i in range(3)])
    m = (sum([a[i] ** 2 for i in range(3)]) * sum([x * x for x in base])) ** 0.5
    return 0 if not m else round(100 * p / m)      # 100 = derecho, 87 = 30 grados, 0 = acostado


print("listo", "".join(sorted(motores)) or "-", 1 if ojos else 0, 1 if ojo_color else 0)
linea = ""
ultima = tele = cuida = 0
ladeado = 0
derecho = 100
while reloj.time() - ultima < 5000:
    t = reloj.time()
    try:
        while teclas.poll(0):
            c = stdin.read(1)
            if c == "\n":
                ultima = t
                partes, linea = linea.split(), ""
                if len(partes) > 1:
                    orden(partes)
            elif len(linea) < 120:
                linea += c
        if baile:
            avanza_baile(t)
        if camina_fin is not None and t >= camina_fin:
            para_piernas()
            di(camina_id)
            camina_fin = camina_id = None
        if brazo_fin is not None and t >= brazo_fin:
            if brazos not in giros:
                motores[brazos].stop()
            brazo_fin = None
        for letra in list(giros):
            numero, limite = giros[letra]
            if motores[letra].done() or t > limite:
                if t > limite:
                    motores[letra].stop()
                del giros[letra]
                di(numero)
        if suena_fin is not None and t >= suena_fin:
            calla()
            if not baile:
                di(suena_id)
                suena_id = None
        if letras_id and t >= letra_sig:
            if letras:
                hub.display.char(letras[0])
                letras, letra_sig = letras[1:], t + 500
            else:
                hub.display.off()
                di(letras_id)
                letras_id = None
        if t >= cuida:
            cuida = t + 40
            derecho = inclinacion()
            ladeado = ladeado + 1 if derecho < 82 else 0
            if ladeado == 5 and (baile or camina_fin is not None):
                para_todo()
                print("ladeado")
            if t - ultima > 2500 and (baile or giros or brazo_fin is not None or camina_fin is not None):
                para_todo()              # se perdio la senal
        if t >= tele:
            tele = t + 200
            color, h, s, v = lee_color()
            print("T", ojos.distance() if ojos else -1, color, h, s, v, derecho, hub.battery.voltage(),
                  ",".join([p + str(motores[p].angle()) for p in sorted(motores)]) or "-")
    except OSError:
        print("error se solto un cable")
        break
    except (ValueError, IndexError):
        print("error orden")
    wait(5)
para_todo()
