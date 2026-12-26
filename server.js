const express = require('express');
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "crud task"
});

db.connect((error) => {
  if (error) throw error;
  console.log("MySQL connected");
});
app.post("/register", (req, res) => {
    const { FIRSTName, LASTName, emailID, password } = req.body;
    const insSql = "INSERT INTO users (FIRSTName, LASTName, emailID, password) VALUES (?,?,?,?)";

    db.query(insSql, [FIRSTName, LASTName, emailID, password], (error, result) => {
        if (error) {
            console.log(error);
            return result.json({ message: "database error" });
        }

        return response.json({ message: "user registration successfully" });
    });
});
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

app.listen(3000, () => {
  console.log("server running on http://localhost:3000");
});



