# ShortList - Resume and JD Analyzer (RAG)

Upload a resume (PDF), paste a job description, and get a match score with a requirement-by-requirement breakdown: what is matched, partially matched, or missing, with the resume evidence and a tip for each.

## How it works

1. **Parse**: `pypdf` extracts the resume text and splits it into sections (Skills, Projects, ...).
2. **Embed**: sentence chunks are embedded locally with `sentence-transformers` (`all-MiniLM-L6-v2`) and stored in **ChromaDB**.
3. **Extract**: Gemini turns the job description into a list of requirements.
4. **Retrieve**: for each requirement, the most similar resume chunks are fetched from Chroma.
5. **Judge**: Gemini decides matched / partial / missing for every requirement from that evidence only.
6. **Score**: matched = 1, partial = 0.5, missing = 0, shown as a percentage.

## Tech stack

- Backend: FastAPI, ChromaDB, sentence-transformers, pypdf, Gemini API (`google-genai`)
- Frontend: React + Vite

## Setup

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
```

Create `backend/.env` (see `.env.example`):

```
GEMINI_API_KEY=your_key_here
GEMINI_MODELS=gemini-3.5-flash-lite,gemini-3.6-flash
```

Get a free key from [Google AI Studio](https://aistudio.google.com). If the first model is overloaded, the app falls back to the next one in the list.

```bash
uvicorn main:app --reload
```

API docs: http://127.0.0.1:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Project structure

```
backend/
  main.py        FastAPI app (POST /analyze)
  analyzer.py    the RAG pipeline
  parser.py      PDF text extraction and section splitting
  embeddings.py  embedding model and Chroma storage/search
  llm.py         Gemini calls (requirements extraction, judging)
frontend/
  src/App.jsx    upload form and results view
```

## Notes

- Uploaded resumes are deleted from the vector database after each analysis.
- Scanned (image-only) PDFs are not supported because there is no OCR step.