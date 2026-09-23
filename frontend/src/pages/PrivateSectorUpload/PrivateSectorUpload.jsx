import { useState, useEffect } from "react";

import Header from "../../components/Header";
import Footer from "../../components/Footer";

import "./PrivateSectorUpload.css";


function PrivateSectorUpload() {


    const [activeTab, setActiveTab] = useState("manual");

    const [excelFile, setExcelFile] = useState(null);

    const [history,setHistory] = useState([]);


    const [formData, setFormData] = useState({

        semester: "",

        companyCount: "",


        favorable: "",
        neutral: "",
        desfavorable: "",


        pib: "",
        inflacion: "",
        tipoCambio: "",
        empleo: "",


        barrier1: "",
        barrier2: "",
        barrier3: ""

    });



    const [errors, setErrors] = useState({});

    useEffect(()=>{

        fetch(
            "http://localhost:3000/pulsoApi/private-sector/history"
        )

        .then(response => response.json())

        .then(data => {

            console.log(data);

            setHistory(data);

        })

        .catch(error=>{

            console.log(error);

        });


    },[]);

    function handleChange(e){

        setFormData({

            ...formData,

            [e.target.name]: e.target.value

        });

    }

    function handleFileChange(e){

        setExcelFile(
            e.target.files[0]
        );

    }

    function validar(){


        let error = {};



        const camposNumericos = [

            "favorable",
            "neutral",
            "desfavorable",
            "pib",
            "inflacion",
            "tipoCambio",
            "empleo"

        ];



        camposNumericos.forEach(campo=>{


            if(formData[campo] === ""){

                error[campo] = "Campo obligatorio";

            }

            else if(
                Number(formData[campo]) < 0 ||
                Number(formData[campo]) > 100
            ){

                error[campo] =
                "Debe estar entre 0 y 100";

            }


        });

        if(formData.semester === ""){

            error.semester =
            "Ingrese el periodo";

        }



        if(formData.companyCount === ""){

            error.companyCount =
            "Ingrese cantidad de empresas";

        }



        if(
            Number(formData.companyCount) <= 0
        ){

            error.companyCount =
            "Debe ser mayor a 0";

        }   


        if(formData.barrier1 === ""){

            error.barrier1 =
            "Ingrese la primera barrera";

        }


        if(formData.barrier2 === ""){

            error.barrier2 =
            "Ingrese la segunda barrera";

        }


        if(formData.barrier3 === ""){

            error.barrier3 =
            "Ingrese la tercera barrera";

        }



        setErrors(error);



        return Object.keys(error).length === 0;


    }





    async function guardar(){


        if(validar()){


            const data = {

            semester:
            formData.semester,


            companyCount:
            Number(formData.companyCount),

                ICE: 60,


                positiveCount:

                Math.round(

                    Number(formData.companyCount) *
                    Number(formData.favorable) /
                    100

                ),


                uploadBy: 5,


                pib:
                Number(formData.pib),


                inflacion:
                Number(formData.inflacion),


                tipoCambio:
                Number(formData.tipoCambio),


                barrier1:
                formData.barrier1,


                barrier2:
                formData.barrier2,


                barrier3:
                formData.barrier3


            };



            try{


                const response =
                await fetch(
                        "http://localhost:3000/pulsoApi/private-sector/manual",
                    {

                        method:"POST",


                        headers:{

                            "Content-Type":
                            "application/json"

                        },


                        body:
                        JSON.stringify(data)

                    }
                );



                const result =
                await response.json();



                console.log(result);



                alert(
                    result.message
                );


            }

            catch(error){


                console.log(error);


                alert(
                    "Error de conexión con servidor"
                );


            }


        }


    }

    async function subirExcel(){
        if(!excelFile){

            alert(
                "Seleccione un archivo Excel"
            );

            return;

        }



        const formData =
        new FormData();



        formData.append(
            "file",
            excelFile
        );



        try{


            const response =
            await fetch(

                "http://localhost:3000/pulsoApi/private-sector/upload-excel",

                {

                    method:"POST",

                    body:formData

                }

            );



            const result =
            await response.json();



            console.log(result);



            alert(
                result.message
            );


        }


        catch(error){


            console.log(error);


            alert(
                "Error subiendo Excel"
            );


        }


    }

    return (

        <>


        <Header />



        <main className="upload-page">



            <h1>
                Cargar datos Sector Privado Exportador
            </h1>


            <p>
                Registro manual de información agregada del semestre.
            </p>





            <div className="upload-tabs">


                <button

                onClick={()=>setActiveTab("excel")}

                className={
                    activeTab==="excel"
                    ?
                    "active"
                    :
                    ""
                }

                >

                    Cargar Excel

                </button>




                <button

                onClick={()=>setActiveTab("manual")}

                className={
                    activeTab==="manual"
                    ?
                    "active"
                    :
                    ""
                }

                >

                    Carga manual

                </button>



            </div>




            {
            activeTab==="excel" && (

                <section className="manual-form">

                    <div className="form-card">

                        <h2>
                            Carga de archivo Excel
                        </h2>


                        <label>

                            Seleccione archivo:

                            <input

                                type="file"

                                accept=".xlsx,.xls,.csv"

                                onChange={handleFileChange}

                            />

                        </label>



                        {
                        excelFile &&

                            <p>

                                Archivo seleccionado:

                                <br/>

                                {excelFile.name}

                            </p>

                        }



                        <button

                            className="save-button"

                            onClick={subirExcel}

                        >

                            Subir Excel

                        </button>


                    </div>

                        <section className="history-section">

                        <h2>
                            Historial de cargas
                        </h2>

                        <p className="history-count">
                            {history.length} cargas realizadas
                        </p>


                        {
                            history.map((item)=>(

                                <div 
                                className="history-card"
                                key={item.id}
                                >


                                    <div className="history-info">

                                        <h3>

                                        S2 2026

                                        <span>
                                            ·
                                        </span>

                                        {
                                            new Date(
                                                item.uploadedDate
                                            )
                                            .toLocaleDateString(
                                                "es-ES",
                                                {
                                                    day:"2-digit",
                                                    month:"short",
                                                    year:"numeric"
                                                }
                                            )
                                        }

                                    </h3>


                                    <p>
                                        {item.name}
                                    </p>


                                    <p>
                                        Por Superadmin
                                    </p>


                                    </div>


                                    <div className="history-actions">

                                        <span className="status-ok">
                                            OK
                                        </span>


                                        <button>
                                            Ver detalles
                                        </button>


                                    </div>


                                </div>


                            ))
                        }


                    </section>
                        </section>

                    )

                }

            {
            activeTab==="manual" && (

            <section className="manual-form">


            <div className="form-card">

                <h2>
                    Datos generales
                </h2>


                <label>

                    Periodo


                    <input

                        name="semester"

                        value={formData.semester}

                        onChange={handleChange}

                        placeholder="Ej: S2 2026"

                    />


                    <small>
                        {errors.semester}
                    </small>


            </label>



            <label>

                Cantidad de empresas


                <input

                    name="companyCount"

                    type="number"

                    value={formData.companyCount}

                    onChange={handleChange}

                    placeholder="Ej: 41"

                />


                <small>
                    {errors.companyCount}
                </small>


            </label>


            </div>



            
                <div className="form-card">


                <h2>
                    Propensión a invertir
                </h2>



                <label>
                    Favorable (%)

                    <input

                    name="favorable"

                    type="number"

                    value={formData.favorable}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.favorable}
                    </small>

                </label>





                <label>
                    Neutral (%)

                    <input

                    name="neutral"

                    type="number"

                    value={formData.neutral}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.neutral}
                    </small>

                </label>





                <label>
                    Desfavorable (%)

                    <input

                    name="desfavorable"

                    type="number"

                    value={formData.desfavorable}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.desfavorable}
                    </small>

                </label>


                </div>








                <div className="form-card">


                <h2>
                    Expectativas macro
                </h2>



                <label>
                    PIB (%)

                    <input

                    name="pib"

                    type="number"

                    value={formData.pib}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.pib}
                    </small>

                </label>





                <label>
                    Inflación (%)

                    <input

                    name="inflacion"

                    type="number"

                    value={formData.inflacion}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.inflacion}
                    </small>

                </label>





                <label>
                    Tipo de cambio (%)

                    <input

                    name="tipoCambio"

                    type="number"

                    value={formData.tipoCambio}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.tipoCambio}
                    </small>

                </label>





                <label>
                    Empleo (%)

                    <input

                    name="empleo"

                    type="number"

                    value={formData.empleo}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.empleo}
                    </small>

                </label>


                </div>









                <div className="form-card">


                <h2>
                    Barreras al comercio
                </h2>




                <label>

                    Primera barrera

                    <input

                    name="barrier1"

                    value={formData.barrier1}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.barrier1}
                    </small>

                </label>





                <label>

                    Segunda barrera

                    <input

                    name="barrier2"

                    value={formData.barrier2}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.barrier2}
                    </small>

                </label>





                <label>

                    Tercera barrera

                    <input

                    name="barrier3"

                    value={formData.barrier3}

                    onChange={handleChange}

                    />

                    <small>
                    {errors.barrier3}
                    </small>

                </label>


                </div>





                <button

                className="save-button"

                onClick={guardar}

                >

                    Guardar información

                </button>



            </section>

            )
            }





        </main>



        <Footer />


        </>

    );


}


export default PrivateSectorUpload;