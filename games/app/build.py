"""Makes every game in games/ installable and playable offline. Run from anywhere after adding or changing a game:

    python3 games/app/build.py            (needs Pillow, only to draw icons that are missing)

It reads the cards in games/index.html. For each game it writes app/<game>.webmanifest, app/<game>.json (the list of
files to keep on the phone, with a hash of each) and app/icons/<game>.png and .webp, and puts the tags between the
"app" comments in the head of the game's index.html. Running it again changes only what is out of date.
To redraw an icon: set its crop in CROP, delete its two pictures in app/icons and run this again."""
import hashlib, html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
GAMES, APP = ROOT/'games', ROOT/'games/app'
# These stream their streets from the internet, so they get an icon but no offline copy. Keep in step with ONLINE in sw.js.
ONLINE = {'earth', 'any-city'}
TEXT = {'.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg'}
SKIP = re.compile(r'(license|licence|credits|readme|ofl)[^/]*$|\.(md|txt|py|map)$|/tests?/|/test\.m?js$|/\.', re.I)
# Square cut from the card picture: centre x, centre y (0 to 1) and size (1 = the picture's short side).
CROP = {
    'earth': (.78, .44, .68), 'any-city': (.69, .5, .8), 'powder-rush': (.47, .6, .8), 'room-for-one-more': (.48, .5, .85),
    'give-peas-a-chance': (.5, .6, .8), 'no-vacancy': (.45, .5, .8), 'small-game': (.5, .55, .85), 'who-goes-there': (.5, .6, .8),
    'cold-feet': (.5, .45, .9), 'good-as-gold': (.38, .68, .64), 'moonslide': (.5, .56, .6), 'mud-comet': (.5, .5, .85),
    'bonn-madness': (.58, .68, .62), 'piece-of-cake': (.49, .74, .52), 'gravity-duel': (.5, .45, .9), 'pop-goes-the-weasel': (.28, .5, 1),
    'after-you': (.43, .63, .62), 'dead-rail': (.5, .45, .9), 'brass-racket': (.76, .45, .9), 'the-understudy': (.5, .5, .8), 'ebb-and-iron': (.34, .5, .8),
    'doomish': (.52, .5, .8), 'pie-in-the-sky': (.5, .7, .6), 'keep-off-the-grass': (.77, .55, .9), 'snug-as-a-bug': (.58, .55, .9),
    'rough-cut': (.42, .68, .64), 'rain-check': (.34, .4, .8), 'hold-the-pickles': (.72, .5, 1), 'nine-lives': (.48, .48, .5),
    'sweet-revenge': (.57, .56, .88), 'block-party': (.47, .6, .8), 'paint-the-town-red': (.5, .58, .84), 'keep-it-down': (.66, .68, .64),
    'down-for-the-count': (.34, .24, .48), 'bull-at-a-gate': (.69, .55, .8), 'long-dog': (.76, .5, 1), 'snake': (.5, .48, .8),
    'the-stolen-hour': (.5, .55, .85), 'tetris': (.5, .75, 1), 'sokoban': (.55, .55, .9), 'cute-as-a-button': (.63, .25, .5),
    'spitting-distance': (.53, .72, .56), 'walking-on-eggshells': (.28, .5, 1), 'raising-a-stink': (.77, .5, 1), 'flow': (.62, .3, .6),
    'lost-in-the-noise': (.81, .58, .76), 'cold-shoulder': (.36, .5, .8), 'first-drop': (.48, .42, .8), 'feet-first': (.49, .42, .84),
    'falling-around': (.28, .57, .74), 'open-wide': (.65, .6, .8), 'one-mouse-power': (.3, .45, .9), 'trip-trap': (.4, .28, .56),
    'light-eater': (.51, .5, .95), 'making-waves': (.84, .3, .6), 'moth-picture-show': (.26, .42, .8), 'bump-in-the-night': (.62, .64, .7),
    'deep-breath': (.52, .5, .7), 'slip-drip-puff': (.2, .4, .5), 'demon-at-the-door': (.6, .24, .48), 'when-pigs-fly': (.24, .36, .7),
    'fieldwork': (.35, .5, .9), 'dont-look-yet': (.25, .6, .8), 'strings-attached': (.29, .48, .9), 'thick-as-thieves': (.75, .5, 1),
    'weak-at-the-knees': (.54, .5, .9), 'packed-like-sardines': (.74, .5, 1), 'the-upper-crust': (.5, .24, .48), 'going-down': (.5, .52, .5),
    'glow-figure': (.53, .3, .6), 'drink-like-a-fish': (.74, .62, .76), 'order-order': (.28, .42, .84), 'elephant-in-the-room': (.69, .36, .72),
    'slippery-slope': (.48, .3, .55), 'ducks-in-a-row': (.19, .45, .5), 'breed-like-rabbits': (.17, .6, .76), 'flip-flop': (.38, .5, .9),
    'a-cute-angle': (.3, .6, .78), 'on-the-fence': (.47, .36, .7), 'x-marks-the-spot': (.72, .4, .7), 'fat-chance': (.42, .68, .64),
    'pants-on-fire': (.5, .7, .6), 'average-joeys': (.5, .25, .5), 'counting-sheep': (.23, .74, .5), 'hum-the-dragon': (.34, .42, .6),
    'saucer-serenade': (.6, .5, .9), 'pots-and-marbles': (.25, .63, .5), 'birds-on-a-wire': (.32, .48, .5), 'goat-leap': (.31, .58, .84),
    'monster-choir': (.35, .6, .8), 'cat-and-moon': (.35, .5, 1), 'bad-apple': (.49, .48, .8), 'maestro-please': (.36, .52, .36),
    'tickets-please': (.5, .33, .66), 'secret-knock': (.5, .6, .8), 'drummer-overboard': (.85, .47, .6), 'both-paws': (.5, .5, .95),
    'fly-on-the-line': (.56, .6, .8), 'grand-staff-hotel': (.53, .3, .6), 'apples-and-turnips': (.44, .28, .56), 'two-by-two': (.38, .5, .9),
    'three-scoops': (.38, .6, .8), 'the-way-home': (.24, .68, .62), 'bear-in-the-basement': (.5, .78, .44), 'three-in-a-bun': (.85, .55, .6),
    'scale-the-peak': (.64, .38, .6), 'falscher-hase': (.5, .5, .8), 'wurst-case': (.6, .52, .5), 'halb-cuckoo': (.28, .52, .96),
    'hand-in-glove': (.29, .48, .9), 'der-die-dachs': (.5, .42, .44), 'goat-in-a-coat': (.5, .42, .84), 'chord-detective': (.49, .5, .95),
}
HUB_ICON = ['no-vacancy', 'goat-in-a-coat', 'cut-to-the-quick', 'tickets-please']

