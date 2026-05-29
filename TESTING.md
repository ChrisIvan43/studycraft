Local testing guide

Prerequisites
- PHP (7.4+) or a LAMP/WAMP/XAMPP stack
- MySQL with the `studycraft` database imported from `backend/sql/studycraft.sql`
- A browser and PowerShell (Windows)

Start a local PHP server (from the repo root):

```powershell
# from project root
php -S localhost:8000 -t .
```

Ensure uploads folder exists:

```powershell
mkdir uploads -Force
```

Quick endpoint tests (curl)

- Verify session (GET)

```bash
curl -i -c cookiejar -b cookiejar http://localhost:8000/backend/php/verify_session.php
```

- AI process (POST)

```bash
curl -i -c cookiejar -b cookiejar -H "Content-Type: application/json" \
  -d '{"feature":"summary","text":"Artificial intelligence studies...","length":"short","save":false}' \
  http://localhost:8000/backend/php/ai_process.php
```

- Upload a file (multipart)

```bash
curl -i -c cookiejar -b cookiejar -F "file=@README.md" http://localhost:8000/backend/php/upload.php
```

- Save a summary manually

```bash
curl -i -c cookiejar -b cookiejar -H "Content-Type: application/json" \
  -d '{"feature":"summary","content":"A short saved summary","keywords":["ai","study"],"bullets":["point1","point2"]}' \
  http://localhost:8000/backend/php/save_summary.php
```

PowerShell test script
- Run `.	est_endpoints.ps1` after starting the PHP server; the script attempts AI, upload and save endpoints and prints basic status.

Notes
- If `php` isn't on your PATH, use your XAMPP/AMP stack's PHP binary or run via Apache.
- The test script uses cookies to preserve sessions; login first through the UI or use `backend/php/login.php` to obtain a session cookie.

Contact
If you want, I can run lightweight integration tests here, but the environment currently lacks a PHP runtime. I can also add more detailed Postman collections or a Node-based test harness if you'd prefer.