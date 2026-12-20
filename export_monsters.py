"""Copy only the artwork and fields used by the map overlay."""
import json
import shutil
from pathlib import Path


def export_monsters(root, out, maps):
    source = root / "content-source/monsters"
    assets = root / "private/content-source"
    icons = assets / "runtime/assets/icons"
    dest = out / "monsters"
    dest.mkdir(exist_ok=True)
    (dest / "icons").mkdir(exist_ok=True)

    def read(path):
        return json.loads(path.read_text(encoding="utf-8-sig"))

    names = {}
    for key in ("attributes", "magic_attacks"):
        items = read(source / "catalogs" / (key + ".json"))["items"]
        names.update({m["id"]: m["names"] for m in items})
    data = {}
    for key in sorted({k for m in maps for k in m.get("monsterIds", [])}):
        m = read(source / "monsters" / (key + ".json"))
        data[key] = dict(name=m["names"], aliases=m.get("aliases",{}), attack=m["attackAttributeIds"],
                         weak=m["weaknessAttributeIds"] or ["none"], magic=m.get("magicAttackIds", []))
        shutil.copyfile(assets / "monster-images" / Path(m["image"]).name, dest / (key + ".png"))
    for key in {i for m in data.values() for i in m["magic"]}:
        shutil.copyfile(icons / "godinavi" / (key + ".png"), dest / "icons" / (key + ".png"))
    for key in ("fire","ice","neutral","divine","petrify","poison","disease"):
        file = "petrification" if key == "petrify" else key
        shutil.copyfile(icons / "monster_attributes" / (file + ".png"), dest / "icons" / (key + ".png"))
    (dest / "index.json").write_text(json.dumps(dict(names=names, monsters=data),ensure_ascii=False),encoding="utf8")
