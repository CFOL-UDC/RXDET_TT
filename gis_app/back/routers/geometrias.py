from fastapi import APIRouter, Response
from sqlalchemy import  create_engine, text
from sqlalchemy_utils import database_exists, create_database
import geopandas as gpd


#Configuring the route (http://localhost:8000/geoms)
router = APIRouter(prefix="/geoms", 
                    responses={404: {"message":"Error in my geoms"}})

# MODIFICACIÓN!: Pon tus credenciales de la base de datos --> username y password
# Necesitas pasar la URL que contiene la información de la conexión:
# Formato: dialect+driver://username:password@host:port/database
URL = "postgresql+psycopg2://postgres:postgres@127.0.0.1:5432/rutas_galicia"
engine = create_engine(URL)
conn = engine.connect()

if not database_exists(engine.url):
    create_database(engine.url)

# SE MANTIENE EL EJEMPLO SOLO DE REFERENCIA!
#Defining what happens when you request http://localhost:8000/geoms
# @router.get("/")
# async def geoms():
#     # GIVE ME THE LUGO GEOMETRY IN 4326
#     sql = "SELECT st_transform(the_geom, 4326) as the_geom FROM provincias WHERE provi = 'Lugo';"
#     geodf = gpd.read_postgis(sql=text(sql), con=conn, geom_col="the_geom") 
#     json_str = geodf.to_json() 
#     return Response(content=json_str, media_type='application/json')


# MODIFICACIÓN!
# Definir los servicios para obtener las vacas dentro y fuera de los terrenos.
QUERY_BASE = """
WITH in_or_out AS (
	SELECT *, st_within(the_geom, (SELECT st_union(the_geom) FROM fincas)) AS dentro FROM cows_pos
)
SELECT ogc_fid as id, st_transform(the_geom, 4326) as the_geom
FROM in_or_out
WHERE dentro = %s
"""

@router.get("/cows/{pos}")
async def get_cows(pos: str):
    """
    Entrypoint para obtener las vacas que están dentro o fuera de los territorios

    Args:
        pos: str
            Posición: dentro (in) o fuera (out)
    """
    if pos == "in":
        sql = QUERY_BASE % "true"
    elif pos == "out":
        sql = QUERY_BASE % "false"
    gfd_cows_in = gpd.read_postgis(sql=text(sql), con=conn, geom_col="the_geom")
    json_str = gfd_cows_in.to_json() # to GeoJSON
    return Response(content=json_str, media_type='application/json')
