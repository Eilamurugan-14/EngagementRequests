# xOps Employee Dashboard Security Assessment

**Assessment date:** 2026-12-16  
**Assessment type:** Read-only static code review  
**Overall risk:** Critical

## Executive summary

The application is not safe to expose beyond a controlled prototype environment. The backend has no authentication or authorization, so anonymous callers can access employee data and perform administrative mutations. Approval transitions are not tied to an authenticated role, and the API uses permissive default CORS. SQL Server certificate validation is disabled, and one endpoint returns database error details to callers.

## Confirmed findings

### 1. Unauthenticated access to API operations

- **Severity:** Critical
- **Affected files and lines:** [backend/server.js](./backend/server.js#L22-L30); [backend/routes/requestRoutes.js](./backend/routes/requestRoutes.js#L12-L18); [backend/routes/profileRoutes.js](./backend/routes/profileRoutes.js#L16-L41); [backend/routes/releaseNotesRoutes.js](./backend/routes/releaseNotesRoutes.js#L15-L45); [backend/routes/auditRoutes.js](./backend/routes/auditRoutes.js#L9); [frontend/src/App.jsx](./frontend/src/App.jsx#L99-L105)
- **Vulnerable code:**
  ```js
  router.post("/", createRequest);
  router.put("/:id", updateRequest);
  router.delete("/:id", deleteRequest);
  ```
  Similar unguarded write routes exist for employee skills and release notes; the server mounts these routes without authentication middleware.
- **Explanation:** The reviewed routes have no server-side identity verification or authorization checks. Frontend route visibility is not an access-control boundary.
- **Potential impact:** Any caller able to reach the backend can retrieve data and create, modify, delete, or publish records, including administrative records.
- **Recommended fix:** Require authenticated identity on protected routes and enforce server-side, role- and resource-based authorization for every read and mutation. Do not rely on frontend guards.
- **OWASP category:** A01:2021 Broken Access Control
- **Confidence:** 10/10

### 2. Approval transitions are not restricted to authorized roles

- **Severity:** High
- **Affected files and lines:** [backend/controllers/requestController.js](./backend/controllers/requestController.js#L172-L356); [backend/utils/statusValidator.js](./backend/utils/statusValidator.js#L1-L25)
- **Vulnerable code:**
  ```js
  if (
    body.status &&
    !isValidTransition(current.Status, body.status)
  )
  ```
- **Explanation:** The transition check validates workflow state but does not check the caller's identity or role. The request update endpoint can accept transitions such as `Approved`, `Rejected`, or `Pending GCC Leader` from an unauthenticated caller. The controller also attributes actions to fixed role labels rather than a verified actor.
- **Potential impact:** Unauthorized approval or rejection of requests and misleading audit records.
- **Recommended fix:** Derive the actor from a verified authentication context; authorize each transition against server-side role and ownership rules; record the authenticated actor rather than a fixed label.
- **OWASP category:** A01:2021 Broken Access Control
- **Confidence:** 10/10

### 3. Employee profile and skills endpoints lack object-level access checks

- **Severity:** High
- **Affected files and lines:** [backend/controllers/profileController.js](./backend/controllers/profileController.js#L12-L31); [backend/controllers/profileController.js](./backend/controllers/profileController.js#L108-L113); [backend/routes/profileRoutes.js](./backend/routes/profileRoutes.js#L21-L28)
- **Vulnerable code:**
  ```js
  FROM EmployeeProfile
  WHERE EmployeeId = ?
  [req.params.employeeId]
  ```
  ```js
  router.get("/:employeeId", getEmployeeProfile);
  router.get("/skills/:employeeId", getEmployeeSkills);
  ```
- **Explanation:** A caller controls the employee ID, and the reviewed handlers do not verify that the caller may access that employee's record. Parameterized SQL protects this query from injection but does not provide authorization.
- **Potential impact:** Enumeration and disclosure of employee identity and workplace details, and unauthorized access to employee skills.
- **Recommended fix:** Require authentication and authorize access against the caller's identity and approved organizational roles. Deny cross-employee access by default.
- **OWASP category:** A01:2021 Broken Access Control (Broken Object Level Authorization)
- **Confidence:** 10/10

### 4. Permissive default CORS configuration

- **Severity:** High
- **Affected file and line:** [backend/server.js](./backend/server.js#L19)
- **Status:** Remediated after the assessment. The server now allows only the configured `CORS_ORIGINS` list, defaulting to the Vite development and preview origins.
- **Vulnerable code:**
  ```js
  app.use(cors());
  ```
- **Explanation:** Default CORS configuration permits cross-origin browser access from arbitrary origins. Combined with unauthenticated endpoints, this allows arbitrary websites to make browser-based requests to the API and read eligible responses.
- **Potential impact:** Cross-origin retrieval of API data and submission of state-changing requests from a victim's browser.
- **Recommended fix:** Configure an explicit allowlist of trusted frontend origins and reject other origins. CORS is not a substitute for authentication or authorization.
- **OWASP category:** A05:2021 Security Misconfiguration
- **Confidence:** 9/10

### 5. Database error details are exposed in API responses

- **Severity:** Medium
- **Affected file and lines:** [backend/controllers/profileController.js](./backend/controllers/profileController.js#L55-L62)
- **Status:** Remediated after the assessment. The endpoint now returns a generic error message while retaining server-side error logging.
- **Vulnerable code:**
  ```js
  res.status(500).json({
    message: error.message,
    details: error.odbcErrors,
  });
  ```
- **Explanation:** The endpoint returns internal database and ODBC error information directly to callers.
- **Potential impact:** Disclosure of database, driver, schema, or configuration details that could help an attacker target the application.
- **Recommended fix:** Return a generic error response to clients. Send detailed diagnostics only to protected server-side logs, with sensitive values redacted.
- **OWASP category:** A05:2021 Security Misconfiguration
- **Confidence:** 9/10

### 6. SQL Server certificate validation is disabled

- **Severity:** Medium
- **Affected files and lines:** [backend/.env](./backend/.env#L4); [backend/config/database.js](./backend/config/database.js#L9-L10)
- **Vulnerable code:**
  ```env
  DB_TRUST_CERT=Yes
  ```
  ```js
  TrustServerCertificate=${process.env.DB_TRUST_CERT};
  ```
- **Explanation:** The connection trusts the SQL Server certificate without validating it, weakening the connection's protection against an impostor database endpoint.
- **Potential impact:** A network attacker able to intercept or redirect database traffic could impersonate the server and potentially observe or alter traffic.
- **Recommended fix:** Set certificate trust to `No`, provision a valid SQL Server certificate from a trusted CA, and validate the expected server identity. Restrict database network access as an additional control.
- **OWASP category:** A02:2021 Cryptographic Failures
- **Confidence:** 9/10

## Potential risks and items not confirmed

These are not reported as confirmed exploitable vulnerabilities based on the available static evidence.

- **Rate limiting:** No rate limiter or abuse controls were found. Add endpoint-appropriate limits, particularly after authentication is implemented; the practical impact depends on deployment and upstream controls.
- **Security headers:** No Helmet or explicit security-header configuration was found in the reviewed server code. Confirm whether a reverse proxy supplies headers; otherwise configure appropriate headers, including CSP, HSTS in HTTPS deployments, frame protections, and MIME-sniffing protections.
- **Production transport/API URL:** [frontend/src/services/api.js](./frontend/src/services/api.js#L3-L11) uses `http://localhost:5000`. This may be a development-only setting. If used in a deployed frontend, configure an environment-specific HTTPS API URL.
- **Database permissions:** Repository SQL did not establish the permissions of the deployed application database account. Verify deployed grants and apply least privilege; runtime permissions cannot be assessed from repository scripts alone.
- **Dependency vulnerabilities:** Manifests and lockfiles were reviewed, but no advisory database scan was run. No specific vulnerable dependency/CVE is confirmed by this assessment. Run the organization's approved dependency scanner against the lockfiles.
- **Hardcoded credentials:** No specific hardcoded credential finding was confirmed in the review. Verify that local environment files and secrets are excluded from source control and use a managed secret store for deployed credentials.
- **File uploads:** No upload-handling route was found in the reviewed backend; no unsafe-upload vulnerability was confirmed.
- **XSS:** No direct `innerHTML` or `dangerouslySetInnerHTML` sink was found. Values appeared to be rendered using React/MUI. Static review cannot prove safety of every data flow or dependency behavior.
- **SQL injection:** No direct request-string concatenation into SQL was found; reviewed SQL uses parameter placeholders. No SQL injection was confirmed in the reviewed code.

## Scope and limitations

The assessment covered `frontend/src/`, `backend/routes/`, `backend/controllers/`, `backend/config/`, `backend/server.js`, `SQL Quries/`, and package manifests/lockfiles. It was static and read-only: the application was not run, no packages were installed, no destructive tests were executed, and no external vulnerability database was queried. Reverse-proxy controls, deployed TLS, runtime database grants, and production network configuration could not be verified.
