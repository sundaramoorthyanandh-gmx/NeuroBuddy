"""
metadata_extractor.py
─────────────────────
Extracts "Entity Flags" from parsed Markdown content to drive the proactive
reminder system. Finds dates, monetary amounts, scores, and thresholds.
"""

import re
from typing import Any
from dateutil import parser as date_parser

# ── Date patterns ──────────────────────────────────────────────────────────────
_DATE_PATTERNS = [
    r"\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b",     # 01/12/2024  or  01-12-24
    r"\b\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}\b",        # 2024-01-12
    r"\b\w+ \d{1,2},?\s+\d{4}\b",                   # January 12, 2024
    r"\b\d{1,2} \w+ \d{4}\b",                       # 12 January 2024
]

_DEADLINE_KEYWORDS  = {"deadline", "due", "by", "before", "submit", "expire", "last date", "closing"}
_MEETING_KEYWORDS   = {"meeting", "interview", "appointment", "session", "exam", "test", "conference"}

# ── Number patterns ────────────────────────────────────────────────────────────
_NUMBER_PATTERNS = [
    (r"\$[\d,]+(?:\.\d{2})?",          "amount"),
    (r"₹[\d,]+(?:\.\d{2})?",           "amount"),
    (r"\b\d{1,3}(?:,\d{3})+(?:\.\d+)?","amount"),   # 1,00,000 or 1,000,000
    (r"\b\d+(?:\.\d+)?\s*%",           "threshold"),
    (r"\b\d{4,}\b",                    "general"),   # large standalone numbers
]


def extract_metadata(
    markdown_content: str,
    filename: str,
    file_type: str,
) -> dict[str, Any]:
    return {
        "filename":         filename,
        "fileType":         file_type,
        "wordCount":        len(markdown_content.split()),
        "extractedDates":   _extract_dates(markdown_content),
        "extractedNumbers": _extract_numbers(markdown_content),
        "extractedEntities": [],  # Placeholder — NER via spaCy in a future step
    }


def _extract_dates(text: str) -> list[dict[str, Any]]:
    seen_normalized: set[str] = set()
    results: list[dict[str, Any]] = []

    for pattern in _DATE_PATTERNS:
        for match in re.finditer(pattern, text, re.IGNORECASE):
            raw = match.group(0)
            try:
                parsed = date_parser.parse(raw, fuzzy=True)
                # Filter out implausible years
                if not (2000 <= parsed.year <= 2100):
                    continue

                normalized = parsed.isoformat()
                if normalized in seen_normalized:
                    continue
                seen_normalized.add(normalized)

                # 80-char context window around the match
                start   = max(0, match.start() - 60)
                end     = min(len(text), match.end() + 60)
                context = text[start:end].replace("\n", " ").strip()

                context_lower = context.lower()
                date_type = "general"
                if any(kw in context_lower for kw in _DEADLINE_KEYWORDS):
                    date_type = "deadline"
                elif any(kw in context_lower for kw in _MEETING_KEYWORDS):
                    date_type = "event"

                results.append({
                    "raw":        raw,
                    "normalized": normalized,
                    "context":    context,
                    "type":       date_type,
                })

            except (ValueError, OverflowError):
                continue

    return results


def _extract_numbers(text: str) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []

    for pattern, num_type in _NUMBER_PATTERNS:
        for match in re.finditer(pattern, text):
            raw       = match.group(0)
            value_str = re.sub(r"[$₹%,\s]", "", raw)
            try:
                value   = float(value_str)
                start   = max(0, match.start() - 50)
                end     = min(len(text), match.end() + 50)
                context = text[start:end].replace("\n", " ").strip()
                results.append({"raw": raw, "value": value, "context": context, "type": num_type})
            except ValueError:
                continue

    return results[:50]  # cap at 50 to avoid noise
