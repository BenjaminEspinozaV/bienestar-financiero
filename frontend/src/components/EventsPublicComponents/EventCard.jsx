import React from "react";
import API_URL from "../../services/api";

const formatEventDate = (date) => {
    if (!date) return "";
    return new Intl.DateTimeFormat("es-BO", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "America/La_Paz"
    }).format(new Date(date));
};

const getEventStatus = (date) => {
    const eventDate = new Date(date);
    const now = new Date();

    eventDate.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);

    return eventDate >= now ? "Próximo" : "Finalizado";
};

function EventCard({ event }) {
    const imageUrl = event.fileURL
        ? `${API_URL.replace("/pulsoApi", "")}/${event.fileURL.replace(/\\/g, "/")}`
        : null;

    return (
        <article className="event-card">
            
            {imageUrl ? (
                <div className="event-image-wrapper">
                    <img
                        src={imageUrl}
                        alt={event.title}
                        className="event-image"
                    />
                </div>
            ) : (
                <div className="event-image-wrapper fallback-bg">
                    <span className="fallback-text">
                        {event.title ? event.title.charAt(0) : ''}
                    </span>
                </div>
            )}

            <div className="event-content">
                <div className="event-meta-top">
                    <div className="event-datetime font-mono">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <rect x="3" y="4" width="18" height="18" rx="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <span>
                            {formatEventDate(event.date)}

                        </span>
                    </div>

                    <div className="event-tags">
                        <span
                            className={`status-badge ${
                                getEventStatus(event.date) === "Próximo"
                                    ? "status-upcoming"
                                    : "status-finished"
                            }`}
                        >
                            {getEventStatus(event.date)}
                        </span>

                        <span
                            className={`tag-badge ${
                                event.modality === "Presencial"
                                    ? "tag-cyan"
                                    : event.modality === "Virtual"
                                        ? "tag-purple"
                                        : "tag-blue"
                            }`}
                        >
                            {event.modality}
                        </span>
                    </div>
                </div>

                <h3 className="font-serif">
                    {event.title}
                </h3>

                {event.description && (
                    <p className="event-desc">
                        {event.description}
                    </p>
                )}

                <div className="event-bottom">
                    <div className="meta-item">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                            <circle cx="12" cy="10" r="2.5" />
                        </svg>
                        <span>{event.location}</span>
                    </div>

                    <div className="event-action">
                        {event.URL ? (
                            <a
                                href={event.URL}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-outline"
                            >
                                Ver evento
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path d="M14 3h7v7" />
                                    <path d="M10 14 21 3" />
                                    <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
                                </svg>
                            </a>
                        ) : (
                            <span className="btn-outline disabled">
                                Sin enlace
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}

export default EventCard;