const Event = require("../models/event");

const getEvents = async (req, res) => {
    try {
        const events = await Event.getAllEvents();

        res.json(events);
    } catch (error) {
        console.error("Error al obtener eventos:", error);

        res.status(500).json({
            message: "No se pudieron obtener los eventos"
        });
    }
};

const getEvent = async (req, res) => {
    try {
        const { id } = req.params;

        const event = await Event.getEventById(id);

        if (!event) {
            return res.status(404).json({
                message: "Evento no encontrado"
            });
        }

        res.json(event);
    } catch (error) {
        console.error("Error al obtener evento:", error);

        res.status(500).json({
            message: "No se pudo obtener el evento"
        });
    }
};

const createEvent = async (req, res) => {
    try {
        const {
            title,
            date,
            modality,
            location,
            URL,
            description,
            file_id
        } = req.body;

        if (!title || !date || !modality || !location) {
            return res.status(400).json({
                message: "Título, fecha, modalidad y lugar son obligatorios"
            });
        }

        const createdBy = req.user?.id || req.body.createdBy;

        if (!createdBy) {
            return res.status(400).json({
                message: "No se pudo identificar al usuario creador"
            });
        }

        let fileId = null;

        if (req.file) {

            fileId = await Event.createFile({
                URL: req.file.path,
                name: req.file.originalname,
                type: "IMAGE"
            });

        }

        const eventId = await Event.createEvent({
            title,
            date,
            modality,
            location,
            URL,
            description,
            createdBy,
            file_id: fileId
        });

        const newEvent = await Event.getEventById(eventId);

        res.status(201).json(newEvent);
    } catch (error) {
        console.error("Error al crear evento:", error);

        res.status(500).json({
            message: "No se pudo crear el evento"
        });
    }
};

const updateEvent = async (req, res) => {

    try {

        const { id } =
            req.params;

        const {
            title,
            date,
            modality,
            location,
            URL,
            description,
            removeImage
        } = req.body;

        if (
            !title ||
            !date ||
            !modality ||
            !location
        ) {

            return res.status(400).json({
                message:
                    "Título, fecha, modalidad y lugar son obligatorios"
            });

        }

        const currentEvent =
            await Event.getEventById(id);

        

        if (!currentEvent) {

            return res.status(404).json({
                message:
                    "Evento no encontrado"
            });

        }

        const oldFileId = currentEvent.file_id;

        let fileId =
            currentEvent.file_id;

        if (req.file) {

            fileId =
                await Event.createFile({
                    URL: req.file.path,
                    name:
                        req.file.originalname,
                    type: "IMAGE"
                });

        }
        else if (
            removeImage === "true"
        ) {

            fileId = null;

        }

        const affectedRows =
            await Event.updateEvent(
                id,
                {
                    title,
                    date,
                    modality,
                    location,
                    URL,
                    description,
                    file_id: fileId
                }
            );

        if (!affectedRows) {

            return res.status(404).json({
                message:
                    "Evento no encontrado"
            });

        }

        const updatedEvent =
            await Event.getEventById(id);

        if (
            oldFileId &&
            (req.file || removeImage === "true")
        ) {
            await Event.deleteFileIfUnused(oldFileId);
        }

        res.json(updatedEvent);

    } catch (error) {

        console.error(
            "Error al actualizar evento:",
            error
        );

        res.status(500).json({
            message:
                "No se pudo actualizar el evento"
        });

    }

};

const deleteEvent = async (req, res) => {
    try {

        const { id } = req.params;

        const currentEvent =
            await Event.getEventById(id);

        if (!currentEvent) {
            return res.status(404).json({
                message: "Evento no encontrado"
            });
        }

        const fileId =
            currentEvent.file_id;

        const affectedRows =
            await Event.deleteEvent(id);

        if (!affectedRows) {
            return res.status(404).json({
                message: "Evento no encontrado"
            });
        }

        if (fileId) {
            await Event.deleteFileIfUnused(fileId);
        }

        res.json({
            message: "Evento eliminado correctamente"
        });

    } catch (error) {

        console.error(
            "Error al eliminar evento:",
            error
        );

        res.status(500).json({
            message: "No se pudo eliminar el evento"
        });
    }
};

module.exports = {
    getEvents,
    getEvent,
    createEvent,
    updateEvent,
    deleteEvent
};