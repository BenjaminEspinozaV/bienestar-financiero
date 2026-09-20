import React, { useState } from "react";

function EventForm({ onEventCreated }) {
  const [formData, setFormData] = useState({
    title: "",
    date: "",
    modalidad: "Presencial",
    location: "",
    url: "",
    image: null,
    description: ""
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onEventCreated(formData);
    setFormData({
      title: "",
      date: "",
      modalidad: "Presencial",
      location: "",
      url: "",
      image: null,
      description: ""
    });
  };

  return (
    <div className="admin-form-card">
      <div className="admin-header">
        <h3 className="font-serif">Nuevo evento</h3>
        <p>Publica foros, webinars y talleres del observatorio.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>
              TÍTULO <span className="required">*</span>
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
              FECHA <span className="required">*</span>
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
            <label>MODALIDAD</label>
            <select
              name="modalidad"
              value={formData.modalidad}
              onChange={handleChange}
            >
              <option value="Presencial">Presencial</option>
              <option value="Virtual">Virtual</option>
              <option value="Híbrido">Híbrido</option>
            </select>
          </div>

          <div className="form-group">
            <label>
              LUGAR <span className="required">*</span>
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
            <label>URL DEL EVENTO (OPCIONAL)</label>
            <input
              type="url"
              name="url"
              value={formData.url}
              onChange={handleChange}
              placeholder="https://..."
            />
          </div>

          <div className="form-group">
            <label>IMAGEN (OPCIONAL)</label>
            <div className="image-upload-dropzone">
              <span>Click para subir imagen</span>
            </div>
          </div>
        </div>

        <div className="form-group description-group">
          <label>DESCRIPCIÓN</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Descripción del evento"
            rows="4"
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary-cyan">
            Publicar evento
          </button>
        </div>
      </form>
    </div>
  );
}

export default EventForm;