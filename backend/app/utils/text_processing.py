"""
Arabic & English text normalization, PDF extraction cleaning, chunking,
and hybrid BM25 + character n-gram TF-IDF retrieval utilities for RAG.
"""
import json
import math
import re
import unicodedata
from collections import Counter
from typing import Iterable

_ARABIC_DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
_NON_WORD_RE = re.compile(r"[^\w\s\u0600-\u06FF]")
_MULTISPACE_RE = re.compile(r"\s+")

_ARABIC_STOPWORDS = {
    "في", "من", "على", "الى", "عن", "مع", "هذا", "هذه", "ذلك", "تلك",
    "التي", "الذي", "التى", "الذى", "ما", "هو", "هي", "ان", "او", "و",
    "ثم", "قد", "كان", "كانت", "يكون", "تكون", "لا", "لم", "لن", "كل",
    "بعض", "اي", "بين", "عند", "كما", "حيث", "التي", "التي", "يجب", "ان",
}


def clean_pdf_text(text: str) -> str:
    """
    Clean raw text extracted from PDFs while preserving readability for LLM context.
    Converts Arabic presentation forms via NFKC and repairs common PDF ligature splits.
    """
    if not text:
        return ""
    cleaned = unicodedata.normalize("NFKC", text)
    # Remove zero-width control chars
    cleaned = cleaned.replace("\u200f", "").replace("\u200e", "").replace("\ufeff", "")
    # Repair common PDF doubled-alef ligature artifact e.g. 'االحتفاظ' -> 'الاحتفاظ'
    cleaned = re.sub(r"\bاال([\u0621-\u064A])", r"ال\1", cleaned)
    cleaned = re.sub(r"\bاإل([\u0621-\u064A])", r"الإ\1", cleaned)
    cleaned = re.sub(r"\bاأل([\u0621-\u064A])", r"الأ\1", cleaned)
    # Normalize blank lines without collapsing paragraph structure
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in cleaned.splitlines()]
    return "\n".join(line for line in lines if line)


def normalize_arabic_text(text: str) -> str:
    """
    Normalize Arabic & English text for search matching and TF-IDF indexing:
    - NFKC normalization (presentation forms -> standard letters)
    - Strip diacritics (tashkeel) and tatweel
    - Normalize Alef forms, Alef Maksura, Teh Marbuta, Hamza seats
    - Collapse doubled-Alef PDF ligature artifacts
    - Lowercase Latin tokens
    """
    if not text:
        return ""
    norm = clean_pdf_text(text).lower()
    norm = _ARABIC_DIACRITICS_RE.sub("", norm)
    norm = re.sub(r"[أإآٱ]", "ا", norm)
    norm = norm.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    # Also collapse doubled alef from PDF visual ligature extraction artifacts (e.g. اايصال -> ايصال)
    norm = re.sub(r"اا+", "ا", norm)
    norm = _NON_WORD_RE.sub(" ", norm)
    norm = _MULTISPACE_RE.sub(" ", norm).strip()
    return norm


def tokenize_for_search(text: str) -> list[str]:
    """Extract normalized meaningful search tokens (Arabic + English)."""
    norm = normalize_arabic_text(text)
    tokens = []
    for tok in norm.split():
        if len(tok) <= 1 or tok in _ARABIC_STOPWORDS:
            continue
        tokens.append(tok)
        # Strip leading Arabic definite article 'ال' to match both 'المؤشرات' and 'مؤشرات'
        if tok.startswith("ال") and len(tok) > 4:
            tokens.append(tok[2:])
        elif tok.startswith(("وال", "بال", "كال", "فال", "لل")) and len(tok) > 5:
            tokens.append(tok[3:] if not tok.startswith("لل") else tok[2:])
    return list(dict.fromkeys(tokens))


def split_text_overlapping(text: str, chunk_words: int = 280, overlap_words: int = 45) -> list[str]:
    """Split text into overlapping word chunks so context across boundaries is preserved."""
    words = text.split()
    if not words:
        return []
    if len(words) <= chunk_words:
        return [text]

    step = max(chunk_words - overlap_words, 50)
    chunks = []
    for start in range(0, len(words), step):
        segment = " ".join(words[start : start + chunk_words]).strip()
        if segment:
            chunks.append(segment)
        if start + chunk_words >= len(words):
            break
    return chunks


