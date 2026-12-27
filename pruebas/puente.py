import asyncio,sys,json
from bleak import BleakScanner,BleakClient
S="c5f50001-8280-46da-89f4-6d8051e4aeef";C="c5f50002-8280-46da-89f4-6d8051e4aeef"
def out(o): print(json.dumps(o),flush=True)
async def main():
    d=await BleakScanner.find_device_by_filter(lambda d,a:S in a.service_uuids,20)
    if not d: return out({"e":"no encontrado"})
    async with BleakClient(d) as c:
        await c.start_notify(C,lambda _,b:out({"n":list(b)})); out({"ok":0})
        while True:
            l=await asyncio.to_thread(sys.stdin.readline)
            if not l: break
            try: await c.write_gatt_char(C,bytes(json.loads(l)),response=True); out({"ok":1})
            except Exception as x: out({"e":str(x)})
asyncio.run(main())
