
import API_URL from "./api";

const DATOS_ABIERTOS_URL =
  `${API_URL.replace(/\/pulsoApi\/?$/, "")}/api/datos-abiertos`;

const ICA_URL = `${API_URL.replace(/\/$/, "")}/ica`;

async function descargarArchivo(response, nombreAlternativo) {
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.message || "No se pudo descargar el archivo.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = nombreAlternativo;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export async function getDatasets(semester = "") {
  const params = new URLSearchParams();

  if (semester) {
    params.set("semester", semester);
  }

  const query = params.toString();

  const response = await fetch(
    `${DATOS_ABIERTOS_URL}${query ? `?${query}` : ""}`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "No fue posible cargar los datos.");
  }

  return data;
}

export async function downloadDataset(
  tipo,
  fallbackFilename,
  semester = ""
) {
  const params = new URLSearchParams({ semester });

  const response = await fetch(
    `${DATOS_ABIERTOS_URL}/download/${tipo}?${params.toString()}`
  );

  const disposition = response.headers.get("Content-Disposition");

  const filename =
    disposition?.match(/filename="?([^";]+)"?/i)?.[1] ||
    fallbackFilename;

  await descargarArchivo(response, filename);
}

export async function getSurveySemesters() {
  const response = await fetch(`${DATOS_ABIERTOS_URL}/surveys/semesters`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "No fue posible cargar las encuestas SPE."
    );
  }

  return Array.isArray(data) ? data : [];
}

export async function downloadSurveyCsv(semester) {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Inicia sesión con una cuenta autorizada para descargar las encuestas SPE.");
  }

  const params = new URLSearchParams({ semester });
  const response = await fetch(
    `${DATOS_ABIERTOS_URL}/surveys/download?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const disposition = response.headers.get("Content-Disposition");
  const filename =
    disposition?.match(/filename="?([^";]+)"?/i)?.[1] ||
    `encuestas_spe_${semester.replace(/\s+/g, "_")}.csv`;

  await descargarArchivo(response, filename);
}

export async function getArchivosICA() {
  const token = localStorage.getItem("token");

  const response = await fetch(`${ICA_URL}/historial`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "No se pudo cargar el historial de Excel."
    );
  }

  return Array.isArray(data) ? data : data.archivos || [];
}


export async function downloadArchivoICA(archivo) {
  const token = localStorage.getItem("token");

  const response = await fetch(
    `${ICA_URL}/archivo/${archivo.id}/descargar`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const nombreCSV =
    archivo.name.replace(/\.[^.]+$/, "") + ".csv";

  await descargarArchivo(response, nombreCSV);
}

export async function downloadICA_CSV() {
  const response = await fetch(`${ICA_URL}/datos-abiertos/csv`);

  await descargarArchivo(response, "datos_ica.csv");
}