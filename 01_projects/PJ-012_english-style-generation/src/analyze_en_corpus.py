#!/usr/bin/env python3
"""Analyze v2 3-tier English corpus (Layer A: Human vs Bot, Layer B: Funny vs Human-Flat).

Fixes in v2:
- Separates Layer A (naturalness: `tier_human_flat` vs `tier_bot_slop`) and
  Layer B (humor/engagement craft: `tier_funny` vs `tier_human_flat`).
- Parenthetical aside metric (`paren_aside_per_1k`) counts >= 3 word narrative asides only,
  filtering out technical acronym expansions like `(API)` or `(PCRF)`.
- Adds modern LLM-slop counters (`It's not just X — it's Y`, `Here's the thing`, `quietly`,
  closing reader-bait questions, etc.).
- Separates HN rebuttal `>` quotes from genuine positive humor/craft praise in comments.
"""

from __future__ import annotations

import json
import re
import statistics
from collections import Counter
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent.parent
CORPUS_DIR = PROJECT_DIR / "corpus"
TIERS = ("tier_funny", "tier_human_flat", "tier_bot_slop")

FIRST_PERSON = {"i", "me", "my", "mine", "myself", "i'm", "i've", "i'd", "i'll"}
SECOND_PERSON = {"you", "your", "yours", "yourself", "you're", "you've", "you'd", "you'll"}
CONTRACTIONS = {
    "don't", "doesn't", "didn't", "can't", "cannot", "won't", "wouldn't", "couldn't", "shouldn't",
    "isn't", "aren't", "wasn't", "weren't", "haven't", "hasn't", "hadn't", "it's", "that's",
    "there's", "here's", "what's", "who's", "i'm", "i've", "i'd", "i'll", "you're", "you've",
    "you'd", "you'll", "we're", "we've", "we'd", "we'll", "they're", "they've", "they'd",
    "they'll", "let's", "ain't",
}

HYPE_WORDS = {
    "amazing", "incredible", "revolutionary", "game-changer", "game-changing", "ultimate",
    "effortlessly", "seamlessly", "transformative", "mind-blowing", "skyrocket", "unleash",
    "supercharge", "groundbreaking", "cutting-edge",
}

CLASSIC_AI_WORDS = {
    "delve", "delves", "delving", "tapestry", "testament", "landscape", "crucial",
    "foster", "fostering", "leverage", "leveraging", "seamless", "seamlessly",
    "embark", "embarking", "elevate", "elevating", "robust", "harness", "harnessing",
    "realm", "underscore", "underscores", "pivotal", "paramount", "nuanced",
    "ever-evolving", "fast-paced", "myriad", "synergy", "holistic", "streamline",
}

MODERN_AI_PATTERNS = {
    "contrast_not_just": r"\bit'?s not (?:just |about |merely )?[^.?!\n]{2,55}(?:—|–|--|,|;|\.)\s*it'?s\b",
    "contrast_isnt": r"\bisn'?t [^.?!\n]{2,35}\.\s*it'?s\b",
    "heres_the_thing": r"\bhere'?s the thing\b",
    "let_that_sink_in": r"\blet that sink in\b",
    "the_truth_is": r"\bthe truth is\b",
    "quietly": r"\bquietly\b",
    "in_conclusion": r"\bin conclusion\b",
    "in_summary": r"\bin summary\b",
    "dive_in": r"\b(?:let'?s )?dive in(?:to)?\b",
    "in_todays": r"\bin today'?s\b",
    "not_only_but_also": r"\bnot only\b.{1,80}\bbut also\b",
}

HUMOR_WORDS = ("laugh", "hilarious", "lol", "haha", "chuckle", "cracked me up", "funny", "comedy", "laughed", "snort", "gold")
CRAFT_WORDS = ("great read", "well written", "well-written", "love this", "brilliant", "classic", "spot on", "favorite", "favourite", "best part", "reminds me", "relatable")
REBUTTAL_MARKERS = ("not accurate", "tune out", "misleading", "wrong", "disagree", "nonsense", "eh, sure", "no love for", "hardly makes", "completely false")


def split_sentences(text: str) -> list[str]:
    normalized = re.sub(r"\b(e\.g|i\.e|vs|Mr|Ms|Dr|Prof|etc)\.", r"\1<DOT>", text)
    normalized = re.sub(r"(\d)\.(\d)", r"\1<DOT>\2", normalized)
    parts = re.split(r"(?<=[.!?])\s+|\n+", normalized)
    return [p.replace("<DOT>", ".").strip() for p in parts if len(re.findall(r"[A-Za-z0-9']+", p)) >= 1]


