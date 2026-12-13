var myLayer = new L.TileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}');

// VACAS
// Datos: Cargados una sola vez cuando se define el servidor
var capaDentroData = null;
var capaFueraData = null;
var capaRmFpData = null;
// Capas:
var capaDentro = null;
var capaFuera = null;
var capaRmFp = null;


// ESTILOS:
// 1) Puntos
// 1.2) Cows in
var estiloDentro = {
  radius: 6,
  fillColor: '#ffffff',
  color: '#000000',
  weight: 2,
  opacity: 1,
  fillOpacity: 0.95
};
// 1.1) Cows out
var estiloFuera = {
  radius: 6,
  fillColor: '#ffffff',
  color: '#d92b2b',
  weight: 2,
  opacity: 1,
  fillOpacity: 0.95
};

// 2) Imágenes
var iconoVacaNegra = L.icon({
  iconUrl: 'img_vacas/vaca_negra.png',
  iconSize: [32, 37],
  iconAnchor: [16, 37],
  popupAnchor: [0, -28]
});

var iconoVacaBlanca = L.icon({
  iconUrl: 'img_vacas/vaca_blanca.png',
  iconSize: [32, 37],
  iconAnchor: [16, 37],
  popupAnchor: [0, -28]
});

var iconoVacaMorena = L.icon({
  iconUrl: 'img_vacas/vaca_morena.png',
  iconSize: [32, 37],
  iconAnchor: [16, 37],
  popupAnchor: [0, -28]
});


// Definir los marcadores
function marcadorFuera(feature, latlng) {
  return L.circleMarker(latlng, estiloFuera);
}

function marcadorDentro(feature, latlng) {
  return L.circleMarker(latlng, estiloDentro);
}

function marcadorVaca(feature, latlng) {
  var nombre = feature.properties.devicename;
  var primeraLetra = nombre.charAt(0).toUpperCase();
  var iconoElegido;

  if (primeraLetra === 'A') {
    iconoElegido = iconoVacaNegra;
  } else if (primeraLetra === 'B') {
    iconoElegido = iconoVacaBlanca;
  } else {
    iconoElegido = iconoVacaMorena; // Se puede borrar. Era para hacer pruebas, pero no vi vacas morenas
  }

  return L.marker(latlng, {icon: iconoElegido});
}



// Entrypoints según el servidor geoespacial
const ENTRYPOINTS = {
  "geoserver": {
      "in": "http://localhost:8080/geoserver/RXDET/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=RXDET%3Avacas_dentro&outputFormat=application%2Fjson",
      "out": "http://localhost:8080/geoserver/RXDET/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=RXDET%3Avacas_fuera&outputFormat=application%2Fjson",
      "outMargen": "http://localhost:8080/geoserver/RXDET/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=RXDET%3Avacas_fuera_margen&outputFormat=application%2Fjson"
  },
  "fastapi": {
    "in": "http://localhost:8000/geoms/cows_in",
    "out": "http://localhost:8000/geoms/cows_out",
    "outMargen": "http://localhost:8000/geoms/cows_out/remove_fp",
  }
}


function popupVacas(feature, capa) {
  var nombre = feature.properties.devicename;
  capa.bindPopup(String(nombre));
}

function buildClusterLayer(capaData, estilo){
  const layer = L.geoJSON(capaData, {pointToLayer: estilo, onEachFeature: popupVacas})
  // Clustering: Visualización poco engorrosa y carga más rápida
  var clusterLayer = L.markerClusterGroup();
  clusterLayer.addLayer(layer);
  return clusterLayer; // SIn clustering: Devolver `layer` directamente

}

function create_layers(){
  // Usar el marcador definido en ese instante
  var markerType = document.getElementById("selector-marcador").value;
  
  if (markerType == "punto"){
    capaDentro = buildClusterLayer(capaDentroData, marcadorDentro);
    capaFuera = buildClusterLayer(capaFueraData, marcadorFuera);
    capaRmFp = buildClusterLayer(capaRmFpData, marcadorFuera);
  }
  else if (markerType == "imagen"){
    capaDentro = buildClusterLayer(capaDentroData, marcadorVaca);
    capaFuera = buildClusterLayer(capaFueraData, marcadorVaca);
    capaRmFp = buildClusterLayer(capaRmFpData, marcadorVaca);

  }
}


