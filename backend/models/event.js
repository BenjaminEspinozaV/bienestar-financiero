const db = require("../config/db");

const getAllEvents = async () => {
    const [rows] = await db.query(`
        SELECT
            e.id,
            e.title,
            e.date,
            e.modality,
            e.location,
            e.URL,
            e.description,
            e.creationDate,
            e.createdBy,
            e.file_id,
            e.updatedDate,
            f.URL AS fileURL,
            f.name AS fileName,
            f.type AS fileType
        FROM event e
        LEFT JOIN file f ON e.file_id = f.id
        ORDER BY e.date ASC
    `);

    return rows;
};

const getEventById = async (id) => {
    const [rows] = await db.query(
        `
        SELECT
            e.id,
            e.title,
            e.date,
            e.modality,
            e.location,
            e.URL,
            e.description,
            e.creationDate,
            e.createdBy,
            e.file_id,
            e.updatedDate,
            f.URL AS fileURL,
            f.name AS fileName,
            f.type AS fileType
        FROM event e
        LEFT JOIN file f ON e.file_id = f.id
        WHERE e.id = ?
        `,
        [id]
    );

    return rows[0];
};

const createEvent = async (event) => {
    const {
        title,
        date,
        modality,
        location,
        URL,
        description,
        createdBy,
        file_id
    } = event;

    const [result] = await db.query(
        `
        INSERT INTO event
        (
            title,
            date,
            modality,
            location,
            URL,
            description,
            creationDate,
            createdBy,
            file_id,
            updatedDate
        )
        VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, ?, NOW())
        `,
        [
            title,
            date,
            modality,
            location,
            URL || null,
            description || null,
            createdBy,
            file_id || null
        ]
    );

    return result.insertId;
};

const updateEvent = async (id, event) => {
    const {
        title,
        date,
        modality,
        location,
        URL,
        description,
        file_id
    } = event;

    const [result] = await db.query(
        `
        UPDATE event
        SET
            title = ?,
            date = ?,
            modality = ?,
            location = ?,
            URL = ?,
            description = ?,
            file_id = ?,
            updatedDate = NOW()
        WHERE id = ?
        `,
        [
            title,
            date,
            modality,
            location,
            URL || null,
            description || null,
            file_id || null,
            id
        ]
    );

    return result.affectedRows;
};

const deleteEvent = async (id) => {
    const [result] = await db.query(
        `
        DELETE FROM event
        WHERE id = ?
        `,
        [id]
    );

    return result.affectedRows;
};


const createFile = async (data) => {

    const [result] = await db.query(
        `
        INSERT INTO file
        (
            URL,
            name,
            type
        )
        VALUES (?, ?, ?)
        `,
        [
            data.URL,
            data.name,
            data.type
        ]
    );

    return result.insertId;
};

module.exports = {
    getAllEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    createFile
};