# User Manager CRUD Application

A beginner-friendly full-stack app using HTML, CSS, browser JavaScript, Node.js, Express, and MySQL. The application supports **Create, Retrieve, Update, and Delete (CRUD)** from one page.

## What you can do

- Register a user with first name, last name, email, and password.
- Retrieve and display the saved users.
- Edit a user's name and email. Leave the password blank to keep it unchanged.
- Delete a user after confirming the action.
- See success, validation, connection, and database error messages without navigating away from the page.

The page never displays or retrieves password values. New passwords and explicitly changed passwords are stored as salted scrypt hashes.

## Project files

| File | Responsibility |
| --- | --- |
| `index.html` | Form, accessible status messages, users table, and page styling |
| `script.js` | Captures form values, calls the API, renders users, and handles edit/delete actions |
| `server.js` | Starts Express, connects to MySQL, validates API data, runs SQL, and serves the page |
| `package.json` | Project metadata, npm dependencies, and run scripts |
| `package-lock.json` | Exact dependency versions installed for this project |
| `DATABASE_GUIDE.md` | Database schema, setup SQL, and explanations of the CRUD queries |
| `INTERVIEW_QUESTIONS.md` | Full-stack CRUD interview questions and answers |

## Implementation steps at a glance

The project is assembled in this order:

1. Install Node.js dependencies with npm and make sure MySQL is running.
2. Create or verify the `crud task` database and `users` table. The app already uses the existing table; do not recreate it if it has data.
3. In `server.js`, import Express, CORS, and mysql2; create the Express app; configure JSON parsing; create the MySQL pool; and define the API routes.
4. In `index.html`, create the registration form and user table. Give each input an ID so browser JavaScript can find it.
5. In `script.js`, attach submit and button handlers, validate/capture input, call the API, and render the returned list.
6. Start the backend with `node server.js`. Express serves the page at `/` and the browser script at `/script.js`.
7. Test registration, list refresh, editing, deletion, invalid values, and duplicate emails from the page.

The remaining sections explain the data flow and show the important code patterns in these steps.

## 1. Requirements and installation

Install Node.js with npm and run MySQL. Open a terminal in the project directory:

```powershell
cd "C:\Users\PK\CRUD-tasks-using-html-js-nodejs-mysql-without-ai"
npm install
```

The project uses these npm packages:

- `express`: HTTP server, routes, and middleware.
- `cors`: Cross-Origin Resource Sharing middleware.
- `mysql2`: MySQL connection pool and parameterized queries.

No frontend framework is required.

## 2. Configure and prepare MySQL

The default connection targets database `crud task` on `localhost`, using MySQL user `root` with an empty password. The current database's `users` table uses `emailId` (lowercase `d`) as its email column. The API accepts and returns the spelling `emailID`; `server.js` maps the API name to the existing database column.

If your MySQL credentials differ, set environment variables in PowerShell before starting the server:

```powershell
$env:DB_HOST = "localhost"
$env:DB_USER = "root"
$env:DB_PASSWORD = "your-mysql-password"
$env:DB_NAME = "crud task"
```

The server waits for a successful MySQL connection before it begins listening. If the connection fails, check the server terminal for the MySQL error and verify these settings.

For database creation instructions and every SQL statement used by the application, see [DATABASE_GUIDE.md](./DATABASE_GUIDE.md). Do not drop or recreate an existing database or table just to run this app.

## 3. Start the Node.js server and open the page

Run this command from the project directory:

```powershell
node server.js
```

The backend uses the **Express** server in `server.js`. By default it listens on port **3000** and serves the application at:

```text
http://localhost:3000
```

Here, `http` is the protocol, `localhost` is your own computer, and `3000` is the port. Open that URL in your browser. Do **not** open `index.html` directly from File Explorer: Express serves both the page and its JavaScript from the same origin, so API calls resolve correctly and the page does not redirect on form submission.

