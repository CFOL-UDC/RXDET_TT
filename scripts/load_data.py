"""
Carga de datos a la base de datos de Galicia.
"""

from datetime import datetime, timezone
import json
from pathlib import Path
import re
import shutil

import geopandas as gpd
import pandas as pd
from shapely.geometry import Polygon
from shapely.validation import make_valid


hr = lambda n: print(f"{'-'*n}\n")

# Config
CRS = "EPSG:4326"
DATA_PATH = Path(__file__).parents[1].resolve() / "data"
# Vacas
COWS_PATH = DATA_PATH / "cows_pos.csv"
COWS_GEOM_COL = "location"
# Fincas
FINCAS_PATH = DATA_PATH / "fincas.json"


def export_shp(gfd_locations: gpd.GeoDataFrame, name: str):
    """
    Exportar las coordenadas geográficas de las posiciones de las
    vacas

    Args:
        gfd_locations: gpd.GeoDataFrame
    """
    results_path = DATA_PATH / f"{name}_shp"
    shutil.rmtree(results_path, ignore_errors=True)
    gfd_locations.to_file(results_path, driver = 'ESRI Shapefile')
    print(f"Se guardó correctamente! --> {results_path}")


def process_fincas():
    """
    Cargar el contenido de los puntos que conforman los polígonos de
    las fincas dentro de Galicia. 
    """
    polygons = []

    with open(FINCAS_PATH, 'r') as f:
        fincas = json.load(f)

    # Obtener la lista de puntos de cada finca (polígono)
    fincas_polygons = fincas["features"][0]["geometry"]["coordinates"]

    for id, finca in enumerate(fincas_polygons):
        polygons.append( (id, make_valid(Polygon(finca[0]))) ) # [point_1, point_2, ...] : point_i es [long, lat]

    df_fincas = pd.DataFrame(polygons, columns=["id", "polygon"]) 
    gfd_fincas = gpd.GeoDataFrame(df_fincas, geometry="polygon", crs=CRS)
    gfd_fincas = gfd_fincas.to_crs(23029)
    export_shp(gfd_fincas, "fincas")


def cows_cleaning(df_cows: pd.DataFrame) -> pd.DataFrame:
    """
    Análisis del conjunto de datos de las posiciones de las vacas

    Returns:
        pd.DataFrame
            Conjunto de vacas limpio
    """
    
    # Comprobar que los valores de la columna geométrica sean del mismo tipo
    print(f"Tipos de datos en la columna geométrica:")
    hr(40)

    dtypes = df_cows[COWS_GEOM_COL].apply(lambda x: type(x))
    print(dtypes.value_counts())

    print("\nProblema 1: Presencia de flotantes")
    float_locations = df_cows[dtypes == float]
    print(float_locations)
    df_cows = df_cows.drop(float_locations.index, axis=0)
    print("SOLUCIÓN: Removiendo nulos...")

    # Comprobar que todos las coordenadas geográficas de las localizaciones 
    # tengan el mismo formato: lat::-long (long < 0 --> Galicia)
    print("\n\n¿Todas las observaciones tienen el formato: lat::-long?")
    hr(55)

    regex = re.compile(r"\d+\.\d+::-\d+\.\d+") # lat::long
    diff_format = df_cows[COWS_GEOM_COL].apply(lambda x: False if re.match(regex, x) else True)

    if diff_format.sum() > 0:
        anomalias = df_cows[diff_format]
        print(f"> Existen {anomalias.shape[0]} observaciones que no la satisfacen.\n")
        print(anomalias.loc[:, ["time", "deviceName", "location"]])
        
        # Invertir coordenadas:
        reversed_coords = (
            df_cows
                .loc[diff_format, COWS_GEOM_COL]
                .apply(lambda x: x.split("::"))
                .apply(lambda x: f"{x[1]}::{x[0]}")
        )
        df_cows.loc[diff_format, COWS_GEOM_COL] = reversed_coords
        print("SOLUCION: Revertir las coordenas en los demás casos: -long::lat --> lat::-long")

    return df_cows


def process_cows_data():
    """
    Procesamiento del conjunto de datos de las posiciones de
    las vacas.
    """
    print("PROCESAMIENTO DEL CONJUNTO DE DATOS DE LAS POSICIONES DE LAS VACAS:\n")
    # Load data
    df_cows = pd.read_csv(COWS_PATH)

    # Filtrado entre el 20 y 25 de abril del 2023
    fechas = df_cows["time"].apply(lambda x: datetime.strptime(x.split(" ")[0], "%Y-%m-%d"))
    fechas_mask = fechas.apply(lambda x: datetime(2023, 4, 20) <= x <= datetime(2023, 4, 25))
    df_cows = df_cows[fechas_mask]

    # Limpieza en la columna geométrica
    df_cows = cows_cleaning(df_cows)   

    # Transformación de las coordenadas geográficas a `Point(x, y)`
    print("\nConversión de coordenadas a Point(x, y)...")
    df_coords = pd.DataFrame(
        df_cows[COWS_GEOM_COL].apply(lambda x: x.split("::")).tolist(),
        columns = ["lat", "long"]
    )
    geometry = gpd.points_from_xy(x=df_coords.long, y=df_coords.lat, crs=CRS)
    df_cows[COWS_GEOM_COL] = geometry

    # Guardar resultado en su ``.shp`
    gfd_cows = gpd.GeoDataFrame(df_cows, geometry="location")
    gfd_cows = gfd_cows.to_crs(23029)
    export_shp(gfd_cows, "cows")


def main():
    # Cows positions
    process_cows_data()

    # Fincas - Multipolygons
    process_fincas()



if __name__ == "__main__":
    main()