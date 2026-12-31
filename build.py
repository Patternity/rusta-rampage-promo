#!/usr/bin/env python3
"""Builds index.html (English) and ru/index.html (Russian) from src/."""
import hashlib
import json
import re
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).parent
SITE = "https://patternity.dev/rusta-rampage-promo/"
REPO = "https://github.com/Patternity/rusta-rampage-promo/releases"
WORDS = json.loads((ROOT / "src/words.json").read_text())
BIG = "minigun-glitch"
SMALL = ["minigun-chill", "minigun-bubble", "tuba-firework", "shaker-vinyl", "apparatus-smoky", "trident-disco", "bongo-mango", "shaker-bubble", "twins-flower"]


def fresh(name):
    """The path of a file with its fingerprint, so that nobody gets an old one."""
    return f"{name}?{hashlib.sha256((ROOT / 'assets' / name).read_bytes()).hexdigest()[:8]}"


def page(lang):
    w = {k: e(v) if isinstance(v, str) else v for k, v in WORDS[lang].items()}
    up = "" if lang == "en" else "../"
    a = up + "assets/"

    def video(name, label):
        small = f' data-small="{a}video/{name}-small.mp4"' if (ROOT / f"assets/video/{name}-small.mp4").exists() else ""
        return (f'<div class="film"><video muted loop playsinline preload="none" width="960" height="540" poster="{a}video/{name}.jpg" '
                f'data-src="{a}video/{name}.mp4"{small} aria-label="{e(label)}"></video>'
                f'<button type="button" class="toggle" aria-label="{w["play"]}"></button></div>')

    def clip(name, tag="li"):
        title, about = w["clips"][name]
        return f'<{tag} class="clip">{video(name, title)}<h3>{e(title)}</h3><p>{e(about)}</p></{tag}>'

    def mood(kind, name):
        title, about = w[kind][name]
        return f'<li><img src="{a}{name}.svg" alt="" loading="lazy"><h3>{e(title)}</h3><p>{e(about)}</p></li>'

    def picks(kind, chosen):
        return "".join(f'<label><input type="radio" name="{kind}" value="{k}" data-about="{e(v[1])}"{" checked" if k == chosen else ""}><span>{e(v[0])}</span></label>'
                       for k, v in w[kind + "s"].items())

    head, *rows = w["keys"]
    keys = "<thead><tr>" + "".join(f"<th scope=col>{e(c)}</th>" if c else "<td></td>" for c in head) + "</tr></thead><tbody>"
    keys += "".join(f"<tr><th scope=row>{e(r[0])}</th><td>{e(r[1])}</td><td>{e(r[2])}</td></tr>" for r in rows) + "</tbody>"
    here = SITE + ("" if lang == "en" else "ru/")
    other = "ru/" if lang == "en" else "../"
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{w['title']}</title>
<meta name="description" content="{w['description']}">
<link rel="canonical" href="{here}">
<link rel="alternate" hreflang="en" href="{SITE}">
<link rel="alternate" hreflang="ru" href="{SITE}ru/">
<link rel="alternate" hreflang="x-default" href="{SITE}">
<meta property="og:type" content="website">
<meta property="og:title" content="{w['title']}">
<meta property="og:description" content="{w['description']}">
<meta property="og:url" content="{here}">
<meta property="og:site_name" content="Rusta Rampage">
<meta property="og:locale" content="{'en_US' if lang == 'en' else 'ru_RU'}">
<meta property="og:locale:alternate" content="{'ru_RU' if lang == 'en' else 'en_US'}">
<meta property="og:image" content="{SITE}assets/og3-{lang}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="Rusta Rampage. {w['sub']}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{w['title']}">
<meta name="twitter:description" content="{w['description']}">
<meta name="twitter:image" content="{SITE}assets/og3-{lang}.jpg">
<meta name="theme-color" content="#170a21">
<link rel="icon" href="{a}hat.svg" type="image/svg+xml">
<link rel="stylesheet" href="{a}{fresh('site.css')}">
</head>
<body>
<a class="skip" href="#main">{w['skip']}</a>
<header class="top">
  <nav>
    <a href="#blasters">{w['nav_blasters']}</a><a href="#moods">{w['nav_moods']}</a><a href="#room">{w['nav_room']}</a><a href="#get">{w['nav_get']}</a>
  </nav>
  <a class="lang" href="{other}" hreflang="{'ru' if lang == 'en' else 'en'}" lang="{'ru' if lang == 'en' else 'en'}">{w['other']}</a>
</header>
<main id="main">
<section class="hero">
  <div class="say">
    <h1><img src="{a}logo.svg" alt="Rusta Rampage" width="640" height="268"><span>{w['sub']}</span></h1>
    <p class="lead">{w['lead']}</p>
    <p class="go"><a class="button" href="{up}play/">{w['try']}</a><a class="button" href="#get">{w['get']}</a><a class="button quiet" href="#trailer">{w['watch']}</a></p>
    <p>{w['facts']}</p>
  </div>
  <img class="rusta" src="{a}rusta.svg" alt="">
</section>

<section class="band violet" id="trailer">
  <div class="trailer"><video controls loop playsinline preload="none" width="1920" height="1080" poster="{a}video/trailer.jpg" src="{a}video/trailer.mp4" aria-label="{w['t_label']}"></video>
  <button type="button" class="button sound" hidden>{w['t_sound']}</button></div>
</section>

