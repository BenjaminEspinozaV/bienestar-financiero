const express =
    require("express");

const privateSectorController =
    require(
        "../controllers/privateSectorController"
    );


const router =
    express.Router();


router.get(
    "/dashboard",
    privateSectorController.getDashboard
);


module.exports =
    router;