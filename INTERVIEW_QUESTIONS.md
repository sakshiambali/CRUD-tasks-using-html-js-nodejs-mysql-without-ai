# CRUD Full-Stack Interview Questions and Answers

These questions use this project as an example. The app has an HTML/CSS page, browser JavaScript, a Node.js/Express API, and a MySQL `users` table.

## CRUD and HTTP

### 1. What does CRUD mean?

CRUD is **Create, Retrieve, Update, and Delete**. In this app, those operations create a user, read user rows, modify a selected user, and remove a selected user.

### 2. Which HTTP methods does this application use?

- `POST /api/users` creates a user.
- `GET /api/users` retrieves users.
- `PUT /api/users/:id` updates a user.
- `DELETE /api/users/:id` deletes a user.

The method tells the server what kind of operation the client intends to perform.

### 3. Why use `GET` to retrieve records?

`GET` is the conventional HTTP method for reading data. It does not send a form body or change database records. This app's GET query selects only the ID, names, and email; it never selects password values.

### 4. What is an API endpoint?

An endpoint is a URL and HTTP method that the backend handles. For example, `GET /api/users` and `POST /api/users` use the same path but have different behavior because their methods differ.

### 5. Why does an update URL include an ID?

The ID identifies which database row should change. The backend validates the ID and uses it in a parameterized `WHERE id = ?` clause so other rows are not affected.

### 6. What does REST mean in this project?

The API uses resource-oriented routes (`/api/users`) and standard HTTP methods to describe the operation. It returns JSON and HTTP status codes. It is a small REST-style API rather than a complete implementation of every REST constraint.

## Frontend and backend flow

### 7. How does data move from an HTML form to MySQL?

The browser JavaScript reads values from the named input elements, builds an object, converts it to JSON, and sends it with `fetch()`. Express parses the JSON into `req.body`; the server validates it, hashes the password, and calls a mysql2 query. The server returns JSON, and the browser updates the page from that response.

### 8. Why does the submit handler call `event.preventDefault()`?

Without it, the browser performs its normal HTML form submission, which reloads or navigates away from the page. Preventing that default lets JavaScript send the request and display the result without a page redirect.

### 9. What is `async`/`await` used for?

Network calls and database calls take time. `await` waits for a Promise to finish without blocking the whole JavaScript runtime. The containing function must be declared `async`. This app uses it with `fetch()` and the mysql2 promise pool.

### 10. What does `express.json()` do?

It is Express middleware that reads a JSON request body and parses it into `req.body`. If the body is malformed, the app responds with a JSON `400` error instead of attempting a database query.

### 11. What does CORS do?

CORS controls whether a browser page from one origin may make requests to a server at another origin. The app includes the `cors` middleware. When the page is opened at `http://localhost:3000`, its relative API URLs use the same origin, so CORS is generally not needed for that normal workflow.

### 12. Why use `textContent` to display user values?

`textContent` inserts a value as text instead of interpreting it as HTML. This avoids treating a user's name or email as executable markup. The app constructs table elements and assigns their text rather than concatenating user input into `innerHTML`.

## Validation, security, and errors

### 13. Why validate on both the frontend and backend?

Frontend validation gives quick feedback and improves usability. It can be bypassed, so the backend must independently validate every request before running SQL. The backend is the trusted validation boundary.

### 14. What does the frontend validate?

The HTML form uses `required`, email input type, and maximum/minimum lengths. The JavaScript trims names and email values, then sends the API fields `FIRSTName`, `LASTName`, `emailID`, and `password`.

### 15. What does the backend validate?

It checks that the request is a JSON object; required names and email have the right type and length; email follows a basic email pattern; new passwords have 8–128 characters; and IDs are positive safe integers. Database constraints also enforce unique email addresses.

### 16. What are parameterized queries and why use them?

Parameterized queries keep SQL commands separate from user values. The query contains `?` placeholders, and mysql2 binds values in a separate array. This helps prevent SQL injection and avoids manually escaping values.

Example:

```js
await db.execute(
    "SELECT id FROM users WHERE id = ?",
    [id]
);
```

### 17. Why hash passwords?

If a database is exposed, a salted password hash is safer than storing plain-text passwords. This app uses Node's built-in `scrypt` function with a random salt for new and changed passwords. Passwords are not returned by the API or shown in the table.

### 18. Why is password not included in the GET response?

The UI does not need a password to show or edit a user's name and email. Not selecting the password column reduces exposure and prevents the frontend from receiving a secret it does not need.

### 19. Why is email uniqueness checked by MySQL?

The MySQL unique index is authoritative. A frontend check alone can be bypassed or become outdated if two requests happen at once. If the insert or update violates the index, the API returns HTTP `409 Conflict`.

### 20. How are API errors handled?

The backend returns JSON and an appropriate HTTP status, such as `400` for invalid input, `404` for a missing user, `409` for duplicate email, and `500` for a database error. The frontend parses the JSON and displays its message. Network failures are caught separately.

## SQL and JavaScript behavior

### 21. What is a connection pool?

A connection pool manages reusable MySQL connections. Instead of opening a new connection for every route, mysql2 obtains one from the pool for a query and returns it for reuse. This supports multiple API requests more reliably.

### 22. What does `emailId AS emailID` mean?

The existing MySQL column is named `emailId`; the frontend/API consistently use `emailID`. SQL's `AS` alias renames that selected result field without changing the database schema:

```sql
SELECT emailId AS emailID FROM users;
```

### 23. How are conditions used in this app?

`if` statements handle different cases: invalid input, duplicate email, a missing user ID, a request with a new password, an empty users list, or a failed HTTP response. Conditions select the correct operation and message.

### 24. How are loops used to render the table?

After GET returns an array, `users.forEach(...)` creates one table row for each user. Each row gets cells for first name, last name, and email plus Edit and Delete buttons. The password is not part of those rows.

### 25. Why does editing sometimes omit the password?

The update API supports leaving the password unchanged. If the password input is blank, the frontend omits that property; the backend runs an UPDATE statement that does not touch the password column. If a replacement is supplied, the server hashes it and uses the password-update query.

### 26. Why check whether an update changed any rows?

An update may match no row if the ID does not exist. The app checks whether the ID exists before deciding whether to return success or HTTP `404`. A row that already contains the submitted values is still considered an existing user.

### 27. What does the `id` primary key do?

The primary key uniquely identifies a row. `AUTO_INCREMENT` lets MySQL assign a new ID when the server inserts a user, so the browser does not choose or supply that ID during registration.

## Running the application

### 28. What does `node server.js` do?

Node executes the backend entry file. It creates the Express app, registers middleware and API routes, verifies the MySQL connection, and starts listening on port 3000.

### 29. What does `package.json` do?

It describes the npm project, declares the Express/CORS/mysql2 dependencies, and defines commands such as `npm start`. The `start` script runs `node server.js`. `package-lock.json` records resolved dependency versions.

### 30. Why open `http://localhost:3000` instead of opening the HTML file directly?

Express serves the page and JavaScript from the same origin as the API. Opening the file directly gives it a `file:` origin, which is not the intended server workflow and can make API requests behave differently. `localhost` refers to the development computer, `3000` is the server port, and `http` is the local protocol.

For exact setup instructions and SQL, see [README.md](./README.md) and [DATABASE_GUIDE.md](./DATABASE_GUIDE.md).
