import { useState } from "react";

function ImportarICA() {

    const [archivo, setArchivo] = useState(null);

    const subirArchivo = async () => {

        if (!archivo) {
            alert("Seleccione un archivo");
            return;
        }

        const formData = new FormData();

        formData.append("archivo", archivo);

        try {

            const response = await fetch(
                "http://localhost:3000/api/ica/importar",
                {
                    method: "POST",
                    body: formData
                }
            );

            const data = await response.json();

            alert(data.message);

        } catch (error) {

            console.error(error);

        }

    };

    return (

        <div>

            <h1>Importar ICA</h1>

            <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) =>
                    setArchivo(e.target.files[0])
                }
            />

            <button onClick={subirArchivo}>
                Importar
            </button>

        </div>

    );
}

export default ImportarICA;