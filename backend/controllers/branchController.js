const branchModel = require("../models/branch");
const bcrypt = require("bcrypt");

 

// GET /api/branches
async function getBranches(req, res) {
    try {
        const branches = await branchModel.getAllBranches();
       
        res.json(branches);


    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al obtener las sedes"
        });
    }
}

// GET /api/branches/:id
async function getBranch(req, res) {
    try {
        const { id } = req.params;

        const branch = await branchModel.getBranchById(id);

        if (!branch) {
            return res.status(404).json({
                message: "Sede no encontrada"
            });
        }

        res.json(branch);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al obtener la sede"
        });
    }
}

// POST /api/branches
async function createBranch(req, res) {
    try {
        const {
            name,
            campus,
            status,
            createdBy
        } = req.body;

        if (!name || !campus || createdBy === undefined) {
            return res.status(400).json({
                message: "Faltan campos obligatorios"
            });
        }

        const branchId = await branchModel.createBranch(
            name,
            campus,
            status ?? true,
            createdBy
        );

        res.status(201).json({
            message: "Sede creada correctamente",
            id: branchId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al crear la sede"
        });
    }
}

// PUT /api/branches/:id
async function updateBranch(req, res) {
    try {
        const { id } = req.params;

        const {
            name,
            campus,
            status
        } = req.body;

        if (!name || !campus || status === undefined) {
            return res.status(400).json({
                message: "Faltan campos obligatorios"
            });
        }

        const affectedRows = await branchModel.updateBranch(
            id,
            name,
            campus,
            status
        );

        if (affectedRows === 0) {
            return res.status(404).json({
                message: "Sede no encontrada"
            });
        }

        res.json({
            message: "Sede actualizada correctamente"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al actualizar la sede"
        });
    }
}

// DELETE /api/branches/:id
async function deleteBranch(req, res) {
    try {
        const { id } = req.params;

        const affectedRows =
            await branchModel.deleteBranch(id);

        if (affectedRows === 0) {
            return res.status(404).json({
                message: "Sede no encontrada"
            });
        }

        res.json({
            message: "Sede eliminada correctamente"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al eliminar la sede"
        });
    }
}

module.exports = {
    getBranches,
    getBranch,
    createBranch,
    updateBranch,
    deleteBranch
};