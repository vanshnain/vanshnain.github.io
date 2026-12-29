
import * as THREE from 'three';

// ----------------------------------
// BASIC SETTINGS
// ----------------------------------

const container = document.getElementById('gameContainer');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bbbd4);
scene.fog = new THREE.Fog(0x9bbbd4, 100, 650);

const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    1500
);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// ----------------------------------
// LIGHTING
// ----------------------------------

const ambient = new THREE.HemisphereLight(
    0xffffff,
    0x46566b,
    2
);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(30, 80, 30);
sun.castShadow = true;
scene.add(sun);

// ----------------------------------
// MATERIALS
// ----------------------------------

const materials = {
    train: new THREE.MeshStandardMaterial({
        color: 0xe5e9ef,
        metalness: 0.45,
        roughness: 0.35
    }),

    red: new THREE.MeshStandardMaterial({
        color: 0xc91f38,
        metalness: 0.3,
        roughness: 0.4
    }),

    glass: new THREE.MeshStandardMaterial({
        color: 0x142d43,
        metalness: 0.7,
        roughness: 0.15
    }),

    track: new THREE.MeshStandardMaterial({
        color: 0x30353b,
        roughness: 0.9
    }),

    platform: new THREE.MeshStandardMaterial({
        color: 0xb8bfc6,
        roughness: 0.9
    }),

    yellow: new THREE.MeshStandardMaterial({
        color: 0xffcc33
    }),

    ground: new THREE.MeshStandardMaterial({
        color: 0x526b53
    })
};

// ----------------------------------
// GAME STATE
// ----------------------------------

let gameStarted = false;
let paused = false;

let speed = 0;
let acceleration = 0;
let doorsOpen = false;

const maxSpeed = 80;
const stations = [];
let currentStation = 0;

let route = 'dwarka';

let cameraMode = 1;
const keys = {};

let train;
let trainBody;
let doorMeshes = [];

// ----------------------------------
// ROUTES
// ----------------------------------

const routeData = {
    dwarka: [
        'Dwarka Sector 21',
        'Dwarka Sector 8',
        'Dwarka Sector 9',
        'Dwarka Sector 10',
        'Dwarka Sector 11'
    ],

    vaishali: [
        'Preet Vihar',
        'Karkarduma',
        'Anand Vihar ISBT',
        'Kaushambi',
        'Vaishali'
    ]
};

// ----------------------------------
// HELPER FUNCTIONS
// ----------------------------------

function createBox(
    width,
    height,
    depth,
    material,
    x,
    y,
    z,
    parent = scene
) {
    const geometry = new THREE.BoxGeometry(
        width,
        height,
        depth
    );

    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}

// ----------------------------------
// WORLD
// ----------------------------------

function createWorld() {

    // Ground
    createBox(
        100,
        1,
        1000,
        materials.ground,
        0,
        -1,
        -350
    );

    // Railway sleepers
    for (let z = -850; z < 150; z += 5) {

        createBox(
            5,
            0.25,
            0.7,
            materials.track,
            0,
            0,
            z
        );

    }

    // Rails
    createBox(0.15, 0.25, 1000, materials.track, -1.1, 0.2, -350);
    createBox(0.15, 0.25, 1000, materials.track, 1.1, 0.2, -350);

    // Platform sides
    createBox(9, 0.6, 1000, materials.platform, 7, 0, -350);
    createBox(9, 0.6, 1000, materials.platform, -7, 0, -350);

    // Platform safety lines
    const lineMaterial = new THREE.MeshStandardMaterial({
        color: 0xffd12f
    });

    createBox(0.25, 0.05, 1000, lineMaterial, 3.2, 0.34, -350);
    createBox(0.25, 0.05, 1000, lineMaterial, -3.2, 0.34, -350);

    // Simple surroundings
    for (let i = 0; i < 70; i++) {

        const z = -i * 13;

        createBox(
            7,
            5 + Math.random() * 12,
            7,
            new THREE.MeshStandardMaterial({
                color: new THREE.Color().setHSL(
                    0.55,
                    0.12,
                    0.25 + Math.random() * 0.2
                )
            }),
            20 + Math.random() * 18,
            3,
            z
        );

        createBox(
            7,
            5 + Math.random() * 12,
            7,
            materials.platform,
            -20 - Math.random() * 18,
            3,
            z
        );

    }
}

// ----------------------------------
// STATIONS
// ----------------------------------

