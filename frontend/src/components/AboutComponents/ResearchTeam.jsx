import React from "react";


function ResearchTeam() {

    const team = [

        {
            initials: "VH",
            name: "Víctor H. Fernández",
            role: "Director General",
            campus: "Cochabamba",
            area: "Econometría e Inclusión Financiera"
        },

        {
            initials: "JA",
            name: "Jorge A. Durandal",
            role: "Investigador Senior",
            campus: "La Paz",
            area: "Métodos Cuantitativos · Banca Digital"
        },

        {
            initials: "EC",
            name: "Elena Camacho Ríos",
            role: "Investigadora Senior",
            campus: "Santa Cruz",
            area: "Crédito Productivo · MYPE Agropecuaria"
        }

    ];


    return (

        <section className="about-section">

            <h2 className="font-serif section-title">
                Equipo de investigación
            </h2>


            <div className="team-grid">

                {team.map((member) => (

                    <div
                        className="about-card team-card"
                        key={member.name}
                    >

                        <div className="team-avatar">
                            {member.initials}
                        </div>


                        <div className="team-info">

                            <h3>
                                {member.name}
                            </h3>

                            <span className="team-role cyan-text">
                                {member.role}
                            </span>

                        </div>


                        <hr className="divider" />


                        <div className="team-meta">

                            <span className="meta-label">
                                Sede
                            </span>

                            {" "}
                            {member.campus}

                            <br />

                            <span className="meta-sub">
                                {member.area}
                            </span>

                        </div>

                    </div>

                ))}

            </div>

        </section>

    );

}


export default ResearchTeam;