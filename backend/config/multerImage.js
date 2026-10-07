const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({

    destination: function (req, file, cb) {

        cb(null, "uploads/");

    },

    filename: function (req, file, cb) {

        cb(
            null,
            Date.now() +
            path.extname(file.originalname)
        );

    }

});

const uploadImage = multer({

    storage: storage,

    fileFilter: function (req, file, cb) {

        const extension =
            path.extname(file.originalname)
                .toLowerCase();

        if (
            extension === ".jpg" ||
            extension === ".jpeg" ||
            extension === ".png" ||
            extension === ".webp"
        ) {

            cb(null, true);

        } else {

            cb(
                new Error(
                    "Solo se permiten imágenes JPG, JPEG, PNG o WEBP"
                )
            );

        }

    }

});

module.exports = uploadImage;