function createStations() {

    const names = routeData[route];

    stations.length = 0;

    for (let i = 0; i < names.length; i++) {

        const z = -i * 150;

        stations.push({
            name: names[i],
            z: z
        });

        // Station roof
        createBox(
            20,
            0.6,
            75,
            new THREE.MeshStandardMaterial({
                color: 0x354e68
            }),
            0,
            8,
            z - 30
        );

        // Pillars
        for (let x of [-9, 9]) {
            for (let p = 0; p < 4; p++) {

                createBox(
                    0.7,
                    8,
                    0.7,
                    materials.train,
                    x,
                    4,
                    z - p * 20
                );

            }
        }

        // Station name board
        createBox(
            8,
            2,
            0.25,
            materials.red,
            0,
            5,
            z - 3
        );

        // Station sign text
        createStationText(names[i], 0, 5, z - 2.8);
    }
}

// ----------------------------------
// STATION TEXT
// ----------------------------------

function createStationText(text, x, y, z) {

    const canvas = document.createElement('canvas');

    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#c91f38';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.fillStyle = 'white';
    ctx.font = 'bold 75px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillText(text, 512, 128);

    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.MeshBasicMaterial({
        map: texture
    });

    const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8, 2),
        material
    );

    sign.position.set(x, y, z);

    scene.add(sign);
}

// ----------------------------------
// METRO TRAIN
// ----------------------------------

function createTrain() {

    train = new THREE.Group();

    trainBody = new THREE.Group();

    train.add(trainBody);

    // Main body
    createBox(
        4.8,
        3.2,
        17,
        materials.train,
        0,
        2.3,
        0,
        trainBody
    );

    // Red lower strip
    createBox(
        4.85,
        0.55,
        17.1,
        materials.red,
        0,
        0.95,
        0,
        trainBody
    );

    // Roof
    createBox(
        4.7,
        0.25,
        16.8,
        materials.train,
        0,
        4,
        0,
        trainBody
    );

    // Front windshield
    createBox(
        4.2,
        1.3,
        0.12,
        materials.glass,
        0,
        2.8,
        -8.57,
        trainBody
    );

    // Front headlights
    for (let x of [-1.7, 1.7]) {

        const light = new THREE.PointLight(
            0xffffff,
            2,
            25
        );

        light.position.set(x, 1.7, -9);
        trainBody.add(light);

        createBox(
            0.45,
            0.25,
            0.15,
            new THREE.MeshBasicMaterial({
                color: 0xffffff
            }),
            x,
            1.7,
            -8.65,
            trainBody
        );

    }

    // Side windows and doors
    for (let side of [-1, 1]) {

        for (let i = 0; i < 7; i++) {

            const z = -7 + i * 2.2;

            if (i % 2 === 0) {

                const door = createBox(
                    0.12,
                    2.1,
                    1.1,
                    materials.glass,
                    side * 2.43,
                    2.4,
                    z,
                    trainBody
                );

                door.userData.isDoor = true;

                doorMeshes.push(door);

            } else {

                createBox(
                    0.12,
                    1.2,
                    1.5,
                    materials.glass,
                    side * 2.43,
                    2.9,
                    z,
                    trainBody
                );

            }

        }

    }

    // Wheels
    for (let side of [-1, 1]) {

        for (let z of [-5, 5]) {

            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.5, 0.5, 0.35, 24),
                new THREE.MeshStandardMaterial({
                    color: 0x171717,
                    metalness: 0.7
                })
            );

            wheel.rotation.z = Math.PI / 2;

            wheel.position.set(
                side * 2.1,
                0.65,
                z
            );

            trainBody.add(wheel);

        }

    }

    train.position.set(0, 0, 15);

    scene.add(train);
}

// ----------------------------------
// CAMERA MODES
// ----------------------------------

function updateCamera() {

    if (!train) return;

    const position = train.position;

    switch (cameraMode) {

        case 1:
            // Driver/front view
            camera.position.set(
                position.x,
                3.4,
                position.z - 7
            );

            camera.lookAt(
                position.x,
                2.5,
                position.z - 35
            );
            break;

        case 2:
            // Third person
            camera.position.set(
                position.x,
                9,
                position.z + 24
            );

            camera.lookAt(
                position.x,
                2,
                position.z - 8
            );
            break;

        case 3:
            // Side camera
            camera.position.set(
                position.x + 18,
                5,
                position.z + 2
            );

            camera.lookAt(position);
            break;

        case 4:
            // High camera
            camera.position.set(
                position.x,
                35,
                position.z + 15
            );

            camera.lookAt(position);
            break;

        case 5:
            // Front external camera
            camera.position.set(
                position.x,
                5,
                position.z - 25
            );

            camera.lookAt(position);
            break;

        case 6:
            // Rear camera
            camera.position.set(
                position.x,
                7,
                position.z + 35
            );

            camera.lookAt(position);
            break;

    }
}

