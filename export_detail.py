"""Package the local GD_MONSTER detail view and its data for standalone use."""
import json
import shutil


def export_detail(root, out, records):
    source = root.parent / "GD_MONSTER/gd-monster-index"
    dest = out / "monsters"
    def read(path):
        return json.loads(path.read_text(encoding="utf-8-sig"))

    data = read(source / "data.json")
    local = root / "content-source/monsters"
    maps = {m["id"]:m for m in records}
    for region in data["maps"]:
        region.pop("images",None)
        if region["id"] in maps:
            region["names"]={**maps[region["id"]]["names"], **region["names"]}
    extras = {"mino-thread":{"en":"Mino’s Thread","zh-TW":"米諾的線團"},
              "borges-bookmark":{"en":"Borges’s Bookmark","zh-TW":"波赫士的書籤"}}
    for key,rows in data["catalogs"].items():
        names = {m["id"]:m["names"] for m in read(local / "catalogs" / (key+".json"))["items"]}
        for row in rows:
            row["names"]={**names.get(row["id"],extras.get(row["id"],{})),**row["names"]}
    shown = {i for m in records for i in m.get("monsterIds",[])}
    monsters = {}
    for m in data["monsters"]:
        key=m["id"]
        if key not in shown:
            continue
        original=read(local / "monsters" / (key+".json"))
        for field in ("names","notes","aliases"):
            m[field]={**(original.get(field) or {}),**(m.get(field) or {})}
        m["image"]="/monsters/"+key+".png"
        monsters[key]=m
    assert shown==monsters.keys()
    data["monsters"]=monsters
    (dest/"detail.json").write_text(json.dumps(data,ensure_ascii=False),encoding="utf8")

    # Isolate the original modal styles in a shadow root.
    css=(source/"style.css").read_text(encoding="utf-8-sig")
    (dest/"detail.css").write_text(css.replace(":root{",":host{").replace("body{",":host{"),encoding="utf8")
    shutil.copyfile(source/"i18n.mjs",dest/"i18n.mjs")
    js=(source/"app.js").read_text(encoding="utf-8-sig")
    helpers=("const esc =","const colors=","const row=","function attrs(","function names(",
             "function magic(","function range(","function entry(","function pk(")
    lines=[next(line for line in js.splitlines() if line.startswith(prefix)) for prefix in helpers]
    template=js[js.index("function monsterDetail("):js.index("function mapPreview(")]
    # The viewer has no player level input. Keep the map's entry range only.
    template=template.replace("<br>${status(r)}","")
    if "status(" in template:
        raise ValueError("Unexpected player-level markup in monster detail template")
    code="export function createRenderer({t,name,catalogs,maps,lang}){\n"
    code+="\n".join(lines)+"\n"+template+"\nreturn monsterDetail\n}\n"
    (dest/"template.js").write_text(code,encoding="utf8")
    shutil.copyfile(source/"model.mjs",dest/"model.mjs")
