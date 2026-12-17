from pypdf import PdfReader
import re

SECTIONS = ["education", "skills", "projects", "experience",
            "internships", "certifications", "achievements"]


def extract_text(file) -> str:
    reader = PdfReader(file)
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def chunk_resume(text: str) -> list[dict]:
    """Split resume into chunks by section heading."""
    pattern = r"(?im)^\s*(" + "|".join(SECTIONS) + r")\s*:?\s*$"
    parts = re.split(pattern, text)
    chunks = []
    # parts = [preamble, heading1, body1, heading2, body2, ...]
    for i in range(1, len(parts) - 1, 2):
        body = parts[i + 1].strip()
        if body:
            chunks.append({"section": parts[i].lower(), "text": body})
    if not chunks:  # fallback if no headings detected
        chunks = [{"section": "full", "text": text.strip()}]
    return chunks