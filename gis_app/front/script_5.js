var map = new L.Map('map');
map.setView(new L.LatLng(43.253, -7.342), 16); 

var miFondo = new L.TileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}');
map.addLayer(miFondo);

var urlDentroGeoServer = 'http://localhost:8080/geoserver/RXDET/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=RXDET%3Avacas_dentro&outputFormat=application%2Fjson';
var urlFueraGeoServer = 'http://localhost:8080/geoserver/RXDET/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=RXDET%3Avacas_fuera&outputFormat=application%2Fjson';

var urlDentroServidorPropio = 'http://localhost:8000/geoms/cows_in';
var urlFueraServidorPropio = 'http://localhost:8000/geoms/cows_out';

var estiloDentro = {
  radius: 6,
  fillColor: '#ffffff',
  color: '#000000',
  weight: 2,
  opacity: 1,
  fillOpacity: 0.95
};

function marcadorDentro(feature, latlng) {
  return L.circleMarker(latlng, estiloDentro);
}

var estiloFuera = {
  radius: 6,
  fillColor: '#ffffff',
  color: '#d92b2b',
  weight: 2,
  opacity: 1,
  fillOpacity: 0.95
};

function marcadorFuera(feature, latlng) {
  return L.circleMarker(latlng, estiloFuera);
}

var capaDentro = null;
var capaFuera = null;

function obtenerServidorSeleccionado() {
  var selector = document.getElementById('selector-servidor');
  return selector.value;
}

function obtenerUrl(tipo) {
  var servidor = obtenerServidorSeleccionado();

  if (servidor === 'geoserver') {
    if (tipo === 'dentro') return urlDentroGeoServer;
    if (tipo === 'fuera') return urlFueraGeoServer;
  }

  if (servidor === 'fastapi') {
    if (tipo === 'dentro') return urlDentroServidorPropio;
    if (tipo === 'fuera') return urlFueraServidorPropio;
  }
}

function alternarCapa(capaActual, url, funcionMarcador, guardarCapa) {
  // Si ya está en el mapa, la ocultamos al volver a clicar
  if (capaActual && map.hasLayer(capaActual)) {
    map.removeLayer(capaActual);
    return;
  }

  // Si ya se descargó antes, la mostramos sin volver a hacer fetch
  if (capaActual) {
    map.addLayer(capaActual);
    return;
  }

  // Primera vez que se pulsa: pedimos el GeoJSON a GeoServer
  fetch(url)
    .then(function (respuesta) {
      return respuesta.json();
    })
    .then(function (datosGeoJSON) {
      var nuevaCapa = L.geoJSON(datosGeoJSON, {
        pointToLayer: funcionMarcador
      });
      guardarCapa(nuevaCapa);
      map.addLayer(nuevaCapa);
    });
}

document.getElementById('btn-dentro').addEventListener('click', function () {
  alternarCapa(capaDentro, obtenerUrl('dentro'), marcadorDentro, function (capa) {
    capaDentro = capa;
  });
});

document.getElementById('btn-fuera').addEventListener('click', function () {
  alternarCapa(capaFuera, obtenerUrl('fuera'), marcadorFuera, function (capa) {
    capaFuera = capa;
  });
});

document.getElementById('btn-eliminar').addEventListener('click', function () {
  if (capaDentro && map.hasLayer(capaDentro)) {
    map.removeLayer(capaDentro);
  }
  if (capaFuera && map.hasLayer(capaFuera)) {
    map.removeLayer(capaFuera);
  }
});
