# Corre dentro de Charlie (Pybricks): recibe una letra por Bluetooth y responde "ok <letra>".
# Mientras un programa corre, el hub no se anuncia por Bluetooth. Por eso termina solo
# si deja de llegar la senal "P" que la pagina manda cada segundo.
from pybricks.hubs import InventorHub
from pybricks.parameters import Icon, Side
from pybricks.tools import StopWatch, wait
from uselect import poll
from usys import stdin

hub = InventorHub()
hub.display.orientation(Side.RIGHT)
hub.speaker.volume(40)
teclas = poll()
teclas.register(stdin)
reloj = StopWatch()
print("listo")
while reloj.time() < 5000:
    if not teclas.poll(0):
        wait(10)
        continue
    c = stdin.buffer.read(1)
    reloj.reset()
    if c == b"F":
        hub.display.icon(Icon.HAPPY)
        hub.speaker.beep(784, 200)
    elif c == b"C":
        hub.display.icon(Icon.HEART)
        hub.speaker.beep(523, 200)
    else:
        continue
    print("ok", chr(c[0]))
