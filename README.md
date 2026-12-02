# Temporary Ahgora validator

Netlify device-registration diagnostic. No attendance record is created by any route or scheduled check. Register actual attendance in the official Ahgora interface. No username/password fallback.

## Environment variables

- AHGORA_ACTIVATION_KEYS: current authorized activation keys, comma-separated.
- NTFY_TOPIC: optional notification topic. If configured, connectivity failure alerts are enabled.

No additional environment variables are required. Company and enrollment, when provided by the activation response, are stored with the device and checked on subsequent validation.

## API

GET /.netlify/functions/health — read-only connectivity and registration diagnostics.
POST /.netlify/functions/register — Authorization: Bearer <one of the configured activation keys>; Content-Type: application/json.
Use {"action":"status"} or {"action":"register","index":1}, selecting the 1-based index corresponding to the supplied key. For an existing failed registration, explicit administrator review followed by {"action":"replace","index":1,"confirm":true} can replace it. A healthy or uncertain registration is not replaced automatically. Only one key is attempted per request. Never put an activation key in a URL, frontend source, or repository.

The four weekday schedules are read-only connectivity checks at 09:00, 12:00, 12:15 and 15:15 Sao Paulo time. A token alone does not prove active device registration, and registration diagnostics do not establish attendance authentication.

Run npm install and npm test for offline mock tests. Deploy with Netlify using the included configuration. Never commit HAR files, passwords, keys or session data.