<section class="band ink" id="blasters">
  <h2>{w['b_title']}</h2>
  <p class="lead">{w['b_lead']}</p>
  {clip(BIG, 'div').replace('class="clip"', 'class="clip big"')}
  <ul class="clips">{''.join(clip(c) for c in SMALL)}</ul>
</section>

<section class="band gold" id="assemble">
  <div class="bench">
    <div>
      <h2>{w['a_title']}</h2>
      <p class="lead">{w['a_lead']}</p>
      <fieldset><legend>{w['frame']}</legend><div class="picks">{picks('frame', 'minigun')}</div></fieldset>
      <fieldset><legend>{w['ammo']}</legend><div class="picks">{picks('ammo', 'firework')}</div></fieldset>
    </div>
    <div class="stand">
      <svg id="blaster" role="img" aria-labelledby="name"><use href="{a}blasters.svg#firework-minigun"></use></svg>
      <div aria-live="polite"><h3 id="name">firework minigun</h3><p id="about">{e(w['frames']['minigun'][1])} {e(w['ammos']['firework'][1])}</p></div>
      <button type="button" class="button" id="mix">{w['mix']}</button>
    </div>
  </div>
</section>

<section class="band cream" id="moods">
  <h2>{w['m_title']}</h2>
  <p class="lead">{w['m_lead']}</p>
  <ul class="moods bosses">{''.join(mood('bosses', n) for n in w['bosses'])}</ul>
  <ul class="moods">{''.join(mood('moods', n) for n in w['moods'])}</ul>
</section>

<section class="band green" id="friend">
  <div class="split">
    <div><h2>{w['c_title']}</h2><p class="lead">{w['c_lead']}</p>
      <p class="pair"><img src="{a}rusta.svg" alt="Rusta"><img src="{a}cargo.svg" alt="Cargo"></p></div>
    {clip('minigun-monday', 'div')}
  </div>
</section>

<section class="band ink" id="room">
  <div class="split wide">
    {video('room', w['r_title'])}
    <div><h2>{w['r_title']}</h2><p class="lead">{w['r_lead']}</p></div>
  </div>
</section>

<section class="band gold" id="radio">
  <div class="split">
    <div><h2>{w['f_title']}</h2><p class="lead">{w['f_lead']}</p>
      <p class="more">{w['f_how']}</p></div>
    <img class="receiver" src="{a}radio.svg" alt="{w['f_alt']}" loading="lazy">
  </div>
</section>

<section class="band violet" id="lights">
  <div class="split">
    <div><h2>{w['g_title']}</h2><p class="lead">{w['g_lead']}</p>
      <p class="more">{w['g_how']}</p>
      <p class="go"><a class="button" href="https://github.com/Patternity/ScreenGlow/releases/latest">{w['g_glow']}</a></p>
      <p><a href="https://github.com/Patternity/sglp">{w['g_sglp']}</a></p></div>
    <img src="{a}lights.svg" alt="{w['g_alt']}" width="720" height="520" loading="lazy">
  </div>
</section>

<section class="band red" id="get">
  <div class="split">
    <div>
      <h2>{w['d_title']}</h2>
      <p class="lead">{w['d_lead']}</p>
      <p class="go">
        <a class="button file" href="{REPO}/latest/download/RustaRampage-windows.zip"><b>{w['win']}</b>{w['win_sub']}</a>
        <a class="button file" href="{REPO}/latest/download/RustaRampage-linux.tar.gz"><b>{w['linux']}</b>{w['linux_sub']}</a>
        <a class="button file" href="{REPO}/download/v0.2.7-mac.1/RustaRampage-macos.zip"><b>{w['mac']}</b>{w['mac_sub']}</a>
      </p>
      <p><a href="{up}play/">{w['d_try']}</a></p>
      <p><a href="{REPO}">{w['all']}</a></p>
      <p>{w['d_note']}</p>
      <p>{w['d_mac']}</p>
      <p>{w['d_net']}</p>
    </div>
    <div class="keys">
      <h3>{w['k_title']}</h3>
      <table>{keys}</table>
      <p>{w['k_note']}</p>
    </div>
  </div>
</section>
</main>
<footer><p>{w['foot']}</p>
<p><a href="https://ebiks.day/">{w['ebiks']}</a> <button type="button" class="plain" id="ebiks" data-sleep="{w['e_sleep']}" data-wake="{w['e_wake']}" hidden></button></p>
<p><a href="https://patternity.dev/">{w['by']}</a></p></footer>
<script src="{a}{fresh('site.js')}"></script>
<script type="module" src="{a}ebiks.js"></script>
</body>
</html>
"""


def engine():
    """Puts the installed MicroMascot Engine where browsers find it."""
    package = ROOT / "node_modules/@patternity/micromascot"
    if not package.exists():
        return print("no node_modules, the engine in assets/ stays as it is")
    out = ROOT / "assets/micromascot"
    out.mkdir(exist_ok=True)
    for old in out.glob("*.js"):
        old.unlink()
    for file in (package / "dist").glob("*.js"):
        # Without the maps, they are not published here.
        (out / file.name).write_text(re.sub(r"//# sourceMappingURL=.*", "", file.read_text()))
    (out / "LICENSE").write_text((package / "LICENSE").read_text())
    print("MicroMascot Engine", json.loads((package / "package.json").read_text())["version"])


engine()
for lang, path in (("en", ROOT / "index.html"), ("ru", ROOT / "ru/index.html")):
    path.parent.mkdir(exist_ok=True)
    path.write_text(page(lang))
    print(path)
