const communeModel = require("../models/commune");

// GET /api/communes
async function getCommunes(req, res) {
    try {
        const communes =
            await communeModel.getAllCommunes();

        res.json(communes);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al obtener las comunas"
        });
    }
}

// GET /api/communes/:id
async function getCommune(req, res) {
    try {
        const { id } = req.params;

        const commune =
            await communeModel.getCommuneById(id);

        if (!commune) {
            return res.status(404).json({
                message: "Comuna no encontrada"
            });
        }

        res.json(commune);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al obtener la comuna"
        });
    }
}

// GET /api/branches/:branchId/communes
async function getCommunesByBranch(req, res) {
    try {
        const { branchId } = req.params;

        const communes =
            await communeModel.getCommunesByBranch(branchId);

        res.json(communes);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al obtener las comunas de la sede"
        });
    }
}

// POST /api/communes
async function createCommune(req, res) {
    try {
        const {
            name,
            status,
            Branch_id
        } = req.body;

        if (!name || Branch_id === undefined) {
            return res.status(400).json({
                message: "Faltan campos obligatorios"
            });
        }

        const communeId =
            await communeModel.createCommune(
                name,
                status ?? true,
                Branch_id
            );

        res.status(201).json({
            message: "Comuna creada correctamente",
            id: communeId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al crear la comuna"
        });
    }
}

// PUT /api/communes/:id
async function updateCommune(req, res) {
    try {
        const { id } = req.params;

        const {
            name,
            status,
            Branch_id
        } = req.body;

        if (
            !name ||
            status === undefined ||
            Branch_id === undefined
        ) {
            return res.status(400).json({
                message: "Faltan campos obligatorios"
            });
        }

        const affectedRows =
            await communeModel.updateCommune(
                id,
                name,
                status,
                Branch_id
            );

        if (affectedRows === 0) {
            return res.status(404).json({
                message: "Comuna no encontrada"
            });
        }

        res.json({
            message: "Comuna actualizada correctamente"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al actualizar la comuna"
        });
    }
}

// DELETE /api/communes/:id
async function deleteCommune(req, res) {
    try {
        const { id } = req.params;

        const affectedRows =
            await communeModel.deleteCommune(id);

        if (affectedRows === 0) {
            return res.status(404).json({
                message: "Comuna no encontrada"
            });
        }

        res.json({
            message: "Comuna eliminada correctamente"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al eliminar la comuna"
        });
    }
}

module.exports = {
    getCommunes,
    getCommune,
    getCommunesByBranch,
    createCommune,
    updateCommune,
    deleteCommune
};