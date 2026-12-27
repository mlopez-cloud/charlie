# Lo que corre dentro de Charlie (Pybricks). Recibe ordenes de la pagina, una por linea:
#   <numero> <orden> <datos...>      y contesta "f <numero>" cuando termina.
# Nada bloquea: todo avanza en el ciclo principal, para que "detener" siempre funcione.
from pybricks.hubs import InventorHub
from pybricks.iodevices import PUPDevice
from pybricks.parameters import Button, Color, Direction, Port, Side, Stop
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
brazo_vel = 0
topes = None                # angulos de los brazos (sube el derecho, sube el izquierdo), con margen para no golpear
busca = None                # busqueda de topes en curso
melodia, melodia_id = [], None
camina_vel = 0              # mayor que 0: va hacia adelante
freno, lejos = 0, 2000      # freno automatico: milimetros (0 = apagado) y ultima distancia vista
rumbo, vuelta = 0, None     # grados girados segun el giroscopio, y giro exacto en curso
imagen = None


def di(numero):
    if numero and numero != "0":
        print("f", numero)


def dibuja(puntos):
    global imagen
    imagen = Matrix([[int(puntos[f * 5 + c]) * 100 // 9 for c in range(5)] for f in range(5)])
    hub.display.icon(imagen)


def suena(frecuencia, ms):
    global suena_fin
    if frecuencia:
        hub.speaker.beep(frecuencia, -1)
    else:
        hub.speaker.beep(500, 0)
    suena_fin = reloj.time() + ms


def calla():
    global suena_fin, suena_id
    suena_fin = None
    hub.speaker.beep(500, 0)
    di(suena_id)
    suena_id = None


def para_piernas():
    for p in (der, izq):
        if p in motores:
            motores[p].stop()


def estorba():
    # Los ojos van en la mano izquierda: solo sirven de freno con ese brazo arriba.
    return freno and camina_vel > 0 and lejos < freno and topes and brazos in motores and (
        motores[brazos].angle() > topes[1] - (topes[1] - topes[0]) // 5)


def camina(d, i):
    global camina_vel
    camina_vel = d + i
    if estorba():
        return para_piernas()
    if der in motores:
        motores[der].run(d * sder)
    if izq in motores:
        motores[izq].run(i * sizq)


def gira(numero, letra, grados, velocidad):
    if letra not in motores or not grados or (letra == brazos and busca):
        return di(numero)
    if letra == brazos and topes:         # sin pasar de los topes
        a = motores[letra].angle()
        grados = max(topes[0], min(topes[1], a + grados)) - a
    if letra in giros:
        di(giros[letra][0])
    velocidad = max(50, min(1000, abs(velocidad)))
    motores[letra].run_angle(velocidad, grados, Stop.COAST, False)
    giros[letra] = (numero, reloj.time() + abs(grados) * 2000 // velocidad + 1200)


def brazo_a(porciento, velocidad):
    if topes:
        meta = topes[0] + (topes[1] - topes[0]) * max(0, min(100, porciento)) // 100
        motores[brazos].run_target(max(50, min(1000, velocidad)), meta, Stop.COAST, False)
        return abs(meta - motores[brazos].angle())
    return 0


def acaba_busca(t):
    # Los brazos van alternados: uno sube y el otro baja. Busca un tope, luego el otro, y los deja en medio. Con voltaje bajo: no fuerza nada.
    global busca, topes
    m = motores[brazos]
    b = busca
    if not (t - b["t"] > 400 and m.stalled()) and t - b["t"] < 6000:
        return
    m.stop()
    if t - b["t"] >= 6000:                # no hay tope: se mueve alrededor de donde estaba
        topes = (b["casa"] - 150, b["casa"] + 150)
    elif b["abajo"] is None:
        b["abajo"], b["t"] = m.angle(), t
        m.run(400)
        return
    elif m.angle() - b["abajo"] < 150:
        topes = (b["casa"] - 60, b["casa"] + 60)
    else:
        topes = (b["abajo"] + 30, m.angle() - 30)
    m.settings(9000)
    print("topes", b["abajo"], m.angle())
    n, busca = b["id"], None
    giros[brazos] = (n, t + 1500 + 3 * brazo_a(50, 700))


def para_todo():
    global camina_fin, camina_id, suena_id, letras, letras_id, baile, brazo_fin, busca, topes, melodia, melodia_id, vuelta
    if busca:
        topes = (busca["casa"] - 150, busca["casa"] + 150)
        motores[brazos].settings(9000)
        di(busca["id"])
        busca = None
    for m in motores.values():
        m.stop()
    pendientes = [camina_id, suena_id, letras_id, melodia_id, vuelta and vuelta["id"]] + [g[0] for g in giros.values()] + [baile and baile["id"]]
    camina_fin = camina_id = suena_id = letras_id = baile = None
    brazo_fin = melodia_id = vuelta = None
    melodia = []
    letras = ""
    giros.clear()
    calla()
    for p in pendientes:
        di(p)


def orden(partes):
    global camina_fin, camina_id, suena_id, letras, letras_id, letra_sig, baile, brazo_fin, brazo_vel, busca, topes
    global melodia, melodia_id, freno, vuelta
    global der, sder, izq, sizq, brazos
    n, o, d = partes[0], partes[1], partes[2:]
    if o == "s":
        para_todo()
        di(n)
    elif o == "w":                       # caminar: derecha, izquierda (grados/s), milisegundos
        if baile:
            para_todo()
        if vuelta:
            di(vuelta["id"])
            vuelta = None
        di(camina_id)
        camina(int(d[0]), int(d[1]))
        camina_id, camina_fin = n, reloj.time() + int(d[2])
    elif o == "a":                       # brazos libres: velocidad, milisegundos
        if baile:
            para_todo()
        v = int(d[0])
        if brazos in motores and not busca:
            if brazos in giros:
                di(giros.pop(brazos)[0])
                brazo_fin = None
            if not v:
                motores[brazos].stop()
                brazo_fin = None
            else:
                if brazo_fin is None or v != brazo_vel:
                    brazo_a(100 if v > 0 else 0, abs(v))
                brazo_vel, brazo_fin = v, reloj.time() + int(d[1])
        di(n)
    elif o == "p":                       # brazos: 0 sube el derecho, 50 en medio, 100 sube el izquierdo; velocidad
        if brazos not in motores or busca:
            return di(n)
        if brazos in giros:
            di(giros[brazos][0])
        brazo_fin = None
        v = max(50, min(1000, int(d[1])))
        giros[brazos] = (n, reloj.time() + brazo_a(int(d[0]), v) * 2000 // v + 1200)
    elif o == "h":                       # busca los topes de los brazos
        para_todo()
        topes = None
        if brazos not in motores:
            return di(n)
        m = motores[brazos]
        m.settings(4500)
        busca = {"id": n, "t": reloj.time(), "abajo": None, "casa": m.angle()}
        m.run(-400)
    elif o == "g":                       # girar un motor: puerto, grados, velocidad
        gira(n, d[0], int(d[1]), int(d[2]))
    elif o == "c":                       # cara: 25 numeros del 0 al 9
        di(letras_id)
        letras, letras_id = "", None
        dibuja(d[0])
        di(n)
    elif o == "t":                       # texto, una letra a la vez
        di(letras_id)
        letras, letras_id, letra_sig = " ".join(d), n, 0
    elif o == "n":                       # nota: frecuencia, milisegundos
        di(melodia_id)
        di(suena_id)
        melodia, melodia_id, suena_id = [], None, n
        suena(int(d[0]), int(d[1]))
    elif o == "m":                       # melodia: frecuencia y milisegundos, varias veces
        di(melodia_id)
        di(suena_id)
        suena_id = None
        melodia, melodia_id = [int(x) for x in d], n
        suena(melodia.pop(0), melodia.pop(0))
    elif o == "e":                       # freno automatico a tantos milimetros (0 = apagado)
        freno = int(d[0])
        di(n)
    elif o == "q":                       # giro exacto: grados (positivo = derecha), velocidad, sentido de las piernas
        if baile:
            para_todo()
        if vuelta:
            di(vuelta["id"])
        g, v = int(d[0]), int(d[1])
        camina_fin = None
        di(camina_id)
        camina_id = None
        vuelta = {"id": n, "desde": rumbo, "g": abs(g), "s": (1 if g > 0 else -1) * int(d[2]), "v": v,
                  "lim": reloj.time() + 2000 + abs(g) * 40, "lento": False}
        camina(-v * vuelta["s"], v * vuelta["s"])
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
                 "paso": reloj.time(), "k": 0, "brazo": 78, "casa": {p: m.angle() for p, m in motores.items()}}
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
            if brazos in motores:
                brazo_a(50, 700)
            for p in (der, izq):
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
            brazo_a(b["brazo"], 900)
            b["brazo"] = 100 - b["brazo"]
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


tam = sum([x * x for x in base]) ** 0.5 or 1
arriba = [x / tam for x in base]
sacudida = 0


def inclinacion():
    global sacudida
    a = hub.imu.acceleration()
    if abs(sum([a[i] ** 2 for i in range(3)]) ** 0.5 - tam) > 6000:
        sacudida += 1
    p = sum([a[i] * base[i] for i in range(3)])
    m = (sum([a[i] ** 2 for i in range(3)]) * sum([x * x for x in base])) ** 0.5
    return 0 if not m else round(100 * p / m)      # 100 = derecho, 87 = 30 grados, 0 = acostado


print("listo", "".join(sorted(motores)) or "-", 1 if ojos else 0, 1 if ojo_color else 0, "@@VERSION@@")
linea = ""
ultima = tele = cuida = 0
ladeado = 0
derecho = 100
antes = reloj.time()
while reloj.time() - ultima < 5000:
    t = reloj.time()
    w = hub.imu.angular_velocity()
    w = sum([w[i] * arriba[i] for i in range(3)])
    if abs(w) > 1:
        rumbo += w * (t - antes) / 1000
    antes = t
    try:
        while teclas.poll(0):
            c = stdin.read(1)
            if c == "\n":
                ultima = t
                partes, linea = linea.split(), ""
                if len(partes) > 1:
                    orden(partes)
            elif len(linea) < 200:
                linea += c
        if baile:
            avanza_baile(t)
        if busca:
            acaba_busca(t)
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
        if vuelta:
            falta = vuelta["g"] - abs(rumbo - vuelta["desde"])
            if falta <= 2 or t > vuelta["lim"]:
                para_piernas()
                n, vuelta = vuelta["id"], None
                di(n)
            elif falta < 35 and not vuelta["lento"]:
                vuelta["lento"] = True
                camina(-90 * vuelta["s"], 90 * vuelta["s"])
        if melodia_id and suena_fin is not None and t >= suena_fin:
            if len(melodia) > 1:
                suena(melodia.pop(0), melodia.pop(0))
            else:
                calla()
                n, melodia_id = melodia_id, None
                di(n)
        if suena_fin is not None and t >= suena_fin:
            calla()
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
            if ojos:
                lejos = ojos.distance()
            if camina_fin is not None and estorba():
                para_piernas()
            ladeado = ladeado + 1 if derecho < 82 else 0
            if ladeado >= 5 and (baile or vuelta or camina_fin is not None):
                print("ladeado")         # antes de contestar, para que la pagina no mande otro paso
                para_todo()
            if t - ultima > 2500 and (baile or busca or vuelta or giros or brazo_fin is not None or camina_fin is not None):
                para_todo()              # se perdio la senal
        if t >= tele:
            tele = t + 200
            color, h, s, v = lee_color()
            b = hub.buttons.pressed()
            print("T", lejos if ojos else -1, color, h, s, v, derecho, hub.battery.voltage(),
                  ",".join([p + str(motores[p].angle()) for p in sorted(motores)]) or "-",
                  sacudida, "I" if Button.LEFT in b else "D" if Button.RIGHT in b else "-", round(rumbo))
            sacudida = 0
    except OSError:
        print("error se solto un cable")
        break
    except (ValueError, IndexError):
        print("error orden")
    wait(5)
try:
    para_todo()
except OSError:
    pass
