from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import requests
import os

# ---------- CONFIGURACIÓN AZURE ----------
AZURE_URL = os.getenv("AZURE_URL")
AZURE_KEY = os.getenv("AZURE_KEY")
DEPLOYMENT_NAME = os.getenv("AZURE_DEPLOYMENT")

if not AZURE_URL or not AZURE_KEY or not DEPLOYMENT_NAME:
    raise RuntimeError(
        "Faltan variables de entorno de Azure (AZURE_URL, AZURE_KEY, AZURE_DEPLOYMENT)")
# ----------------------------------------


app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SmartGrowInput(BaseModel):
    Temperatura: float
    Humedad: float
    Lluvia: float
    Radiacion: float
    Cultivo: str
    Fertilizacion: str
    Riego: str


def parse_azure_response(json_res):
    # Formato AutoML:
    # { "output_data": { "columns": ["Rendimiento"], "data": [["Alto"]] } }
    if "output_data" in json_res and "data" in json_res["output_data"]:
        data = json_res["output_data"]["data"]
        if isinstance(data, list) and data and isinstance(data[0], list) and data[0]:
            return data[0][0]

    # Otro posible: { "result": ["Alto"] }
    if "result" in json_res and isinstance(json_res["result"], list) and json_res["result"]:
        return json_res["result"][0]

    return json_res

# Endpoint


@app.post("/predict")
def predict(input_data: SmartGrowInput):
    payload = {
        "input_data": {
            "columns": [
                "Temperatura",
                "Humedad",
                "Lluvia",
                "Radiacion",
                "Cultivo",
                "Fertilizacion",
                "Riego",
            ],
            "index": [0],
            "data": [[
                input_data.Temperatura,
                input_data.Humedad,
                input_data.Lluvia,
                input_data.Radiacion,
                input_data.Cultivo,
                input_data.Fertilizacion,
                input_data.Riego,
            ]],
        }
    }

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {AZURE_KEY}",
        "azureml-model-deployment": DEPLOYMENT_NAME,
    }

    resp = requests.post(AZURE_URL, json=payload, headers=headers, timeout=30)
    resp.raise_for_status()
    json_res = resp.json()
    label = parse_azure_response(json_res)
    return {"label": label, "raw": json_res}
