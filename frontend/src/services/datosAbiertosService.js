import API_URL from "./api";

const DATOS_ABIERTOS_URL = `${API_URL.replace(/\/pulsoApi\/?$/, "")}/api/datos-abiertos`;

export async function getDatasets(semester = "") {
  const params = new URLSearchParams();
  if (semester) params.set("semester", semester);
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

export async function downloadDataset(tipo, fallbackFilename, semester = "") {
  const params = new URLSearchParams({ semester });
  const response = await fetch(
    `${DATOS_ABIERTOS_URL}/download/${tipo}?${params.toString()}`
  );

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.message || "No fue posible descargar el archivo CSV.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const disposition = response.headers.get("Content-Disposition");
  const filename = disposition?.match(/filename="?([^";]+)"?/i)?.[1]
    || fallbackFilename;

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}