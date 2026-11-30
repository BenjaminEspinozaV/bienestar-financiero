import React, { useEffect, useState } from "react";
import "./Events.css";

import Header from '../../components/Header';
import EventFilters from "../../components/EventsPublicComponents/EventsFilter";
import EventCard from "../../components/EventsPublicComponents/EventCard";
import EventPagination from "../../components/EventsPublicComponents/EventPagination";
import Footer from '../../components/Footer';

import { getEvents } from "../../services/eventService";

function Events() {
    const [events, setEvents] = useState([]);

    const [searchTerm, setSearchTerm] = useState("");
    const [modalityFilter, setModalityFilter] = useState("");
    const [eventType, setEventType] = useState("upcoming");

    const [currentPage, setCurrentPage] = useState(1);

    const eventsPerPage = 5;

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadEvents = async () => {
            try {
                setLoading(true);
                setError("");

                const data = await getEvents();

                setEvents(data);
            } catch (error) {
                console.error(error);
                setError("No se pudieron cargar los eventos.");
            } finally {
                setLoading(false);
            }
        };

        loadEvents();
    }, []);


    const filteredEvents = events
        .filter((event) => {
            const search = searchTerm.toLowerCase();

            return (
                event.title?.toLowerCase().includes(search) ||
                event.location?.toLowerCase().includes(search)
            );
        })
        .filter((event) => {
            if (!modalityFilter) {
                return true;
            }

            return event.modality === modalityFilter;
        })
        .filter((event) => {
            const eventDate = new Date(event.date);
            const now = new Date();

            eventDate.setHours(0, 0, 0, 0);
            now.setHours(0, 0, 0, 0);

            if (eventType === "upcoming") {
                return eventDate >= now;
            }

            return eventDate < now;
        })
        .sort((a, b) => {
            const dateA = new Date(a.date).getTime();
            const dateB = new Date(b.date).getTime();

            if (eventType === "upcoming") {
                return dateA - dateB;
            }

            return dateB - dateA;
        });


    const totalPages = Math.ceil(
        filteredEvents.length / eventsPerPage
    );

    const startIndex =
        (currentPage - 1) * eventsPerPage;

    const currentEvents = filteredEvents.slice(
        startIndex,
        startIndex + eventsPerPage
    );


    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, modalityFilter, eventType]);

    return (
        <>
            <Header />

            <div className="agenda-wrapper">

                <header className="agenda-header">
                    <span className="eyebrow-text">
                        EVENTOS
                    </span>

                    <h1 className="font-serif">
                        Agenda de eventos
                    </h1>

                    <p>
                        Foros, webinars, talleres y presentaciones
                        organizados por el observatorio. Actividades
                        académicas y de difusión abiertas a la comunidad.
                    </p>
                </header>

                <EventFilters
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    modalityFilter={modalityFilter}
                    setModalityFilter={setModalityFilter}
                    eventType={eventType}
                    setEventType={setEventType}
                />

                <div className="event-count font-mono">
                    {filteredEvents.length}{" "}
                    {filteredEvents.length === 1
                        ? "evento programado"
                        : "eventos programados"}
                </div>

                {loading && (
                    <div className="events-message">
                        Cargando eventos...
                    </div>
                )}

                {!loading && error && (
                    <div className="events-message error">
                        {error}
                    </div>
                )}

                {!loading &&
                    !error &&
                    filteredEvents.length === 0 && (
                        <div className="events-message">
                            No hay eventos para mostrar.
                        </div>
                    )}

                {!loading &&
                    !error &&
                    currentEvents.length > 0 && (
                        <>
                            <div className="events-list">
                                {currentEvents.map((event) => (
                                    <EventCard
                                        key={event.id}
                                        event={event}
                                    />
                                ))}
                            </div>

                            <EventPagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                setCurrentPage={setCurrentPage}
                            />
                        </>
                    )}

            </div>

            <Footer />
        </>
    );
}

export default Events;