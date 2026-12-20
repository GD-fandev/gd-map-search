"""Render the matched maze FLD using the same tile renderer as the atlas."""
import sys, tempfile
from pathlib import Path
from PIL import Image

here = Path(__file__).resolve().parent
tools = here.parent / "New_gdnv/tools"
sys.dont_write_bytecode = True
sys.path[:0] = [str(tools), str(tools/"map_render")]
from sample_map_renderer import render

root = here.parent / "godius_client/base"
with tempfile.TemporaryDirectory() as tmp:
    raw = Path(tmp)/"maze.png"
    render(root/"map/event0005.fld", root/"map", root/"object",
           root/"data/system/default.pal", raw, 8)
    with Image.open(raw) as im:
        terrain = im.convert("RGBA")
        terrain.putalpha(terrain.convert("L").point(lambda n: min(n*12,255)))
        terrain = terrain.resize((1856,929),Image.Resampling.LANCZOS)
        atlas = Image.new("RGBA",(1920,993),"#10181e")
        atlas.alpha_composite(terrain,(32,32))
        result=atlas.convert("RGB")
        result.save(here/"public/maps/rendered/event0005.webp",quality=94,method=6)
        result.thumbnail((144,88))
        result.save(here/"public/thumbs/maze1.webp",quality=90)
