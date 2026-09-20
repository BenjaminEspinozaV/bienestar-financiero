import React from "react";

function EventTable({ events, onDelete }) {
  
  return (
    <div className="admin-list-container">
      <div className="admin-header">
        <h3 className="font-serif">Eventos publicados</h3>
        <p>{events?.length || 0} en agenda</p>
      </div>

      <div className="event-list-wrapper">
        {events && events.map((event) => (
          <div className="event-list-item" key={event.id}>
            <div className="event-info">
              <h4>{event.title}</h4>
              <span className="event-meta">
                {event.date} &bull; {event.modalidad || "Presencial"} &bull; {event.location}
              </span>
            </div>

            <div className="event-actions">
              {event.url ? (
                <a href={event.url} target="_blank" rel="noreferrer" className="action-link has-link">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '4px'}}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                  Enlace
                </a>
              ) : (
                <span className="action-link no-link">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '4px'}}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                  Sin enlace
                </span>
              )}
              
              <button type="button" className="action-edit">
                Editar
              </button>
              
              <button 
                type="button" 
                className="action-delete"
                onClick={() => onDelete(event.id)}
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