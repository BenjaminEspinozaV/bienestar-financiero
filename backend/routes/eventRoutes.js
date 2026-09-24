const express = require("express");

const router =
    express.Router();


const {
    getEvents,
    getEvent,
    createEvent,
    updateEvent,
    deleteEvent
} = require("../controllers/eventController");


const {
    authenticateToken,
    requireRole
} = require("../middleware/authMiddleware");

const uploadImage =
    require("../config/multerImage");

router.get(
    "/",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    getEvents
);



router.get(
    "/:id",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    getEvent
);



router.post(
    "/",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    uploadImage.single("image"),
    createEvent
);


router.put(
    "/:id",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    uploadImage.single("image"),
    updateEvent
);



router.delete(
    "/:id",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    deleteEvent
);


module.exports = router;