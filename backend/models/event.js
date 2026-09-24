const db = require("../config/db");
const fs = require("fs");
const path = require("path");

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

const getFileById = async (fileId) => {

    const [rows] =
        await db.query(
            `
            SELECT
                id,
                URL,
                name,
                type
            FROM file
            WHERE id = ?
            `,
            [fileId]
        );

    return rows[0];
};


const countEventsByFileId = async (fileId) => {

    const [rows] =
        await db.query(
            `
            SELECT COUNT(*) AS total
            FROM event
            WHERE file_id = ?
            `,
            [fileId]
        );

    return rows[0].total;
};


const deleteFile = async (fileId) => {

    const [result] =
        await db.query(
            `
            DELETE FROM file
            WHERE id = ?
            `,
            [fileId]
        );

    return result.affectedRows;
};

const deleteFileIfUnused = async (fileId) => {

    if (!fileId) {
        return;
    }

    const file = await getFileById(fileId);

    if (!file) {
        return;
    }


    if (file.type !== "IMAGE") {
        return;
    }

    const totalEvents =
        await countEventsByFileId(fileId);


    if (totalEvents > 0) {
        return;
    }


    await deleteFile(fileId);


    if (file.URL) {

        const filePath = path.resolve(
            __dirname,
            "..",
            file.URL.replace(/\\/g, path.sep)
        );

        try {

            await fs.promises.unlink(filePath);

        } catch (error) {


            if (error.code !== "ENOENT") {

                console.error(
                    "No se pudo eliminar el archivo físico:",
                    error
                );

            }
        }
    }
};

module.exports = {
    getAllEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    createFile,
    getFileById,
    countEventsByFileId,
    deleteFile,
    deleteFileIfUnused
};