"""
Limpieza de datos de los conjuntos de datos del TT
"""

import json
from pathlib import Path
import shutil

import geopandas as gpd
import pandas as pd
from shapely.geometry import Polygon


# Config
CRS_ORIGINAL = "EPSG:4326"
CRS_DEST = 23029

DATA_PATH = Path(__file__).parents[1] / "data"
COWS_PATH = DATA_PATH / "cows_pos.csv"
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
        polygons.append( (id, Polygon(finca[0])) ) # [point_1, point_2, ...] : point_i es [long, lat]

    df_fincas = pd.DataFrame(polygons, columns=["id", "polygon"]) 
    gfd_fincas = gpd.GeoDataFrame(df_fincas, geometry="polygon", crs=CRS_ORIGINAL)
    gfd_fincas = gfd_fincas.to_crs(CRS_DEST)
    export_shp(gfd_fincas, "fincas")


def process_cows():
    df_cows = pd.read_csv(COWS_PATH)

    # Filtrar por fecha 
    df_cows["time"] = pd.to_datetime(df_cows["time"])
    mask_date = (df_cows["time"] >= "2023-04-20 00:00:00+00:00") & (df_cows["time"] < "2023-04-26 00:00:00+00:00")
    df_limpio = df_cows[mask_date].copy()

    # Eliminar filas con location NaN
    loc_nan = df_limpio[df_limpio["location"].isna()].index
    df_limpio = df_limpio.drop(loc_nan)

    # Eliminar coordenadas invertidas (lat negativa y lon positiva)
    coords = df_limpio["location"].str.split("::", expand=True).astype(float)
    mask_invertidas = (coords[0] < 0) | (coords[1] > 0)
    df_limpio = df_limpio[~mask_invertidas]

    # Eliminar coordenadas a 0 o muy cercanas a 0
    mask_ceros = (coords[0].abs() < 1) | (coords[1].abs() < 1)
    df_limpio = df_limpio[~mask_ceros]

    # Creación de geoapandas definiendo la columna geométrica
    df_coords = pd.DataFrame(
        df_limpio["location"].apply(lambda x: x.split("::")).tolist(),
        columns = ["lat", "long"]
    )
    # Objetos `Point()` de Geopandas:
    geometry = gpd.points_from_xy(x=df_coords.long, y=df_coords.lat, crs=CRS_ORIGINAL)
    df_limpio["location"] = geometry

    gfd_cows = gpd.GeoDataFrame(df_limpio, geometry="location")
    gfd_cows = gfd_cows.to_crs(CRS_DEST) # Sistema de coordenadas utilizadas en la base de datos
    export_shp(gfd_cows, "cows")


def main():
    process_cows()
    process_fincas()

if __name__ == "__main__":
    main()