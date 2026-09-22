const multer = require("multer");
const path = require("path");


const storage = multer.diskStorage({

    destination:function(req,file,cb){

        cb(null,"uploads/");

    },


    filename:function(req,file,cb){

        cb(
            null,
            Date.now()
            +
            path.extname(file.originalname)
        );

    }

});



const upload = multer({

    storage:storage,

    fileFilter:function(req,file,cb){


        const extension =
        path.extname(file.originalname);



        if(

            extension === ".xlsx" ||

            extension === ".xls" ||

            extension === ".csv"

        ){

            cb(null,true);

        }
        else{

            cb(
                new Error(
                    "Solo se permiten archivos Excel o CSV"
                )
            );

        }


    }


});


module.exports = upload;