const express = require("express");
const cors = require("cors");

const app = express();

const icaRoutes = require("./routes/ica.routes");

app.use(cors());

app.use(express.json());

app.use("/api/ica", icaRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "API del Observatorio Financiero"
    });
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});