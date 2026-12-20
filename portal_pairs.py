"""Compile a reciprocal point for each traversable atlas gate."""
from collections import defaultdict

# Pair the ATR doorways by screen quadrant after isometric projection.
ARENA = {(14,117):(0,119), (91,12):(119,0),
         (97,222):(119,239), (223,119):(239,118)}

def link_portals(records):
    maps = {m["id"]:m for m in records}
    by_id = {n:m for m in records for n in m.get("gameMapIds",[])}
    for x,y in ARENA:
        maps["middle"]["portals"].append(dict(x=x,y=y,targetMapId=476,name=maps["centerpvp1f"]["name"]))

    # Adjacent samples for the same doorway. Use one visible point per door.
    aliases = {("remria",191,215,188),("3_baldium",159,129,3),("8_caswell",44,11,5)}
    sides = defaultdict(list)
    for m in records:
        m["portals"]=[p for p in m["portals"] if (m["id"],p["x"],p["y"],p["targetMapId"]) not in aliases]
        for p in m["portals"]:
            dest = by_id.get(p["targetMapId"])
            if dest:
                sides[m["id"],dest["id"]].append(p)
    def xy(p):
        return p["x"],p["y"]
    def ordered(points):
        # Parallel exits run along the same axis. Use tile order, not CSV row order.
        def span(axis):
            values=[p[axis] for p in points]
            return max(values)-min(values)
        axis=max(("x","y"),key=span)
        return sorted(points,key=lambda p:p[axis])
    for (src,dst),points in sides.items():
        if src>dst:
            continue
        opposite=sides[dst,src]
        if src=="centerpvp1f" and dst=="middle":
            pairs=[(next(p for p in points if xy(p)==ARENA[xy(q)]),q) for q in opposite]
        else:
            pairs=zip(ordered(points),ordered(opposite),strict=True)
        for p,q in pairs:
            p["returnPoint"]=xy(q)
            q["returnPoint"]=xy(p)
    assert all("returnPoint" in p for side in sides.values() for p in side)

