import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  Compass,
  Navigation,
  Utensils,
  Coffee,
  Music,
  Sparkles,
  MapPin,
  Globe2,
} from "lucide-react";
import {
  createBuildingFacadeTexture,
  detectSoftwareWebGL,
  scheduleAfterDraw,
} from "../../Utils/three/webglUtils";
import {
  computeMapGeoTransform,
  createCityStreetMapTexture,
  resolveCityProfile,
} from "../../Utils/three/cityProfiles";
import {
  HAITI_ORIGIN,
  formatLatLng,
  latLngToMapXZ,
  mapXZToLatLng,
} from "../../Utils/three/geoCoords";

const _projVec = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _cursorIntersect = new THREE.Vector3();

const CATEGORY_ICON = (specialities = []) => {
  const joined = specialities.join(" ").toLowerCase();
  if (joined.includes("bakery") || joined.includes("café") || joined.includes("breakfast")) {
    return { Icon: Coffee, bg: "bg-emerald-500", ring: "ring-emerald-300/40" };
  }
  if (joined.includes("dinner")) {
    return { Icon: Music, bg: "bg-violet-600", ring: "ring-violet-300/40" };
  }
  return { Icon: Utensils, bg: "bg-amber-500", ring: "ring-amber-300/40" };
};

const seeded = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const QUICK_CITIES = ["Miami", "Brooklyn", "Boston", "Montreal", "All Cities"];

