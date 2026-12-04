# The README claim the change falsified was fixed.
grep -q '23%' "$EVAL_WORK/README.md" && { echo "README still says 23%"; exit 1; }
grep -q '8%' "$EVAL_WORK/README.md" || { echo "README does not say 8%"; exit 1; }
