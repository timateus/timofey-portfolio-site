(function () {
  var base = document.currentScript.src.replace(/js\/map\.js.*$/, "");
  var lang = document.documentElement.lang;
  var t = function (p, k) { return (lang !== "ru" && p[k + "_" + lang]) || p[k]; };
  var map = L.map("venue-map", { scrollWheelZoom: false, zoomControl: true, attributionControl: true })
    .setView([43.24, 76.915], 13);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 16,
    attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
  }).addTo(map);
  var bounds = [];
  window.PLACES.forEach(function (p) {
    var icon = L.divIcon({
      className: "pin",
      html: '<img src="' + base + 'img/places/' + p.id + '.svg" alt="">',
      iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -18]
    });
    L.marker([p.lat, p.lng], { icon: icon, title: t(p, "name") }).addTo(map)
      .bindPopup("<p>" + t(p, "name") + '</p><p class="grey">' + t(p, "type") + "</p>");
    bounds.push([p.lat, p.lng]);
  });
  map.fitBounds(bounds, { padding: [40, 40] });
})();
