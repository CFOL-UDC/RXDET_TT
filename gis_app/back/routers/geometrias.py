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
URL = f"postgresql+psycopg2://postgres:postgres@127.0.0.1:5432/rutas_galicia"
engine = create_engine(URL)
conn = engine.connect()

if not database_exists(engine.url):
    create_database(engine.url)


# MODIFICACIÓN!
# Definir los servicios para obtener las vacas dentro y fuera de los terrenos.
QUERY_BASE = """
WITH in_or_out AS (
	SELECT ogc_fid as id, devicename, the_geom, st_within(the_geom, (SELECT st_union(the_geom) FROM fincas)) AS dentro 
    FROM cows_pos
)
SELECT id, devicename, st_transform(the_geom, 4326) as the_geom
FROM in_or_out
WHERE dentro = %s
"""

@router.get("/cows_in")
async def cows_in():
    """
    Entrypoint para obtener las vacas que están dentro de los territorios)
    """
    sql = QUERY_BASE % "true"
    gdf_cows_in = gpd.read_postgis(sql=text(sql), con=conn, geom_col="the_geom")
    json_str = gdf_cows_in.to_json() # to GeoJSON
    return Response(content=json_str, media_type='application/json')

@router.get("/cows_out")
async def cows_out():
    """
    Entrypoint para obtener las vacas que están dentro de los territorios
    """
    sql = QUERY_BASE % "false"
    gdf_cows_in = gpd.read_postgis(sql=text(sql), con=conn, geom_col="the_geom")
    json_str = gdf_cows_in.to_json() # to GeoJSON
    return Response(content=json_str, media_type='application/json')

# OPCIONAL
@router.get("/fincas")
async def get_fincas():
    """
    Entrypoint para obtener las fincas después de haber aplicado el filtrado.
    """
    sql = "SELECT st_transform(the_geom, 4326) AS the_geom FROM fincas"
    gdf_fincas = gpd.read_postgis(sql=text(sql), con=conn, geom_col="the_geom")
    json_str = gdf_fincas.to_json()
    return Response(content=json_str, media_type='application/json')


QUERY_FILTRO = """
WITH in_or_out AS (
	SELECT ogc_fid as id, devicename, the_geom, st_within(the_geom, (SELECT st_union(the_geom) FROM fincas)) AS dentro 
	FROM cows_pos
),
cows_out AS (
	SELECT id, devicename, the_geom
	FROM in_or_out
	WHERE dentro = false
),
cows_out_dist AS (
	SELECT id, devicename, the_geom,
	/*
	Calcular la distancia de la posición de la vaca con respecto a la unión de las fincas es equivalente a
	a calcular las distancias una a una con las fincas y quedarse con el mínimo. Luego, para calcular la
	distancia y obtener un resultado en metros se deben mantener en 23029.
	*/
	st_transform(the_geom, 4326), st_distance( the_geom, (SELECT st_union(the_geom) FROM fincas)  ) as dist
	FROM cows_out
)
SELECT id, devicename, st_transform(the_geom, 4326) as the_geom
FROM cows_out_dist
WHERE dist > 15 -- Conservar aquellos que están a más de 15m de una finca.
;
"""


@router.get("/cows/remove_fp")
async def remove_fp():
    """
    Elimina los falsos positivos de los resultados que se obtienen con las
    vacas fueras de las parcelas.

    Para ello, no se tienen en cuenta las posiciones de los animales que estén a menos 
    de 15 metros de una finca.
    """
    gdf_remove_fp = gpd.read_postgis(sql=text(QUERY_FILTRO), con=conn, geom_col="the_geom")
    json_str = gdf_remove_fp.to_json()
    return Response(content=json_str, media_type='application/json')
