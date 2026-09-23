const db = require("../config/db");

async function createHistorial(
    nombreArchivo,
    sede,
    cantidadFilas,
    usuario
) {
    const [result] = await db.query(`
        INSERT INTO historial_ica (
            nombre_archivo,
            sede,
            cantidad_filas,
            usuario
        )
        VALUES (?, ?, ?, ?)
    `, [
        nombreArchivo,
        sede,
        cantidadFilas,
        usuario
    ]);

    return result.insertId;
}

async function getHistorial() {
    const [rows] = await db.query(`
        SELECT *
        FROM historial_ica
        ORDER BY fecha_carga DESC
        LIMIT 10
    `);

    return rows;
}

module.exports = {
    createHistorial,
    getHistorial
};