const fs = require("fs");
const csv = require("csv-parser");


function readCSV(filePath){

    return new Promise((resolve,reject)=>{

        const results = [];


        fs.createReadStream(filePath)

        .pipe(csv())


        .on("data",(data)=>{

            results.push(data);

        })


        .on("end",()=>{
            if(results.length === 0){

                reject(
                    new Error(
                    "El archivo CSV está vacío"
                    )
                );

                return;

            }


            resolve(results);


        })


        .on("error",(error)=>{

            reject(error);

        });


    });

}



module.exports = {

    readCSV

};