def analyze_article(data: dict) -> tuple[dict, Counter]:
    prose = (data.get("prose_text") or "").replace("’", "'").replace("‘", "'")
    paras = data.get("paragraphs") or []
    words = re.findall(r"[A-Za-z0-9]+(?:'[A-Za-z]+)?(?:-[A-Za-z0-9]+)*", prose)
    wc = max(len(words), 1)
    lower_words = [w.lower() for w in words]

    sents = split_sentences(prose)
    sent_lens = [len(re.findall(r"[A-Za-z0-9']+", s)) for s in sents]
    sent_lens = [n for n in sent_lens if n > 0] or [wc]
    para_lens = [len(p.split()) for p in paras if p.strip()] or [wc]

    quote_pairs = len(re.findall(r'["“][^"”\n]{2,180}["”]', prose))
    # Count only >= 3 word narrative parentheticals (excludes `(API)`, `(2026)`, `(PCRF)`)
    paren_matches = re.findall(r"\(([^()\n]{6,160})\)", prose)
    narrative_parens = sum(1 for m in paren_matches if len(m.split()) >= 3)

    emdashes = prose.count("—") + len(re.findall(r"\s--\s", prose))
    questions = prose.count("?")
    exclamations = prose.count("!")
    closing_q = 1 if (paras and paras[-1].strip().endswith("?")) else 0

    fp_count = sum(1 for w in lower_words if w in FIRST_PERSON)
    sp_count = sum(1 for w in lower_words if w in SECOND_PERSON)
    contr_count = sum(1 for w in lower_words if w in CONTRACTIONS)
    concrete_nums = len(re.findall(r"(?:\$\d+|\b\d+(?:\.\d+)?%?(?:ms|s|m|h|km|mb|gb|x)?\b)", prose.lower()))
    hype_count = sum(1 for w in lower_words if w in HYPE_WORDS)

    ai_hits = Counter()
    for w in lower_words:
        if w in CLASSIC_AI_WORDS:
            ai_hits[w] += 1
    prose_low = prose.lower()
    modern_hits = 0
    for label, pat in MODERN_AI_PATTERNS.items():
        n = len(re.findall(pat, prose_low))
        if n:
            ai_hits[label] += n
            modern_hits += n

    # Layer 5 comment classification (rebuttal vs positive humor vs craft praise)
    comments = data.get("comments") or []
    c_rebuttal = 0
    c_humor = 0
    c_craft = 0
    humor_examples: list[str] = []
    craft_examples: list[str] = []
    for c in comments:
        ct = c.get("text") or ""
        cl = ct.lower()
        is_rebuttal = any(rm in cl for rm in REBUTTAL_MARKERS)
        has_quote = ('"' in ct and len(re.findall(r'"[^"]{8,}"', ct)) > 0) or ct.strip().startswith(">")
        if is_rebuttal and has_quote:
            c_rebuttal += 1
            continue
        if any(hw in cl for hw in HUMOR_WORDS) and not is_rebuttal:
            c_humor += 1
            if len(humor_examples) < 4:
                humor_examples.append(ct[:280])
        if any(cw in cl for cw in CRAFT_WORDS) and not is_rebuttal:
            c_craft += 1
            if len(craft_examples) < 4:
                craft_examples.append(ct[:280])

    scale = 1000.0 / wc
    metrics = {
        "word_count": wc,
        "paragraph_count": len(para_lens),
        "sentence_count": len(sent_lens),
        "avg_words_per_sentence": round(statistics.mean(sent_lens), 2),
        "std_words_per_sentence": round(statistics.pstdev(sent_lens), 2),
        "short_sentence_pct": round(100.0 * sum(1 for n in sent_lens if n <= 6) / len(sent_lens), 2),
        "long_sentence_pct": round(100.0 * sum(1 for n in sent_lens if n >= 25) / len(sent_lens), 2),
        "avg_words_per_para": round(statistics.mean(para_lens), 2),
        "one_liner_para_pct": round(100.0 * sum(1 for n in para_lens if n <= 15) / len(para_lens), 2),
        "quotes_per_1k": round(quote_pairs * scale, 2),
        "narrative_parens_per_1k": round(narrative_parens * scale, 2),
        "emdash_per_1k": round(emdashes * scale, 2),
        "questions_per_1k": round(questions * scale, 2),
        "exclamations_per_1k": round(exclamations * scale, 2),
        "closing_question_flag": closing_q,
        "first_person_pct": round(100.0 * fp_count / wc, 2),
        "second_person_pct": round(100.0 * sp_count / wc, 2),
        "contractions_per_1k": round(contr_count * scale, 2),
        "concrete_nums_per_1k": round(concrete_nums * scale, 2),
        "hype_words_per_1k": round(hype_count * scale, 2),
        "classic_ai_per_1k": round(sum(ai_hits[w] for w in CLASSIC_AI_WORDS if w in ai_hits) * scale, 2),
        "modern_ai_per_1k": round(modern_hits * scale, 2),
        "comments_saved": len(comments),
        "comment_rebuttal_quotes": c_rebuttal,
        "comment_humor_hits": c_humor,
        "comment_craft_hits": c_craft,
        "humor_examples": humor_examples,
        "craft_examples": craft_examples,
    }
    return metrics, ai_hits


