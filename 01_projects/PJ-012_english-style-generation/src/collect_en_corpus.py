#!/usr/bin/env python3
"""Collect v2 3-tier English corpus for PJ-012 (resolving Opus review findings).

Tiers (all inside gitignored `corpus/`):
- `tier_funny` (Layer B target): 18-24 verified free full-text humorous/witty essays
  (Wait But Why, Hyperbole and a Half, Aphyr, Idle Words, James Iry, Steve Losh,
   Rachel by the Bay, Trey Harris, Dynomight, Adam Mastroianni, Julia Evans,
   Joel Spolsky, plus DEV.to humor-validated human posts) — ZERO news/PR/press releases.
- `tier_human_flat` (Layer A/B human baseline): 22-28 genuine first-person human
  DEV.to posts with low engagement (reactions <= 5, comments <= 1, first_person >= 1.5%,
  contractions >= 8/1k words, zero bot/PR/syndication signatures).
- `tier_bot_slop` (Layer A baseline): migrated from v1 `tier_generic` (bot/SEO/PR/impersonal).

Fixes in v2:
- Exact URL normalization for HN Algolia matching (zero mismatched/duplicated threads).
- Site-aware HTML body scoping (strips Substack player/header, Blogspot comments, etc.).
- Polite rate limiting (0.6s sleep + 429 retry).
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import shutil
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent.parent
CORPUS_DIR = PROJECT_DIR / "corpus"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) PJ012Research/2.0",
    "Accept": "application/json, text/html, application/xml;q=0.9, */*;q=0.8",
}

PAYWALL_MARKERS = (
    "this post is for paid subscribers",
    "subscribe to continue reading",
    "member-only story",
    '"audience":"only_paid"',
    "upgrade to paid",
    "become a paying subscriber",
)

BOT_PR_MARKERS = (
    "originally published",
    "first appeared on",
    "prepared with ai assistance",
    "autonomous agent",
    "ai business automation",
    "book a demo",
    "gmail.com",
    "contact us today",
    "our platform helps",
    "sponsored post",
)

BOILERPLATE_LINE_PREFIXES = (
    "subscribe",
    "sign in",
    "cookie",
    "share this",
    "audio playback is not supported",
    "please upgrade",
    "photo cred:",
    "upgrade to paid",
    "you might also like",
    "reply on bluesky",
    "leave a reply",
    "join over ",
)

FIRST_PERSON = {"i", "me", "my", "mine", "myself", "i'm", "i've", "i'd", "i'll"}
CONTRACTIONS = {
    "don't", "doesn't", "didn't", "can't", "won't", "wouldn't", "couldn't", "shouldn't",
    "isn't", "aren't", "wasn't", "weren't", "haven't", "hasn't", "hadn't", "it's", "that's",
    "there's", "here's", "what's", "who's", "i'm", "i've", "i'd", "i'll", "you're", "you've",
    "you'd", "you'll", "we're", "we've", "we'd", "we'll", "they're", "they've", "they'd",
    "they'll", "let's", "ain't",
}
ENGLISH_STOPWORDS = {"the", "and", "to", "of", "in", "is", "that", "it", "for", "with", "on"}

CURATED_TIER_FUNNY = [
    {"url": "https://waitbutwhy.com/2013/10/why-procrastinators-procrastinate.html", "title": "Why Procrastinators Procrastinate", "source": "wbw"},
    {"url": "https://waitbutwhy.com/2013/11/how-to-beat-procrastination.html", "title": "How to Beat Procrastination", "source": "wbw"},
    {"url": "https://waitbutwhy.com/2014/05/life-weeks.html", "title": "Your Life in Weeks", "source": "wbw"},
    {"url": "http://hyperboleandahalf.blogspot.com/2010/04/alot-is-better-than-you-at-everything.html", "title": "The Alot is Better Than You at Everything", "source": "hyperbole"},
    {"url": "http://hyperboleandahalf.blogspot.com/2010/06/this-is-why-ill-never-be-adult.html", "title": "This is Why I'll Never be an Adult", "source": "hyperbole"},
    {"url": "http://hyperboleandahalf.blogspot.com/2010/11/dogs-dont-understand-basic-concepts.html", "title": "Dogs Don't Understand Basic Concepts Like Moving", "source": "hyperbole"},
    {"url": "https://aphyr.com/posts/340-reversing-the-technical-interview", "title": "Reversing the technical interview", "source": "aphyr"},
    {"url": "https://aphyr.com/posts/341-hexing-the-technical-interview", "title": "Hexing the technical interview", "source": "aphyr"},
    {"url": "https://aphyr.com/posts/342-typing-the-technical-interview", "title": "Typing the technical interview", "source": "aphyr"},
    {"url": "https://idlewords.com/talks/website_obesity.htm", "title": "The Website Obesity Crisis", "source": "idlewords"},
    {"url": "http://james-iry.blogspot.com/2009/05/brief-incomplete-and-mostly-wrong.html", "title": "A Brief, Incomplete, and Mostly Wrong History of Programming Languages", "source": "james_iry"},
    {"url": "https://stevelosh.com/blog/2012/10/a-modern-space-cadet/", "title": "A Modern Space Cadet", "source": "stevelosh"},
    {"url": "https://www.ibiblio.org/harris/500milemail.html", "title": "The case of the 500-mile email", "source": "hn_classic"},
    {"url": "https://dynomight.net/plants/", "title": "So you want to use plants to reduce indoor CO2", "source": "dynomight"},
    {"url": "https://dynomight.net/liver/", "title": "Why is the human body so crap except for the liver?", "source": "dynomight"},
    {"url": "https://www.experimental-history.com/p/claude-dont-touch-my-lump", "title": "Claude, don't touch my lump", "source": "substack_free"},
    {"url": "https://www.experimental-history.com/p/life-has-seven-secrets-but-i-can", "title": "Life has seven secrets but I can only remember one at a time", "source": "substack_free"},
    {"url": "https://jvns.ca/blog/2026/09/27/replacing-the-old-battery-on-rechargeable-bike-lights/", "title": "Replacing the old battery on rechargeable bike lights", "source": "jvns"},
    {"url": "https://www.joelonsoftware.com/2002/01/06/fire-and-motion/", "title": "Fire and Motion", "source": "hn_classic"},
]


def fetch_text(url: str, timeout: int = 12, retries: int = 2) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = resp.read()
                charset = resp.headers.get_content_charset() or "utf-8"
                return raw.decode(charset, errors="replace")
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < retries:
                wait_s = int(e.headers.get("Retry-After") or 10)
                if wait_s > 45:
                    raise
                sleep_s = min(max(wait_s, 8), 25)
                print(f"  [429] sleeping {sleep_s}s for {url}")
                time.sleep(sleep_s)
                continue
            raise
    raise RuntimeError(f"Failed to fetch {url}")


def fetch_json(url: str, timeout: int = 12) -> object:
    return json.loads(fetch_text(url, timeout=timeout))


def normalize_url(url: str) -> str:
    if not url:
        return ""
    parsed = urllib.parse.urlparse(url.strip().lower())
    host = parsed.netloc.removeprefix("www.")
    path = parsed.path.rstrip("/")
    return f"{host}{path}"


def clean_html_fragment(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw)
    txt = html.unescape(txt)
    return re.sub(r"\s+", " ", txt).strip()


def is_probably_english(text: str) -> bool:
    if not text or len(text) < 200:
        return False
    ascii_chars = sum(1 for c in text if ord(c) < 128)
    if ascii_chars / len(text) < 0.85:
        return False
    words = set(re.findall(r"[a-z]{2,}", text.lower()))
    return len(words & ENGLISH_STOPWORDS) >= 6


def scope_html_body(raw_html: str, url: str) -> str:
    u = url.lower()
    # Strip universal non-body chrome first
    cleaned = re.sub(
        r"<(script|style|nav|header|footer|aside|noscript|svg|form)\b[^>]*>.*?</\1>",
        " ",
        raw_html,
        flags=re.S | re.I,
    )
    # Remove comment sections by id/class markers
    for marker in (
        'id="comments"',
        "id='comments'",
        'class="comments-area"',
        'class="comment-list"',
        'id="respond"',
        'class="post-footer"',
    ):
        idx = cleaned.lower().find(marker)
        if idx > 1500:
            cleaned = cleaned[:idx]

    # Site-specific clean body scoping
    if "experimental-history.com" in u or "substack.com" in u:
        m = re.search(r'<div[^>]+class="[^"]*(?:available-content|body markup)[^"]*"[^>]*>(.*)', cleaned, flags=re.S | re.I)
        if m:
            scoped = m.group(1)
            end = scoped.lower().find('class="post-footer')
            if end > 500:
                scoped = scoped[:end]
            return scoped
    if "blogspot.com" in u:
        m = re.search(r'<div[^>]+class=["\'][^"\']*post-body[^"\']*["\'][^>]*>(.*)', cleaned, flags=re.S | re.I)
        if m:
            return m.group(1)
    if "waitbutwhy.com" in u:
        m = re.search(r'<div[^>]+class=["\'][^"\']*entry-content[^"\']*["\'][^>]*>(.*)', cleaned, flags=re.S | re.I)
        if m:
            return m.group(1)

    for tag in ("article", "main"):
        m = re.search(rf"<{tag}\b[^>]*>(.*?)</{tag}>", cleaned, flags=re.S | re.I)
        if m and len(m.group(1)) > 1500:
            return m.group(1)
    return cleaned


def is_noise_paragraph(p: str) -> bool:
    pl = p.lower().strip()
    if len(p) < 18:
        return True
    if pl.startswith(BOILERPLATE_LINE_PREFIXES):
        return True
    if re.match(r"^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{1,2},\s+\d{4}\b", pl):
        return True
    if "· science " in pl or "· computer " in pl or "lesswrong" in pl and len(p) < 120:
        return True
    return False


def extract_html_article(raw_html: str, url: str) -> dict | None:
    lower = raw_html.lower()
    if any(marker in lower for marker in PAYWALL_MARKERS):
        return None

    scoped = scope_html_body(raw_html, url)
    code_blocks = re.findall(r"<pre\b[^>]*>.*?</pre>", scoped, flags=re.S | re.I)
    headings = [clean_html_fragment(h) for h in re.findall(r"<h[1-3][^>]*>(.*?)</h[1-3]>", scoped, flags=re.S | re.I)]
    headings = [h for h in headings if h]

    scoped_no_pre = re.sub(r"<pre\b[^>]*>.*?</pre>", " ", scoped, flags=re.S | re.I)
    paras = [clean_html_fragment(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", scoped_no_pre, flags=re.S | re.I)]
    paras = [p for p in paras if not is_noise_paragraph(p)]

    code_block_count = len(code_blocks)
    if sum(len(p.split()) for p in paras) < 250 and code_blocks:
        longest_pre = max(code_blocks, key=len)
        pre_text = html.unescape(re.sub(r"<[^>]+>", "", longest_pre)).strip()
        rebuilt: list[str] = []
        buf: list[str] = []
        for line in [ln.strip() for ln in pre_text.splitlines()]:
            if not line:
                if buf:
                    rebuilt.append(" ".join(buf))
                    buf = []
            else:
                buf.append(line)
        if buf:
            rebuilt.append(" ".join(buf))
        # Drop email header block at very top if present
        paras = [p for p in rebuilt if len(p) >= 25 and not p.startswith(("From ", "Date:", "To:", "Subject:"))]
        code_block_count = max(0, code_block_count - 1)

    prose_text = "\n\n".join(paras)
    words = prose_text.split()
    if not (350 <= len(words) <= 12000) or not is_probably_english(prose_text):
        return None

    return {
        "headings": headings[:25],
        "paragraphs": paras,
        "prose_text": prose_text,
        "word_count": len(words),
        "code_block_count": code_block_count,
    }


def extract_markdown_article(md: str) -> dict | None:
    if not md:
        return None
    fenced = re.findall(r"```[\s\S]*?```", md)
    no_code = re.sub(r"```[\s\S]*?```", "\n", md)
    no_code = re.sub(r"\{%.*?%\}", "", no_code)
    headings = [h.strip() for h in re.findall(r"^#{1,3}\s+(.+)$", no_code, flags=re.M)]

    paras: list[str] = []
    for block in re.split(r"\n\s*\n", no_code):
        b = block.strip()
        if not b or b.startswith("#") or b.startswith("---") or b.startswith("!["):
            continue
        b = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", b)
        b = re.sub(r"[*_`>]+", "", b)
        b = re.sub(r"\s+", " ", b).strip()
        if len(b) >= 20:
            paras.append(b)

    prose_text = "\n\n".join(paras)
    words = prose_text.split()
    if not (350 <= len(words) <= 8000) or not is_probably_english(prose_text):
        return None

    return {
        "headings": headings[:25],
        "paragraphs": paras,
        "prose_text": prose_text,
        "word_count": len(words),
        "code_block_count": len(fenced),
    }


def flatten_hn_comments(item: dict, max_comments: int = 30) -> list[dict]:
    out: list[dict] = []

    def walk(nodes: list[dict], depth: int) -> None:
        for node in nodes:
            if len(out) >= max_comments:
                return
            txt = node.get("text") or ""
            if txt:
                txt_norm = re.sub(r"</p>", "\n", txt, flags=re.I)
                txt_norm = re.sub(r"<p>", "", txt_norm, flags=re.I)
                clean = clean_html_fragment(txt_norm)
                if len(clean) >= 20:
                    out.append({"depth": depth, "author": node.get("author"), "text": clean})
            if depth < 1 and node.get("children"):
                walk(node["children"], depth + 1)

    walk(item.get("children") or [], 0)
    return out


def fetch_hn_exact(url: str) -> tuple[dict | None, list[dict]]:
    """Match HN Algolia story ONLY by exact normalized URL to avoid wrong-thread collisions."""
    target_norm = normalize_url(url)
    if not target_norm:
        return None, []
    q = urllib.parse.quote(target_norm)
    api = f"https://hn.algolia.com/api/v1/search?query={q}&restrictSearchableAttributes=url&tags=story&hitsPerPage=15"
    try:
        data = fetch_json(api)
        hits = [h for h in (data.get("hits") or []) if normalize_url(h.get("url") or "") == target_norm]
        if not hits:
            return None, []
        top = max(hits, key=lambda h: h.get("points") or 0)
        oid = top.get("objectID")
        comments: list[dict] = []
        if oid:
            time.sleep(0.2)
            item = fetch_json(f"https://hn.algolia.com/api/v1/items/{oid}")
            comments = flatten_hn_comments(item, max_comments=30)
        return top, comments
    except Exception:
        return None, []


def quick_voice_stats(prose: str) -> tuple[float, float]:
    norm = prose.replace("’", "'").replace("‘", "'")
    words = re.findall(r"[A-Za-z0-9]+(?:'[A-Za-z]+)?", norm)
    wc = max(len(words), 1)
    low = [w.lower() for w in words]
    fp = 100.0 * sum(1 for w in low if w in FIRST_PERSON) / wc
    contr = 1000.0 * sum(1 for w in low if w in CONTRACTIONS) / wc
    return fp, contr


def save_article(tier: str, record: dict) -> Path:
    tier_dir = CORPUS_DIR / tier
    tier_dir.mkdir(parents=True, exist_ok=True)
    slug = hashlib.sha1(record["url"].encode("utf-8")).hexdigest()[:12]
    path = tier_dir / f"{record['source']}_{slug}.json"
    path.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
    return path


def discover_rachel_urls(limit: int = 3) -> list[dict]:
    out = []
    try:
        xml_txt = fetch_text("https://rachelbythebay.com/w/atom.xml")
        root = ET.fromstring(xml_txt)
        ns = "{http://www.w3.org/2005/Atom}"
        for entry in root.findall(f".//{ns}entry")[:limit]:
            title = entry.findtext(f"{ns}title") or "Rachel by the Bay"
            link_el = entry.find(f"{ns}link")
            url = link_el.attrib.get("href") if link_el is not None else ""
            if url:
                out.append({"url": url, "title": title, "source": "rachel"})
    except Exception:
        pass
    return out


def migrate_bot_slop() -> int:
    old_dir = CORPUS_DIR / "tier_generic"
    new_dir = CORPUS_DIR / "tier_bot_slop"
    new_dir.mkdir(parents=True, exist_ok=True)
    if old_dir.exists():
        for fp in sorted(old_dir.glob("*.json")):
            dst = new_dir / fp.name
            if not dst.exists():
                data = json.loads(fp.read_text(encoding="utf-8"))
                data["tier"] = "tier_bot_slop"
                dst.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return len(list(new_dir.glob("*.json")))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only-human-flat", action="store_true", help="Keep existing tier_funny/tier_bot_slop and collect tier_human_flat only")
    args = parser.parse_args()

    CORPUS_DIR.mkdir(parents=True, exist_ok=True)
    bot_count = migrate_bot_slop()
    print(f"== tier_bot_slop ready: {bot_count} articles ==")

    seen_urls: set[str] = set()
    manifest: list[dict] = []

    def register_existing(tier: str) -> int:
        t_dir = CORPUS_DIR / tier
        cnt = 0
        if t_dir.exists():
            for fp in sorted(t_dir.glob("*.json")):
                data = json.loads(fp.read_text(encoding="utf-8"))
                norm = normalize_url(data.get("url") or "")
                if norm:
                    seen_urls.add(norm)
                cnt += 1
                manifest.append({
                    "tier": tier,
                    "source": data.get("source"),
                    "title": data.get("title"),
                    "url": data.get("url"),
                    "word_count": data.get("word_count"),
                    "comment_count_saved": len(data.get("comments") or []),
                    "objective_metrics": data.get("objective_metrics"),
                })
        return cnt

    # Clear tier_funny when doing full run so v2 replaces mismatched/noisy entries cleanly
    if not args.only_human_flat:
        funny_dir = CORPUS_DIR / "tier_funny"
        if funny_dir.exists():
            shutil.rmtree(funny_dir)

    funny_count = register_existing("tier_funny")
    human_flat_count = register_existing("tier_human_flat")
    register_existing("tier_bot_slop")

    def add_record(tier: str, rec: dict) -> bool:
        norm = normalize_url(rec["url"])
        if norm in seen_urls:
            return False
        seen_urls.add(norm)
        save_article(tier, rec)
        manifest.append({
            "tier": tier,
            "source": rec["source"],
            "title": rec["title"],
            "url": rec["url"],
            "word_count": rec["word_count"],
            "comment_count_saved": len(rec.get("comments") or []),
            "objective_metrics": rec["objective_metrics"],
        })
        return True

    if not args.only_human_flat:
        print("== Collecting tier_funny (curated humor/wit essays + exact HN lookup) ==")
        targets = list(CURATED_TIER_FUNNY)
        for item in targets:
            try:
                raw_html = fetch_text(item["url"])
                parsed = extract_html_article(raw_html, item["url"])
                if not parsed:
                    print(f"  [skip parse/paywall] {item['url']}")
                    continue
                hn_hit, comments = fetch_hn_exact(item["url"])
                rec = {
                    "tier": "tier_funny",
                    "source": item["source"],
                    "title": item["title"],
                    "url": item["url"],
                    "author": (hn_hit or {}).get("author"),
                    "objective_metrics": {
                        "hn_points": (hn_hit or {}).get("points"),
                        "hn_comments": (hn_hit or {}).get("num_comments"),
                        "reactions": None,
                        "comments": (hn_hit or {}).get("num_comments"),
                    },
                    "comments": comments,
                    **parsed,
                }
                if add_record("tier_funny", rec):
                    funny_count += 1
                    pts = (hn_hit or {}).get("points")
                    print(f"  [+funny] {rec['word_count']}w | hn_pts={pts} | c={len(comments)} | {rec['title'][:52]}")
                time.sleep(0.25)
            except Exception as e:
                print(f"  [err] {item['url']}: {e}")

        # Add humor-validated DEV.to human posts from existing v1 corpus
        humor_words = ("laugh", "hilarious", "lol", "haha", "chuckle", "cracked me up", "funny")
        for old_tier in ("tier_good", "tier_best"):
            od = CORPUS_DIR / old_tier
            if not od.exists():
                continue
            for fp in sorted(od.glob("*.json")):
                if funny_count >= 25:
                    break
                data = json.loads(fp.read_text(encoding="utf-8"))
                if not str(data.get("source", "")).startswith("devto_"):
                    continue
                comments = data.get("comments") or []
                h_hits = sum(1 for c in comments if any(hw in (c.get("text") or "").lower() for hw in humor_words))
                if h_hits >= 2 and data.get("word_count", 0) >= 500:
                    data["tier"] = "tier_funny"
                    if add_record("tier_funny", data):
                        funny_count += 1
                        print(f"  [+funny DEV h_hits={h_hits}] {data['word_count']}w | {data['title'][:52]}")

    print("== Collecting tier_human_flat (genuine first-person human posts with low engagement) ==")
    skip_title_kw = ("monthly dev", "pet corner", "welcome thread", "what was your win", "meme monday")
    feeds = [
        (tag, f"https://dev.to/api/articles?tag={tag}&state=fresh&per_page=30&page={p}")
        for tag in ("devjournal", "learning", "career", "beginners", "webdev", "programming", "watercooler")
        for p in (1, 2, 3)
    ]
    for tag, feed_url in feeds:
        if human_flat_count >= 26:
            break
        try:
            lst = fetch_json(feed_url)
            time.sleep(0.6)
        except Exception as e:
            print(f"  [feed err] {feed_url}: {e}")
            continue
        for summary in lst:
            if human_flat_count >= 26:
                break
            u = summary.get("url") or ""
            norm_u = normalize_url(u)
            title = summary.get("title") or ""
            if not norm_u or norm_u in seen_urls:
                continue
            if any(k in title.lower() for k in skip_title_kw):
                continue
            reactions = summary.get("public_reactions_count") or 0
            comments_n = summary.get("comments_count") or 0
            if reactions > 5 or comments_n > 1:
                continue
            try:
                detail = fetch_json(f"https://dev.to/api/articles/{summary['id']}")
                time.sleep(0.6)
            except Exception as e:
                print(f"  [detail err] {summary.get('id')}: {e}")
                continue
            parsed = extract_markdown_article(detail.get("body_markdown") or "")
            if not parsed or parsed["word_count"] < 380:
                continue
            prose_low = parsed["prose_text"].lower()
            if any(m in prose_low for m in BOT_PR_MARKERS):
                continue
            fp_pct, contr_1k = quick_voice_stats(parsed["prose_text"])
            if fp_pct < 1.5 or contr_1k < 8.0:
                continue
            rec = {
                "tier": "tier_human_flat",
                "source": f"devto_{tag}",
                "title": title,
                "url": u,
                "author": (summary.get("user") or {}).get("username"),
                "objective_metrics": {
                    "hn_points": None,
                    "hn_comments": None,
                    "reactions": reactions,
                    "comments": comments_n,
                    "reading_time": summary.get("reading_time_minutes"),
                },
                "comments": [],
                **parsed,
            }
            if add_record("tier_human_flat", rec):
                human_flat_count += 1
                print(f"  [+human_flat r={reactions} fp={fp_pct:.1f}% contr={contr_1k:.1f}] {rec['word_count']}w | {title[:46]}")

    manifest_path = CORPUS_DIR / "manifest_v2.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDone! tier_funny={funny_count}, tier_human_flat={human_flat_count}, tier_bot_slop={bot_count}")
    print(f"Manifest saved: {manifest_path}")


if __name__ == "__main__":
    main()
