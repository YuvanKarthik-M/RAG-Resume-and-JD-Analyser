import os

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from analyzer import analyze

MAX_PDF_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_JD_CHARS = 8000

# Local dev origins, plus any deployed frontend URLs from the ALLOWED_ORIGINS env var
# (comma-separated, no trailing slash), e.g. https://my-app.vercel.app
ORIGINS = ["http://localhost:5173", "http://localhost:3000"] + [
    o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()
]

app = FastAPI(title="Resume and JD Analyzer")

# lets the React dev server call this API from the browser
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


# plain `def` (not async): FastAPI runs it in a worker thread,
# so the slow embedding/LLM work doesn't block other requests.
@app.post("/analyze")
def analyze_route(
    resume: UploadFile = File(...),
    jd_text: str = Form(...),
):
    if not (resume.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a PDF file.")

    jd_text = jd_text.strip()
    if len(jd_text) < 30:
        raise HTTPException(status_code=400, detail="Job description is too short.")
    if len(jd_text) > MAX_JD_CHARS:
        raise HTTPException(status_code=400, detail="Job description is too long.")

    # check file size
    resume.file.seek(0, 2)
    size = resume.file.tell()
    resume.file.seek(0)
    if size > MAX_PDF_BYTES:
        raise HTTPException(status_code=400, detail="PDF is larger than 5 MB.")

    try:
        return analyze(resume.file, jd_text)
    except ValueError as e:  # unreadable PDF, no requirements found
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"[error] {type(e).__name__}: {e}")
        raise HTTPException(
            status_code=502,
            detail="The analysis failed. The AI service may be busy, please try again.",
        )