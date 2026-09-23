import React from "react";


function NationalPresence() {

    const locations = [

        {
            name: "Cochabamba",
            campus: "Campus Tiquipaya",
            role: "Dirección General",
            active: true
        },

        {
            name: "La Paz",
            campus: "Campus Miraflores",
            role: "Nodo Microdatos QR",
            active: false
        },

        {
            name: "Santa Cruz",
            campus: "Campus Vallegrande",
            role: "Nodo MYPE Agro",
            active: false
        },

        {
            name: "Sucre",
            campus: "Campus Chuquisaca",
            role: "Nodo Educativo",
            active: false
        },

        {
            name: "Trinidad",
            campus: "Campus Beni",
            role: "Nodo Amazonía",
            active: false
        }

    ];


    return (

        <section className="about-section">

            <h2 className="font-serif section-title">
                Presencia nacional
            </h2>


            <div className="locations-grid">

                {locations.map((location) => (

                    <div
                        key={location.name}
                        className={`about-card location-card ${
                            location.active
                                ? "active"
                                : ""
                        }`}
                    >

                        <div className="location-header">

                            <span
                                className={`status-dot ${
                                    location.active
                                        ? "cyan-dot"
                                        : ""
                                }`}
                            ></span>

                            <h4
                                className={
                                    location.active
                                        ? "cyan-text"
                                        : ""
                                }
                            >
                                {location.name}
                            </h4>

                        </div>


                        <p>
                            {location.campus}
                        </p>

                        <p className="location-role">
                            {location.role}
                        </p>

                    </div>

                ))}

            </div>

        </section>

    );

}


export default NationalPresence;