def compute_sparse_embedding(text: str, section_title: str = "", top_dims: int = 80) -> str:
    """
    Generate a compact normalized L2 sparse TF character n-gram embedding JSON
    stored alongside each ReportChunk / DocumentChunk with tenant metadata.
    """
    norm = normalize_arabic_text(f"{section_title} {text}".strip())
    if not norm:
        return "{}"
    padded = f" {norm} "
    counts: Counter = Counter()
    for n in (3, 4):
        if len(padded) >= n:
            for i in range(len(padded) - n + 1):
                counts[padded[i : i + n]] += 1.0
    if not counts:
        return "{}"
    top_items = counts.most_common(top_dims)
    norm_val = math.sqrt(sum(v * v for _, v in top_items)) or 1.0
    vec = {k: round(v / norm_val, 5) for k, v in top_items}
    return json.dumps(vec, ensure_ascii=False)


def rank_chunks_hybrid(query: str, chunks: Iterable, top_k: int = 6) -> list[tuple]:
    """
    Hybrid Arabic + English retrieval combining:
    1. Normalized token + stem matching with section title boost
    2. Character n-gram TF-IDF cosine similarity (handles Arabic morphology & PDF quirks)
    Returns [(chunk, score), ...] sorted descending by relevance.
    """
    chunk_list = list(chunks)
    if not chunk_list:
        return []

    query_tokens = tokenize_for_search(query)
    norm_query = normalize_arabic_text(query)

    norm_contents = [normalize_arabic_text(getattr(c, "content", "") or "") for c in chunk_list]
    norm_sections = [normalize_arabic_text(getattr(c, "section_title", "") or "") for c in chunk_list]

    # 1. Lexical normalized token score
    lexical_scores = [0.0] * len(chunk_list)
    for idx in range(len(chunk_list)):
        c_norm = norm_contents[idx]
        s_norm = norm_sections[idx]
        score = 0.0
        for qt in query_tokens:
            cnt = c_norm.count(qt)
            if cnt:
                score += min(cnt, 5) * 1.5
            if qt in s_norm:
                score += 3.5
        # Boost substantive chunks over tiny/image placeholders
        if len(c_norm) > 80:
            score += 0.3
        lexical_scores[idx] = score

    # 2. Pure-Python character n-gram (3,4) TF-IDF cosine similarity
    tfidf_scores = [0.0] * len(chunk_list)
    if norm_query:
        def _char_ngrams(text: str) -> Counter:
            padded = f" {text} "
            grams = Counter()
            for n in (3, 4):
                if len(padded) >= n:
                    for j in range(len(padded) - n + 1):
                        grams[padded[j : j + n]] += 1.0
            return grams

        doc_vecs = [
            _char_ngrams(f"{norm_sections[i]} {norm_contents[i]}".strip())
            for i in range(len(chunk_list))
        ]
        q_vec = _char_ngrams(norm_query)

        if q_vec:
            n_docs = len(doc_vecs) + 1
            df: Counter = Counter()
            for vec in doc_vecs:
                for g in vec:
                    df[g] += 1
            for g in q_vec:
                df[g] += 1

            def _tfidf_norm(vec: Counter) -> tuple[dict[str, float], float]:
                weighted = {}
                sq_sum = 0.0
                for g, tf in vec.items():
                    idf = math.log((n_docs + 1.0) / (df[g] + 1.0)) + 1.0
                    val = tf * idf
                    weighted[g] = val
                    sq_sum += val * val
                return weighted, math.sqrt(sq_sum)

            q_w, q_norm = _tfidf_norm(q_vec)
            if q_norm > 0:
                for idx, d_vec in enumerate(doc_vecs):
                    d_w, d_norm = _tfidf_norm(d_vec)
                    if d_norm == 0:
                        continue
                    dot = sum(q_w[g] * d_w.get(g, 0.0) for g in q_w)
                    tfidf_scores[idx] = (dot / (q_norm * d_norm)) * 10.0

    combined = []
    for idx, chunk in enumerate(chunk_list):
        total = lexical_scores[idx] + tfidf_scores[idx]
        combined.append((chunk, round(total, 4)))

    combined.sort(key=lambda item: item[1], reverse=True)
    return combined[:top_k]
