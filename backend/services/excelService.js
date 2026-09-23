const XLSX = require("xlsx");



function readExcel(filePath){


    const workbook =
    XLSX.readFile(filePath);



    const sheets =
    workbook.SheetNames;



    console.log("Hojas encontradas:");
    console.log(sheets);



    const expectationsSheet =
    workbook.Sheets[sheets[0]];



    const investmentSheet =
    workbook.Sheets[sheets[1]];



    const barriersSheet =
    workbook.Sheets[sheets[2]];





    const expectations =
    XLSX.utils.sheet_to_json(
        expectationsSheet
    );



    const investment =
    XLSX.utils.sheet_to_json(
        investmentSheet
    );



    const barriers =
    XLSX.utils.sheet_to_json(
        barriersSheet
    );





    return {

        expectations,

        investment,

        barriers

    };


}

function processExcel(filePath){


    const data = readExcel(filePath);



    // ===== INVERSION =====

    let positiveCount = 0;


    data.investment.forEach(row => {


        const value =
        Object.values(row)[0];


        if(value === "Sí"){

            positiveCount++;

        }


    });





    // ===== EXPECTATIVAS MACRO =====


    let macro = [];



    Object.keys(data.expectations[0])
    .forEach((column,index)=>{


        let counts = {};



        data.expectations.forEach(row=>{


            let answer =
            row[column];


            if(answer){


                if(!counts[answer]){

                    counts[answer]=0;

                }


                counts[answer]++;


            }


        });



        Object.keys(counts)
        .forEach(answer=>{


            macro.push({

                name: answer,

                count: counts[answer],

                questionNumber:index+1

            });


        });



    });






    // ===== BARRERAS =====


    let barriers = {};



    data.barriers.forEach(row=>{


        Object.values(row)
        .forEach(value=>{


            if(value){


                if(!barriers[value]){

                    barriers[value]=0;

                }


                barriers[value]++;


            }


        });


    });





    return {


        positiveCount,

        macro,

        barriers


    };


}

module.exports = {

    readExcel,
    processExcel

};