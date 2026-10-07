const mysql = require("mysql2/promise");
const fs = require("fs");
require("dotenv").config();

const sslConfig = process.env.DB_SSL_CA
    ? {
        ca: fs.readFileSync(process.env.DB_SSL_CA)
    }
    : undefined;

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    charset: "utf8mb4",
    ssl: sslConfig
});

module.exports = db;