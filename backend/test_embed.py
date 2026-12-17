from parser import extract_text, chunk_resume
from embeddings import add_resume, search_resume

with open("my_resume.pdf", "rb") as f:
    chunks = chunk_resume(extract_text(f))

rid = add_resume(chunks)

for req in ["Experience with React and REST APIs",
            "Knowledge of machine learning or computer vision",
            "Experience with Kubernetes and AWS"]:
    print("\nREQUIREMENT:", req)
    for r in search_resume(rid, req):
        print(f"  {r['score']}  [{r['section']}]  {r['text'][:150]}")