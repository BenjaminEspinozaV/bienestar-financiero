import React from "react";

function EventFilters({
    searchTerm,
    setSearchTerm,
    modalityFilter,
    setModalityFilter,
    eventType,
    setEventType
}) {
    return (
        <div className="agenda-controls">

            <div className="search-box">

                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle
                        cx="11"
                        cy="11"
                        r="8"
                    />
                    <line
                        x1="21"
                        y1="21"
                        x2="16.65"
                        y2="16.65"
                    />
                </svg>

                <input
                    type="text"
                    placeholder="Buscar por título o lugar..."
                    value={searchTerm}
                    onChange={(e) =>
                        setSearchTerm(e.target.value)
                    }
                />

            </div>

            <select
                value={modalityFilter}
                onChange={(e) =>
                    setModalityFilter(e.target.value)
                }
                className="event-filter-select"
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
                value={eventType}
                onChange={(e) =>
                    setEventType(e.target.value)
                }
                className="event-filter-select"
            >
                <option value="upcoming">
                    Próximos eventos
                </option>

                <option value="past">
                    Eventos pasados
                </option>
            </select>

        </div>
    );
}

export default EventFilters;