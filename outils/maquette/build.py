# Régénère maquette.html : python3 gen_sprites.py && python3 gen_side.py && python3 build.py  (dans ce dossier, Pillow requis)
import json
s = json.load(open("sprites.json")); t = open("template_mobile.html").read()
for k, v in s.items(): t = t.replace("{{%s}}" % k, v)
open("../../maquette.html", "w").write(t)
print("maquette.html régénérée")
