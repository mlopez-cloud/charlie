# Corre dentro de Charlie (Pybricks): recibe una letra por Bluetooth y responde "ok <letra>".
from pybricks.hubs import InventorHub
from pybricks.parameters import Icon, Side
from usys import stdin

hub = InventorHub()
hub.display.orientation(Side.RIGHT)
hub.speaker.volume(40)
print("listo")
while True:
    c = stdin.buffer.read(1)
    if c == b"F":
        hub.display.icon(Icon.HAPPY)
        hub.speaker.beep(784, 200)
    elif c == b"C":
        hub.display.icon(Icon.HEART)
        hub.speaker.beep(523, 200)
    else:
        continue
    print("ok", chr(c[0]))
