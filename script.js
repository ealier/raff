document.addEventListener('DOMContentLoaded', () => {
    const map = L.map('map').setView([51.7682, 55.0969], 13);
    const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    const watercolor = L.tileLayer('https://stamen-tiles-{s}.a.ssl.fastly.net/watercolor/{z}/{x}/{y}{r}.png', {
        attribution: 'Map tiles by <a href="http://stamen.com">Stamen Design</a>, <a href="http://creativecommons.org/licenses/by/3.0">CC BY 3.0</a> &mdash; Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    const topoLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
    });
    const baseLayers = {
        "Стандартная": osmLayer,
        "Топография": topoLayer
    };
    L.control.layers(baseLayers).addTo(map);
    let routingControl = null;
    let routeMarkers = [];
    let currentProfile = 'car';
    const buses = [
        { id: 1, name: 'Маршрут 36', info: 'Время в пути: около 70 минут. Частота: каждые 15 минут.', stops: ['Кушкуль 2', 'Кушкуль 1', 'Тепличная','Совхоз', 'Почтовая', 'Студенческая','Мармелад', 'Волгоградская', 'Всесоюзная'], image: 'https://www.avito.ru/img/share/auto/23936945872' },
        { id: 2, name: 'Маршрут 20', info: 'Время в пути: около 50 минут. Частота: каждые 20 минут.', stops: ['Остановка A', 'Остановка B', 'Остановка C'], image: 'https://avatars.dzeninfra.ru/get-zen_doc/271828/pub_65b27ed76a2a670380e69e33_65b27ee26a2a670380e69e73/scale_1200' },
    ];
    const points = [
      { lat: 51.747, lng: 55.12, name: 'Зауральная роща', desc: 'Огромный парк. Через реку Урал. На стороне Азии. Очень много развлекательных мероприятий.', images: ['https://www.kpopov.ru/travel/orenburg_11/dsc_5269.jpg', 'https://travel.orb.ru/upload/iblock/913/csij8sk57qlz7mxxiy9mpm2m94x6k77r.jpg'] },
        { lat: 51.76, lng: 55.09, name: 'Сад Им.Фрунзе', desc: 'Парк с военной техникой,красивыми видами. А так же хорошее место что бы прогуляться семьей', images: ['https://traland.ru/wp-content/uploads/2022/03/sad-imeni-frunse.jpg', 'https://th.bing.com/th/id/R.39e059839b0a53ef73c0a5552ab9ada1?rik=GyePeIyaFa%2fklg&riu=http%3a%2f%2fphotos.wikimapia.org%2fp%2f00%2f05%2f77%2f58%2f48_full.jpg&ehk=TBcsfftPWH3be8EAWlMpjqZUm2rZa%2fyw%2bgNGTIcpCr0%3d&risl=&pid=ImgRaw&r=0'] },];
    const customIcon = L.icon({
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });
    points.forEach(point => {
        const marker = L.marker([point.lat, point.lng], {icon: customIcon}).addTo(map);
        marker.on('click', () => showPointModal(point));
    });
    const menuButton = document.getElementById('menu-button');
    const sidebar = document.getElementById('sidebar');
    menuButton.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
    const closeSidebar = document.getElementById('close-sidebar');
    closeSidebar.addEventListener('click', () => {
        sidebar.classList.remove('open');
    });
    const transportSelect = document.getElementById('transport-select');
    transportSelect.value = currentProfile;
    transportSelect.addEventListener('change', (e) => {
        currentProfile = e.target.value;
        Swal.fire({
            title: `Тип транспорта: ${currentProfile === 'car' ? 'Авто' : currentProfile === 'foot' ? 'Пешком' : 'Автобус'}`,
            icon: 'success',
            position: 'top-end',
            backdrop: false,
            toast: true,
            timer: 2000,
            timerProgressBar: true
        });
    });
    document.getElementById('build-route').addEventListener('click', () => {
        sidebar.classList.remove('open');
        Swal.fire({
            title: 'Построение маршрута',
            text: 'Кликните на карте для установки точки A, затем точки B.',
            icon: 'info',
            position: 'top-end',
            backdrop: false,
            toast: true,
            timer: 3000,
            timerProgressBar: true
        });

        let waypoints = [];
        const clickHandler = (e) => {
            waypoints.push(e.latlng);
            const marker = L.marker(e.latlng, {icon: customIcon}).addTo(map);
            routeMarkers.push(marker);
            if (waypoints.length === 2) {
                if (routingControl) {
                    map.removeControl(routingControl);
                    routeMarkers.forEach(marker => map.removeLayer(marker));
                    routeMarkers = [];
                }
                const profile = currentProfile === 'bus' ? 'car' : currentProfile;
                routingControl = L.Routing.control({
                    waypoints: waypoints,
                    routeWhileDragging: true,
                    router: L.Routing.osrmv1({
                        language: 'ru',
                        profile: profile
                    }),
                    lineOptions: {
                        styles: [{color: '#0078A8', weight: 5, opacity: 0.8}]
                    },
                    itinerary: {
                        language: 'ru'
                    }
                }).addTo(map);
                map.off('click', clickHandler);
                waypoints = [];
            }
        };
        map.on('click', clickHandler);
    });
    document.getElementById('clear-route').addEventListener('click', () => {
        if (routingControl) {
            map.removeControl(routingControl);
            routingControl = null;
            routeMarkers.forEach(marker => map.removeLayer(marker));
            routeMarkers = [];
            Swal.fire({
                title: 'Маршрут очищен',
                icon: 'success',
                position: 'top-end',
                backdrop: false,
                toast: true,
                timer: 1500,
                timerProgressBar: true
            });
        }
    });
    const busesMenu = document.getElementById('buses-menu');
    const busesList = document.getElementById('buses-list');
    document.getElementById('buses').addEventListener('click', () => {
        sidebar.classList.remove('open');
        busesMenu.classList.remove('hidden');
        busesList.innerHTML = '';
        buses.forEach(bus => {
            const li = document.createElement('li');
            li.textContent = bus.name;
            li.addEventListener('click', () => showBusModal(bus));
            busesList.appendChild(li);
        });
    });

    document.getElementById('close-buses').addEventListener('click', () => {
        busesMenu.classList.add('hidden');
    });
    const modal = document.getElementById('bus-modal');
    const closeModal = document.getElementById('close-modal');
    const busTitle = document.getElementById('bus-title');
    const busInfo = document.getElementById('bus-info');
    const busStops = document.getElementById('bus-stops');
    const busImage = document.getElementById('bus-image');

    function showBusModal(bus) {
        busTitle.textContent = bus.name;
        busInfo.textContent = bus.info;
        busImage.src = bus.image;
        busStops.innerHTML = '';
        bus.stops.forEach(stop => {
            const li = document.createElement('li');
            li.textContent = stop;
            busStops.appendChild(li);
        });
        modal.style.display = 'block';
    }

    closeModal.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
    const pointModal = document.getElementById('point-modal');
    const closePointModal = document.getElementById('close-point-modal');
    const pointTitle = document.getElementById('point-title');
    const pointDesc = document.getElementById('point-desc');
    const pointGallery = document.getElementById('point-gallery');

    function showPointModal(point) {
        pointTitle.textContent = point.name;
        pointDesc.textContent = point.desc;
        pointGallery.innerHTML = '';
        point.images.forEach(imgSrc => {
            const img = document.createElement('img');
            img.src = imgSrc;
            img.className = 'point-image';
            pointGallery.appendChild(img);
        });
        pointModal.style.display = 'block';
    }

    closePointModal.addEventListener('click', () => {
        pointModal.style.display = 'none';
    });

    window.addEventListener('click', (event) => {
        if (event.target === pointModal) {
            pointModal.style.display = 'none';
        }
    });
});