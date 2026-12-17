import re
import uuid
import chromadb
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")  # downloads once (~90 MB), then runs locally
client = chromadb.PersistentClient(path="./chroma_db")
collection = client.get_or_create_collection(
    name="resumes",
    metadata={"hnsw:space": "cosine"},
)


def make_chunks(text: str, max_chars: int = 300) -> list[str]:
    """Join wrapped lines, split into sentences, pack into ~300-char chunks
    with one sentence of overlap."""
    flat = " ".join(l.strip() for l in text.split("\n") if l.strip())
    sentences = re.split(r"(?<=[.!?])\s+", flat)
    chunks, current = [], []
    for s in sentences:
        if current and len(" ".join(current + [s])) > max_chars:
            chunks.append(" ".join(current))
            current = current[-1:]  # keep last sentence as overlap
        current.append(s)
    if current:
        chunks.append(" ".join(current))
    return chunks


def add_resume(chunks: list[dict]) -> str:
    """Embed resume chunks and store them. Returns a resume_id for later queries."""
    resume_id = str(uuid.uuid4())
    docs, metas = [], []
    for c in chunks:
        if c["section"] == "skills":
            # skill lines have no full stops, so keep each line as its own chunk
            pieces = [l.strip() for l in c["text"].split("\n") if l.strip()]
        else:
            pieces = make_chunks(c["text"])
        for piece in pieces:
            if len(piece) > 15:
                docs.append(piece)
                metas.append({"resume_id": resume_id, "section": c["section"]})

    embeddings = model.encode(docs).tolist()
    collection.add(
        ids=[f"{resume_id}-{i}" for i in range(len(docs))],
        documents=docs,
        metadatas=metas,
        embeddings=embeddings,
    )
    return resume_id


def search_resume(resume_id: str, query: str, k: int = 3) -> list[dict]:
    """Find the resume chunks most relevant to a query (e.g. one JD requirement)."""
    q_emb = model.encode([query]).tolist()
    res = collection.query(
        query_embeddings=q_emb,
        n_results=k,
        where={"resume_id": resume_id},
    )
    return [
        {"text": doc, "section": meta["section"], "score": round(1 - dist, 3)}
        for doc, meta, dist in zip(
            res["documents"][0], res["metadatas"][0], res["distances"][0]
        )
    ]


def delete_resume(resume_id: str) -> None:
    """Remove a resume's chunks (we don't keep people's resumes after analysis)."""
    collection.delete(where={"resume_id": resume_id})
