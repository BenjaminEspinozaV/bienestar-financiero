import "./App.css";

import {
    BrowserRouter,
    Routes,
    Route
} from "react-router-dom";

import Home
    from "./pages/Home/Home";

import Methodology
    from "./pages/Methodology/Methodology";

import Events
    from "./pages/Events/Events";

import About
    from "./pages/About/AboutPulso";

import Login
    from "./pages/Login/Login";

import UserDashboard
    from "./pages/User/UserDashboard";

import PrivateSector
    from "./pages/PrivateSector/PrivateSector";

import PrivateSectorUpload
    from "./pages/PrivateSectorUpload/PrivateSectorUpload";

import DashboardICA
    from "./pages/DashboardICA/DashboardICA";

import ImportarICA
    from "./pages/User/ImportarICA";

import DatosAbiertos
    from "./pages/DatosAbiertos/DatosAbiertos";

import ForgotPasswordPage
    from "./pages/Login/ForgotPasswordPage";

import ResetPasswordPage
    from "./pages/Login/ResetPasswordPage";

import ProtectedRoute
    from "./components/ProtectedRoute";

function App() {

    return (

        <BrowserRouter>

            <Routes>

                <Route
                    path="/"
                    element={<Home />}
                />


                <Route
                    path="/login"
                    element={<Login />}
                />

<Route
    path="/events"
    element={<Events />}
 />
<Route
    path="/datos-abiertos"
    element={<DatosAbiertos />}
/>

<Route
    path="/methodology"
    element={<Methodology />}
/>


<Route
    path="/about"
    element={<About />}
/>

                <Route
                    path="/user-dashboard"
                    element={
                        <ProtectedRoute
                            allowedRoles={[
                                "ADMIN",
                                "SUPERVISOR",
                                "SURVEYOR"
                            ]}
                        >
                            <UserDashboard />
                        </ProtectedRoute>
                    }
                />


                <Route
                    path="/private-sector"
                    element={<PrivateSector />}
                />


                <Route
                    path="/private-sector-upload"
                    element={
                        <ProtectedRoute
                            allowedRoles={[
                                "ADMIN",
                                "SUPERVISOR"
                            ]}
                        >
                            <PrivateSectorUpload />
                        </ProtectedRoute>
                    }
                />


                <Route
                    path="/ica"
                    element={<DashboardICA />}
                />


                <Route
                    path="/user/importar-ica"
                    element={
                        <ProtectedRoute
                            allowedRoles={[
                                "ADMIN",
                                "SUPERVISOR"
                            ]}
                        >
                            <ImportarICA />
                        </ProtectedRoute>
                    }
                />


                <Route
                    path="/forgot-password"
                    element={
                        <ForgotPasswordPage />
                    }
                />


                <Route
                    path="/reset-password"
                    element={
                        <ResetPasswordPage />
                    }
                />

            </Routes>

        </BrowserRouter>
    );
}


export default App;