extends SceneTree
## Cuts the mascot's expressions out of 2×2 sheets painted on flat green and lays them in one strip.
##   Godot --headless --script tools/make_mascot.gd -- <out.webp> <frame_height> <sheet.png> [sheet2.png …]
## Each sheet holds four faces, read left to right, top to bottom; the strip keeps that order
## (art/mascot_sheet_v1: happy, smug, shocked, crying; v2: angry, laughing at you, bored, proud;
## v3: rolling with laughter, fake faint, tantrum, demanding; dance_a: 科目三 left/right, cheer up/crossed;
## dance_b: seaweed left/right, club fist up/clap).
## Green is keyed out (soft edge, green spill removed); every figure is trimmed, scaled by one common
## factor and set on the bottom edge of its frame, so swapping faces doesn't make her jump or change size.
const ASPECT := 0.78
const BASE := 12   # poses that set her size: the three expression sheets; dance sheets after them only fit in

func _init():
	var a := OS.get_cmdline_user_args()
	var fh := int(a[1])
	var fw := int(round(fh * ASPECT))
	var crops: Array[Image] = []
	var biggest := Vector2i.ZERO
	for path in a.slice(2):
		var src := Image.load_from_file(path)
		src.convert(Image.FORMAT_RGBA8)
		var w := src.get_width()
		var h := src.get_height()
		for y in h:   # key out the green
			for x in w:
				var c := src.get_pixel(x, y)
				var spill: float = c.g - maxf(c.r, c.b)
				if spill > 0.0:
					c.a = clampf(1.0 - (spill - 0.12) / 0.22, 0.0, 1.0)
					c.g = maxf(c.r, c.b)   # no green fringe left on the edges
					src.set_pixel(x, y, c)
		for q in 4:
			var qx := (q % 2) * (w / 2)
			var qy := (q / 2) * (h / 2)
			var box := Rect2i()
			var found := false
			for y in range(qy, qy + h / 2):
				for x in range(qx, qx + w / 2):
					if src.get_pixel(x, y).a > 0.2:
						var p := Rect2i(x, y, 1, 1)
						box = p if not found else box.merge(p)
						found = true
			crops.append(src.get_region(box))
			if crops.size() <= BASE:   # her size comes from the first sheets (standing poses)
				biggest = Vector2i(maxi(biggest.x, box.size.x), maxi(biggest.y, box.size.y))
	var k := minf((fw - 8) / float(biggest.x), (fh - 6) / float(biggest.y))
	var strip := Image.create(fw * crops.size(), fh, false, Image.FORMAT_RGBA8)
	strip.fill(Color(0, 0, 0, 0))
	for i in crops.size():
		var img := crops[i]
		var ki := minf(k, minf((fw - 4) / float(img.get_width()), (fh - 4) / float(img.get_height())))   # wide dance poses shrink only as much as they must
		img.resize(maxi(1, int(img.get_width() * ki)), maxi(1, int(img.get_height() * ki)), Image.INTERPOLATE_LANCZOS)
		strip.blend_rect(img, Rect2i(Vector2i.ZERO, img.get_size()), Vector2i(i * fw + (fw - img.get_width()) / 2, fh - img.get_height() - 3))
	strip.save_webp(a[0], true, 0.9)
	strip.save_png(a[0].get_basename() + ".png")
	print("mascot strip ", crops.size(), " faces, ", strip.get_width(), "x", strip.get_height(), " scale ", k)
	quit()
