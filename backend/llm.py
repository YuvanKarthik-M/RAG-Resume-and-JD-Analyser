import json
import os
import re
import time

from dotenv import load_dotenv
from google import genai
from google.genai import errors, types

load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY"),
    http_options=types.HttpOptions(
        timeout=30_000,  # give up on one attempt after 30 seconds
        retry_options=types.HttpRetryOptions(attempts=2),
    ),
)

# Models to try, in order. Set GEMINI_MODELS in .env as a comma-separated list.
MODELS = [
    m.strip()
    for m in os.getenv("GEMINI_MODELS", os.getenv("GEMINI_MODEL", "gemini-3.8-flash")).split(",")
    if m.strip()
]


def _call(model: str, prompt: str, fast: bool):
    base = dict(response_mime_type="application/json", temperature=0.1)
    if fast:
        base["thinking_config"] = types.ThinkingConfig(thinking_budget=0)
    return client.models.generate_content(
        model=model, contents=prompt, config=types.GenerateContentConfig(**base)
    )


def _ask_json(prompt: str):
    """Ask Gemini for JSON. Tries each model in MODELS; moves on if one is
    overloaded (503), rate limited (429) or times out."""
    last_error = None
    for model in MODELS:
        start = time.time()
        try:
            try:
                response = _call(model, prompt, fast=True)
            except errors.ClientError as e:
                if e.code in (400, 404):  # model rejects the thinking setting
                    response = _call(model, prompt, fast=False)
                else:
                    raise
            print(f"[llm] {model} answered in {time.time() - start:.1f}s")
            text = response.text.strip()
            text = re.sub(r"^```(?:json)?|```$", "", text, flags=re.MULTILINE).strip()
            return json.loads(text)
        except Exception as e:
            print(f"[llm] {model} failed after {time.time() - start:.1f}s: {type(e).__name__}")
            last_error = e
    raise RuntimeError(f"All models failed. Last error: {last_error}")


def extract_requirements(jd_text: str) -> list[str]:
    """Turn a job description into a short list of concrete requirements."""
    prompt = f"""You are helping match a resume to a job description.
Extract the key requirements from the job description below: technical skills,
tools, experience, and qualifications. Keep each one short (2 to 8 words).
Return at most 12 items, most important first. Do not include the job title itself, only skills, tools and qualifications.

Return ONLY a JSON array of strings, for example:
["Experience with React", "REST API design", "Knowledge of AWS"]

JOB DESCRIPTION:
{jd_text}"""
    result = _ask_json(prompt)
    return [str(r) for r in result][:12]


def judge_all(items: list[dict]) -> list[dict]:
    """Judge ALL requirements in ONE call (much faster than one call each).

    items = [{"requirement": "...", "evidence": [{"section": "...", "text": "..."}]}, ...]
    Returns a list of {"requirement", "status", "reason", "suggestion"} in the same order.
    """
    blocks = []
    for i, item in enumerate(items, 1):
        evidence_text = "\n".join(
            f"  - [{e['section']}] {e['text']}" for e in item["evidence"]
        )
        blocks.append(
            f"{i}. REQUIREMENT: {item['requirement']}\n"
            f"   EVIDENCE FROM RESUME:\n{evidence_text}"
        )
    all_blocks = "\n\n".join(blocks)

    prompt = f"""You are a strict but fair resume reviewer.
Below are job requirements, each with snippets retrieved from the candidate's resume.
For EACH requirement, decide using ONLY its own evidence. Do not assume skills
that are not written.
- "matched": the evidence clearly shows this skill or experience.
- "partial": related or basic exposure only (for example "basics", or a similar tool).
- "missing": nothing in the evidence supports it.

{all_blocks}

Return ONLY a JSON array with exactly {len(items)} objects, in the same order:
[{{"index": 1,
   "status": "matched" | "partial" | "missing",
   "reason": "one short sentence citing the evidence",
   "suggestion": "one short, practical tip to improve the resume for this requirement"}}]"""

    results = _ask_json(prompt)
    by_index = {r.get("index"): r for r in results if isinstance(r, dict)}

    judged = []
    for i, item in enumerate(items, 1):
        r = by_index.get(i, {})
        status = r.get("status")
        if status not in ("matched", "partial", "missing"):
            status = "missing"
        judged.append({
            "requirement": item["requirement"],
            "status": status,
            "reason": r.get("reason", ""),
            "suggestion": r.get("suggestion", ""),
        })
    return judged


if __name__ == "__main__":
    jd = """We are hiring a Junior Full Stack Developer.
    You should know React, Node.js and REST APIs. Experience with MongoDB is a plus.
    Familiarity with Docker and AWS is preferred. Good problem solving skills."""

    reqs = extract_requirements(jd)
    print("REQUIREMENTS:", reqs)

    fake = [{
        "section": "skills",
        "text": "Languages: Python, JavaScript. Web: React, Node.js, Express, MongoDB, REST APIs. Docker (basics)",
    }]
    items = [{"requirement": r, "evidence": fake} for r in ["Experience with React", "Docker", "AWS"]]
    for j in judge_all(items):
        print(j)