---
name: bcrypt-passlib compatibility
description: passlib 1.7 is incompatible with bcrypt 5.x — use bcrypt directly in Python auth code
---

**Rule:** Never use `passlib.context.CryptContext(schemes=["bcrypt"])` — use the `bcrypt` library directly.

**Why:** passlib 1.7.x calls `_bcrypt.__about__.__version__` during backend initialisation, but bcrypt 5.x removed the `__about__` module. This causes a traceback on every request. Additionally, passlib's internal `detect_wrap_bug()` test sends a >72-byte password to `bcrypt.hashpw`, which bcrypt 5.x rejects with `ValueError: password cannot be longer than 72 bytes`.

**How to apply:**
```python
import bcrypt

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False
```
This is compatible with hashes produced by Node.js `bcryptjs` (same bcrypt format).
