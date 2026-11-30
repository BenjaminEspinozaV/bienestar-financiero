import React, { useEffect, useState } from "react";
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

function EventTable({
    events,
    onDelete,
    onEdit
}) {
    const [searchTerm, setSearchTerm] = useState("");
    const [modalityFilter, setModalityFilter] = useState("");
    const [dateOrder, setDateOrder] = useState("upcoming");

    const [currentPage, setCurrentPage] = useState(1);

    const eventsPerPage = 7;

    const isEventPast = (date) => {
        const eventDate = new Date(date);
        const today = new Date();

        eventDate.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);

        return eventDate < today;
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, modalityFilter, dateOrder]);

    const filteredEvents = (events || [])
        .filter((event) => {
            const search = searchTerm.toLowerCase().trim();

            const matchesSearch =
                !search ||
                event.title?.toLowerCase().includes(search) ||
                event.location?.toLowerCase().includes(search);

            const matchesModality =
                !modalityFilter ||
                event.modality === modalityFilter;

            return matchesSearch && matchesModality;
        })
        .sort((a, b) => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const dateAObj = new Date(a.date);
            const dateBObj = new Date(b.date);

            dateAObj.setHours(0, 0, 0, 0);
            dateBObj.setHours(0, 0, 0, 0);

            const dateA = dateAObj.getTime();
            const dateB = dateBObj.getTime();

            const aIsPast = dateA < today.getTime();
            const bIsPast = dateB < today.getTime();

            if (aIsPast !== bIsPast) {
                return aIsPast ? 1 : -1;
            }

            if (!aIsPast && !bIsPast) {
                return dateOrder === "upcoming"
                    ? dateA - dateB
                    : dateB - dateA;
            }

            return dateB - dateA;
        });

    const totalPages = Math.ceil(
        filteredEvents.length / eventsPerPage
    );

    const startIndex =
        (currentPage - 1) * eventsPerPage;

    const paginatedEvents =
        filteredEvents.slice(
            startIndex,
            startIndex + eventsPerPage
    );

    return (
        <div className="admin-list-container">

            <div className="admin-header">
                <h3 className="font-serif">
                    Eventos publicados
                </h3>

                <p>
                    {filteredEvents.length} en agenda
                </p>
            </div>

            <div className="event-filters">

                <input
                    type="text"
                    placeholder="Buscar por título, lugar o ciudad..."
                    value={searchTerm}
                    onChange={(e) =>
                        setSearchTerm(e.target.value)
                    }
                    className="event-search-input"
                />

                <select
                    value={modalityFilter}
                    onChange={(e) =>
                        setModalityFilter(e.target.value)
                    }
                    className="event-modality-filter"
                >
                    <option value="">
                        Todas las modalidades
                    </option>

                    <option value="Presencial">
                        Presencial
                    </option>

                    <option value="Virtual">
                        Virtual
                    </option>

                    <option value="Híbrido">
                        Híbrido
                    </option>
                </select>

                <select
                    value={dateOrder}
                    onChange={(e) =>
                        setDateOrder(e.target.value)
                    }
                    className="event-date-filter"
                >
                    <option value="upcoming">
                        Más próximos
                    </option>

                    <option value="farthest">
                        Más lejanos
                    </option>
                </select>

            </div>


            <div className="event-list-wrapper">

                {paginatedEvents.map((event) => (

                    <div
                        className="event-list-item"
                        key={event.id}
                    >
                        {event.fileURL ? (
                            <img 
                                src={`${API_URL.replace("/pulsoApi", "")}/${event.fileURL.replace(/\\/g, "/")}`} 
                                alt={event.title} 
                                className="event-image" 
                            />
                        ) : (
                            <div className="event-image event-image-placeholder">
                                <span>PULSO</span>
                            </div>
                        )}

                        <div className="event-info">

                            <h4>
                                {event.title}
                            </h4>

                            <span className="event-meta">
                                {formatEventDate(event.date)}
                                {" • "}
                                {event.modality || "Presencial"}
                                {" • "}
                                {event.location}

                                <span
                                    className={
                                        isEventPast(event.date)
                                            ? "event-status past"
                                            : "event-status upcoming"
                                    }
                                >
                                    {isEventPast(event.date)
                                        ? "Finalizado"
                                        : "Próximo"}
                                </span>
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

            {totalPages > 1 && (
                <div className="event-pagination">

                    <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() =>
                            setCurrentPage(currentPage - 1)
                        }
                    >
                        Anterior
                    </button>

                    <span>
                        Página {currentPage} de {totalPages}
                    </span>

                    <button
                        type="button"
                        disabled={currentPage === totalPages}
                        onClick={() =>
                            setCurrentPage(currentPage + 1)
                        }
                    >
                        Siguiente
                    </button>

                </div>
            )}

        </div>
    );
}

export default EventTable;