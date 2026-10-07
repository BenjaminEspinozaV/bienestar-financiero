import React from "react";

function EventPagination({
    currentPage,
    totalPages,
    setCurrentPage
}) {
    if (totalPages <= 1) {
        return null;
    }

    return (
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
    );
}

export default EventPagination;