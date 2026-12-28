import json,sys
# uso: python3 arma.py resumen.json dias.txt edad.txt region.txt ubic.txt a_edad.txt a_region.txt a_red.txt salida.json
# resumen.json: {"corte","total":{...},"piezas":[...],"conjuntos":[...]} con las filas tal como las da Meta. Nunca pasa gasto ni costos.
R=json.load(open(sys.argv[1]))
rd=lambda p:json.loads(json.load(open(p))["ad_entities"])
n=lambda x:int(float(x or 0))
dias,edad,reg,ubi=[rd(p) for p in sys.argv[2:6]]
D={}
for r in dias:
    d=D.setdefault(r["date_start"],{"d":r["date_start"],"ig":[0,0],"fb":[0,0],"ot":[0,0]})
    k={"instagram":"ig","facebook":"fb"}.get(r["publisher_platform"],"ot")
    d[k][0]+=n(r["impressions"]); d[k][1]+=n(r.get("link_click"))
FX={"Distrito Especial":"Bogotá","Atlantico":"Atlántico","Bolivar":"Bolívar","Boyaca":"Boyacá","Caqueta":"Caquetá","Choco":"Chocó","Cordoba":"Córdoba","Guainia":"Guainía","Narino":"Nariño","Quindio":"Quindío","San Andres y Providencia":"San Andrés y Providencia","Vaupes":"Vaupés"}
regs=[[FX.get(r["region"],r["region"]),n(r["impressions"]),n(r.get("link_click")),n(r.get("reach"))] for r in reg if r["region"]!="Unknown"]
E={}
for r in edad:
    if r["age"].lower()=="unknown": continue
    e=E.setdefault(r["age"],{"e":r["age"],"m":[0,0],"h":[0,0],"n":[0,0]})
    k={"female":"m","male":"h"}.get(r["gender"],"n"); e[k][0]+=n(r["impressions"]); e[k][1]+=n(r.get("link_click"))
T=R["total"]; Pz={}
def pieza(s): return "Carrusel de destinos" if s.startswith("Carrusel destinos") else "Reel de 35 segundos" if s.startswith("Reel comercial 35") else s.split(" | ")[0]
for a in R["piezas"]:
    if not n(a.get("impressions")): continue
    p=Pz.setdefault(pieza(a["name"]),[0,0]); p[0]+=n(a["impressions"]); p[1]+=n(a.get("link_click"))
# lo que falta frente al total es de la primera campaña del 24 dic (archivada), que era el carrusel
c=Pz.setdefault("Carrusel de destinos",[0,0]); c[0]+=max(0,n(T["impressions"])-sum(v[0] for v in Pz.values())); c[1]+=max(0,n(T["link_click"])-sum(v[1] for v in Pz.values()))
# detalle por pieza (suma de todas las versiones del mismo anuncio)
aed,areg,ared=[rd(p) for p in sys.argv[6:9]]
A={}
# ver = [version, impresiones, personas]; las personas de varias versiones no se pueden sumar (se repiten)
def version(s): return {"Alcance":"Campaña de alcance","IG":"Tráfico, Instagram","FB":"Tráfico, Facebook"}.get(s.split(" | ")[-1],"Tráfico, primera versión")
def pz(nm): return A.setdefault(pieza(nm),{"n":pieza(nm),"est":"Pausado","imp":0,"cli":0,"int":0,"thr":0,"obj":[0,0,0],"ver":[],"red":{"ig":[0,0],"fb":[0,0],"ot":[0,0]},"edad":{},"reg":{}})
for a in R["piezas"]:
    q=pz(a["name"]); q["imp"]+=n(a.get("impressions")); q["cli"]+=n(a.get("link_click")); q["int"]+=sum(n(a.get(k)) for k in("post_reaction","post_save","post_shares","comment")); q["thr"]+=n(a.get("video_thruplay_watched_actions"))
    if n(a.get("reach")): q["ver"].append([version(a["name"]),n(a.get("impressions")),n(a["reach"])])
    if "| Alcance" in a["name"]: q["obj"][0]+=n(a.get("impressions"))
    else: q["obj"][1]+=n(a.get("link_click")); q["obj"][2]+=n(a.get("impressions"))
    e=a.get("effective_status","")
    if e=="ACTIVE": q["est"]="Activo"
    elif e in("PENDING_REVIEW","IN_PROCESS","PREAPPROVED") and q["est"]!="Activo": q["est"]="En revisión"
