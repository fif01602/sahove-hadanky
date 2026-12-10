# Vyrobí SHA-256 hash promo kódu pre js/promo.js (PROMO_CODES).
# Použitie:  python promo_hash.py KÓD [KÓD …]
import hashlib, re, sys

for raw in sys.argv[1:]:
    code = re.sub(r'[\s-]', '', raw.upper())
    print(code, hashlib.sha256(code.encode('utf-8')).hexdigest())
