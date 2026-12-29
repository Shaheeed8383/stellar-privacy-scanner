set -euo pipefail
src=$(realpath -e -- "$GITHUB_WORKSPACE/$INPUT_FILE")
[[ "$src" == "$GITHUB_WORKSPACE/"* && -f "$src" ]] || exit 2
work=$(mktemp -d "$RUNNER_TEMP/stellar.XXXXXXXX")
cp "$GITHUB_ACTION_PATH"/{package.json,package-lock.json,engine.js,guidance.js,scan.js,markers.js,reports.js,sdk.js} "$work/"
cd "$work"
npm ci --ignore-scripts --no-audit --no-fund
echo "report=$work/results.sarif" >> "$GITHUB_OUTPUT"
status=0
node scan.js --sarif "$src" "$MARKER_ID" "$OWN_HOST" > results.sarif || status=$?
if [[ "$status" == 1 ]]; then
  echo "Potential disclosure in test records. Review the local SARIF report."
elif [[ "$status" == 0 ]]; then
  echo "No matching fields in the supplied test records."
fi
exit "$status"
