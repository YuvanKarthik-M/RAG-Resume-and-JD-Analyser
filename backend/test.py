from parser import extract_text, chunk_resume
with open("my_resume.pdf", "rb") as f:
    for c in chunk_resume(extract_text(f)):
        print(c["section"], len(c["text"]))