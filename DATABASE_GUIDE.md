# Database Guide

This guide describes the MySQL database used by the CRUD application, its schema, and the SQL statements behind each API operation.

## 1. Database connection

`server.js` uses `mysql2` to create a connection pool. A pool reuses connections for incoming API requests. Before Express starts listening, the server runs `SELECT 1`; if MySQL is unreachable, the server logs the connection error instead of starting an unusable API.

Default settings:

| Setting | Default |
| --- | --- |
| Host | `localhost` |
| User | `root` |
| Password | Empty |
| Database | `crud task` |

The settings can be overridden with `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` environment variables. Do not put real credentials in source files or commit them to Git.

## 2. Schema

The current `users` table has this structure:

| Column | MySQL type | Null | Key / behavior |
| --- | --- | --- | --- |
| `id` | `INT` | No | Primary key, auto-increment |
| `FIRSTName` | `VARCHAR(255)` | No | First name |
| `LASTName` | `VARCHAR(255)` | No | Last name |
| `emailId` | `VARCHAR(255)` | No | Unique email address |
| `password` | `VARCHAR(255)` | No | New/changed password hashes |

The database column is spelled `emailId` (lowercase `d`). The API uses `emailID`. The GET query aliases `emailId AS emailID`, allowing the UI and API to use one consistent spelling without renaming the existing database column.

### Inspect the database safely

Use these commands in MySQL to check the selected database and table structure. They do not change records or show password contents:

```sql
USE `crud task`;
SHOW TABLES;
DESCRIBE users;
SHOW INDEX FROM users;
```

### Set up only if the database or table is missing

Do not drop or recreate an existing database or table. For a new installation, these statements create the database and table only when they do not already exist:

```sql
CREATE DATABASE IF NOT EXISTS `crud task`;
USE `crud task`;

CREATE TABLE IF NOT EXISTS users (
    id INT NOT NULL AUTO_INCREMENT,
    FIRSTName VARCHAR(255) NOT NULL,
    LASTName VARCHAR(255) NOT NULL,
    emailId VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_emailId (emailId)
);
```

`IF NOT EXISTS` does not modify a table that already exists. If `DESCRIBE users;` shows different column names, update the SQL in `server.js` to match the real schema or plan a deliberate migration with a backup; do not guess at a migration.

## 3. API data and database data

The browser sends this JSON when creating a user:

```json
{
  "FIRSTName": "Alex",
  "LASTName": "Morgan",
  "emailID": "alex@example.com",
  "password": "a-long-password"
}
```

The API validates the values. It trims the names and email, normalizes the email to lowercase, and hashes the password. The SQL query maps `emailID` to the table's `emailId` column:

```sql
INSERT INTO users (FIRSTName, LASTName, emailId, password)
VALUES (?, ?, ?, ?);
```

The four `?` markers are parameter placeholders. `mysql2` binds the supplied values separately from the SQL statement. Do not construct SQL by concatenating user input into the query string.

## 4. CRUD SQL explained

The following are the query shapes used by the APIs. In `server.js`, values are supplied as parameters to `db.execute()` or `db.query()`.

### Create: `POST /api/users`

```sql
INSERT INTO users (FIRSTName, LASTName, emailId, password)
VALUES (?, ?, ?, ?);
```

- `INSERT INTO users` adds a row.
- `id` is generated automatically by MySQL.
- The last parameter is a salted scrypt hash, not the submitted password.
- The unique index on `emailId` rejects duplicate addresses.
- On success, the API returns HTTP `201` and the generated ID. On a duplicate, it returns HTTP `409`.

### Retrieve: `GET /api/users`

```sql
SELECT id, FIRSTName, LASTName, emailId AS emailID
FROM users
ORDER BY id DESC;
```

- `SELECT` reads rows without changing them.
- Only the fields needed by the page are selected; `password` is intentionally excluded.
- `AS emailID` renames the result field for the API response.
- `ORDER BY id DESC` shows recently created IDs first.

The API responds with an object shaped like this:

```json
{
  "users": [
    {
      "id": 12,
      "FIRSTName": "Alex",
      "LASTName": "Morgan",
      "emailID": "alex@example.com"
    }
  ]
}
```

### Update: `PUT /api/users/:id`

When the user keeps the existing password:

```sql
UPDATE users
SET FIRSTName = ?, LASTName = ?, emailId = ?
WHERE id = ?;
```

When the user supplies a replacement password:

```sql
UPDATE users
SET FIRSTName = ?, LASTName = ?, emailId = ?, password = ?
WHERE id = ?;
```

- `UPDATE` changes a row; `WHERE id = ?` is essential so only the selected user is changed.
- The password parameter is included only if a replacement was supplied, and is hashed before the query.
- If no row has the requested ID, the API returns HTTP `404`.
- A duplicate email is rejected by the unique index and returned as HTTP `409`.

### Delete: `DELETE /api/users/:id`

```sql
DELETE FROM users
WHERE id = ?;
```

- `DELETE` removes only the record matching the selected ID.
- The UI asks for confirmation before sending the request.
- If the ID does not exist, the API returns HTTP `404`.
- Deletion is permanent; there is no automatic undo.

## 5. IDs, parameters, and results

`id` is an auto-increment primary key. The browser receives it from GET and uses it in the Edit and Delete URLs, for example `/api/users/12`. The backend checks that the ID is a positive safe integer before querying MySQL.

The SQL `?` parameters prevent user values from being interpreted as SQL code. Table and column names are fixed in the server source; values such as names, email addresses, and IDs are passed in the parameter array.

## 6. Password storage

The API uses Node's built-in `scrypt` function with a random salt for every newly registered or explicitly changed password. The resulting string fits in `VARCHAR(255)`. Passwords are never included in the GET query or API response.

The existing table may contain records created by an earlier version of the project. This app does not rewrite or automatically hash those existing values. New and changed passwords use hashes. This project does not implement login or password verification.

## 7. Useful SQL status checks

These statements are read-only and avoid selecting password values:

```sql
SELECT COUNT(*) AS user_count FROM users;

SELECT id, FIRSTName, LASTName, emailId
FROM users
ORDER BY id DESC;
```

If a database operation fails, first check the server terminal for the MySQL error code and message. Common causes include selecting the wrong database, a missing table, misspelled column names, an invalid ID, or a duplicate email.
