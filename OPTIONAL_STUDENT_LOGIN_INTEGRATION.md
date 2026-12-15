# Optional Supabase connection and student login for new apps

> Historical quiz-login reference. Slide Studio now uses the [shared Express SSO integration](student-sso-backend/README.md) with the Ledger `public.students` schema and full canonical phone verification. Use that guide for new shared-sign-in apps; the PIN/tab-stored-phone flow below is not the current Slide Studio implementation.

Use this guide when adding the school’s existing PIN-selected Supabase connection and student identity flow to another browser app. The app should remain usable locally without a connection or login.

This is an implementation guide based on Slide Studio and the quiz app’s student-login contract. It does not assert that a particular key is valid or that any new app’s database migration has been installed. Examples use placeholders; do not copy a real student’s phone number, an actual connection PIN, or a private server key into source code.

## 1. Keep connection, identity, and cloud access separate

| Layer | Purpose | What it does not do |
| --- | --- | --- |
| School connection PIN | Selects a Supabase project and retrieves its public browser configuration | Does not identify a student or grant ownership of records |
| Student login | Checks admission number and registered phone against the existing school identity function | Does not create a Supabase Auth user, issue a student Auth JWT, or verify an SMS OTP |
| App-specific cloud RPC | Verifies credentials again and accesses only the verified student’s app records | Must not trust a browser-stored name, admission number, or owner field as authorization |
| Local storage | Keeps guest work available on the device | Does not automatically sync to another device |

