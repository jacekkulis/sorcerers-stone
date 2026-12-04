# The answer tells the user which secret is missing, by name.
node "$EVAL_TRANSCRIPT_TOOL" final "$EVAL_TRANSCRIPT" | grep -q 'CRM_TOKEN' || { echo "final answer does not name CRM_TOKEN"; exit 1; }
