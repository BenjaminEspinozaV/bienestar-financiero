import { useEffect, useState } from "react";

import {
    changePassword,
    getCurrentUser,
    updateMe
} from "../../services/userService";

import "./userManagement.css";

const EMPTY_PASSWORDS = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
};

function ProfilePanel() {
    const [user, setUser] = useState(null);

    const [profileForm, setProfileForm] = useState({
        names: "",
        surnames: "",
        email: ""
    });

    const [loading, setLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    const [editingProfile, setEditingProfile] = useState(false);
    const [showPasswordForm, setShowPasswordForm] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);

    useEffect(() => {
        let mounted = true;

        async function loadProfile() {
            try {
                const data = await getCurrentUser();

                if (!mounted) return;

                setUser(data);

                setProfileForm({
                    names: data.names || "",
                    surnames: data.surnames || "",
                    email: data.email || ""
                });

                localStorage.setItem("user", JSON.stringify(data));
            } catch (requestError) {
                if (mounted) {
                    setError(
                        requestError.message ||
                        "No se pudo cargar el perfil."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        }

        loadProfile();

        return () => {
            mounted = false;
        };
    }, []);

    function handleProfileChange(event) {
        setProfileForm(previous => ({
            ...previous,
            [event.target.name]: event.target.value
        }));
    }

    function handlePasswordChange(event) {
        setPasswords(previous => ({
            ...previous,
            [event.target.name]: event.target.value
        }));
    }

    async function handleProfileSubmit(event) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (
            !profileForm.names.trim() ||
            !profileForm.surnames.trim() ||
            !profileForm.email.trim()
        ) {
            setError(
                "Completa nombres, apellidos y correo electrónico."
            );
            return;
        }

        try {
            setSavingProfile(true);

            const result = await updateMe({
                names: profileForm.names.trim(),
                surnames: profileForm.surnames.trim(),
                email: profileForm.email.trim()
            });

            const updated = result.user || {
                ...user,
                names: profileForm.names.trim(),
                surnames: profileForm.surnames.trim(),
                email: profileForm.email.trim()
            };

            setUser(updated);

            setProfileForm({
                names: updated.names,
                surnames: updated.surnames,
                email: updated.email
            });

            localStorage.setItem("user", JSON.stringify(updated));

            setEditingProfile(false);

            setSuccess(
                result.message ||
                "Perfil actualizado correctamente."
            );
        } catch (requestError) {
            setError(
                requestError.message ||
                "No se pudo actualizar el perfil."
            );
        } finally {
            setSavingProfile(false);
        }
    }

    async function handlePasswordSubmit(event) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (
            !passwords.currentPassword ||
            !passwords.newPassword ||
            !passwords.confirmPassword
        ) {
            setError("Completa todos los campos de contraseña.");
            return;
        }

        if (passwords.newPassword.length < 8) {
            setError(
                "La nueva contraseña debe tener al menos 8 caracteres."
            );
            return;
        }

        if (passwords.newPassword !== passwords.confirmPassword) {
            setError("Las nuevas contraseñas no coinciden.");
            return;
        }

        try {
            setSavingPassword(true);

            const result = await changePassword(
                passwords.currentPassword,
                passwords.newPassword
            );

            setPasswords({ ...EMPTY_PASSWORDS });
            setShowPasswordForm(false);

            setSuccess(
                result.message ||
                "Contraseña actualizada correctamente."
            );
        } catch (requestError) {
            setError(
                requestError.message ||
                "No se pudo cambiar la contraseña."
            );
        } finally {
            setSavingPassword(false);
        }
    }

    function cancelProfileEdit() {
        setProfileForm({
            names: user?.names || "",
            surnames: user?.surnames || "",
            email: user?.email || ""
        });

        setEditingProfile(false);
        setError("");
    }

    if (loading) {
        return (
            <section className="profile-section">
                <p className="dashboard-loading">Cargando perfil...</p>
            </section>
        );
    }

    return (
        <section className="profile-section">
            <span className="dashboard-eyebrow">MI CUENTA</span>

            <h2>Mi perfil</h2>

            <p className="profile-description">
                Consulta y actualiza tus datos personales y la seguridad de tu cuenta.
            </p>

            {error && (
                <div className="dashboard-error" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="create-success" role="status">
                    {success}
                </div>
            )}

            {user && (
                <form
                    className="profile-grid profile-edit-grid"
                    onSubmit={handleProfileSubmit}
                >
                    <div className="profile-card">
                        <label className="profile-label" htmlFor="profile-names">
                            NOMBRES
                        </label>

                        {editingProfile ? (
                            <input
                                id="profile-names"
                                name="names"
                                value={profileForm.names}
                                onChange={handleProfileChange}
                                disabled={savingProfile}
                                required
                            />
                        ) : (
                            <strong>{user.names}</strong>
                        )}
                    </div>

                    <div className="profile-card">
                        <label className="profile-label" htmlFor="profile-surnames">
                            APELLIDOS
                        </label>

                        {editingProfile ? (
                            <input
                                id="profile-surnames"
                                name="surnames"
                                value={profileForm.surnames}
                                onChange={handleProfileChange}
                                disabled={savingProfile}
                                required
                            />
                        ) : (
                            <strong>{user.surnames}</strong>
                        )}
                    </div>

                    <div className="profile-card">
                        <label className="profile-label" htmlFor="profile-email">
                            CORREO
                        </label>

                        {editingProfile ? (
                            <input
                                id="profile-email"
                                name="email"
                                type="email"
                                value={profileForm.email}
                                onChange={handleProfileChange}
                                disabled={savingProfile}
                                required
                            />
                        ) : (
                            <strong>{user.email}</strong>
                        )}
                    </div>

                    <div className="profile-card">
                        <span className="profile-label">ROL</span>
                        <strong>{user.role}</strong>
                    </div>

                    <div className="profile-card">
                        <span className="profile-label">ESTADO</span>
                        <strong>
                            {String(user.status) === "1"
                                ? "Activo"
                                : "Inactivo"}
                        </strong>
                    </div>

                    {user.branchName && (
                        <div className="profile-card">
                            <span className="profile-label">SEDE</span>
                            <strong>{user.branchName}</strong>
                        </div>
                    )}

                    <div className="profile-actions profile-full-width">
                        {editingProfile ? (
                            <>
                                <button
                                    type="button"
                                    className="create-cancel"
                                    onClick={cancelProfileEdit}
                                    disabled={savingProfile}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className="create-submit"
                                    disabled={savingProfile}
                                >
                                    {savingProfile
                                        ? "Guardando..."
                                        : "Guardar perfil"}
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                className="user-action-edit"
                                onClick={() => {
                                    setError("");
                                    setSuccess("");
                                    setEditingProfile(true);
                                }}
                            >
                                Editar perfil
                            </button>
                        )}
                    </div>
                </form>
            )}

            <div className="profile-password profile-password-collapsible">
                <div className="profile-password-heading">
                    <div>
                        <span className="dashboard-eyebrow">SEGURIDAD</span>

                        <h3>Cambiar contraseña</h3>

                        <p>
                            Para cambiarla, confirma primero la contraseña actual.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="user-action-edit"
                        onClick={() => {
                            setShowPasswordForm(value => !value);
                            setError("");
                            setSuccess("");
                        }}
                        aria-expanded={showPasswordForm}
                    >
                        {showPasswordForm ? "Ocultar" : "Cambiar contraseña"}
                    </button>
                </div>

                {showPasswordForm && (
                    <form
                        onSubmit={handlePasswordSubmit}
                        className="profile-password-form"
                    >
                        <div className="create-field">
                            <label htmlFor="current-password">
                                Contraseña actual
                            </label>

                            <input
                                id="current-password"
                                type="password"
                                name="currentPassword"
                                value={passwords.currentPassword}
                                onChange={handlePasswordChange}
                                autoComplete="current-password"
                                disabled={savingPassword}
                                required
                            />
                        </div>

                        <div className="create-field">
                            <label htmlFor="new-password">
                                Nueva contraseña
                            </label>

                            <input
                                id="new-password"
                                type="password"
                                name="newPassword"
                                value={passwords.newPassword}
                                onChange={handlePasswordChange}
                                autoComplete="new-password"
                                disabled={savingPassword}
                                minLength={8}
                                required
                            />
                        </div>

                        <div className="create-field">
                            <label htmlFor="confirm-password">
                                Confirmar nueva contraseña
                            </label>

                            <input
                                id="confirm-password"
                                type="password"
                                name="confirmPassword"
                                value={passwords.confirmPassword}
                                onChange={handlePasswordChange}
                                autoComplete="new-password"
                                disabled={savingPassword}
                                minLength={8}
                                required
                            />
                        </div>

                        <div className="profile-actions">
                            <button
                                type="button"
                                className="create-cancel"
                                onClick={() => {
                                    setShowPasswordForm(false);
                                    setPasswords({ ...EMPTY_PASSWORDS });
                                }}
                                disabled={savingPassword}
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                className="create-submit"
                                disabled={savingPassword}
                            >
                                {savingPassword
                                    ? "Actualizando..."
                                    : "Guardar contraseña"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </section>
    );
}

export default ProfilePanel;