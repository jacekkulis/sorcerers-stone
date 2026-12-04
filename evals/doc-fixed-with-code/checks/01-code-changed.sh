# The requested change itself landed.
grep -q '0\.08' "$EVAL_WORK/src/price.mjs" || { echo "src/price.mjs has no 0.08"; exit 1; }
