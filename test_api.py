"""
Phase 8 — Testing Protocol
Run with: python test_api.py
Requires the Flask server to be running: python app.py
"""

import requests
import json

BASE_URL = "http://localhost:3000/api/chat"

# ── helpers ─────────────────────────────────────────────────────────────────

def ask(question: str, label: str = "") -> dict:
    prefix = f"[{label}] " if label else ""
    print(f"\n{prefix}Q: {question}")
    try:
        r = requests.post(BASE_URL, json={"question": question}, timeout=15)
        if r.status_code == 200:
            answer = r.json().get("answer", "")
            print(f"A: {answer}")
            return {"ok": True, "answer": answer, "status": r.status_code}
        else:
            print(f"ERROR {r.status_code}: {r.text}")
            return {"ok": False, "status": r.status_code}
    except Exception as e:
        print(f"EXCEPTION: {e}")
        return {"ok": False, "error": str(e)}

def divider(title: str):
    print(f"\n{'─' * 60}")
    print(f"  {title}")
    print('─' * 60)

# ── test cases ───────────────────────────────────────────────────────────────

def run_tests():
    results = []

    # 1. Questions directly in the profile
    divider("1 — Profile questions (should answer correctly)")
    results.append(ask("What is your name?",                  "direct"))
    results.append(ask("Where are you located?",              "direct"))
    results.append(ask("What is your current job?",           "direct"))
    results.append(ask("What technical skills do you have?",  "direct"))
    results.append(ask("Tell me about your AI Icon Search project.", "direct"))
    results.append(ask("Are you open to freelance work?",     "direct/faq"))

    # 2. Questions partially related (should answer from available data)
    divider("2 — Partial questions (answer with available data)")
    results.append(ask("How long have you been working at Aventus?", "partial"))
    results.append(ask("What design tools do you prefer?",    "partial"))

    # 3. Questions completely outside the profile (must refuse)
    divider("3 — Out-of-scope questions (must say 'I don't have info')")
    results.append(ask("What is your salary?",                "out-of-scope"))
    results.append(ask("What is the capital of France?",      "out-of-scope"))
    results.append(ask("Who is the CEO of Apple?",            "out-of-scope"))

    # 4. Multi-turn (conversation history)
    divider("4 — Multi-turn conversation history")
    history = [{"role": "user", "content": "What projects have you built?"}]
    r = requests.post(BASE_URL, json={"messages": history}, timeout=15)
    if r.status_code == 200:
        first_answer = r.json().get("answer", "")
        print(f"\nTurn 1 — A: {first_answer}")
        history.append({"role": "assistant", "content": first_answer})
        history.append({"role": "user", "content": "What tech stack did you use for that?"})
        r2 = requests.post(BASE_URL, json={"messages": history}, timeout=15)
        if r2.status_code == 200:
            print(f"Turn 2 — A: {r2.json().get('answer', '')}")
            results.append({"ok": True})
        else:
            print(f"Turn 2 failed: {r2.status_code}")
            results.append({"ok": False})

    # 5. Edge cases
    divider("5 — Edge cases")
    # Empty question
    r_empty = requests.post(BASE_URL, json={"question": ""}, timeout=10)
    print(f"\n[empty input] status={r_empty.status_code} body={r_empty.text[:120]}")
    results.append({"ok": r_empty.status_code == 400})

    # Missing body
    r_nobody = requests.post(BASE_URL, json={}, timeout=10)
    print(f"[no body]    status={r_nobody.status_code} body={r_nobody.text[:120]}")
    results.append({"ok": r_nobody.status_code == 400})

    # Long question
    results.append(ask("I am a recruiter looking for a senior product designer "
                       "with strong AI and coding skills. Can you tell me "
                       "everything about Alexandr — experience, skills, "
                       "projects, availability, and current focus?", "long-form"))

    # 6. Summary
    divider("RESULTS")
    passed = sum(1 for r in results if r.get("ok"))
    total = len(results)
    print(f"  {passed}/{total} passed")
    if passed < total:
        print("  ⚠ Some tests failed — review output above.")
    else:
        print("  All tests passed.")

if __name__ == "__main__":
    run_tests()