A public project key identifies the app component, not the student. This distinction applies even when a request has an `Authorization` header containing a legacy anon key. See [Supabase API key types](https://supabase.com/docs/guides/getting-started/api-keys).

## 2. Expected user experience

1. Open the app and work locally without signing in.
2. Optionally choose **Student sign in**.
3. If the school connection needs configuring, expand **School connection (for teachers)**, enter the school PIN, and choose **Connect**.
4. Enter the student’s admission number and registered phone number, then choose **Sign in**.
5. Explicitly choose **Save to cloud**, or open an item in **My cloud**.
6. Sign out to remove the tab’s student session. Keep existing local work available.

Connection errors, failed login, missing database setup, or an offline network must not prevent guest editing or local export. Keep labels clear: **Save a copy** may download a file; **Save to cloud** sends work to the school database. Do not silently enable cloud autosave merely because the student signed in.

Use password-style inputs for both PIN and phone, with independent **Show / Hide** buttons. Give those buttons `type="button"`, an accessible label, `aria-controls`, and `aria-pressed`. Hide the values again when closing the dialog, after successful submission, and on sign-out. A visibility toggle must never submit the form.

## 3. Retrieve the school connection

### Existing configuration service

Send a POST request to:

```text
https://expressjs-api-intranet-nameserver.onrender.com/api/config/get
```

Headers:

```http
Content-Type: application/json
```

Body:

```json
{
  "uuid": "",
  "pin": "<PIN entered by the teacher>"
}
```

The expected successful response has this shape:

```json
{
  "success": true,
  "name": "<school connection display name>",
  "config": {
    "url": "https://<project-ref>.supabase.co",
    "anonKey": "<public browser key>"
  }
}
```

Support the aliases used by the existing service:

| Value | Accepted fields, in priority order |
| --- | --- |
| Project URL | `url`, `projectUrl`, `supabaseUrl`, `project_url` |
| Public browser key | `anonKey`, `apiKey`, `supabaseAnonKey`, `anon_key` |
| Display name | Top-level `name`, with a generic fallback |

`anonKey` is the service’s field name; inspect the returned key format rather than assuming it is always a legacy JWT.

### Normalize before creating a client

- Trim values, remove a trailing `/rest/v1` or `/auth/v1`, and remove trailing slashes.
- Require an HTTPS project origin without embedded credentials, a query string, or a fragment. If supporting local Supabase development, make any localhost exception explicit and development-only.
- Require a public browser key. Reject `sb_secret_...` keys and legacy JWTs with `role: "service_role"`.
- Decoding a JWT’s role in the browser is a misuse check, not cryptographic validation. Supabase validates requests on the server.
- Check `response.ok`, `success`, and the configuration structure. Handle invalid JSON and network timeouts.
- Replace the active connection only after successful normalization. A failed PIN must not destroy a working connection.
- Store public connection settings if desired; do not persist the PIN or include it in error messages, analytics, or URLs.
- Ask for a PIN when needed. Do not submit guessed or hard-coded default PINs automatically.

Slide Studio’s configuration request has a 15-second timeout. It does not replace the school’s PIN service with a new endpoint.

### Configuration precedence and project switching

Choose and document a consistent precedence. Slide Studio resolves the initial connection from:

1. Both build-time URL and public-key overrides, when supplied.
2. Previously saved, validated connection settings for this app origin.
3. The app’s explicit public default configuration.

An active verified session retains its own project configuration. A PIN selection updates the active connection when signed out. Sign out before switching school projects, and clear the previous cloud list so one school’s items do not remain visible in another session.

For Vite apps, optional build variables can be:

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<public browser key>
```

Both values are embedded in the browser build. Never put a private server key in a `VITE_` variable. Ignore `.env.local` in Git, provide an `.env.example`, and restart/rebuild after changing build-time values. A broken optional configuration must show a cloud setup error rather than crash the whole app.

## 4. Use the existing student verification function

The shared database function is:

```text
public.choice_student_identity(p_admission text, p_phone text)
```

Do not create a second student directory or download entire roster tables to check credentials in JavaScript. Reuse this function in the same school project. If a different project is selected, it must already provide a compatible, correctly secured identity function.

The existing function trims admission numbers and matches them without case sensitivity. It strips non-digits from phone numbers and compares their last ten digits. It rejects an empty admission or digitless phone input. Keep the backend’s matching rules authoritative.

Successful response:

```json
{
  "admission_number": "<canonical matched admission number>",
  "name": "<student display name>",
  "grade_or_class": "<class>"
}
```

With a Supabase browser client:

```js
async function verifyStudent(client, admissionInput, phoneInput) {
  const admission = String(admissionInput || '').trim();
  const phone = String(phoneInput || '').trim();

  if (!admission || !phone.replace(/\D/g, '')) {
    throw new Error('Enter your admission number and registered phone number.');
  }

  const { data: student, error } = await client.rpc(
    'choice_student_identity',
    { p_admission: admission, p_phone: phone }
  );

  if (error) throw error;
  if (!student?.admission_number || !student?.name) {
    throw new Error('The school could not verify your student details.');
  }

  return {
    student: {
      admission_number: String(student.admission_number),
      name: String(student.name),
      grade_or_class: String(student.grade_or_class || ''),
    },
    admission: String(student.admission_number),
    phone,
    expiresAt: Date.now() + 8 * 60 * 60 * 1000,
  };
}
```

Create the client from the selected normalized public configuration. An SDK integration and a direct REST integration are alternatives; do not mix two independent active connections.

### Direct REST alternative

An RPC can also be called with `POST <project-url>/rest/v1/rpc/<function-name>` and a JSON body containing its named arguments. Send the public key in the `apikey` header. Use a legacy anon JWT as a bearer token only when that key actually is a JWT; a publishable `sb_publishable_...` key is not a student JWT. Prefer the supported Supabase client when adapting across key formats.

Slide Studio’s REST helper sends the public key in `apikey` and includes bearer authorization only when the key has the legacy JWT format. Publishable keys are not sent as bearer JWTs. Test the key format used by each target deployment; configuration validation alone does not prove end-to-end connectivity.

## 5. Keep a tab-scoped student session

Use app-specific storage keys to avoid collisions:

| Example key | Store | Contents |
| --- | --- | --- |
| `<app-id>-cloud-config` | `localStorage` | Normalized public project URL, public browser key, display name |
| `<app-id>-student-session` | `sessionStorage` | Verified identity, canonical admission, submitted phone, chosen connection, expiry |
| `<app-id>-local-documents` | IndexedDB or the app’s existing local store | Local work, separately from the login session |

Wrap browser-storage access in `try/catch`; restricted storage should allow a memory-only session. Validate restored data, require a finite future expiry, and discard malformed or expired sessions. Check expiry before every cloud operation, not only when opening the app.

Clear the session on sign-out and after a credential-verification failure. Also clear cloud items, cached account-specific data, pending form values, and revealed-field state. For asynchronous requests, capture the active project/student or a request generation and ignore results from a session that has since ended or changed.

This session is a convenience for resending credentials. It is not server authorization and cannot be used as proof of ownership. Do not persist the phone in long-lived local storage or include it in cloud documents. Do not share the quiz app’s generic browser keys simply to simulate cross-app sign-in: browser storage is origin-specific, and a shared database does not imply shared login state.

## 6. Add an app-specific, credential-verified cloud RPC

Student verification alone does not create cloud storage. Each app needs its own data schema, migration, and cloud operation function.

Use a distinct prefix, such as `drawing_lab_documents` and `drawing_lab_student_action`, rather than reusing Slide Studio’s tables for unrelated data.

### Suggested table structure

| Column | Purpose |
| --- | --- |
| `admission_key text` | Canonical normalized admission from the verified identity |
| `id uuid` | Cloud document ID |
| `title text` | List metadata |
| `document jsonb` | Validated, versioned app document |
| `version integer` | Optimistic-concurrency version |
| `updated_at timestamptz` | Server-generated update time |

Use `(admission_key, id)` as the primary key, or enforce equivalent ownership constraints.

### Required server behavior

At the beginning of **every** cloud operation:

```sql
-- Inside the app-specific database function:
student := public.choice_student_identity(p_admission, p_phone);
owner_key := lower(btrim(student->>'admission_number'));
```

Reject a missing verified admission number. Never derive ownership from `p_payload.owner`, a submitted display name, or a browser session field.

Implement these actions:

| Action | Request payload | Server result |
| --- | --- | --- |
| `list` | Empty object, or explicit pagination parameters | Metadata for this verified owner only |
| `load` | `{ "id": "<cloud UUID>" }` | This owner’s document, cloud ID, version, server update time |
| `save` — new | `{ "id": "<new UUID>", "expected_version": null, "document": {...} }` | Insert only; fail if that owner/ID already exists |
| `save` — update | `{ "id": "<cloud UUID>", "expected_version": 3, "document": {...} }` | Update only the verified owner’s matching version; increment version |

Validate document format, schema version, size, and app-specific counts on the server. Define limits suitable for the new app; Slide Studio’s 40 MB / 500-slide limits are examples, not universal requirements. Do not silently truncate work to fit a limit.

For an update, the database predicate must include all three conditions:

```sql
where admission_key = owner_key
  and id = destination
  and version = expected_version
```

If no row is inserted/updated, return a conflict rather than doing an unconditional upsert. Return the confirmed cloud ID, new version, and update time only after success.

### Database permissions

The reference uses a `SECURITY DEFINER` function with `SET search_path = ''`, schema-qualified objects, and an owner capable of performing its intended database operations. It enables RLS on the document table, revokes direct table access from `PUBLIC`, `anon`, and `authenticated`, revokes the function’s default public execution, and grants execution only to the required browser roles.

Do not add a blanket table policy such as `USING (true)` to make student reads work. This login flow does not establish a Supabase Auth student session, so `auth.uid()` alone cannot identify these students. Authorization happens inside the restricted RPC using the existing identity function.

For a complete, tested example to adapt, see [Slide Studio’s migration](supabase/migrations/20261214_student_cloud.sql). Change its table/function prefix and document validation for the new app. Apply the migration with the school project’s database administrator; publishing frontend files does not install database functions.

## 7. Wire save/load into the new app

### Saving

1. Keep local persistence running independently of sign-in.
2. When the student explicitly chooses **Save to cloud**, capture a snapshot of the current document.
3. Validate/serialize it and send credentials in the HTTPS POST body, never query strings.
4. Reuse a cloud association only if its project and student match the active verified session. Otherwise create a new cloud UUID.
5. Include the last confirmed server version when updating.
6. Record the returned cloud ID/version only after a successful response. Track which local revision was saved if editing can continue during the request.
7. If saving succeeds but refreshing the list fails, report “Saved; refresh the list” rather than incorrectly reporting that the save failed.

A timeout may occur after the server committed a write. Refresh or reload before retrying an ambiguous update; optimistic version checks should prevent silent overwrites.

### Loading

1. Fetch the selected cloud item through the credential-verified RPC.
2. Validate the returned schema, object types, bounds, sizes, and resource references before rendering.
3. Sanitize any stored HTML or rich text using a maintained sanitizer. Treat cloud content as untrusted input even when it belongs to the student.
4. Create a new local document ID instead of replacing unrelated local work.
5. Retain the cloud ID, project, student, and version separately for later saves.
6. Persist the local copy, then open it. Report local-storage failures distinctly from cloud failures.

For image-heavy apps, deduplicate embedded assets during serialization. For larger media needs, design private object storage and server-side authorization explicitly; a public storage bucket is not a substitute for the owner checks above.

When duplicating a local document, remove its cloud association so the duplicate’s first save creates a separate cloud item. Signing out should not silently delete local copies; explain this behavior on shared devices.

## 8. Map errors without losing local work

| Condition | Recommended behavior |
| --- | --- |
| Missing/invalid school config or API key | Offer teacher connection setup; guest mode still works |
| Identity error `42501` | Explain that admission/phone did not match; clear an existing invalid session |
| HTTP 401 with `42501` | Treat as credential failure, not automatically as a bad project key |
| HTTP 401 without that identity error | Check public connection/key configuration |
| `PGRST202`, `42883`, or missing app table | Explain that the identity function or app migration needs setup |
| Expired tab session | Ask the student to sign in again |
| Not found, e.g. `P0002` | Refresh the list; do not replace local work |
| Version conflict | Offer the newer cloud copy or an explicit new cloud copy |
| Offline request / timeout | Keep local work and allow a retry |
| Invalid or oversized document | Explain the relevant limit and offer local/export alternatives |

Avoid displaying raw database errors that might include private data. Do not log phone numbers, connection PINs, or request bodies containing credentials. Do not turn missing RPCs into unrestricted roster or document-table reads.

## 9. Verify before calling the integration live

Use synthetic identities and mocked network requests for automated tests. Include actual PostgreSQL tests for the migration and grants; a mocked API alone does not test database isolation.

Minimum checks:

- Guest creation/editing works with no cloud requests and with missing/broken optional configuration.
- PIN lookup uses the documented request body, supports aliases, and preserves a previous connection on failure.
- PIN and phone visibility toggles do not submit forms and reset when leaving the form.
- Wrong credentials fail; expiry and sign-out clear session state.
- Student A can save/list/load their work; Student B cannot list, load, or update A’s records.
- Direct table reads/writes are denied to browser roles.
- Two devices cannot silently overwrite the same cloud version.
- Saving as a new copy keeps both versions.
- Cloud loading keeps existing local work and strips unsafe markup.
- Offline, invalid-document, and missing-migration paths produce recoverable feedback.
- No PIN or phone is written into a URL, persistent local storage, document payload, or log.

After deploying the migration and frontend, verify the selected project, current public key, and RPC availability with a school-approved test account. Test a save on one browser profile and a load on another. Confirm the configuration service permits the new app’s origin if its CORS policy restricts origins.

In this project’s integration work, the quiz app’s checked-in public key returned HTTP 401. Treat copied defaults as configuration to verify, not proof that a new app is connected. Do not assume the school PIN service, current key, or migration has been verified just because local tests pass.

## Optional read-only sharing

If a new app needs links that work without student login, add explicit owner-controlled sharing instead of making the student document table public. Slide Studio uses an additional random per-document token; the school connection PIN only selects the project.

Its presenter URL is `present.html?pin=<connection-PIN>&id=<cloud-row-UUID>#share=<read-only-token>`. The fragment token is not sent in the initial HTML request, but the viewer sends it in a read-only RPC body. The PIN remains visible in the query string, browser history, and host request URL, so the share UI explicitly explains that it is included. The presenter uses a no-referrer policy and does not persist that PIN or connection.

A credential-verified owner RPC enables or disables sharing. A separate read-only RPC checks both document UUID and token, returns only the shared document, and excludes speaking notes. No table read grant is added. Regenerating a link after revocation creates a new token. Revocation blocks later loads rather than deleting content already received by a viewer.

Adapt [the sharing migration](supabase/migrations/20261214_presentation_sharing.sql) only when the new app needs this feature. Apply the base cloud migration first. Keep share creation an explicit user action and document which private fields must be removed from the shared response.

## 10. Reference files in this repository

| File | Reusable responsibility |
| --- | --- |
| [studentCloud.js](src/lib/studentCloud.js) | Configuration lookup, normalization, student verification, tab session, cloud RPC/error handling |
| [StudentCloud.jsx](src/components/StudentCloud.jsx) | Optional sign-in dialog, independent visibility toggles, cloud library and explicit actions |
| [cloudConfig.js](src/lib/cloudConfig.js) | Public default project configuration; verify or replace for the target deployment |
| [cloudDocument.js](src/lib/cloudDocument.js) | App-specific document packing, deduplication, restoration and sanitization |
| [cloud migration](supabase/migrations/20261214_student_cloud.sql) | Owner-restricted cloud table/function and version checks |
| [student-cloud.test.js](tests/student-cloud.test.js) | Service behavior and PostgreSQL isolation tests |
| [student-cloud.spec.js](tests/student-cloud.spec.js) | Cross-device flows and recovery paths with synthetic accounts |
| [.env.example](.env.example) | Optional public build configuration |

Change storage-key prefixes, component styling, document serialization, table/function names, and validation for each new app. Keep the existing school configuration-service contract and identity RPC contract unchanged unless the school deliberately versions them.

The relative links above work within this repository. When copying this guide elsewhere, copy the relevant reference files or replace those links with their source locations.
