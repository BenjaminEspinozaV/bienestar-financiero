import React, { useEffect, useState } from "react";
import { getEvents } from "../../services/eventService";
import API_URL from "../../services/api";

function UpcomingEvents() {

    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        const loadEvents = async () => {

            try {

                const data = await getEvents();

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const upcomingEvents = data
                    .filter((event) => {

                        const eventDate = new Date(event.date);
                        eventDate.setHours(0, 0, 0, 0);

                        return eventDate >= today;

                    })
                    .sort((a, b) => {

                        return new Date(a.date) - new Date(b.date);

                    })
                    .slice(0, 3);

                setEvents(upcomingEvents);

            } catch (error) {

                console.error(
                    "Error al cargar eventos:",
                    error
                );

            } finally {

                setLoading(false);

            }

        };

        loadEvents();

    }, []);


    const formatEventDate = (date) => {
        return new Date(date).toLocaleDateString("es-BO", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "America/La_Paz"
        });
    };


    const getImageUrl = (event) => {

        if (!event.fileURL) {
            return null;
        }

        return `${API_URL.replace("/pulsoApi", "")}/${event.fileURL.replace(/\\/g, "/")}`;

    };


    return (

        <section className="home-events-section">

            <div className="home-events-header">

                <h2 className="section-title font-serif">
                    Próximos eventos
                </h2>

                <a
                    href="/events"
                    className="events-link"
                >
                    Ver todos

                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>

                </a>

            </div>


            <div className="home-events-grid">

                {loading ? (

                    <p className="home-events-message">
                        Cargando eventos...
                    </p>

                ) : events.length === 0 ? (

                    <p className="home-events-message">
                        No hay próximos eventos.
                    </p>

                ) : (

                    events.map((event) => {

                        const imageUrl = getImageUrl(event);

                        return (

                            <article
                                className="home-event-card"
                                key={event.id}
                            >

                                {imageUrl ? (

                                    <div className="home-event-image-wrapper">

                                        <img
                                            src={imageUrl}
                                            alt={event.title}
                                            className="home-event-image"
                                        />

                                    </div>

                                ) : (

                                    <div className="home-event-image-wrapper home-event-image-placeholder">

                                        <span>
                                            PULSO
                                        </span>

                                    </div>

                                )}


                                <div className="home-event-content">

                                    <div className="home-event-date">

                                        <svg
                                            width="14"
                                            height="14"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <rect
                                                x="3"
                                                y="4"
                                                width="18"
                                                height="18"
                                                rx="2"
                                                ry="2"
                                            />

                                            <line
                                                x1="16"
                                                y1="2"
                                                x2="16"
                                                y2="6"
                                            />

                                            <line
                                                x1="8"
                                                y1="2"
                                                x2="8"
                                                y2="6"
                                            />

                                            <line
                                                x1="3"
                                                y1="10"
                                                x2="21"
                                                y2="10"
                                            />

                                        </svg>

                                        <span>
                                            {formatEventDate(event.date)}
                                        </span>

                                    </div>


                                    <h3 className="home-event-title font-serif">
                                        {event.title}
                                    </h3>


                                    {event.description && (

                                        <p className="home-event-desc">
                                            {event.description}
                                        </p>

                                    )}


                                    <div className="home-event-loc">

                                        <svg
                                            width="14"
                                            height="14"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />

                                            <circle
                                                cx="12"
                                                cy="10"
                                                r="3"
                                            />

                                        </svg>

                                        <span>
                                            {event.location}
                                        </span>

                                    </div>

                                </div>

                            </article>

                        );

                    })

                )}

            </div>

        </section>

    );

}

export default UpcomingEvents;

