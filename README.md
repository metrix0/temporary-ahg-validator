# Temporary Ahgora validator

Isolated Netlify device-registration diagnostic. No attendance record is created by any route or scheduled check. Register actual attendance in the official Ahgora interface. No password fallback, captured device, or credentials are embedded.

## Netlify environment variables

Required for device registration:
- AHGORA_COMPANY: your authorized company identifier.
- AHGORA_ENROLLMENT: your authorized employee enrollment.
- AHGORA_ACTIVATION_KEYS: your own current authorized activation key(s), comma-separated. Only the explicitly selected index is attempted.
- VALIDATOR_ADMIN_TOKEN: a fresh long random token for the protected registration route.

Optional: VALIDATOR_ALERTS=true and NTFY_TOPIC for connectivity failure alerts.

Deploy the repository as a Netlify site (publish directory public, functions netlify/functions). Node 22 recommended. Run npm install and npm test for offline mock tests.

## API

GET /.netlify/functions/health — connectivity and read-only registration checks.
POST /.netlify/functions/register — Authorization: Bearer <VALIDATOR_ADMIN_TOKEN>; Content-Type: application/json.
Body {"action":"status"} checks the current registration, {"action":"register","index":1} registers the first configured authorized key. For an existing failed registration, explicit administrator review followed by {"action":"replace","index":1,"confirm":true} can replace it. A healthy or uncertain registration is not replaced automatically. An activation rejected without a reason is not assumed expired. Only one key is attempted per request.

A returned token alone is not proof of an active device. Registration checks require matching company/enrollment and a successful read-only public key check. Neither proves the employee's attendance authentication or that a punch would succeed. The scheduled functions check connectivity only at 09:00, 12:00, 12:15 and 15:15 Sao Paulo time, weekdays. No live attendance requests are performed.

Never commit keys, passwords, device identifiers, HAR files or tokens. Rotate exposed credentials through your administrator.
