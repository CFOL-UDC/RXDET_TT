// LAYERS:
var myLayer = new L.TileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}');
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
  var nombre = feature.properties.devicename || feature.properties.deviceName;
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
  var nombre = feature.properties.devicename || feature.properties.deviceName;;
  capa.bindPopup(String(nombre));
}

async function load_geom(type, estilo){
    // Identificar el servidor geoespacial
    const server = document.getElementById("selector-servidor").value;
    // URL correspondiente para hacer llamada a la API
    const url = ENTRYPOINTS[server][type]
    // Procesamiento de respuesta
    const response = await fetch(url)
    const my_geom = await response.json();
    const layer = L.geoJSON(my_geom, {pointToLayer: estilo, onEachFeature: popupVacas})
    // Clustering: Visualización poco engorrosa y carga más rápida
    var clusterLayer = L.markerClusterGroup();
    clusterLayer.addLayer(layer);
    return clusterLayer; // SIn clustering: Devolver `layer` directamente
}


async function load_layers(map){
  // Guardar qué capas estaban visibles antes de limpiar
  var estabaDentro = Boolean(capaDentro && map.hasLayer(capaDentro));
  var estabaFuera = Boolean(capaFuera && map.hasLayer(capaFuera));
  var estabaRmFp = Boolean(capaRmFp && map.hasLayer(capaRmFp));

  // Borrar las capas de datos tras el cambio de servidor o cuando se carga el mapa por primera vez
  map.eachLayer(
    function remove_layer(layer){
      map.removeLayer(layer);
    }
  )
  map.addLayer(myLayer);
  
  // Cargar los datos de las capas
  // 1) Comprobar que tipo de marcador utilizar
  var markerType = document.getElementById("selector-marcador").value;

  // 2) Carga de datos
  if (markerType == "punto"){
    capaDentro = await load_geom("in", marcadorDentro);
    capaFuera = await load_geom("out", marcadorFuera);
    capaRmFp = await load_geom("outMargen", marcadorFuera);
  }
  else if (markerType == "imagen"){
    capaDentro = await load_geom("in", marcadorVaca);
    capaFuera = await load_geom("out", marcadorVaca);
    capaRmFp = await load_geom("outMargen", marcadorVaca);
  }

  // Volver a mostrar las capas que ya estaban activas
  if (estabaDentro && capaDentro) map.addLayer(capaDentro);
  if (estabaFuera && capaFuera) map.addLayer(capaFuera);
  if (estabaRmFp && capaRmFp) map.addLayer(capaRmFp);
  
}


async function main(){
  // 1) Creción de mapa y carga de datos de las capas
  var map = new L.Map("map");

  // Mapa de Fontán
  map.setView(new L.LatLng(43.253, -7.342), 16);

  const fontan = L.esri.dynamicMapLayer({
    url: 'https://ideg.xunta.gal/servizos/rest/services/MapasBase/Fontan/MapServer',
    format: 'jpg',          // o 'png32' si necesitas transparencia
    attribution: 'Mapa de Fontán · IDE Galicia (Xunta de Galicia)'
  });

  L.control.layers({ 'OpenStreetMap': myLayer, 'Mapa de Fontán': fontan }).addTo(map)
  // map.addLayer(myLayer);


  // 2) Botones especiales: a
    document.getElementById("btn-dentro").addEventListener("click", function addCowsIn() {
    if (capaDentro && map.hasLayer(capaDentro)) {
      map.removeLayer(capaDentro);
    } else if (capaDentro) {
      map.addLayer(capaDentro);
    }
  });

  document.getElementById("btn-fuera").addEventListener("click", function addCowsOut() {
    if (capaRmFp && map.hasLayer(capaRmFp)) {
      map.removeLayer(capaRmFp);
    }
    if (capaFuera && map.hasLayer(capaFuera)) {
      map.removeLayer(capaFuera);
    } else if (capaFuera) {
      map.addLayer(capaFuera);
    }
  });

  document.getElementById("btn-fuera-margen").addEventListener("click", function removeFp() {
    if (capaFuera && map.hasLayer(capaFuera)) {
      map.removeLayer(capaFuera);
    }
    if (capaRmFp && map.hasLayer(capaRmFp)) {
      map.removeLayer(capaRmFp);
    } else if (capaRmFp) {
      map.addLayer(capaRmFp);
    }
  });

  document.getElementById("btn-eliminar").addEventListener("click", function eliminar() {
    if (capaDentro && map.hasLayer(capaDentro)) map.removeLayer(capaDentro);
    if (capaFuera && map.hasLayer(capaFuera)) map.removeLayer(capaFuera);
    if (capaRmFp && map.hasLayer(capaRmFp)) map.removeLayer(capaRmFp);
  });
  
  // 3) Carga de datos por primera vez
  await load_layers(map);
  
  // 4) Establecer la acción cuando se cambie de server
  document.getElementById("selector-servidor").addEventListener("change", async function reset(){
                                                                              await load_layers(map);})
  
  // 5) Establecer la acción cuando se cambie el tipo de marcador
  document.getElementById("selector-marcador").addEventListener("change", async function reset(){
                                                                              await load_layers(map);})
}

main()
