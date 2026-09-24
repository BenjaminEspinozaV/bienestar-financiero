import React, {
    useEffect,
    useState,
    useRef
} from "react";


function EventForm({
    onEventCreated,
    onEventUpdated,
    editingEvent,
    onCancelEdit
}) {

    const [formData, setFormData] = useState({

        title: "",
        date: "",
        modality: "Presencial",
        location: "",
        URL: "",
        description: "",
        file_id: null

    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [removeImage, setRemoveImage] = useState(false);

    const imageInputRef = useRef(null);

    useEffect(() => {

        if (editingEvent) {

            setFormData({
                title: editingEvent.title || "",
                date: editingEvent.date
                    ? editingEvent.date.substring(0, 10)
                    : "",
                modality: editingEvent.modality || "Presencial",
                location: editingEvent.location || "",
                URL: editingEvent.URL || "",
                description: editingEvent.description || "",
                file_id: editingEvent.file_id || null
            });

            setImageFile(null);
            setRemoveImage(false);

            if (editingEvent.fileURL) {

                setImagePreview(
                    `http://localhost:3000/${editingEvent.fileURL.replace(/\\/g, "/")}`
                );

            } else {

                setImagePreview(null);

            }
        } else {

            setFormData({
                title: "",
                date: "",
                modality: "Presencial",
                location: "",
                URL: "",
                description: "",
                file_id: null
            });

            setImageFile(null);
            setImagePreview(null);
        }

    }, [editingEvent]);


    const handleChange = (event) => {

        const {
            name,
            value
        } = event.target;


        setFormData({

            ...formData,

            [name]: value

        });

    };


    const handleSubmit = async (event) => {

        event.preventDefault();

        if (isSubmitting) return;

        try {

            setIsSubmitting(true);

            const eventData = {
                ...formData,
                imageFile,
                removeImage
            };

            if (editingEvent) {

                await onEventUpdated(
                    editingEvent.id,
                    eventData
                );

            } else {

                await onEventCreated(
                    eventData
                );

            }

            setFormData({
                title: "",
                date: "",
                modality: "Presencial",
                location: "",
                URL: "",
                description: "",
                file_id: null
            });

            setImageFile(null);
            setImagePreview(null);
            setRemoveImage(false);

            if (imageInputRef.current) {
                imageInputRef.current.value = "";
            }

        } finally {

            setIsSubmitting(false);

        }

    };


    const handleCancel = () => {

        setFormData({

            title: "",
            date: "",
            modality: "Presencial",
            location: "",
            URL: "",
            description: "",
            file_id: null

        });

        onCancelEdit();

    };


    return (

        <div className="admin-form-card">

            <div className="admin-header">

                <h3 className="font-serif">

                    {editingEvent
                        ? "Editar evento"
                        : "Nuevo evento"}

                </h3>

                <p>

                    {editingEvent
                        ? "Modifica los datos del evento."
                        : "Publicá foros, webinars y talleres del observatorio."}

                </p>

            </div>


            <form onSubmit={handleSubmit}>

                <div className="form-grid">


                    <div className="form-group">

                        <label>
                            TÍTULO{" "}
                            <span className="required">
                                *
                            </span>
                        </label>

                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="Título del evento"
                            required
                        />

                    </div>


                    <div className="form-group">

                        <label>
                            FECHA{" "}
                            <span className="required">
                                *
                            </span>
                        </label>

                        <input
                            type="date"
                            name="date"
                            value={formData.date}
                            onChange={handleChange}
                            required
                        />

                    </div>


                    <div className="form-group">

                        <label>
                            MODALIDAD
                        </label>

                        <select
                            name="modality"
                            value={formData.modality}
                            onChange={handleChange}
                        >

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

                    </div>


                    <div className="form-group">

                        <label>
                            LUGAR{" "}
                            <span className="required">
                                *
                            </span>
                        </label>

                        <input
                            type="text"
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            placeholder="Lugar o plataforma"
                            required
                        />

                    </div>


                    <div className="form-group">

                        <label>
                            URL DEL EVENTO (OPCIONAL)
                        </label>

                        <input
                            type="url"
                            name="URL"
                            value={formData.URL}
                            onChange={handleChange}
                            placeholder="https://..."
                        />

                    </div>

                    <div className="form-group">

                        <label>IMAGEN (OPCIONAL)</label>

                        <div className="image-upload-dropzone">

                            <input
                                ref={imageInputRef}
                                type="file"
                                name="image"
                                accept=".jpg,.jpeg,.png,.webp"
                                onChange={(event) => {

                                    const file =
                                        event.target.files[0];

                                    if (!file) {
                                        return;
                                    }

                                    setImageFile(file);
                                    setRemoveImage(false);

                                    const previewUrl =
                                        URL.createObjectURL(file);

                                    setImagePreview(previewUrl);
                                }}
                            />

                        </div>

                        {imagePreview && (

                            <div className="image-preview-container">

                                <img
                                    src={imagePreview}
                                    alt="Vista previa"
                                    className="image-preview"
                                />

                                <div className="image-preview-info">

                                    <span className="image-file-name">
                                        {imageFile
                                            ? imageFile.name
                                            : "Imagen actual"}
                                    </span>

                                    <button
                                        type="button"
                                        className="image-remove-button"
                                        onClick={() => {

                                            setImageFile(null);
                                            setImagePreview(null);
                                            setRemoveImage(true);

                                            if (imageInputRef.current) {
                                                imageInputRef.current.value = "";
                                            }

                                        }}
                                    >
                                        Quitar imagen
                                    </button>

                                </div>

                            </div>

                        )}

                    </div>

                </div>


                <div className="form-group description-group">

                    <label>
                        DESCRIPCIÓN
                    </label>

                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        placeholder="Descripción del evento"
                        rows="4"
                    />

                </div>


                <div className="form-actions">

                    <button
                      type="submit"
                      className="btn-primary-cyan"
                      disabled={isSubmitting}
                    >
                      {isSubmitting
                        ? "Guardando..."
                        : editingEvent
                        ? "Guardar cambios"
                        : "Publicar evento"}
                    </button>


                    {editingEvent && (

                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={handleCancel}
                        >
                            Cancelar
                        </button>

                    )}

                </div>

            </form>

        </div>

    );

}


export default EventForm;