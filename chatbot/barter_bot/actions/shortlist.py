"""Deterministic shortlist: pick the few actions worth showing the model.

The full registry is ~2.9k prompt tokens per routing call, which the free tier caps at
about 69 routing messages a day. This scores every action the account may use against the
message (word overlap with the action's Arabic summary, its name and its field labels) and
returns the best few, so the model only ever sees those.

It is a recall filter, not a decider: the router still asks the model, and a message the
shortlist cannot place falls back to the full list.
"""
from __future__ import annotations

import re
from typing import Iterable, Sequence

from .registry import Action
from ..textnorm import stem, tokens as norm_tokens

# Words that carry no routing signal in Egyptian Arabic.
STOP = frozenset("""
في من على عن الي الى مع عايز عاوز محتاج ممكن لو انا انت هو هي احنا هم ده دي دا كده برضو
ايه ايش كام قد قد ايه يبقي يكون لي ليه عندي عندنا بتاعي بتاعتنا بتاع بتاعت اللي اللي
يا الله شكرا مرحبا سلام عليكم ازيك الاخبار اخبار
""".split())

_CAMEL = re.compile(r"[A-Z]?[a-z]+|[A-Z]+(?![a-z])")


def _tokens(text: str) -> set[str]:
    out: set[str] = set()
    for word in norm_tokens(text or ""):
        if not word or word in STOP or len(word) < 2:
            continue
        out.add(stem(word))
    return out


def _action_tokens(action: Action) -> set[str]:
    parts = [action.summary_ar or "", " ".join(_CAMEL.findall(action.name)), action.name]
    for spec in (action.params or {}).values():
        if isinstance(spec, dict):
            parts.append(str(spec.get("ar") or ""))
    return _tokens(" ".join(parts))


def score(message_tokens: set[str], action: Action) -> float:
    if not message_tokens:
        return 0.0
    action_tokens = _action_tokens(action)
    if not action_tokens:
        return 0.0
    hit = message_tokens & action_tokens
    # length-normalised: a long summary must not win just by having more words
    return len(hit) / (len(action_tokens) ** 0.5)


def shortlist(text: str, actions: Sequence[Action], limit: int = 8) -> list[Action]:
    tokens = _tokens(text)
    ranked = sorted(actions, key=lambda a: score(tokens, a), reverse=True)
    kept = [a for a in ranked if score(tokens, a) > 0][:limit]
    return kept or list(actions)[:limit]
