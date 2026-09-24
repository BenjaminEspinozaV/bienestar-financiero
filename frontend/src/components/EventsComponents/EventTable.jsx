import React from "react";
import API_URL from "../../services/api";

function EventTable({
    events,
    onDelete,
    onEdit
}) {

    return (
        <div className="admin-list-container">

            <div className="admin-header">
                <h3 className="font-serif">
                    Eventos publicados
                </h3>

                <p>
                    {events?.length || 0} en agenda
                </p>
            </div>


            <div className="event-list-wrapper">

                {events && events.map((event) => (

                    <div
                        className="event-list-item"
                        key={event.id}
                    >
                        {event.fileURL && (
                            <img
                                src={`${API_URL.replace("/pulsoApi", "")}/${event.fileURL.replace(/\\/g, "/")}`}
                                alt={event.title}
                                className="event-image"
                            />
                        )}

                        <div className="event-info">

                            <h4>
                                {event.title}
                            </h4>

                            <span className="event-meta">
                                {event.date}
                                {" • "}
                                {event.modality || "Presencial"}
                                {" • "}
                                {event.location}
                            </span>

                        </div>


                        <div className="event-actions">

                            {event.URL ? (

                                <a
                                    href={event.URL}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="action-link has-link"
                                >
                                    Enlace
                                </a>

                            ) : (

                                <span className="action-link no-link">
                                    Sin enlace
                                </span>

                            )}


                            <button
                                type="button"
                                className="action-edit"
                                onClick={() =>
                                    onEdit(event)
                                }
                            >
                                Editar
                            </button>


                            <button
                                type="button"
                                className="action-delete"
                                onClick={() =>
                                    onDelete(event.id)
                                }
                            >
                                Eliminar
                            </button>

                        </div>

                    </div>

                ))}

            </div>

        </div>
    );
}

export default EventTable;