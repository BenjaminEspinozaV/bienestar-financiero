const bcrypt = require("bcrypt");
const userModel = require("../models/user");

async function getUsers(req, res) {
    try {
        const users = await userModel.getAllUsers();

        res.json(users);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al obtener usuarios"
        });
    }
}

async function getUser(req, res) {
    try {
        const { id } = req.params;

        const user = await userModel.getUserById(id);

        if (!user) {
            return res.status(404).json({
                message: "Usuario no encontrado"
            });
        }

        res.json(user);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al obtener usuario"
        });
    }
}

async function createUser(req, res) {
    try {
        const {
            names,
            surnames,
            role,
            email,
            password,
            status,
            managedBranch
        } = req.body;

        if (
            !names ||
            !surnames ||
            !role ||
            !email ||
            !password
        ) {
            return res.status(400).json({
                message: "Faltan campos obligatorios"
            });
        }

        const existingUser =
            await userModel.getUserByEmail(email);

        if (existingUser) {
            return res.status(409).json({
                message: "El email ya está registrado"
            });
        }

        const hashedPassword =
            await bcrypt.hash(password, 10);

        const userId = await userModel.createUser(
            names,
            surnames,
            role,
            email,
            hashedPassword,
            status ?? true,
            managedBranch || null
        );

        res.status(201).json({
            message: "Usuario creado correctamente",
            id: userId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error al crear usuario"
        });
    }
}

module.exports = {
    getUsers,
    getUser,
    createUser
};