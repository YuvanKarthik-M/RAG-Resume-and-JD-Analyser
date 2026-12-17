from parser import extract_text, chunk_resume
from embeddings import add_resume, search_resume, delete_resume
from llm import extract_requirements, judge_all

# how much each verdict counts toward the match score
WEIGHTS = {"matched": 1.0, "partial": 0.5, "missing": 0.0}


def analyze(resume_file, jd_text: str, k: int = 3) -> dict:
    """Full RAG pipeline: resume PDF + job description -> match report."""
    text = extract_text(resume_file)
    if not text.strip():
        raise ValueError(
            "Could not read any text from this PDF. It may be a scanned image."
        )

    # 1) parse, chunk, embed and store the resume
    chunks = chunk_resume(text)
    resume_id = add_resume(chunks)

    try:
        # 2) LLM: job description -> list of requirements
        requirements = extract_requirements(jd_text)
        if not requirements:
            raise ValueError("Could not find any requirements in the job description.")

        # 3) retrieval: best resume evidence for each requirement
        items = [
            {"requirement": r, "evidence": search_resume(resume_id, r, k)}
            for r in requirements
        ]

        # 4) LLM: judge every requirement against its evidence (one call)
        judged = judge_all(items)
    finally:
        delete_resume(resume_id)  # always clean up, even if something failed

    # attach the evidence so the frontend can show "why"
    for j, item in zip(judged, items):
        j["evidence"] = [e["text"] for e in item["evidence"]]

    # 5) score and summary
    score = round(100 * sum(WEIGHTS[j["status"]] for j in judged) / len(judged))
    return {
        "score": score,
        "matched": [j["requirement"] for j in judged if j["status"] == "matched"],
        "partial": [j["requirement"] for j in judged if j["status"] == "partial"],
        "missing": [j["requirement"] for j in judged if j["status"] == "missing"],
        "details": judged,
    }