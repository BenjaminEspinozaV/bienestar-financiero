function AdminTable({
    administrators
}) {

    return (

        <div className="admin-table-container">

            <table className="admin-table">

                <thead>

                    <tr>
                        <th>ID</th>
                        <th>ADMINISTRADOR</th>
                        <th>EMAIL</th>
                        <th>SEDE</th>
                        <th>CREACIÓN</th>
                        <th>ESTADO</th>
                        <th>ACCIONES</th>
                    </tr>

                </thead>


                <tbody>

                    {administrators.map(
                        (admin) => (

                            <tr key={admin.id}>

                                <td>
                                    AS-
                                    {String(admin.id)
                                        .padStart(3, "0")}
                                </td>


                                <td className="admin-name">
                                    {admin.names}{" "}
                                    {admin.surnames}
                                </td>


                                <td>
                                    {admin.email}
                                </td>


                                <td>
                                    {admin.managedBranch ||
                                        "Sin sede"}
                                </td>


                                <td>
                                    {new Date(
                                        admin.creationDate
                                    ).toLocaleDateString(
                                        "es-BO"
                                    )}
                                </td>


                                <td>

                                    <span
                                        className={
                                            `status-badge ${
                                                admin.status
                                                    ? "status-active"
                                                    : "status-inactive"
                                            }`
                                        }
                                    >

                                        {admin.status
                                            ? "Activo"
                                            : "Inactivo"}

                                    </span>

                                </td>


                                <td>

                                    <div className="table-actions">

                                        <button
                                            className="action-edit"
                                            type="button"
                                        >
                                            Editar
                                        </button>


                                        <button
                                            className="action-delete"
                                            type="button"
                                        >
                                            Eliminar
                                        </button>

                                    </div>

                                </td>

                            </tr>

                        )
                    )}

                </tbody>

            </table>

        </div>
    );
}


export default AdminTable;