def games():
    page = (GAMES/'index.html').read_text()
    text = lambda s: html.unescape(re.sub(r'<[^>]+>', '', s)).strip()
    out = {'earth': ('Any City Madness', 'games/img/earth.webp', 'Name a place, dive from orbit and drive through its real streets.'),
           'any-city': ('Any City Madness Light', 'games/img/any-city.webp', 'Drive real streets around the world, on older phones too.'),
           'powder-rush': ('Powder Rush', 'games/img/powder-rush.webp', 'Three downhill ski courses. Slide to steer and race your ghost.')}
    for slug, body in re.findall(r'<a class="item" href="/games/([^/"]+)/">(.*?)</a>', page, re.S):
        img = re.search(r'<img[^>]*?src="/([^"?]+)', body)[1]
        out[slug] = (text(re.search(r'<h[34][^>]*>(.*?)</h', body, re.S)[1]), img, text(re.search(r'<p>(.*?)</p>', body, re.S)[1]))
    return out

def crop(slug, img, size):
    from PIL import Image
    im = Image.open(ROOT/img).convert('RGB'); x, y, k = CROP.get(slug.lower(), (.5, .5, 1))
    a = min(im.size)*k; left = min(max(x*im.width - a/2, 0), im.width - a); top = min(max(y*im.height - a/2, 0), im.height - a)
    return im.resize((size, size), Image.LANCZOS, box=(left, top, left + a, top + a))

def icons(slug, draw):
    png, webp = APP/f'icons/{slug}.png', APP/f'icons/{slug}.webp'
    if png.exists() and webp.exists(): return
    im = draw(512); im.save(webp, quality=82, method=6)
    im.resize((180, 180), 1).quantize(256, dither=1).save(png, optimize=True)

