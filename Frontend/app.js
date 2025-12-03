const BACKEND_URL = "http://localhost:8000/predict";

const form = document.getElementById("form-smartgrow");
const btnPredict = document.getElementById("btn-predict");
const statusText = document.getElementById("status-text");
const errorBox = document.getElementById("error");
const resultCard = document.getElementById("result-card");
const resultValue = document.getElementById("result-value");
const resultPill = document.getElementById("result-pill");

function setLoading(isLoading) {
  btnPredict.disabled = isLoading;
  statusText.textContent = isLoading
    ? "Llamando al backend..."
    : "Listo para predecir.";
}

function buildPayload() {
  return {
    Temperatura: parseFloat(document.getElementById("temp").value),
    Humedad: parseFloat(document.getElementById("hum").value),
    Lluvia: parseFloat(document.getElementById("lluvia").value),
    Radiacion: parseFloat(document.getElementById("rad").value),
    Cultivo: document.getElementById("cultivo").value,
    Fertilizacion: document.getElementById("fert").value,
    Riego: document.getElementById("riego").value,
  };
}

function showResult(rawLabel) {
  resultCard.style.display = "block";

  const str = String(rawLabel).trim().toLowerCase();

  let nivel = "medio";  // valor por defecto
  if (str.includes("alto") || str.includes("high")) {
    nivel = "alto";
  } else if (str.includes("bajo") || str.includes("low")) {
    nivel = "bajo";
  } else if (str.includes("medio") || str.includes("media") || str.includes("medium")) {
    nivel = "medio";
  }

  resultValue.textContent = nivel.toUpperCase();

  let cls = "medium";
  let text = "Rendimiento medio";

  if (nivel === "alto") {
    cls = "good";
    text = "Rendimiento alto";
  } else if (nivel === "bajo") {
    cls = "bad";
    text = "Rendimiento bajo";
  }

  resultPill.className = "pill " + cls;
  resultPill.textContent = text;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.textContent = "";
  resultCard.style.display = "none";
  setLoading(true);

  try {
    const payload = buildPayload();

    const resp = await fetch(BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error("Error " + resp.status + ": " + text);
    }

    const json = await resp.json();
    showResult(json.label);
    statusText.textContent = "Predicción recibida correctamente.";
  } catch (err) {
    console.error(err);
    errorBox.textContent = "Ocurrió un error al llamar al backend.";
    statusText.textContent = "Error al predecir.";
  } finally {
    setLoading(false);
  }
});
