const registrationForm = document.getElementById("registrationForm");
const firstNameInput = document.getElementById("FIRSTName");
const lastNameInput = document.getElementById("LASTName");
const emailInput = document.getElementById("emailID");
const passwordInput = document.getElementById("password");
const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEdit");
const formHeading = document.getElementById("formHeading");
const formMessage = document.getElementById("formMessage");
const usersMessage = document.getElementById("usersMessage");
const usersTableBody = document.getElementById("usersTableBody");

let editingUserId = null;

registrationForm.addEventListener("submit", saveUser);
cancelEditButton.addEventListener("click", cancelEditing);
document.getElementById("refreshUsers").addEventListener("click", loadUsers);

async function request(url, options = {}) {
    let response;
    try {
        response = await fetch(url, options);
    } catch {
        throw new Error("Cannot connect to the app. Start the server with `node server.js`.");
    }

    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response. Check the server terminal.");
    }

    if (!response.ok) {
        throw new Error(result.message || `Request failed with status ${response.status}.`);
    }

    return result;
}

async function saveUser(event) {
    event.preventDefault();
    submitButton.disabled = true;
    showMessage(formMessage, editingUserId ? "Saving changes..." : "Registering user...");

    const userData = {
        FIRSTName: firstNameInput.value.trim(),
        LASTName: lastNameInput.value.trim(),
        emailID: emailInput.value.trim(),
        password: passwordInput.value
    };

    if (editingUserId && !userData.password) {
        delete userData.password;
    }

    const isEditing = editingUserId !== null;
    const url = isEditing ? `/api/users/${editingUserId}` : "/api/users";

    try {
        const result = await request(url, {
            method: isEditing ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(userData)
        });

        showMessage(formMessage, result.message, "success");
        cancelEditing();
        await loadUsers();
    } catch (error) {
        showMessage(formMessage, error.message, "error");
    } finally {
        submitButton.disabled = false;
    }
}

async function loadUsers() {
    const refreshButton = document.getElementById("refreshUsers");
    refreshButton.disabled = true;
    showMessage(usersMessage, "Loading users...");

    try {
        const result = await request("/api/users");
        renderUsers(result.users);
        showMessage(
            usersMessage,
            result.users.length === 0
                ? "No users registered yet. Add the first user using the form."
                : `${result.users.length} user(s) loaded.`,
            "success"
        );
    } catch (error) {
        showMessage(usersMessage, error.message, "error");
    } finally {
        refreshButton.disabled = false;
    }
}

function renderUsers(users) {
    usersTableBody.replaceChildren();

    users.forEach((user) => {
        const row = document.createElement("tr");
        row.append(
            createCell(user.FIRSTName),
            createCell(user.LASTName),
            createCell(user.emailID)
        );

        const actions = document.createElement("td");
        actions.className = "actions-cell";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "button button-secondary button-small";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => startEditing(user));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "button button-danger button-small";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteUser(user));

        actions.append(editButton, deleteButton);
        row.appendChild(actions);
        usersTableBody.appendChild(row);
    });
}

function createCell(value) {
    const cell = document.createElement("td");
    cell.textContent = value || "-";
    return cell;
}

function startEditing(user) {
    editingUserId = user.id;
    firstNameInput.value = user.FIRSTName;
    lastNameInput.value = user.LASTName;
    emailInput.value = user.emailID;
    passwordInput.value = "";
    passwordInput.required = false;
    passwordInput.placeholder = "Leave blank to keep the current password";
    formHeading.textContent = "Update user";
    submitButton.textContent = "Save changes";
    cancelEditButton.hidden = false;
    showMessage(formMessage, "Editing this user. Leave password blank to keep it unchanged.");
    firstNameInput.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEditing() {
    editingUserId = null;
    registrationForm.reset();
    passwordInput.required = true;
    passwordInput.placeholder = "At least 8 characters";
    formHeading.textContent = "Create your account";
    submitButton.textContent = "Register";
    cancelEditButton.hidden = true;
}

async function deleteUser(user) {
    const displayName = `${user.FIRSTName} ${user.LASTName}`;
    if (!window.confirm(`Delete ${displayName}? This action cannot be undone.`)) {
        return;
    }

    try {
        const result = await request(`/api/users/${user.id}`, { method: "DELETE" });
        if (editingUserId === user.id) {
            cancelEditing();
        }
        showMessage(usersMessage, result.message, "success");
        await loadUsers();
    } catch (error) {
        showMessage(usersMessage, error.message, "error");
    }
}

function showMessage(element, message, type = "") {
    element.textContent = message;
    element.className = type ? `status status-${type}` : "status";
}

loadUsers();
