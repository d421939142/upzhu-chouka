extends SceneTree
## Packs avatars into one sheet for the preview page (the preview cannot load images from other sites).
##   Godot --headless --script tools/make_atlas.gd -- <list of image paths, one per line> <out.webp> [tile] [cols]
func _init():
	var args := OS.get_cmdline_user_args()
	var paths := FileAccess.get_file_as_string(args[0]).strip_edges().split("\n")
	var tile := int(args[2]) if args.size() > 2 else 128
	var cols := int(args[3]) if args.size() > 3 else 15
	var rows := ceili(paths.size() / float(cols))
	var sheet := Image.create(cols * tile, rows * tile, false, Image.FORMAT_RGB8)
	sheet.fill(Color("1a1c26"))
	var missing := 0
	for i in paths.size():
		var img := Image.load_from_file(paths[i])
		if img == null or img.is_empty():
			missing += 1
			continue
		img.convert(Image.FORMAT_RGB8)
		img.resize(tile, tile, Image.INTERPOLATE_LANCZOS)
		sheet.blit_rect(img, Rect2i(0, 0, tile, tile), Vector2i((i % cols) * tile, (i / cols) * tile))
	sheet.save_webp(args[1], true, 0.82)
	print("atlas ", paths.size(), " tiles, missing ", missing, ", ", sheet.get_width(), "x", sheet.get_height())
	quit()