for r in ared:
    v=pz(r["name"])["red"][{"instagram":"ig","facebook":"fb"}.get(r["publisher_platform"],"ot")]; v[0]+=n(r.get("impressions")); v[1]+=n(r.get("link_click"))
for r in aed:
    if r["age"].lower()=="unknown" or r["gender"] not in("male","female"): continue
    v=pz(r["name"])["edad"].setdefault(r["age"],[0,0,0,0]); o=0 if r["gender"]=="female" else 2; v[o]+=n(r.get("impressions")); v[o+1]+=n(r.get("link_click"))
for r in areg:
    if r["region"]=="Unknown": continue
    v=pz(r["name"])["reg"].setdefault(FX.get(r["region"],r["region"]),[0,0]); v[0]+=n(r.get("impressions")); v[1]+=n(r.get("link_click"))
# obj = [impresiones de la campaña de alcance, clics de la de tráfico, impresiones de la de tráfico]; la campaña archivada era de tráfico
for q in A.values():
    if q["n"]=="Carrusel de destinos" and Pz.get(q["n"]): q["obj"][1]+=Pz[q["n"]][1]-q["cli"]; q["obj"][2]+=Pz[q["n"]][0]-q["imp"]
    if q["n"]=="Carrusel de destinos" and Pz.get(q["n"]): q["imp"],q["cli"]=Pz[q["n"]]  # incluye la primera campaña archivada
    q["edad"]=[[k]+v for k,v in sorted(q["edad"].items())]; q["reg"]=[[k]+v for k,v in sorted(q["reg"].items(),key=lambda x:-x[1][0])]
vis=sum(n(v["value"]) for s in R["conjuntos"] if "visit" in (s.get("results") or {}).get("indicator","") for v in s["results"].get("values",[]))
out={"corte":R["corte"],"total":{"imp":n(T["impressions"]),"per":n(T["reach"]),"cli":n(T["link_click"]),"vis":vis,"seg":[n(T.get("instagram_profile_follow_v2")),n(T.get("like"))],"int":sum(n(T.get(k)) for k in("post_reaction","post_save","post_shares","comment"))},
"dias":sorted(D.values(),key=lambda x:x["d"]),"edad":sorted(E.values(),key=lambda x:x["e"]),"regiones":sorted(regs,key=lambda x:-x[1]),
"piezas":[[k]+v for k,v in sorted(Pz.items(),key=lambda x:-x[1][0])],
"ubic":[[r["publisher_platform"],r["platform_position"],n(r["impressions"]),n(r.get("link_click"))] for r in ubi if n(r["impressions"])>=100],
"canales":R.get("canales",{}),"anuncios":sorted(A.values(),key=lambda x:-x["imp"])}
sc=sum(sum(d[k][1] for k in("ig","fb","ot")) for d in out["dias"]); out["total"]["cli"]=max(out["total"]["cli"],sc)
sd=sum(sum(d[k][0] for k in("ig","fb","ot")) for d in out["dias"])
assert out["total"]["imp"]>0 and abs(sd-out["total"]["imp"])/out["total"]["imp"]<.05,("no cuadran los dias con el total",sd,out["total"]["imp"])
assert "spent" not in json.dumps(out)
json.dump(out,open(sys.argv[9],"w"),ensure_ascii=False,separators=(",",":")); print("ok",out["total"],"dias",sd,"piezas",out["piezas"])
