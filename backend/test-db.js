const db = require("./config/db");

async function testConnection() {
    try {
        const [result] = await db.query("SELECT * FROM users LIMIT 1");

        console.log("Conexión a MySQL exitosa");
        console.log(result);

        await db.end();
    } catch (error) {
        console.error("Error de conexión a MySQL:");
        console.error(error);
    }
}

testConnection();