def main() -> None:
    metric_keys = [
        "word_count", "avg_words_per_sentence", "std_words_per_sentence", "short_sentence_pct",
        "long_sentence_pct", "avg_words_per_para", "one_liner_para_pct", "quotes_per_1k",
        "narrative_parens_per_1k", "emdash_per_1k", "questions_per_1k", "exclamations_per_1k",
        "first_person_pct", "second_person_pct", "contractions_per_1k", "concrete_nums_per_1k",
        "classic_ai_per_1k", "modern_ai_per_1k",
    ]

    tier_summaries: dict[str, dict] = {}
    digest_articles: dict[str, list[dict]] = {}

    for tier in TIERS:
        t_dir = CORPUS_DIR / tier
        files = sorted(t_dir.glob("*.json")) if t_dir.exists() else []
        rows: list[dict] = []
        tier_ai = Counter()
        for f in files:
            data = json.loads(f.read_text(encoding="utf-8"))
            m, ai = analyze_article(data)
            tier_ai.update(ai)
            rows.append({
                "file": f.name,
                "source": data.get("source"),
                "title": data.get("title"),
                "url": data.get("url"),
                "objective_metrics": data.get("objective_metrics"),
                "headings": data.get("headings") or [],
                "metrics": m,
            })

        summary: dict[str, object] = {"count": len(rows), "top_ai_isms": tier_ai.most_common(12)}
        for k in metric_keys:
            vals = [r["metrics"][k] for r in rows]
            if vals:
                summary[k] = {"mean": round(statistics.mean(vals), 2), "median": round(statistics.median(vals), 2)}
        summary["closing_question_pct"] = round(100.0 * sum(r["metrics"]["closing_question_flag"] for r in rows) / max(len(rows), 1), 1)
        summary["total_comments_saved"] = sum(r["metrics"]["comments_saved"] for r in rows)
        summary["total_humor_hits"] = sum(r["metrics"]["comment_humor_hits"] for r in rows)
        summary["total_craft_hits"] = sum(r["metrics"]["comment_craft_hits"] for r in rows)
        summary["total_rebuttal_quotes"] = sum(r["metrics"]["comment_rebuttal_quotes"] for r in rows)

        tier_summaries[tier] = summary
        digest_articles[tier] = rows

    digest_path = CORPUS_DIR / "analysis_digest_v2.json"
    digest_path.write_text(json.dumps({"summary": tier_summaries, "articles": digest_articles}, ensure_ascii=False, indent=2), encoding="utf-8")

    print("| Metric | tier_funny (mean / med) | tier_human_flat (mean / med) | tier_bot_slop (mean / med) |")
    print("| :--- | :---: | :---: | :---: |")
    print(f"| article_count | {tier_summaries['tier_funny']['count']} | {tier_summaries['tier_human_flat']['count']} | {tier_summaries['tier_bot_slop']['count']} |")
    for k in metric_keys:
        cells = []
        for t in TIERS:
            v = tier_summaries[t].get(k)
            cells.append(f"{v['mean']} / {v['median']}" if isinstance(v, dict) else "-")
        print(f"| {k} | {cells[0]} | {cells[1]} | {cells[2]} |")
    print(
        f"| closing_question_pct | {tier_summaries['tier_funny']['closing_question_pct']}% | "
        f"{tier_summaries['tier_human_flat']['closing_question_pct']}% | {tier_summaries['tier_bot_slop']['closing_question_pct']}% |"
    )

    print("\n=== Top AI/Slop Hits ===")
    for t in TIERS:
        print(f"{t}: {tier_summaries[t]['top_ai_isms']}")

    print("\n=== Layer 5 Corrected Comment Signals ===")
    for t in TIERS:
        s = tier_summaries[t]
        tot = max(s["total_comments_saved"], 1)
        print(
            f"{t}: saved={s['total_comments_saved']} | positive_humor={s['total_humor_hits']} ({100*s['total_humor_hits']/tot:.1f}%) | "
            f"craft={s['total_craft_hits']} | rebuttal_quotes={s['total_rebuttal_quotes']}"
        )


if __name__ == "__main__":
    main()
