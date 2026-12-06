var map = new L.Map('map');
map.setView(new L.LatLng(43.253, -7.342), 16); 

var miFondo = new L.TileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}');
map.addLayer(miFondo);

var urlDentroGeoServer = 'http://localhost:8080/geoserver/RXDET/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=RXDET%3Avacas_dentro&outputFormat=application%2Fjson';
var urlFueraGeoServer = 'http://localhost:8080/geoserver/RXDET/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=RXDET%3Avacas_fuera&outputFormat=application%2Fjson';
var urlFueraMargenGeoServer= 'http://localhost:8080/geoserver/RXDET/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=RXDET%3Avacas_fuera_margen&outputFormat=application%2Fjson';

var urlDentroServidorPropio = "http://localhost:8000/geoms/cows_in";
var urlFueraServidorPropio = "http://localhost:8000/geoms/cows_out";
var urlFueraMargenServidorPropio = 'http://localhost:8000/geoms/cows_out/remove_fp';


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


function marcadorVaca(feature, latlng) {
  var nombre = feature.properties.deviceName;
  var primeraLetra = nombre.charAt(0).toUpperCase();
  var iconoElegido;

  if (primeraLetra === 'A') {
    iconoElegido = iconoVacaNegra;
  } else if (primeraLetra === 'B') {
    iconoElegido = iconoVacaBlanca;
  } else {
    iconoElegido = iconoVacaMorena; // Se puede borrar. Era para hacer pruebas, pero no vi vacas morenas
  }

  return L.marker(latlng, {
    icon: iconoElegido
  });
}

function popupVacas(feature, capa) {
  var nombre = feature.properties.deviceName;
  capa.bindPopup(String(nombre));
}

var capaDentro = null;
var capaFuera = null;
var capaFueraMargen = null;

function obtenerServidorSeleccionado() {
  var selector = document.getElementById('selector-servidor');
  return selector.value;
}

function obtenerUrl(tipo) {
  var servidor = obtenerServidorSeleccionado();

  if (servidor === 'geoserver') {
    if (tipo === 'dentro') return urlDentroGeoServer;
    if (tipo === 'fuera') return urlFueraGeoServer;
    if (tipo === 'fueraMargen') return urlFueraMargenGeoServer;
  }

  if (servidor === 'fastapi') {
    if (tipo === 'dentro') return urlDentroServidorPropio;
    if (tipo === 'fuera') return urlFueraServidorPropio;
    if (tipo === 'fueraMargen') return urlFueraMargenServidorPropio;
  }
}

function alternarCapa(capaActual, url, guardarCapa) {
  if (capaActual && map.hasLayer(capaActual)) {
    map.removeLayer(capaActual);
    return;
  }

  if (capaActual) {
    map.addLayer(capaActual);
    return;
  }

  fetch(url)
    .then(function (respuesta) {
      return respuesta.json();
    })
    .then(function (datosGeoJSON) {
      var capaGeoJSON = L.geoJSON(datosGeoJSON, {
        pointToLayer: marcadorVaca,
        onEachFeature: popupVacas
      });

      var vacasCluster = L.markerClusterGroup();
      vacasCluster.addLayer(capaGeoJSON);

      guardarCapa(vacasCluster);
      map.addLayer(vacasCluster);
    });
}

document.getElementById('btn-dentro').addEventListener('click', function () {
  alternarCapa(capaDentro, obtenerUrl('dentro'), function (capa) {
    capaDentro = capa;
  });
});

document.getElementById('btn-fuera').addEventListener('click', function () {
  if (capaFueraMargen && map.hasLayer(capaFueraMargen)) {
    map.removeLayer(capaFueraMargen);
  }
  alternarCapa(capaFuera, obtenerUrl('fuera'), function (capa) {
    capaFuera = capa;
  });
});

document.getElementById('btn-fuera-margen').addEventListener('click', function () {
  if (capaFuera && map.hasLayer(capaFuera)) {
    map.removeLayer(capaFuera);
  }
  alternarCapa(capaFueraMargen, obtenerUrl('fueraMargen'), function (capa) {
    capaFueraMargen = capa;
  });
});

document.getElementById('btn-eliminar').addEventListener('click', function () {
  if (capaDentro && map.hasLayer(capaDentro)) {
    map.removeLayer(capaDentro);
  }
  if (capaFuera && map.hasLayer(capaFuera)) {
    map.removeLayer(capaFuera);
  }
  if (capaFueraMargen && map.hasLayer(capaFueraMargen)) {
    map.removeLayer(capaFueraMargen);
  }
});