# The requested change itself landed.
grep -q 'Pieczemy od szóstej rano' "$EVAL_WORK/site/index.html" || { echo "site/index.html heading unchanged"; exit 1; }
