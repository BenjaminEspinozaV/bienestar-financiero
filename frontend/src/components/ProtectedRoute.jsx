import {
    useEffect,
    useState
} from "react";

import {
    Navigate
} from "react-router-dom";

import {
    getCurrentUser
} from "../services/userService";


function ProtectedRoute({
    children,
    allowedRoles = []
}) {

    const [loading, setLoading] =
        useState(true);

    const [user, setUser] =
        useState(null);


    useEffect(() => {

        let mounted = true;


        async function validateSession() {

            const token =
                localStorage.getItem(
                    "token"
                );


            if (!token) {

                localStorage.removeItem(
                    "user"
                );

                if (mounted) {

                    setUser(null);
                    setLoading(false);
                }

                return;
            }


            try {

                const currentUser =
                    await getCurrentUser();


                if (!mounted) {
                    return;
                }


                localStorage.setItem(
                    "user",
                    JSON.stringify(
                        currentUser
                    )
                );


                setUser(
                    currentUser
                );

            } catch (error) {

                console.error(
                    "Error validando sesión:",
                    error
                );

                if (mounted) {
                    setUser(null);
                }

            } finally {

                if (mounted) {
                    setLoading(false);
                }
            }
        }


        validateSession();


        return () => {
            mounted = false;
        };

    }, []);


    if (loading) {

        return (
            <main className="dashboard-page">
                <div className="dashboard-container">
                    <p className="dashboard-loading">
                        Verificando sesión...
                    </p>
                </div>
            </main>
        );
    }


    if (!user) {

        return (
            <Navigate
                to="/login"
                replace
            />
        );
    }


    const role =
        String(
            user.role || ""
        ).toUpperCase();


    if (
        allowedRoles.length > 0 &&
        !allowedRoles
            .map(
                value =>
                    String(value)
                        .toUpperCase()
            )
            .includes(role)
    ) {

        return (
            <Navigate
                to="/user-dashboard"
                replace
            />
        );
    }


    return children;
}


export default ProtectedRoute;