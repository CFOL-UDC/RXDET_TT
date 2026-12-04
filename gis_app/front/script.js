// Función implementada en el ejemplo para hacer llamadas a la API
async function load_geom(type){
      // Definir entrypoint
      if (type == "in"){
        var url = "http://localhost:8000/geoms/cows_in";
      }
      else if (type == "out"){
        var url = "http://localhost:8000/geoms/cows_out";
      }
      else if (type == "rm_fp"){
        var url = "http://localhost:8000/geoms/cows/remove_fp";
      }
      else if (type == "fincas"){
        var url = "http://localhost:8000/geoms/fincas"
      }

      const response = await fetch(url)
      const my_geom = await response.json();
      return my_geom;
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

  // 3.1) Botón para "cows_in"
  const btn_dentro = document.getElementById("btn-dentro");
  const cows_in = await load_geom("in")
  var capaDentro = L.geoJSON(cows_in, {pointToLayer: marcadorDentro });
  btn_dentro.addEventListener("click", function addCowsIn(){ 
                                          map.addLayer(capaDentro)});

  // 3.2) Botón para "cows_out"
  const btn_fuera = document.getElementById("btn-fuera");
  const cows_out = await load_geom("out")
  var capaFuera  = L.geoJSON(cows_out, { pointToLayer: marcadorFuera });
  btn_fuera.addEventListener("click", function addCowsIn(){ 
                                          map.addLayer(capaFuera)});
  
  // 3.3) Botón para eliminar los falsos positivos
  const btn_rm_fp = document.getElementById("btn-rm-fp");
  const cows_rm_fp = await load_geom("rm_fp")
  var capaRmFp = L.geoJSON(cows_rm_fp, { pointToLayer: marcadorFuera });
  btn_rm_fp.addEventListener("click", function removeFp(){
                                          map.removeLayer(capaFuera); 
                                          map.addLayer(capaRmFp);})
  // 3.4) Botón para remover capas
  const btn_eliminar = document.getElementById("btn-eliminar");
  btn_eliminar.addEventListener("click", function eliminar(){
                                              map.removeLayer(capaDentro);
                                              map.removeLayer(capaFuera);
                                              map.removeLayer(capaRmFp);})                                        

  // 4) Fincas (OPCIONAL: Solo para comprobar que vacas elimina el último filtro)
  const fincas = await load_geom("fincas");
  var capaFincas  = L.geoJSON(fincas);
  map.addLayer(capaFincas);


}

main()