const CityMap3D = ({
  locations = [],
  selectedPlace,
  setSelectedPlace,
  activeCategory,
  setActiveCategory,
  categoryCounts = [],
  cityName = "Miami",
  onSelectCity,
  onOpenGlobe,
}) => {
  const mountRef = useRef(null);
  const selectedIdRef = useRef(selectedPlace?._id);
  selectedIdRef.current = selectedPlace?._id;
  const setSelectedPlaceRef = useRef(setSelectedPlace);
  setSelectedPlaceRef.current = setSelectedPlace;

  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const cameraGoalRef = useRef(null);
  const spotWorldMapRef = useRef(new globalThis.Map());

  const [projectedPins, setProjectedPins] = useState([]);
  const [userPinScreen, setUserPinScreen] = useState(null);
  const [haitiPinScreen, setHaitiPinScreen] = useState(null);
  const [compassDeg, setCompassDeg] = useState(-28);
  const [cursorCoords, setCursorCoords] = useState(null);

  const cityProfile = useMemo(() => resolveCityProfile(cityName), [cityName]);
  const mapGeo = useMemo(() => computeMapGeoTransform(cityProfile, [], 54), [cityProfile]);

  // Project every spot using its TRUE real-world (latitude, longitude) onto tangent-plane XZ
  const spotAnchors = useMemo(() => {
    if (!locations.length) return [];
    const placed = [];

    return locations.map((loc) => {
      const lat = Number(loc.latitude);
      const lng = Number(loc.longitude);
      const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

      let { x, z } = hasCoords
        ? latLngToMapXZ(
            lat,
            lng,
            mapGeo.originLat,
            mapGeo.originLng,
            mapGeo.metersPerUnit
          )
        : { x: 0, z: 0 };

      // Clamp cleanly inside the rendered 54x54 map bounds
      x = THREE.MathUtils.clamp(x, -22, 22);
      z = THREE.MathUtils.clamp(z, -22, 22);

      // Gentle collision nudge only if two spots occupy nearly identical real coordinates
      for (let attempt = 0; attempt < placed.length; attempt++) {
        const prev = placed[attempt];
        const dist = Math.hypot(x - prev.x, z - prev.z);
        if (dist < 1.35) {
          const ang = (attempt + 1) * 1.9;
          x += Math.cos(ang) * 1.1;
          z += Math.sin(ang) * 1.1;
        }
      }

      placed.push({ x, z });
      return {
        loc,
        x,
        z,
        lat: hasCoords ? lat : mapGeo.originLat,
        lng: hasCoords ? lng : mapGeo.originLng,
      };
    });
  }, [locations, mapGeo]);

  const spotAnchorsRef = useRef(spotAnchors);
  spotAnchorsRef.current = spotAnchors;

  // Rebuild city-specific 3D geography, real-coord street/coastal texture, and architecture when city changes
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 620;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(
      mapGeo.isRegional ? "#0a203b" : cityProfile.skyColor
    );
    scene.fog = new THREE.FogExp2(
      mapGeo.isRegional ? "#0a203b" : cityProfile.skyColor,
      mapGeo.isRegional ? 0.008 : 0.013
    );

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 220);
    if (mapGeo.isRegional) {
      camera.position.set(14, 29, 32);
    } else {
      camera.position.set(15.5, 17.5, 22);
    }
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.5, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = mapGeo.isRegional ? 14 : 10;
    controls.maxDistance = mapGeo.isRegional ? 58 : 42;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.25;
    controlsRef.current = controls;

    const cancelGoal = () => {
      cameraGoalRef.current = null;
    };
    controls.addEventListener("start", cancelGoal);

    // 3-Point Lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x94a3b8, 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4dc, 2.1);
    sun.position.set(24, 34, 18);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 90;
      const d = 28;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.75);
    rim.position.set(-20, 12, -16);
    scene.add(rim);

    const disposableGeos = [];
    const disposableMats = [];
    const disposableTexs = [envTex];

    // Real-Coord Ground Texture (with true Lat/Lng graticule & avenue/coastal layout)
    const streetMapTex = createCityStreetMapTexture(cityProfile, mapGeo);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    streetMapTex.anisotropy = maxAniso;
    disposableTexs.push(streetMapTex);

    const groundPlaneGeo = new THREE.PlaneGeometry(54, 54);
    const groundPlaneMat = new THREE.MeshStandardMaterial({
      map: streetMapTex,
      roughness: 0.84,
      metalness: 0.06,
    });
    const groundPlane = new THREE.Mesh(groundPlaneGeo, groundPlaneMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.set(0, 0, 0);
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);
    disposableGeos.push(groundPlaneGeo);
    disposableMats.push(groundPlaneMat);

    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    disposableGeos.push(blockGeo);

    let haitiAnchor = null;

    if (mapGeo.isRegional) {
      // Regional All-Cities View: Haiti origin monument + 3D diaspora arcs to each spot's real coordinates
      const haitiXZ = latLngToMapXZ(
        HAITI_ORIGIN.lat,
        HAITI_ORIGIN.lng,
        mapGeo.originLat,
        mapGeo.originLng,
        mapGeo.metersPerUnit
      );
      const haitiMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      });
      const haitiRingMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      });
      const haitiRingGeo = new THREE.RingGeometry(0.8, 1.15, 32);
      disposableMats.push(haitiMat, haitiRingMat);
      disposableGeos.push(haitiRingGeo);

      const haitiGroup = new THREE.Group();
      haitiGroup.position.set(haitiXZ.x, 0.1, haitiXZ.z);
      const haitiPillar = new THREE.Mesh(blockGeo, haitiMat);
      haitiPillar.scale.set(0.95, 2.2, 0.95);
      haitiPillar.position.y = 1.1;
      haitiGroup.add(haitiPillar);

      const haitiRing = new THREE.Mesh(haitiRingGeo, haitiRingMat);
      haitiRing.rotation.x = -Math.PI / 2;
      haitiRing.position.y = 0.04;
      haitiGroup.add(haitiRing);

      haitiAnchor = new THREE.Object3D();
      haitiAnchor.position.set(0, 2.6, 0);
      haitiGroup.add(haitiAnchor);
      scene.add(haitiGroup);
    } else {
      // City Neighborhood Mode: City-Specific Water Body & Coastal / River Landmarks
      const waterMat = new THREE.MeshStandardMaterial({
        color: cityProfile.waterColor,
        roughness: 0.16,
        metalness: 0.35,
      });
      const sandMat = new THREE.MeshStandardMaterial({
        color: 0xe7d9be,
        roughness: 0.88,
      });
      const bridgeMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.55,
        metalness: 0.2,
      });
      disposableMats.push(waterMat, sandMat, bridgeMat);

      if (cityProfile.waterMode === "east-bay") {
        // Miami: Biscayne Bay to the east (+X)
        const bayGeo = new THREE.PlaneGeometry(80, 140);
        const bay = new THREE.Mesh(bayGeo, waterMat);
        bay.rotation.x = -Math.PI / 2;
        bay.position.set(42, -0.08, 0);
        scene.add(bay);

        const beachGeo = new THREE.BoxGeometry(4.5, 0.14, 100);
        const beach = new THREE.Mesh(beachGeo, sandMat);
        beach.position.set(17.5, 0.02, 0);
        scene.add(beach);

        const bridgeGeo = new THREE.BoxGeometry(26, 0.35, 2.2);
        const bridge = new THREE.Mesh(bridgeGeo, bridgeMat);
        bridge.position.set(27, 0.45, -6);
        scene.add(bridge);
        disposableGeos.push(bayGeo, beachGeo, bridgeGeo);
      } else if (cityProfile.waterMode === "west-harbor") {
        // Brooklyn: Harbor / East River to the west (-X)
        const riverGeo = new THREE.PlaneGeometry(75, 140);
        const river = new THREE.Mesh(riverGeo, waterMat);
        river.rotation.x = -Math.PI / 2;
        river.position.set(-40, -0.08, 0);
        scene.add(river);

        const bridgeDeckGeo = new THREE.BoxGeometry(24, 0.35, 2.4);
        const bridgeDeck = new THREE.Mesh(bridgeDeckGeo, bridgeMat);
        bridgeDeck.position.set(-22, 1.3, -9);
        scene.add(bridgeDeck);

        const pylonGeo = new THREE.BoxGeometry(0.65, 3.6, 1.8);
        const pylon = new THREE.Mesh(pylonGeo, bridgeMat);
        pylon.position.set(-22, 2.0, -9);
        scene.add(pylon);
        disposableGeos.push(riverGeo, bridgeDeckGeo, pylonGeo);
      } else if (cityProfile.waterMode === "river") {
        // Boston: Neponset River along the southern edge of Mattapan (+Z)
        const riverGeo = new THREE.BoxGeometry(110, 0.08, 5.2);
        const river = new THREE.Mesh(riverGeo, waterMat);
        river.position.set(0, 0.02, 15.5);
        river.rotation.y = -0.1;
        scene.add(river);

        const archBridgeGeo = new THREE.BoxGeometry(2.6, 0.55, 7.2);
        const archBridge = new THREE.Mesh(archBridgeGeo, bridgeMat);
        archBridge.position.set(-1.5, 0.38, 15.5);
        scene.add(archBridge);
        disposableGeos.push(riverGeo, archBridgeGeo);
      } else if (cityProfile.waterMode === "southeast-river") {
        // Montreal: St. Lawrence River to the south (+Z) + Mount Royal wooded hill (-X, +Z)
        const riverGeo = new THREE.PlaneGeometry(140, 60);
        const river = new THREE.Mesh(riverGeo, waterMat);
        river.rotation.x = -Math.PI / 2;
        river.position.set(0, -0.08, 42);
        scene.add(river);
        disposableGeos.push(riverGeo);
      }

      if (cityProfile.hasHill) {
        const hillGeo = new THREE.ConeGeometry(8.5, 4.6, 9);
        const hillMat = new THREE.MeshStandardMaterial({
          color: cityProfile.parkColor,
          roughness: 0.9,
        });
        const hill = new THREE.Mesh(hillGeo, hillMat);
        hill.position.set(-14, 2.2, 13);
        scene.add(hill);
        disposableGeos.push(hillGeo);
        disposableMats.push(hillMat);
      }

      // City-Specific Architectural Facades
      const buildingMats = cityProfile.buildingPalettes.map((pal) => {
        const tex = createBuildingFacadeTexture(pal.wall, pal.win, pal.lit);
        tex.anisotropy = maxAniso;
        disposableTexs.push(tex);
        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.64,
          metalness: 0.09,
        });
        disposableMats.push(mat);
        return mat;
      });

      const sidewalkMat = new THREE.MeshStandardMaterial({
        color: cityProfile.sidewalkColor,
        roughness: 0.85,
      });
      const parkMat = new THREE.MeshStandardMaterial({
        color: cityProfile.parkColor,
        roughness: 0.88,
      });
      const roofMat = new THREE.MeshStandardMaterial({
        color: 0xa8a29e,
        roughness: 0.78,
      });
      disposableMats.push(sidewalkMat, parkMat, roofMat);

      const citySeedOffset = cityProfile.key
        .split("")
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const cityGroup = new THREE.Group();
      scene.add(cityGroup);

      const padGeo = new THREE.BoxGeometry(4.1, 0.08, 4.1);
      const treeTrunkGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.45, 7);
      const treeCrownGeo = new THREE.DodecahedronGeometry(0.34, 1);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
      const crownMat = new THREE.MeshStandardMaterial({
        color: cityProfile.treeColor,
        roughness: 0.8,
      });
      disposableGeos.push(padGeo, treeTrunkGeo, treeCrownGeo);
      disposableMats.push(trunkMat, crownMat);

      const treePositions = [];

      for (let gx = -3; gx <= 2; gx++) {
        for (let gz = -2; gz <= 2; gz++) {
          const cx = gx * 5.2 + 2.5;
          const cz = gz * 5.2;
          const r = seeded(gx * 19 + gz * 37 + citySeedOffset);

          const isParkBlock =
            (cityProfile.key === "brooklyn" && gx <= -2 && gz >= -1 && gz <= 1) ||
            (cityProfile.key === "montreal" && gx === 0 && gz === -1) ||
            r < 0.16;

          const pad = new THREE.Mesh(padGeo, isParkBlock ? parkMat : sidewalkMat);
          pad.position.set(cx, 0.05, cz);
          pad.receiveShadow = true;
          cityGroup.add(pad);

          if (isParkBlock) {
            treePositions.push(
              [cx - 1.2, cz - 1.1],
              [cx + 1.1, cz + 1.1],
              [cx - 1.0, cz + 1.2],
              [cx + 1.2, cz - 1.0]
            );
            continue;
          }

          const bCount = r > 0.55 ? 3 : 2;
          for (let b = 0; b < bCount; b++) {
            const br = seeded(gx * 41 + gz * 53 + b * 17 + citySeedOffset);
            const bw = 1.05 + br * 1.1;
            const bd = 1.05 + seeded(b * 23 + gx + citySeedOffset) * 1.05;
            const heightScale =
              cityProfile.key === "brooklyn" ? 2.8 : cityProfile.key === "boston" ? 2.2 : 3.2;
            const bh = 1.0 + br * heightScale;
            const ox = (b === 0 ? -0.9 : b === 1 ? 0.95 : 0) + (br - 0.5) * 0.25;
            const oz =
              (b === 2 ? 1.0 : -0.75) + (seeded(gz + b + citySeedOffset) - 0.5) * 0.25;
            const mat =
              buildingMats[(Math.abs(gx + gz + b) + citySeedOffset) % buildingMats.length];

            const bGroup = new THREE.Group();
            bGroup.position.set(cx + ox, 0.09, cz + oz);

            const podium = new THREE.Mesh(blockGeo, mat);
            podium.scale.set(bw + 0.16, 0.42, bd + 0.16);
            podium.position.y = 0.21;
            podium.castShadow = !isSoftwareGl;
            podium.receiveShadow = true;
            bGroup.add(podium);

            const tower = new THREE.Mesh(blockGeo, mat);
            tower.scale.set(bw, bh, bd);
            tower.position.y = 0.42 + bh / 2;
            tower.castShadow = !isSoftwareGl;
            tower.receiveShadow = true;
            bGroup.add(tower);

            const cap = new THREE.Mesh(blockGeo, roofMat);
            cap.scale.set(bw * 0.65, 0.2, bd * 0.65);
            cap.position.y = 0.42 + bh + 0.1;
            bGroup.add(cap);

            cityGroup.add(bGroup);
          }

          if (r > 0.35) {
            treePositions.push([cx - 1.8, cz + 1.8]);
          }
        }
      }

      if (treePositions.length > 0) {
        const trunks = new THREE.InstancedMesh(treeTrunkGeo, trunkMat, treePositions.length);
        const crowns = new THREE.InstancedMesh(treeCrownGeo, crownMat, treePositions.length);
        const dummy = new THREE.Object3D();
        const tint = new THREE.Color();

        treePositions.forEach(([tx, tz], i) => {
          const s = 0.85 + seeded(i * 11) * 0.35;
          dummy.position.set(tx, 0.3, tz);
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          trunks.setMatrixAt(i, dummy.matrix);

          dummy.position.set(tx, 0.7, tz);
          dummy.scale.set(s, s * 1.15, s);
          dummy.updateMatrix();
          crowns.setMatrixAt(i, dummy.matrix);

          tint.set(cityProfile.treeColor).offsetHSL(0, 0, (seeded(i * 7) - 0.5) * 0.08);
          crowns.setColorAt(i, tint);
        });
        trunks.computeBoundingSphere();
        crowns.computeBoundingSphere();
        scene.add(trunks, crowns);
      }
    }

    // Highlighted Venue Buildings & City-Center Reference Beacon
    const spotsGroup = new THREE.Group();
    scene.add(spotsGroup);

    const venueBaseMat = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.48,
      roughness: 0.35,
      metalness: 0.2,
    });
    const venueSelectedMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x9333ea,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.3,
    });
    const venueRingMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    });
    const routeArcMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
    });
    const venueRingGeo = new THREE.RingGeometry(0.95, 1.25, 32);
    disposableGeos.push(venueRingGeo);
    disposableMats.push(venueBaseMat, venueSelectedMat, venueRingMat, routeArcMat);

    // City origin reference beacon at true (originLat, originLng) -> world (0, 0)
    const userBeacon = new THREE.Group();
    userBeacon.position.set(0, 0.12, 0);
    const userConeGeo = new THREE.ConeGeometry(0.38, 0.9, 16);
    const userConeMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.38,
    });
    const userOrbGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const userOrbMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.75,
    });
    const userCone = new THREE.Mesh(userConeGeo, userConeMat);
    userCone.position.y = 0.45;
    userCone.rotation.x = Math.PI;
    const userOrb = new THREE.Mesh(userOrbGeo, userOrbMat);
    userOrb.position.y = 1.05;
    userBeacon.add(userCone, userOrb);
    userBeacon.visible = !mapGeo.isRegional;
    scene.add(userBeacon);
    disposableGeos.push(userConeGeo, userOrbGeo);
    disposableMats.push(userConeMat, userOrbMat);

    const venueMeshes = [];
    const arcGeos = [];

    const haitiXZ = latLngToMapXZ(
      HAITI_ORIGIN.lat,
      HAITI_ORIGIN.lng,
      mapGeo.originLat,
      mapGeo.originLng,
      mapGeo.metersPerUnit
    );

    const buildVenues = () => {
      while (spotsGroup.children.length) {
        spotsGroup.remove(spotsGroup.children[0]);
      }
      while (arcGeos.length) {
        arcGeos.pop().dispose();
      }
      venueMeshes.length = 0;
      spotWorldMapRef.current.clear();

      spotAnchorsRef.current.forEach(({ loc, x, z }) => {
        const vGroup = new THREE.Group();
        vGroup.position.set(x, 0.1, z);

        const building = new THREE.Mesh(blockGeo, venueBaseMat);
        building.scale.set(
          mapGeo.isRegional ? 0.95 : 1.55,
          mapGeo.isRegional ? 1.85 : 2.4,
          mapGeo.isRegional ? 0.95 : 1.55
        );
        building.position.y = mapGeo.isRegional ? 0.92 : 1.2;
        building.userData = { spot: loc };
        vGroup.add(building);

        const crown = new THREE.Mesh(blockGeo, venueSelectedMat);
        crown.scale.set(mapGeo.isRegional ? 0.65 : 1.1, 0.35, mapGeo.isRegional ? 0.65 : 1.1);
        crown.position.y = mapGeo.isRegional ? 2.0 : 2.55;
        crown.userData = { spot: loc };
        vGroup.add(crown);

        const halo = new THREE.Mesh(venueRingGeo, venueRingMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.05;
        vGroup.add(halo);

        const anchorPoint = new THREE.Object3D();
        anchorPoint.position.set(0, mapGeo.isRegional ? 2.4 : 3.05, 0);
        vGroup.add(anchorPoint);

        spotsGroup.add(vGroup);
        venueMeshes.push({ loc, building, crown, halo, anchorPoint });
        spotWorldMapRef.current.set(loc._id, new THREE.Vector3(x, 0.5, z));

        if (mapGeo.isRegional) {
          const start = new THREE.Vector3(haitiXZ.x, 0.4, haitiXZ.z);
          const end = new THREE.Vector3(x, 0.4, z);
          const mid = start.clone().add(end).multiplyScalar(0.5);
          mid.y = Math.max(2.2, start.distanceTo(end) * 0.25);
          const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
          const arcGeo = new THREE.TubeGeometry(curve, 24, 0.055, 6, false);
          arcGeos.push(arcGeo);
          spotsGroup.add(new THREE.Mesh(arcGeo, routeArcMat));
        }
      });
    };
    buildVenues();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointerHover = 0;

    const onPointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(spotsGroup.children, true);
      if (hits.length > 0 && hits[0].object?.userData?.spot) {
        setSelectedPlaceRef.current(hits[0].object.userData.spot);
      }
    };
    const onPointerMove = (e) => {
      const now = performance.now();
      if (now - lastPointerHover < 50) return;
      lastPointerHover = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(_groundPlane, _cursorIntersect)) {
        if (Math.abs(_cursorIntersect.x) <= 27 && Math.abs(_cursorIntersect.z) <= 27) {
          const geoPt = mapXZToLatLng(
            _cursorIntersect.x,
            _cursorIntersect.z,
            mapGeo.originLat,
            mapGeo.originLng,
            mapGeo.metersPerUnit
          );
          setCursorCoords(geoPt);
        } else {
          setCursorCoords(null);
        }
      }
    };
    const onPointerLeave = () => setCursorCoords(null);

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastOverlaySync = 0;
    let lastAnchorsRef = spotAnchorsRef.current;

    const tick = (now = 0) => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);

      if (lastAnchorsRef !== spotAnchorsRef.current) {
        lastAnchorsRef = spotAnchorsRef.current;
        buildVenues();
      }

      venueMeshes.forEach((vm) => {
        const isSel = vm.loc._id === selectedIdRef.current;
        vm.building.material = isSel ? venueSelectedMat : venueBaseMat;
        vm.halo.visible = isSel;
      });

      if (cameraGoalRef.current) {
        const { camPos, targetPos } = cameraGoalRef.current;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camPos.x, 4.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camPos.y, 4.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camPos.z, 4.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetPos.x, 4.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetPos.y, 4.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetPos.z, 4.5, delta);

        if (
          camera.position.distanceTo(camPos) < 0.08 &&
          controls.target.distanceTo(targetPos) < 0.08
        ) {
          cameraGoalRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (now - lastOverlaySync > 33) {
        lastOverlaySync = now;
        const w = container.clientWidth || width;
        const h = container.clientHeight || height;

        const nextPins = venueMeshes.map(({ loc, anchorPoint }) => {
          anchorPoint.getWorldPosition(_worldPos);
          _projVec.copy(_worldPos).project(camera);
          return {
            loc,
            x: ((_projVec.x + 1) / 2) * w,
            y: (-(_projVec.y - 1) / 2) * h,
            visible:
              _projVec.z < 1 &&
              _projVec.x >= -1.15 &&
              _projVec.x <= 1.15 &&
              _projVec.y >= -1.15 &&
              _projVec.y <= 1.15,
          };
        });
        setProjectedPins(nextPins);

        if (!mapGeo.isRegional) {
          userBeacon.getWorldPosition(_worldPos);
          _worldPos.y += 1.45;
          _projVec.copy(_worldPos).project(camera);
          setUserPinScreen({
            x: ((_projVec.x + 1) / 2) * w,
            y: (-(_projVec.y - 1) / 2) * h,
            visible: _projVec.z < 1,
          });
          setHaitiPinScreen(null);
        } else {
          setUserPinScreen(null);
          if (haitiAnchor) {
            haitiAnchor.getWorldPosition(_worldPos);
            _projVec.copy(_worldPos).project(camera);
            setHaitiPinScreen({
              x: ((_projVec.x + 1) / 2) * w,
              y: (-(_projVec.y - 1) / 2) * h,
              visible: _projVec.z < 1,
            });
          }
        }

        const az = Math.atan2(
          camera.position.x - controls.target.x,
          camera.position.z - controls.target.z
        );
        setCompassDeg(THREE.MathUtils.radToDeg(az));
      }

      if (isSoftwareGl) {
        frameId = scheduleAfterDraw(renderer, () => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(() => tick(performance.now()), 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener("start", cancelGoal);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      arcGeos.forEach((g) => g.dispose());
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTexs.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [cityProfile, mapGeo]);

  useEffect(() => {
    if (!selectedPlace?._id) return;
    const worldPt = spotWorldMapRef.current.get(selectedPlace._id);
    if (!worldPt) return;
    const offsetCam = mapGeo.isRegional
      ? new THREE.Vector3(worldPt.x + 11, 20, worldPt.z + 18)
      : new THREE.Vector3(worldPt.x + 12.5, 14.5, worldPt.z + 15.5);
    cameraGoalRef.current = {
      targetPos: new THREE.Vector3(worldPt.x, 0.8, worldPt.z),
      camPos: offsetCam,
    };
  }, [selectedPlace?._id, mapGeo.isRegional]);

  const handleResetNorth = () => {
    cameraGoalRef.current = {
      targetPos: new THREE.Vector3(0, 0.5, 0),
      camPos: mapGeo.isRegional
        ? new THREE.Vector3(14, 29, 32)
        : new THREE.Vector3(15.5, 17.5, 22),
    };
  };

  const handleRecenterCity = () => {
    cameraGoalRef.current = {
      targetPos: new THREE.Vector3(0, 0.5, 0),
      camPos: mapGeo.isRegional
        ? new THREE.Vector3(6, 22, 24)
        : new THREE.Vector3(10.5, 13.5, 14.5),
    };
  };

  const scaleBarLabel = mapGeo.isRegional
    ? `${Math.round((4 * mapGeo.metersPerUnit) / 1000)} km`
    : `${Math.round(4 * mapGeo.metersPerUnit)} m`;

  const displayLat = cursorCoords?.lat ?? selectedPlace?.latitude ?? mapGeo.originLat;
  const displayLng = cursorCoords?.lng ?? selectedPlace?.longitude ?? mapGeo.originLng;

  return (
    <div
      className="relative w-full h-full min-h-[500px] rounded-2xl overflow-hidden border border-neutral-300/80"
      style={{ backgroundColor: mapGeo.isRegional ? "#0a203b" : cityProfile.skyColor }}
    >
      <div ref={mountRef} className="w-full h-full absolute inset-0" />

      {/* Top Floating Category Pills + Real-Coordinate City Pill & Switcher */}
      <div className="absolute top-3.5 inset-x-3.5 z-20 flex flex-col gap-2 pointer-events-none">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pointer-events-auto">
            {categoryCounts.map(({ label, count }) => {
              const active = activeCategory === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveCategory(label)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-white text-neutral-950 border-white"
                      : "bg-[#14171d]/90 text-white border-white/20 hover:bg-[#14171d]"
                  }`}
                >
                  <span>{label}</span>
                  {label !== "All" && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full font-mono tabular-nums text-[10px] font-semibold ${
                        active
                          ? "bg-neutral-950 text-white"
                          : "bg-white text-neutral-950"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenGlobe}
            title="Inspect on 3D Globe"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#14171d]/92 text-white border border-white/20 text-xs font-medium whitespace-nowrap shrink-0 pointer-events-auto hover:bg-neutral-950 transition-colors cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-sky-400" />
            <span>{cityProfile.name}</span>
            <span className="font-mono tabular-nums text-[11px] text-sky-300">
              {formatLatLng(cityProfile.lat, cityProfile.lng, 2)}
            </span>
          </button>
        </div>

        {/* Checked City Quick-Switch Row */}
        {onSelectCity && (
          <div className="flex items-center gap-1.5 overflow-x-auto pointer-events-auto">
            {QUICK_CITIES.map((city) => {
              const checked = city.toLowerCase() === cityName.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    checked
                      ? "bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-sm"
                      : "bg-white/95 text-neutral-800 border-neutral-200 hover:bg-white"
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* City Real-Coordinate Center Pin */}
      {userPinScreen?.visible && (
        <div
          style={{
            transform: `translate(${userPinScreen.x}px, ${userPinScreen.y}px) translate(-50%, -100%)`,
          }}
          className="absolute top-0 left-0 z-10 pointer-events-none flex flex-col items-center"
        >
          <span className="px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[11px] font-semibold shadow-md whitespace-nowrap">
            {cityProfile.name} · {formatLatLng(mapGeo.originLat, mapGeo.originLng, 2)}
          </span>
          <div className="mt-1 w-6 h-6 rounded-full border-2 border-white bg-[#1D4ED8] text-white flex items-center justify-center shadow-lg">
            <MapPin className="w-3 h-3" />
          </div>
        </div>
      )}

      {/* Haiti Origin Pin in All Cities Regional Mode */}
      {haitiPinScreen?.visible && (
        <div
          style={{
            transform: `translate(${haitiPinScreen.x}px, ${haitiPinScreen.y}px) translate(-50%, -100%)`,
          }}
          className="absolute top-0 left-0 z-10 pointer-events-none flex flex-col items-center"
        >
          <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-semibold shadow-md whitespace-nowrap">
            Port-au-Prince, Haiti · {formatLatLng(HAITI_ORIGIN.lat, HAITI_ORIGIN.lng, 2)}
          </span>
        </div>
      )}

      {/* Floating 3D-Projected Spot Callout Cards (with Real Coordinates!) */}
      {projectedPins.map(({ loc, x, y, visible }) => {
        if (!visible) return null;
        const isSelected = selectedPlace?._id === loc._id;
        const { Icon, bg, ring } = CATEGORY_ICON(loc.speciality);
        const reviewCount = (loc.comments?.length || 0) + 3;

        return (
          <button
            key={loc._id}
            type="button"
            onClick={() => setSelectedPlace(loc)}
            style={{
              transform: `translate(${x}px, ${y}px) translate(-50%, -100%)`,
            }}
            className={`absolute top-0 left-0 group text-left cursor-pointer transition-transform duration-150 focus-visible:outline-none ${
              isSelected ? "z-20 scale-105" : "z-10 hover:z-20 hover:scale-105"
            }`}
          >
            <div
              className={`relative flex items-center gap-2.5 pl-2.5 pr-3.5 py-2 rounded-2xl border shadow-xl max-w-[250px] ${
                isSelected
                  ? "bg-[#111318]/95 text-white border-violet-400/80 ring-2 ring-violet-400/40"
                  : "bg-[#1b2220]/92 text-white border-white/20 hover:bg-[#111318]"
              }`}
            >
              <div
                className={`-ml-5 w-8 h-8 rounded-full ${bg} ring-4 ${ring} text-white flex items-center justify-center shadow-md shrink-0`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <img
                src={loc.image}
                alt={loc.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-white/30 shrink-0"
              />

              <div className="min-w-0 flex-1">
                <p className="font-display text-xs font-semibold text-white truncate">
                  {loc.name}
                </p>
                <p className="font-mono tabular-nums text-[10px] text-sky-300 truncate">
                  {formatLatLng(loc.latitude, loc.longitude, 3)}
                </p>
              </div>

              {isSelected && (
                <div className="hidden sm:flex items-center -space-x-1.5 pl-1 shrink-0">
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-neutral-950 text-[9px] font-bold flex items-center justify-center border border-[#111318]">
                    N
                  </span>
                  <span className="w-5 h-5 rounded-full bg-white text-neutral-950 font-mono text-[9px] font-bold flex items-center justify-center border border-[#111318]">
                    +{reviewCount}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-center">
              <div
                className={`w-2.5 h-2.5 rotate-45 -mt-1.5 border-r border-b ${
                  isSelected
                    ? "bg-[#111318] border-violet-400/80"
                    : "bg-[#1b2220] border-white/20"
                }`}
              />
            </div>
          </button>
        );
      })}

      {/* Bottom-Left Live Coordinate & Metric Scale HUD */}
      <div className="hidden sm:flex items-center gap-3 absolute left-4 bottom-20 z-20 px-3 py-1.5 rounded-xl bg-[#14171d]/92 text-white border border-white/15 shadow-lg pointer-events-none">
        <span className="font-mono tabular-nums text-[11px] text-sky-300">
          {cursorCoords ? "Cursor: " : ""}
          {formatLatLng(displayLat, displayLng, 4)}
        </span>
        <span className="text-white/25">|</span>
        <div className="flex items-center gap-1.5">
          <div className="w-10 h-1.5 border-b-2 border-x-2 border-white/75" />
          <span className="font-mono tabular-nums text-[10px] text-slate-300">
            {scaleBarLabel}
          </span>
        </div>
      </div>

      {/* Right-Edge Compass & Recenter Controls */}
      <div className="absolute right-4 bottom-20 z-20 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={handleResetNorth}
          title="Reset compass north"
          aria-label="Reset compass north"
          className="w-11 h-11 rounded-full bg-white text-neutral-950 shadow-lg border border-neutral-200 flex flex-col items-center justify-center hover:bg-neutral-100 transition-colors cursor-pointer"
        >
          <span className="text-[10px] font-bold leading-none">N</span>
          <Compass
            className="w-4 h-4 text-rose-500 transition-transform duration-150"
            style={{ transform: `rotate(${compassDeg}deg)` }}
          />
        </button>

        <button
          type="button"
          onClick={handleRecenterCity}
          title={`Recenter on ${cityProfile.name}`}
          aria-label={`Recenter on ${cityProfile.name}`}
          className="w-11 h-11 rounded-full bg-[#14171d]/90 text-white shadow-lg border border-white/20 flex items-center justify-center hover:bg-[#14171d] transition-colors cursor-pointer"
        >
          <Navigation className="w-4 h-4" />
        </button>
      </div>

      {!locations.length && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="px-4 py-2.5 rounded-xl bg-[#14171d]/92 text-white text-xs border border-white/15 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>No spots match this category in {cityProfile.name}.</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CityMap3D;
