const branchModel =
    require("../models/branch");

const userModel =
    require("../models/user");


/*
 * =========================================
 * GET /branches
 * =========================================
 */

async function getBranches(req, res) {

    try {

        const branches =
            await branchModel.getAllBranches();

        return res.json(branches);

    } catch (error) {

        console.error(
            "Error al obtener las sedes:",
            error
        );

        return res.status(500).json({
            message:
                "Error al obtener las sedes"
        });
    }
}


/*
 * =========================================
 * GET /branches/:id
 * =========================================
 */

async function getBranch(req, res) {

    try {

        const { id } = req.params;


        const branch =
            await branchModel.getBranchById(
                id
            );


        if (!branch) {

            return res.status(404).json({
                message:
                    "Sede no encontrada"
            });
        }


        return res.json(branch);

    } catch (error) {

        console.error(
            "Error al obtener la sede:",
            error
        );

        return res.status(500).json({
            message:
                "Error al obtener la sede"
        });
    }
}


/*
 * =========================================
 * POST /branches
 * =========================================
 */

async function createBranch(req, res) {

    try {

        const {
            name,
            campus,
            status
        } = req.body;


        if (
            !name ||
            !campus
        ) {

            return res.status(400).json({
                message:
                    "El nombre y campus son obligatorios"
            });
        }


        const branchId =
            await branchModel.createBranch(
                String(name).trim(),
                String(campus).trim(),
                status ?? "1"
            );


        return res.status(201).json({
            message:
                "Sede creada correctamente",
            id:
                branchId
        });

    } catch (error) {

        console.error(
            "Error al crear la sede:",
            error
        );

        return res.status(500).json({
            message:
                "Error al crear la sede"
        });
    }
}


/*
 * =========================================
 * PUT /branches/:id
 * =========================================
 */

async function updateBranch(req, res) {

    try {

        const { id } = req.params;

        const {
            name,
            campus,
            status
        } = req.body;


        if (
            !name ||
            !campus ||
            status === undefined
        ) {

            return res.status(400).json({
                message:
                    "Faltan campos obligatorios"
            });
        }


        const affectedRows =
            await branchModel.updateBranch(
                id,
                String(name).trim(),
                String(campus).trim(),
                status
            );


        if (!affectedRows) {

            return res.status(404).json({
                message:
                    "Sede no encontrada"
            });
        }


        return res.json({
            message:
                "Sede actualizada correctamente"
        });

    } catch (error) {

        console.error(
            "Error al actualizar la sede:",
            error
        );

        return res.status(500).json({
            message:
                "Error al actualizar la sede"
        });
    }
}


/*
 * =========================================
 * DELETE /branches/:id
 * =========================================
 */

async function deleteBranch(req, res) {

    try {

        const { id } = req.params;


        const affectedRows =
            await branchModel.deleteBranch(
                id
            );


        if (!affectedRows) {

            return res.status(404).json({
                message:
                    "Sede no encontrada"
            });
        }


        return res.json({
            message:
                "Sede eliminada correctamente"
        });

    } catch (error) {

        console.error(
            "Error al eliminar la sede:",
            error
        );

        return res.status(500).json({
            message:
                "Error al eliminar la sede"
        });
    }
}


/*
 * =========================================
 * PATCH /branches/:id/supervisor
 *
 * Mantengo este endpoint por compatibilidad.
 * La relación real se guarda en users.branchId.
 * =========================================
 */

async function assignSupervisor(req, res) {

    try {

        const { id } = req.params;

        const { supervisorId } = req.body;


        if (!supervisorId) {

            return res.status(400).json({
                message:
                    "Debes seleccionar un supervisor"
            });
        }


        const branch =
            await branchModel.getBranchById(
                id
            );


        if (!branch) {

            return res.status(404).json({
                message:
                    "Sede no encontrada"
            });
        }


        const supervisor =
            await userModel.getUserById(
                supervisorId
            );


        if (!supervisor) {

            return res.status(404).json({
                message:
                    "Supervisor no encontrado"
            });
        }


        if (
            String(supervisor.role)
                .toUpperCase() !==
            "SUPERVISOR"
        ) {

            return res.status(400).json({
                message:
                    "El usuario seleccionado no es un supervisor"
            });
        }


        await userModel.updateUserBranch(
            supervisorId,
            Number(id)
        );


        return res.json({
            message:
                "Sede asignada correctamente",
            branchId:
                Number(id),
            supervisorId:
                Number(supervisorId)
        });

    } catch (error) {

        console.error(
            "Error asignando supervisor:",
            error
        );

        return res.status(
            error.statusCode || 500
        ).json({
            message:
                error.message ||
                "Error interno del servidor"
        });
    }
}


/*
 * =========================================
 * DELETE /branches/:id/supervisor
 * =========================================
 */

async function removeSupervisor(req, res) {

    try {

        const { id } = req.params;


        const branch =
            await branchModel.getBranchById(
                id
            );


        if (!branch) {

            return res.status(404).json({
                message:
                    "Sede no encontrada"
            });
        }


        const supervisor =
            await userModel.getSupervisorByBranchId(
                id
            );


        if (!supervisor) {

            return res.json({
                message:
                    "La sede no tiene supervisor asignado"
            });
        }


        await userModel.updateUserBranch(
            supervisor.id,
            null
        );


        return res.json({
            message:
                "Supervisor retirado de la sede"
        });

    } catch (error) {

        console.error(
            "Error retirando supervisor:",
            error
        );

        return res.status(
            error.statusCode || 500
        ).json({
            message:
                error.message ||
                "Error interno del servidor"
        });
    }
}


module.exports = {
    getBranches,
    getBranch,
    createBranch,
    updateBranch,
    deleteBranch,
    assignSupervisor,
    removeSupervisor
};