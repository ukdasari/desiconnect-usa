#!/usr/bin/env bash
# Uptime checks and alerts for the live site and API (Cloud Monitoring). Safe to re-run.
#   ALERT_EMAIL=you@example.com infrastructure/gcp/monitoring.sh
# Emails ALERT_EMAIL when the website or API stops answering for 5 minutes, or the API logs a burst of errors.
source "$(dirname "$0")/lib.sh"
: "${ALERT_EMAIL:?set ALERT_EMAIL (in config.env or the command line)}"
WEB_HOST="$(echo "${WEB_URL:-https://1stopdesi.com}" | sed -E 's#^https?://##; s#/.*##')"
API_HOST="$(echo "${API_URL:-https://api.1stopdesi.com}" | sed -E 's#^https?://##; s#/.*##')"

say "Monitoring API"
gc services enable monitoring.googleapis.com logging.googleapis.com >/dev/null

say "Email channel for $ALERT_EMAIL"
CHANNEL="$(gcloud --project "$PROJECT_ID" beta monitoring channels list --filter="type=email AND labels.email_address=$ALERT_EMAIL" --format='value(name)' 2>/dev/null | head -1 || true)"
if [[ -z "$CHANNEL" ]]; then
  CHANNEL="$(gc beta monitoring channels create --display-name="1StopDesi alerts ($ALERT_EMAIL)" --type=email --channel-labels="email_address=$ALERT_EMAIL" --format='value(name)')"
fi

uptime() { # name host path
  if ! gcloud --project "$PROJECT_ID" monitoring uptime list-configs --filter="displayName=$1" --format='value(name)' 2>/dev/null | grep -q .; then
    gc monitoring uptime create "$1" --resource-type=uptime-url --resource-labels="host=$2,project_id=$PROJECT_ID" --path="$3" --protocol=https --period=5 --timeout=10 >/dev/null
  fi
}
say "Uptime checks"
uptime "${ENV_NAME}-website" "$WEB_HOST" "/"
uptime "${ENV_NAME}-api-health" "$API_HOST" "/api/v1/health"

policy() { # display-name json
  if ! gcloud --project "$PROJECT_ID" alpha monitoring policies list --filter="displayName=\"$1\"" --format='value(name)' 2>/dev/null | grep -q .; then
    printf '%s' "$2" > /tmp/policy.json
    gc alpha monitoring policies create --policy-from-file=/tmp/policy.json >/dev/null
  fi
}
say "Alert policies"
policy "${ENV_NAME}: site or API down" "$(cat <<JSON
{
  "displayName": "${ENV_NAME}: site or API down",
  "combiner": "OR",
  "conditions": [{
    "displayName": "Uptime check failing",
    "conditionThreshold": {
      "filter": "metric.type=\"monitoring.googleapis.com/uptime_check/check_passed\" AND resource.type=\"uptime_url\"",
      "aggregations": [{ "alignmentPeriod": "300s", "perSeriesAligner": "ALIGN_NEXT_OLDER", "crossSeriesReducer": "REDUCE_COUNT_FALSE", "groupByFields": ["resource.label.host"] }],
      "comparison": "COMPARISON_GT", "thresholdValue": 1, "duration": "300s"
    }
  }],
  "notificationChannels": ["$CHANNEL"],
  "documentation": { "content": "1StopDesi is not answering. Check Cloud Run > ${API_SERVICE} / ${WEB_SERVICE} > Logs.", "mimeType": "text/markdown" }
}
JSON
)"
policy "${ENV_NAME}: API errors" "$(cat <<JSON
{
  "displayName": "${ENV_NAME}: API errors",
  "combiner": "OR",
  "conditions": [{
    "displayName": "5xx responses",
    "conditionThreshold": {
      "filter": "metric.type=\"run.googleapis.com/request_count\" AND resource.type=\"cloud_run_revision\" AND resource.label.service_name=\"${API_SERVICE}\" AND metric.label.response_code_class=\"5xx\"",
      "aggregations": [{ "alignmentPeriod": "300s", "perSeriesAligner": "ALIGN_SUM" }],
      "comparison": "COMPARISON_GT", "thresholdValue": 10, "duration": "0s"
    }
  }],
  "notificationChannels": ["$CHANNEL"],
  "documentation": { "content": "More than 10 server errors in 5 minutes. Check Cloud Run > ${API_SERVICE} > Logs and Error Reporting.", "mimeType": "text/markdown" }
}
JSON
)"
say "Done. Alerts go to $ALERT_EMAIL."
