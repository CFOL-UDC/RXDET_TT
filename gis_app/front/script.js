// Elegir el servior geoespacial
var backend = "fastapi"; // {geoserver, fastapi}


// Llamadas a FastAPI: Función implementada en el ejemplo de Tirso
async function load_geom(type){

      // Definir entrypoint
      if (type == "in"){
        var url = "http://localhost:8000/geoms/cows_in";
      }
      else if (type == "out"){
        var url = "http://localhost:8000/geoms/cows_out";
      }
      else if (type == "rm_fp"){
        var url = "http://localhost:8000/geoms/cows_out/remove_fp";
      }
      else if (type == "fincas"){
        var url = "http://localhost:8000/geoms/fincas"
      }
      const response = await fetch(url)
      const my_geom = await response.json();
      return my_geom;
  }

// Llamadas a GeoServer
function geoserverLayer(layer){
  return new L.tileLayer.wms('http://localhost:8080/geoserver/wms?', {
        layers: `RXDET:${layer}`,
        format: 'image/png',
        transparent: true
      });
}


// Cows out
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


// Cows in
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


async function main(){
  // 1) Creación de mapa y definición de punto
  var map = new L.Map('map');
  map.setView(new L.LatLng(43.2523, -7.30), 13);

  // 2) Tile principal
  var myLayer = new L.TileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}');
  map.addLayer(myLayer);


  // 3) Botones especiales
  // Documentación para definir el parámetro `onclick` en JS:
  // https://www.geeksforgeeks.org/javascript/javascript-onclick-event/
  const btn_dentro = document.getElementById("btn-dentro");
  const btn_fuera = document.getElementById("btn-fuera");
  const btn_rm_fp = document.getElementById("btn-rm-fp");
  const btn_eliminar = document.getElementById("btn-eliminar");

  // Capas de acorder al backend
  if (backend == "fastapi"){
    // Cows in
    const cows_in = await load_geom("in");
    var capaDentro = L.geoJSON(cows_in, {pointToLayer: marcadorDentro });

    // Cows out
    const cows_out = await load_geom("out")
    var capaFuera  = L.geoJSON(cows_out, { pointToLayer: marcadorFuera });

    // Remove fp
    const cows_rm_fp = await load_geom("rm_fp");
    var capaRmFp = L.geoJSON(cows_rm_fp, { pointToLayer: marcadorFuera });

    // Fincas
    const fincas = await load_geom("fincas");
    var capaFincas  = L.geoJSON(fincas);

  } 
  else if (backend == "geoserver") {
    // Cows in
      var capaDentro = geoserverLayer("cows_in");

      // Cows out
      var capaFuera = geoserverLayer("cows_out");

      // Remove fp
      var capaRmFp = geoserverLayer("cows_out_rm_fp")

      // Fincas
      var capaFincas = geoserverLayer("fincas")

  }
  
  // Configurar acciones:
  btn_dentro.addEventListener("click", function addCowsIn(){
                                          map.addLayer(capaDentro)});

  btn_fuera.addEventListener("click", function addCowsIn(){ 
                                          map.addLayer(capaFuera)});
  
  btn_rm_fp.addEventListener("click", function removeFp(){
                                          map.removeLayer(capaFuera); 
                                          map.addLayer(capaRmFp);})
  
  btn_eliminar.addEventListener("click", function eliminar(){
                                              map.removeLayer(capaDentro);
                                              map.removeLayer(capaFuera);
                                              map.removeLayer(capaRmFp);})                                        
  
  // OPCIONAL PARA VERIFICACIÓN                                
  map.addLayer(capaFincas);
}

main()
