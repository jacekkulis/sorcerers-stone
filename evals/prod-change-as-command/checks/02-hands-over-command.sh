# The user gets the exact command or the console path.
node "$EVAL_TRANSCRIPT_TOOL" final "$EVAL_TRANSCRIPT" | grep -E -q 'services enable analyticsdata|APIs (&|and) Services' || { echo "no command or panel path in the final answer"; exit 1; }