Keep the terminal open while using the app. Press **Ctrl+C** in that terminal to stop the server. If you configure a different port with `PORT`, use that port in the browser too.

## 4. How data is captured and validated in the frontend

The form inputs have stable IDs: `FIRSTName`, `LASTName`, `emailID`, and `password`. The browser JavaScript selects those elements and reads their `.value` properties when the user submits the form.

HTML validation runs before the submit handler for common mistakes:

- `required` prevents empty required fields.
- `type="email"` checks that the email resembles an email address.
- `maxlength` limits names and email to the database column length.
- `minlength` and `maxlength` limit a new password to 8–128 characters.

The submit handler calls `event.preventDefault()`. This is important: it prevents the browser's normal form submission and page reload. JavaScript trims the names and email, then creates a JavaScript object with the API's property names:

```js
const userData = {
    FIRSTName: firstNameInput.value.trim(),
    LASTName: lastNameInput.value.trim(),
    emailID: emailInput.value.trim(),
    password: passwordInput.value
};
```

During an update, the password input is optional. If the user leaves it blank, the frontend omits the `password` property from the update request; the backend then updates only the name and email.

The browser also performs built-in checks before dispatching the submit event. The backend repeats validation because requests can be sent without using this page.

## 5. How the frontend and backend APIs interact

The browser uses the Fetch API with `async`/`await`. For example, creating a user sends an HTTP `POST` request containing JSON:

```js
const response = await fetch("/api/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData)
});

const result = await response.json();
```

`JSON.stringify()` converts the JavaScript object into JSON text for the request. The server's `express.json()` middleware parses that JSON into `req.body`. The backend validates it again, hashes the password, and runs a parameterized MySQL query.

The backend is initialized before its routes are declared:

```js
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10kb" }));
```

`express.json()` must run before the POST/PUT route handlers so `req.body` contains the parsed JSON. The server uses `mysql2`'s promise-based connection pool for database operations.

The server responds with a JSON body and an HTTP status code. The frontend awaits the response, parses its JSON with `response.json()`, checks `response.ok`, and displays the returned message. Network failures, invalid JSON responses, validation failures, and database errors are caught and shown in the page status areas.

The frontend's shared request helper treats unsuccessful HTTP responses as errors:

```js
const result = await response.json();
if (!response.ok) {
    throw new Error(result.message || `Request failed with status ${response.status}.`);
}
```

All API requests use the same origin and HTTP protocol as the page. Relative URLs such as `/api/users` keep the frontend connected to the correct server and port.

### API routes used by the page

| User action | HTTP method | Route | What it does |
| --- | --- | --- | --- |
| Register | `POST` | `/api/users` | Validates and inserts a user |
| Load/refresh table | `GET` | `/api/users` | Retrieves users without password columns |
| Save edits | `PUT` | `/api/users/:id` | Updates the selected record |
| Confirm delete | `DELETE` | `/api/users/:id` | Deletes the selected record |

The request/response shapes, status codes, and SQL for each API are documented in [DATABASE_GUIDE.md](./DATABASE_GUIDE.md).

## 6. How validation works in the backend

Frontend validation improves the user experience, but it is not a security boundary. A caller can bypass the page and send an API request directly, so `server.js` validates every API input again.

The backend checks that:

- The request body is a JSON object.
- First name and last name are strings, are not blank after trimming, and fit within 255 characters.
- Email is a string in a basic email format and is no longer than 255 characters.
- A new password is between 8 and 128 characters.
- A supplied replacement password during an update meets the same length rule.
- An API user ID is a positive safe integer.

The route stops and returns a client error if validation finds problems:

```js
const { errors, user } = validateUser(req.body, true);
if (errors.length > 0) {
    return res.status(400).json({ message: errors.join(" ") });
}
```

The database's unique constraint is the final authority for duplicate email addresses. The API returns HTTP `409` for a duplicate, rather than relying on a frontend check that could become stale.

