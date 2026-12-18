import re
import uuid

import chromadb
from chromadb.utils import embedding_functions

# Same model as before (all-MiniLM-L6-v2), but run through ONNX instead of PyTorch.
# This keeps memory low enough for a 512 MB free host. Chroma downloads the model
# the first time it is used.
embed_fn = embedding_functions.DefaultEmbeddingFunction()

# In-memory database: resumes are deleted after every analysis anyway, and free hosts
# lose local files on restart, so nothing needs to be saved to disk.
client = chromadb.EphemeralClient()
collection = client.get_or_create_collection(
    name="resumes",
    metadata={"hnsw:space": "cosine"},
    embedding_function=embed_fn,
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
    """Store resume chunks (Chroma embeds them). Returns a resume_id for queries."""
    resume_id = str(uuid.uuid4())
    docs, metas = [], []
    for c in chunks:
        for piece in make_chunks(c["text"]):
            if len(piece) > 15:
                docs.append(piece)
                metas.append({"resume_id": resume_id, "section": c["section"]})

    collection.add(
        ids=[f"{resume_id}-{i}" for i in range(len(docs))],
        documents=docs,
        metadatas=metas,
    )
    return resume_id


def search_resume(resume_id: str, query: str, k: int = 3) -> list[dict]:
    """Find the resume chunks most relevant to a query (e.g. one JD requirement)."""
    res = collection.query(
        query_texts=[query],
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
    """Remove a resume's chunks once the analysis is finished."""
    collection.delete(where={"resume_id": resume_id})