async function load_geom(type){
  // Identificar el servidor geoespacial
  const server = document.getElementById("selector-servidor").value;
  // URL correspondiente para hacer llamada a la API
  const url = ENTRYPOINTS[server][type]
  // Procesamiento de respuesta
  const response = await fetch(url)
  const my_geom = await response.json();

  return my_geom
}


function remove_cow_layers(map){
  // Borrar las capas de las vacas que estén activas
  const cow_layers = [capaDentro, capaFuera, capaRmFp];

  cow_layers.forEach(
    function(layer){
      if (map.hasLayer(layer)){
        map.removeLayer(layer);
      }
    }
  )
}

async function init_server(map){
  // Borrar las capas de datos tras el cambio de servidor o cuando se carga el mapa por primera vez
  remove_cow_layers(map);

  // Hacer las peticiones de datos con el nuevo servidor
  capaDentroData = await load_geom("in");
  capaFueraData = await load_geom("out");
  capaRmFpData = await load_geom("outMargen");

  // Capas de las vacas listas para que los botones pueden interactuar con ellas
  create_layers();
}


async function main(){
  // 1) Creción de mapa y carga de datos de las capas
  var map = new L.Map("map");

  // Mapa de Fontán
  map.setView(new L.LatLng(43.253, -7.342), 16);

  // const fontan = L.tileLayer('fontan_tiles/{z}/{x}/{y}.png', {
  //   minZoom: 13,
  //   maxNativeZoom: 17,   // a partir de aquí Leaflet amplía la tesela 17
  //   maxZoom: 19,
  //   attribution: 'Mapa de Fontán · IDE Galicia (Xunta de Galicia)'
  // });

  map.addLayer(myLayer); // Tile principal

  // Alternancia de capas:
  L.control.layers({ 'OpenStreetMap': myLayer, 'Mapa de Fontán': fontan }).addTo(map)


  // 2) Botones especiales
  document.getElementById("btn-dentro").addEventListener("click", function addCowsIn(){
                                                                    if (capaDentro && map.hasLayer(capaDentro)) {
                                                                      map.removeLayer(capaDentro);
                                                                    } else if (capaDentro) {
                                                                      map.addLayer(capaDentro);
                                                                    }
                                                                });

  document.getElementById("btn-fuera").addEventListener("click", function addCowsOut(){ 
                                                                    if (capaRmFp && map.hasLayer(capaRmFp)) {
                                                                      map.removeLayer(capaRmFp);
                                                                    }
                                                                      if (capaFuera && map.hasLayer(capaFuera)) {
                                                                      map.removeLayer(capaFuera);
                                                                    } else if (capaFuera) {
                                                                      map.addLayer(capaFuera);
                                                                    }
                                                                  });

  document.getElementById("btn-fuera-margen").addEventListener("click", function removeFp(){
                                                                          if (capaFuera && map.hasLayer(capaFuera)) {
                                                                            map.removeLayer(capaFuera);
                                                                          }
                                                                          if (capaRmFp && map.hasLayer(capaRmFp)) {
                                                                            map.removeLayer(capaRmFp);
                                                                          } else if (capaRmFp) {
                                                                            map.addLayer(capaRmFp);
                                                                          }
                                                                        })

  document.getElementById("btn-eliminar").addEventListener("click", function eliminar(){
                                                                      remove_cow_layers(map)})
  
  // 4) Establecer la acción cuando se cambie de server
  document.getElementById("selector-servidor").addEventListener("change", async function(){
                                                                              await init_server(map);})
  
  // 5) Establecer la acción cuando se cambie el tipo de marcador
  document.getElementById("selector-marcador").addEventListener("change", function reset(){
                                                                              remove_cow_layers(map);
                                                                              create_layers();
                                                                            })
  
  // 6) Carga de datos por primera vez
  await init_server(map);
}

main()