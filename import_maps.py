import json, sys, shutil
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1]).resolve()
assets = root / "private/content-source/map-images"
out = Path(__file__).parent / "public"
records = []
def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))

import ast
translations = ast.parse((root/'source/godinavi/map_text.py').read_text(encoding='utf-8-sig'))
facility_text = ast.literal_eval(next(node.value for node in translations.body if isinstance(node,ast.Assign) and getattr(node.targets[0],'id',None)=='TEXT'))
for path in sorted((root / "content-source/maps").rglob("*.json")):
    source = read(path)
    item = {k: source[k] for k in ("id","names","transform","annotationTransform","geometry","gameMapIds","contributors","imageSize","isPKArea") if k in source}
    item["group"] = {"town":"마을","field":"필드","facilities":"시설"}.get(path.parent.name,"던전")
    if item["id"]=="centerpvp1f":
        item["group"]="필드"
    item["name"] = source["names"]["ko"][0]
    image = source.get("images",{}).get("ko") or source["image"]
    item["image"] = image
    for key in ("portals","facilities"):
        item[key] = [{k:p[k] for k in ("x","y","name","targetMapId") if k in p} for p in source.get(key,[])]
    if source.get("monsterIds"):
        item["monsterIds"]=source["monsterIds"]
        item["habitatMin"]=source.get("levelRange",{}).get("min")
    for portal,original in zip(item["portals"],source.get("portals",[])):
        portal["names"]=original.get("names",{})
    for shop in item["facilities"]:
        values=facility_text[shop["name"]]
        shop["names"]={k:values[v] for k,v in (("ko","KR"),("ja","JP"),("en","EN"),("zh-TW","ZH"))}
    records.append(item)

# Admission limits are separate from monster levelRange.
catalog = root.parent / "GD_MONSTER/gd-monster-index/data.json"
entries = {m["id"]:m["entry"] for m in read(catalog)["maps"] if m.get("entry")}
# Official guide, 미로 컨텐츠 (https://playinworld.co.kr/howto/howto_kr).
entries.setdefault("maze1", dict(min=6,max=None))
for item in records:
    entry=entries.get(item["id"])
    if item["group"] in ("필드","던전") and entry and entry.get("min") is not None:
        item["entry"] = dict(min=entry["min"],max=entry.get("max"))

from export_monsters import export_monsters
export_monsters(root,out,records)
from export_detail import export_detail
export_detail(root,out,records)

from portal_pairs import link_portals
link_portals(records)

world = read(assets / "other/worldmap-layout.json")
records.append(dict(id="world", name="월드맵", group="세계", image=world["image"],
                    regions=world["regions"], imageSize=dict(zip(("width","height"),world["size"]))))
for item in records:
    if item["id"]=="maze1":
        item.update(image="maps/rendered/event0005.webp",gameMapIds=[601],imageSize=dict(width=1920,height=993))
        assert (out/item["image"]).is_file()
        continue
    relative = Path(item["image"]).relative_to("maps")
    assert ".." not in relative.parts
    dest = out / "maps" / relative
    dest.parent.mkdir(exist_ok=True, parents=True)
    shutil.copyfile(assets / relative,dest)
    with Image.open(dest) as im:
        im.thumbnail((144,88))
        im.save(out / "thumbs" / (item["id"]+".webp"))
(out/"maps.json").write_text(json.dumps(records,ensure_ascii=False,indent=1), encoding="utf8")