def needs(start):
    """The files under start, and every file of the site outside it that they name by path."""
    found, queue = set(), [p for p in sorted(start.rglob('*')) if p.is_file()] if start.is_dir() else [start]
    while queue:
        p = queue.pop()
        if p in found or SKIP.search('/' + p.relative_to(ROOT).as_posix()): continue
        found.add(p)
        if p.suffix not in TEXT or p.stat().st_size > 2e6: continue
        for ref in re.findall(r'''["'`(]((?:\.\./|\./|/(?:games|css|img|js)/)[\w./-]+\.\w+)''', p.read_text(errors='ignore')):
            q = (ROOT/ref[1:] if ref[0] == '/' else p.parent/ref).resolve()
            if q.is_file() and ROOT in q.parents and APP not in q.parents and q != GAMES/'index.html': queue.append(q)
    return found

def put(path, s):
    if not path.exists() or path.read_text() != s: path.write_text(s); print('wrote', path.relative_to(ROOT))

def tag(page, slug, name):
    s = re.sub(r'[ \t]*<!-- app -->.*?<!-- /app -->\n?', '', page.read_text(), flags=re.S)
    block = (f'<!-- app --><link rel="manifest" href="/games/app/{slug}.webmanifest"><link rel="apple-touch-icon" href="/games/app/icons/{slug}.png">'
             f'<meta name="apple-mobile-web-app-title" content="{html.escape(name)}"><script defer src="/games/app/app.js" data-app="{slug}"></script><!-- /app -->\n')
    assert '</head>' in s, page
    i = s.index('</head>'); i = s.rfind('\n', 0, i) + 1 if s[s.rfind('\n', 0, i) + 1:i].strip() == '' else i
    put(page, s[:i] + block + s[i:])

def app(slug, name, about, url, page, files):
    theme = re.search(r'<meta name="theme-color" content="([^"]+)"', page.read_text()); theme = theme[1] if theme else '#101418'
    put(APP/f'{slug}.webmanifest', json.dumps({'id': url, 'name': name, 'short_name': name, 'description': about, 'start_url': url, 'scope': '/games/',
        'display': 'standalone', 'background_color': theme, 'theme_color': theme, 'icons': [
        {'src': f'/games/app/icons/{slug}.webp', 'sizes': '512x512', 'type': 'image/webp'}, {'src': f'/games/app/icons/{slug}.png', 'sizes': '180x180', 'type': 'image/png'}]}, ensure_ascii=False, indent=1) + '\n')
    tag(page, slug, name)
    if files is None: return
    files = files | {APP/'app.js'}
    path = lambda p: '/' + re.sub(r'(^|/)index\.html$', r'\1', p.relative_to(ROOT).as_posix())
    put(APP/f'{slug}.json', json.dumps({'bytes': sum(p.stat().st_size for p in files),
        'files': {path(p): hashlib.sha1(p.read_bytes()).hexdigest()[:10] for p in sorted(files)}}, indent=0) + '\n')

if __name__ == '__main__':
    (APP/'icons').mkdir(exist_ok=True); all_games = games()
    for slug, (name, img, about) in all_games.items():
        page = GAMES/slug/'index.html'
        icons(slug, lambda n: crop(slug, img, n))
        app(slug, name, about, f'/games/{slug}/', page, None)   # the tags go in before the files are hashed
        if slug not in ONLINE: app(slug, name, about, f'/games/{slug}/', page, needs(GAMES/slug))
    def hub(n):
        from PIL import Image
        im = Image.new('RGB', (n, n))
        for i, g in enumerate(HUB_ICON): im.paste(crop(g, all_games[g][1], n//2), (i % 2*(n//2), i//2*(n//2)))
        return im
    icons('games', hub)
    hub_page = GAMES/'index.html'; about = 'All of Jason’s games in one place.'
    app('games', 'Jason’s Games', about, '/games/', hub_page, None)
    app('games', 'Jason’s Games', about, '/games/', hub_page, needs(hub_page) | {ROOT/g[1] for g in all_games.values()} | {GAMES/'img/earth-tall.webp'})
    names = {slug: g[0] for slug, g in all_games.items()}
    print(len(names), 'games')