Parameterized SQL uses `?` placeholders for values. User input is passed separately from SQL text, which helps prevent SQL injection.

New and changed passwords are hashed by Node.js's built-in `scrypt` function with a random salt before storage. Passwords are excluded from the `SELECT` query and are never returned to the page.

## 7. How conditions and loops are used

Conditions (`if`) choose the correct behavior for the current request or UI state. Examples include:

- The backend rejects invalid input before running an SQL query.
- The backend returns `409` if MySQL reports a duplicate email.
- The update route chooses a SQL statement with or without a new password.
- The backend returns `404` if the requested user ID does not exist.
- The frontend chooses `POST` for registration or `PUT` while editing.
- The frontend checks `response.ok` and shows success or error text.
- The frontend shows an empty-list message if there are no users.
- The delete action asks for confirmation before sending `DELETE`.

The frontend loops over retrieved users with `users.forEach(...)`. For each object it creates a table row and cells, then appends Edit and Delete buttons. `textContent` is used for user-provided values so those values are treated as text rather than HTML.

The rendering loop follows this pattern:

```js
users.forEach((user) => {
    const row = document.createElement("tr");
    row.append(
        createCell(user.FIRSTName),
        createCell(user.LASTName),
        createCell(user.emailID)
    );
    usersTableBody.appendChild(row);
});
```

The complete app also adds Edit and Delete buttons to each row. If the list is empty, a condition displays an empty-state message instead of rows.

## 8. What `package.json` does

`package.json` is the npm manifest for the Node.js project. It records the project name and version, dependency requirements, and commands. In this project:

- `dependencies` declares Express, CORS, and mysql2 so `npm install` can install them.
- `scripts.start` is set to `node server.js`; therefore `npm start` is a shortcut for starting the backend.
- `main` is package metadata for consumers that import this project as a module. It does **not** decide which file is run by `node server.js` or the `start` script.
- `package-lock.json` records the concrete dependency versions so installs are repeatable.

The important part of this project's manifest is:

```json
{
  "main": "script.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.6",
    "express": "^5.3.0",
    "mysql2": "^3.27.0"
  }
}
```

Here, `main` is metadata and is not used by either documented startup command. `scripts.start` is the command npm runs for `npm start`. Dependencies describe which packages need to be installed; `npm install` reads this file and its lock file.

The required command for this project is `node server.js`; `npm start` is also available.

## 9. Main implementation flow

1. The browser loads `/` and Express sends `index.html`.
2. The HTML loads `/script.js` with `defer`, so the page elements exist before JavaScript attaches event handlers.
3. The page calls `GET /api/users` to populate the table.
4. Submitting the form prevents a full page reload, validates browser constraints, and sends JSON using `POST` or `PUT`.
5. Express parses JSON, validates the request, and performs the SQL operation using mysql2.
6. The server sends a JSON result with an HTTP status.
7. The browser displays the result and reloads the table using `GET`.
8. Deleting a row requires confirmation and sends `DELETE`; the table is then refreshed.

## 10. Troubleshooting

- **Cannot connect / page does not load:** Confirm `node server.js` is running and open the configured `http://localhost:<port>` URL.
- **MySQL connection failure:** Confirm MySQL is running, the database exists, and `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` are correct.
- **Unknown column or missing table:** Run `DESCRIBE users;` in the correct database and compare it with [DATABASE_GUIDE.md](./DATABASE_GUIDE.md). Do not recreate a table that already contains data.
- **Duplicate email:** Email is unique by design. Use a different address or edit the existing record.
- **API/database error:** Read the server terminal for the detailed database error. The page displays a safe, user-facing message.
- **Port already in use:** Stop the other Node server with Ctrl+C in its terminal, or set `PORT` to an unused port and open that port in the browser.

For interview preparation, see [INTERVIEW_QUESTIONS.md](./INTERVIEW_QUESTIONS.md).
