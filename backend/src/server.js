const express = require("express");
const cors = require("cors");

const userRoutes = require("../routes/userRoutes");
const branchRoutes = require("../routes/branchRoutes");
const communeRoutes = require("../routes/communeRoutes");

const indicatorRoutes = require("../routes/indicatorRoutes");
const eventRoutes = require("../routes/eventRoutes");
const authRoutes = require("../routes/authRoutes");
const privateSectorRoutes = require("../routes/privateSectorRoutes");
const icaRoutes = require("../routes/icaRoutes");
const datosAbiertosRoutes = require("../routes/datosAbiertosRoutes");
const interviewRoutes = require("../routes/interviewRoutes");
const contactRoutes = require("../routes/contactRoutes");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use("/uploads", express.static("uploads"));

app.use("/pulsoApi/users", userRoutes);
app.use("/pulsoApi/branches", branchRoutes);
app.use("/pulsoApi/communes", communeRoutes);
app.use("/pulsoApi/auth", authRoutes);

app.use("/pulsoApi/ica", icaRoutes);

app.use("/pulsoApi/private-sector", privateSectorRoutes);
app.use("/api/datos-abiertos", datosAbiertosRoutes);
app.use("/api/indicators", indicatorRoutes);
app.use("/pulsoApi/events", eventRoutes);

app.use("/pulsoApi/contact", contactRoutes);
app.use("/pulsoApi/ica", interviewRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "API del Observatorio Financiero"
    });
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});