// ----------------------------------
// TRAIN DOORS
// ----------------------------------

function toggleDoors() {

    if (speed > 0.5) {

        showMessage('Stop the train before opening doors!');
        return;
    }

    doorsOpen = !doorsOpen;

    document.getElementById('doorStatus').textContent =
        doorsOpen ? 'OPEN' : 'CLOSED';

    showMessage(
        doorsOpen ? 'Doors opening...' : 'Doors closing...'
    );

}

// ----------------------------------
// MESSAGE SYSTEM
// ----------------------------------

let messageTimeout;

function showMessage(text) {

    const element = document.getElementById('message');

    element.textContent = text;

    clearTimeout(messageTimeout);

    messageTimeout = setTimeout(() => {
        element.textContent = 'Delhi Metro Simulator';
    }, 2500);
}

// ----------------------------------
// INPUT
// ----------------------------------

window.addEventListener('keydown', (event) => {

    keys[event.key.toLowerCase()] = true;

    if (event.repeat) return;

    if (event.key.toLowerCase() === 'e') {
        toggleDoors();
    }

    if (event.key.toLowerCase() === 'p') {
        paused = !paused;

        showMessage(
            paused ? 'Simulation paused' : 'Simulation resumed'
        );
    }

    if (['1', '2', '3', '4', '5', '6'].includes(event.key)) {

        cameraMode = Number(event.key);

        showMessage('Camera mode ' + cameraMode);
    }

});

window.addEventListener('keyup', (event) => {
    keys[event.key.toLowerCase()] = false;
});

// ----------------------------------
// TRAIN MOVEMENT
// ----------------------------------

function updateTrain(delta) {

    if (!gameStarted || paused) return;

    // Acceleration
    if (keys['w'] || keys['arrowup']) {
        acceleration = 20;
    }

    // Braking
    else if (keys['s'] || keys['arrowdown']) {
        acceleration = -35;
    }

    else {
        acceleration = -4;
    }

    speed += acceleration * delta;

    speed = THREE.MathUtils.clamp(
        speed,
        0,
        maxSpeed
    );

    // Steering on the track
    if (keys['a']) {
        train.position.x = Math.max(
            -0.7,
            train.position.x - delta * 2
        );
    }

    if (keys['d']) {
        train.position.x = Math.min(
            0.7,
            train.position.x + delta * 2
        );
    }

    // Move train along the track
    train.position.z -= (speed / 3.6) * delta;

    // Update HUD
    document.getElementById('speed').textContent =
        Math.round(speed);

    document.getElementById('speedLarge').textContent =
        Math.round(speed);

    updateStation();

}

// ----------------------------------
// STATION DETECTION
// ----------------------------------

function updateStation() {

    if (currentStation >= stations.length) return;

    const station = stations[currentStation];

    const distance = Math.abs(
        train.position.z - station.z
    );

    if (distance < 5 && speed < 2) {

        document.getElementById('stationName').textContent =
            station.name;

        showMessage('Arrived at ' + station.name);

        if (!doorsOpen) {
            currentStation++;
        }

    }

}

// ----------------------------------
// GAME START
// ----------------------------------

function startGame() {

    if (gameStarted) return;

    route = document.getElementById('routeSelect').value;

    document.getElementById('mainMenu').classList.add('hidden');

    document.getElementById('hud').classList.remove('hidden');

    createWorld();
    createStations();
    createTrain();

    gameStarted = true;

    showMessage('Welcome aboard Delhi Metro');

}

// ----------------------------------
// GAME LOOP
// ----------------------------------

const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    if (gameStarted) {

        updateTrain(delta);
        updateCamera();

    }

    renderer.render(scene, camera);

}

// ----------------------------------
// RESIZE
// ----------------------------------

window.addEventListener('resize', () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

});

// ----------------------------------
// INITIALIZE
// ----------------------------------

document
    .getElementById('startButton')
    .addEventListener('click', startGame);

camera.position.set(0, 10, 35);

animate();
