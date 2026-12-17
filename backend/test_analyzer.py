from analyzer import analyze

JD = """We are hiring a Junior Full Stack Developer.
You should know React, Node.js and REST APIs. Experience with MongoDB is a plus.
Familiarity with Docker and AWS is preferred. Good problem solving skills."""

with open("my_resume.pdf", "rb") as f:
    result = analyze(f, JD)

print("\nMATCH SCORE:", result["score"], "%")
print("MATCHED:", result["matched"])
print("PARTIAL:", result["partial"])
print("MISSING:", result["missing"])
print()
for d in result["details"]:
    print(f"[{d['status'].upper()}] {d['requirement']}")
    print("   why:", d["reason"])
    print("   tip:", d["suggestion"])