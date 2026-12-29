import * as THREE from 'three';
import { ClassId, PetId, PlayerAppearance } from './types';
import { PET_DEFS } from './data';
import { createSailTexture, createStoneTexture, createWoodTexture } from './textures';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponGroup: THREE.Group;
  weaponAura: THREE.Mesh;
  hatGroup: THREE.Group;
  fruitAura: THREE.Mesh;
  accessoryMesh: THREE.Mesh;
  shirtMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  bootsMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
  weaponBladeMat: THREE.MeshStandardMaterial;
}

export function buildCharacterModel(
  classId: ClassId,
  appearance: PlayerAppearance,
  contactShadowTex: THREE.CanvasTexture,
  isEnemy = false,
): CharacterRig {
  const root = new THREE.Group();

  // Contact shadow disc grounded at y=0.04
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 2.0),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.65 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const skinMat = new THREE.MeshStandardMaterial({ color: isEnemy ? '#d4a373' : '#f1c29b', roughness: 0.68, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: appearance.shirtColor, roughness: 0.72, metalness: 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: appearance.pantsColor, roughness: 0.78, metalness: 0.04 });
  const bootsMat = new THREE.MeshStandardMaterial({ color: appearance.bootsColor, roughness: 0.45, metalness: 0.15 });
  const hatMat = new THREE.MeshStandardMaterial({ color: appearance.hatColor || '#eab308', roughness: 0.65, metalness: 0.1 });
  const weaponBladeMat = new THREE.MeshStandardMaterial({
    color: appearance.weaponColor,
    roughness: 0.18,
    metalness: 0.88,
    emissive: '#000000',
    emissiveIntensity: 0,
  });

  const body = new THREE.Group();
  root.add(body);

  // Legs (bottom-center pivot sits flush at y=0)
  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.72, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.48, 8), pantsMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    g.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.38), bootsMat);
    boot.position.set(0, -0.58, 0.06);
    boot.castShadow = true;
    g.add(boot);
    return g;
  };
  const leftLeg = makeLeg(-0.22);
  const rightLeg = makeLeg(0.22);
  body.add(leftLeg, rightLeg);

  // Torso (tapered pirate tunic)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 0.88, 10), shirtMat);
  torso.position.y = 1.16;
  torso.castShadow = true;
  body.add(torso);

  // Belt sash & brass buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.42, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.55, metalness: 0.15 }),
  );
  belt.position.y = 0.84;
  body.add(belt);
  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, 0.08),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.22, metalness: 0.9 }),
  );
  buckle.position.set(0, 0.84, 0.39);
  body.add(buckle);

  // Accessory pendant
  const accessoryMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 0.7, metalness: 0.9, roughness: 0.15 }),
  );
  accessoryMesh.position.set(0, 1.38, 0.42);
  accessoryMesh.visible = appearance.hasAccessory;
  body.add(accessoryMesh);

  // Head (expressive stylized chibi proportions inspired by Hải Tặc Tí Hon)
  const head = new THREE.Group();
  head.position.set(0, 1.92, 0);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), skinMat);
  skull.scale.set(1, 0.96, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: isEnemy ? '#fef08a' : '#0f172a' });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
  leftEye.position.set(-0.14, 0.02, 0.36);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
  rightEye.position.set(0.14, 0.02, 0.36);
  head.add(leftEye, rightEye);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.43, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
    new THREE.MeshStandardMaterial({ color: isEnemy ? '#1e293b' : '#292524', roughness: 0.85 }),
  );
  hair.position.y = 0.06;
  head.add(hair);

  // Hat group (visible when sombrero equipped)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.34, 0);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.08, 16), hatMat);
  brim.castShadow = true;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.32, 12), hatMat);
  crown.position.y = 0.16;
  crown.castShadow = true;
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.425, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.6 }),
  );
  ribbon.position.y = 0.08;
  hatGroup.add(brim, crown, ribbon);
  hatGroup.visible = Boolean(appearance.hatColor);
  head.add(hatGroup);

  // Arms
  const makeArm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 1.48, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.38, 8), shirtMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    g.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat);
    hand.position.y = -0.42;
    g.add(hand);
    return g;
  };
  const leftArm = makeArm(-0.56);
  const rightArm = makeArm(0.56);
  body.add(leftArm, rightArm);

  // Weapon group attached to right hand
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.42, 0.08);
  rightArm.add(weaponGroup);

  const gripMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.75 });
  const guardMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25, metalness: 0.85 });

  let auraPosY = 0.65;
  let auraScale: [number, number, number] = [0.16, 1.25, 0.16];

  if (classId === 'espadachin') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8), gripMat);
    hilt.rotation.x = Math.PI / 2;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.12), guardMat);
    guard.position.set(0, 0, 0.16);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 1.55), weaponBladeMat);
    blade.position.set(0, 0, 0.94);
    blade.castShadow = true;
    weaponGroup.add(hilt, guard, blade);
    auraPosY = 0;
    auraScale = [0.18, 0.25, 1.65];
  } else if (classId === 'pugilista') {
    const gauntletR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.36), weaponBladeMat);
    gauntletR.position.set(0, 0, 0.08);
    weaponGroup.add(gauntletR);
    const gauntletL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.36), weaponBladeMat);
    gauntletL.position.set(0, -0.42, 0.08);
    leftArm.add(gauntletL);
    auraPosY = 0;
    auraScale = [0.44, 0.44, 0.44];
  } else if (classId === 'tirador') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.65), gripMat);
    stock.position.set(0, 0, 0.12);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.15, 8), weaponBladeMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, 0.68);
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12), guardMat);
    muzzle.position.set(0, 0.04, 1.24);
    weaponGroup.add(stock, barrel, muzzle);
    auraPosY = 0.04;
    auraScale = [0.18, 0.18, 1.2];
  } else if (classId === 'cocinero') {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.07, 12), weaponBladeMat);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(0, 0, 0.26);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), gripMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, 0.05);
    weaponGroup.add(pan, handle);
    auraPosY = 0;
    auraScale = [0.36, 0.36, 0.18];
  } else {
    // Navegante clima staff
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.85, 8), weaponBladeMat);
    staff.rotation.x = Math.PI / 2.2;
    staff.position.set(0, 0.12, 0.52);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.9, roughness: 0.15 }),
    );
    orb.position.set(0, 0.26, 1.38);
    weaponGroup.add(staff, orb);
    auraPosY = 0.26;
    auraScale = [0.28, 0.28, 0.28];
  }

  // Weapon upgrade glow (+5 to +10)
  const weaponAura = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 10, 8),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  weaponAura.scale.set(auraScale[0], auraScale[1], auraScale[2]);
  weaponAura.position.set(0, auraPosY, classId === 'navegante' ? 1.38 : classId === 'espadachin' ? 0.94 : 0.28);
  weaponAura.visible = appearance.weaponUpgrade >= 5;
  weaponGroup.add(weaponAura);

  // Devil Fruit aura ring around player feet
  const fruitAura = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({
      color: appearance.fruitColor || '#f97316',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  fruitAura.rotation.x = Math.PI / 2;
  fruitAura.position.y = 0.16;
  fruitAura.visible = Boolean(appearance.fruitColor);
  root.add(fruitAura);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponGroup,
    weaponAura,
    hatGroup,
    fruitAura,
    accessoryMesh,
    shirtMat,
    pantsMat,
    bootsMat,
    hatMat,
    weaponBladeMat,
  };
}

export function applyCharacterAppearance(rig: CharacterRig, app: PlayerAppearance) {
  rig.shirtMat.color.set(app.shirtColor);
  rig.pantsMat.color.set(app.pantsColor);
  rig.bootsMat.color.set(app.bootsColor);
  rig.hatGroup.visible = Boolean(app.hatColor);
  if (app.hatColor) rig.hatMat.color.set(app.hatColor);
  rig.accessoryMesh.visible = app.hasAccessory;

  rig.weaponBladeMat.color.set(app.weaponColor);
  const upg = app.weaponUpgrade || 0;
  if (upg >= 8) {
    rig.weaponBladeMat.emissive.set('#fbbf24');
    rig.weaponBladeMat.emissiveIntensity = 0.85;
    (rig.weaponAura.material as THREE.MeshBasicMaterial).color.set('#fbbf24');
    (rig.weaponAura.material as THREE.MeshBasicMaterial).opacity = 0.52;
    rig.weaponAura.visible = true;
  } else if (upg >= 5) {
    rig.weaponBladeMat.emissive.set('#38bdf8');
    rig.weaponBladeMat.emissiveIntensity = 0.55;
    (rig.weaponAura.material as THREE.MeshBasicMaterial).color.set('#38bdf8');
    (rig.weaponAura.material as THREE.MeshBasicMaterial).opacity = 0.36;
    rig.weaponAura.visible = true;
  } else {
    rig.weaponBladeMat.emissive.set('#000000');
    rig.weaponBladeMat.emissiveIntensity = 0;
    rig.weaponAura.visible = false;
  }

  rig.fruitAura.visible = Boolean(app.fruitColor);
  if (app.fruitColor) {
    (rig.fruitAura.material as THREE.MeshBasicMaterial).color.set(app.fruitColor);
  }
}

export interface ShipModel {
  root: THREE.Group;
  sailMat: THREE.MeshStandardMaterial;
  flagMat: THREE.MeshStandardMaterial;
}

export function buildShipModel(sailColor: string, anisotropy: number): ShipModel {
  const root = new THREE.Group();
  const woodTex = createWoodTexture(anisotropy, '#6d4323');
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78, metalness: 0.06 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#d4a24c', roughness: 0.3, metalness: 0.82 });
  const deckMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(anisotropy, '#a07243'), roughness: 0.82 });

  // Curved hull base
  const hullGeo = new THREE.BoxGeometry(3.8, 1.5, 8.6);
  const pos = hullGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const y = pos.getY(i);
    if (z > 2.2) {
      const f = (z - 2.2) / 2.1;
      pos.setX(i, pos.getX(i) * Math.max(0.18, 1 - f * 0.85));
    }
    if (y < 0) {
      pos.setX(i, pos.getX(i) * 0.72);
    }
  }
  hullGeo.computeVertexNormals();
  const hull = new THREE.Mesh(hullGeo, darkWoodMat);
  hull.position.y = 0.25;
  hull.castShadow = true;
  hull.receiveShadow = true;
  root.add(hull);

  // Deck surface
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 6.4), deckMat);
  deck.position.set(0, 1.02, -0.4);
  deck.receiveShadow = true;
  root.add(deck);

  // Raised stern cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.2, 2.2), darkWoodMat);
  cabin.position.set(0, 1.55, -2.7);
  cabin.castShadow = true;
  root.add(cabin);

  const sternTrim = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.14, 2.35), trimMat);
  sternTrim.position.set(0, 2.18, -2.7);
  root.add(sternTrim);

  // Bowsprit
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 3.6, 8), darkWoodMat);
  bowsprit.rotation.x = Math.PI / 2.4;
  bowsprit.position.set(0, 1.35, 4.9);
  root.add(bowsprit);

  // Mast & crow's nest
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 7.6, 10), darkWoodMat);
  mast.position.set(0, 4.5, 0.2);
  mast.castShadow = true;
  root.add(mast);

  const nest = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.55, 10), darkWoodMat);
  nest.position.set(0, 6.8, 0.2);
  root.add(nest);

  // Cross yardarm
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.4, 8), darkWoodMat);
  yard.rotation.z = Math.PI / 2;
  yard.position.set(0, 5.4, 0.2);
  root.add(yard);

  // Billowing sail
  const sailGeo = new THREE.PlaneGeometry(4.8, 3.8, 8, 6);
  const sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const sy = sp.getY(i);
    const bulge = Math.cos((sy / 1.9) * (Math.PI / 2)) * 0.72;
    sp.setZ(i, bulge);
  }
  sailGeo.computeVertexNormals();
  const sailMat = new THREE.MeshStandardMaterial({
    map: createSailTexture(sailColor, anisotropy),
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const sail = new THREE.Mesh(sailGeo, sailMat);
  sail.position.set(0, 3.55, 0.45);
  sail.castShadow = true;
  root.add(sail);

  // Top pennant flag
  const flagMat = new THREE.MeshStandardMaterial({ color: sailColor, roughness: 0.8, side: THREE.DoubleSide });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.75), flagMat);
  flag.position.set(0.8, 8.1, 0.2);
  root.add(flag);

  // Brass lanterns
  const lanternMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 1.2, roughness: 0.2 });
  const l1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), lanternMat);
  l1.position.set(-1.3, 2.45, -3.5);
  const l2 = l1.clone();
  l2.position.x = 1.3;
  root.add(l1, l2);

  return { root, sailMat, flagMat };
}

export function buildPetModel(petId: PetId): THREE.Group {
  const def = PET_DEFS[petId];
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: def.primaryColor, roughness: 0.48, metalness: 0.12 });
  const accMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.4, metalness: 0.18 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });

  if (petId === 'loro_dorado') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), mainMat);
    body.scale.set(0.9, 1.1, 1.2);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.28), accMat);
    wingL.position.set(-0.38, 0.05, 0);
    const wingR = wingL.clone();
    wingR.position.x = 0.38;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.08, 0.42);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 6), accMat);
    tail.rotation.x = -Math.PI / 2.2;
    tail.position.set(0, -0.05, -0.45);
    g.add(body, wingL, wingR, beak, tail);
  } else if (petId === 'mini_kraken') {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), mainMat);
    head.position.y = 0.2;
    g.add(head);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 6), accMat);
      tent.rotation.x = Math.PI;
      tent.position.set(Math.cos(a) * 0.24, -0.14, Math.sin(a) * 0.24);
      g.add(tent);
    }
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    e1.position.set(-0.12, 0.2, 0.32);
    const e2 = e1.clone();
    e2.position.x = 0.12;
    g.add(e1, e2);
  } else {
    // Cachorro Marino / Zorro Ígneo
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.62), mainMat);
    torso.position.y = 0.32;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mainMat);
    head.position.set(0, 0.56, 0.34);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), accMat);
    earL.position.set(-0.16, 0.82, 0.3);
    const earR = earL.clone();
    earR.position.x = 0.16;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 6), accMat);
    tail.rotation.x = -Math.PI / 3;
    tail.position.set(0, 0.52, -0.44);
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
    e1.position.set(-0.1, 0.58, 0.58);
    const e2 = e1.clone();
    e2.position.x = 0.1;
    g.add(torso, head, earL, earR, tail, e1, e2);
  }
  return g;
}

export function buildPalmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7c5332', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2f8f46', roughness: 0.72, side: THREE.DoubleSide });

  let prevY = 0;
  let prevX = 0;
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.32 - i * 0.03, 0.38 - i * 0.03, 1.35, 7), trunkMat);
    seg.position.set(prevX, prevY + 0.65, 0);
    seg.rotation.z = -0.06 * i;
    seg.castShadow = true;
    g.add(seg);
    prevY += 1.22;
    prevX += 0.1 * i;
  }

  const crown = new THREE.Group();
  crown.position.set(prevX, prevY + 0.1, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.58, 3.3, 4), leafMat);
    frond.rotation.z = Math.PI / 2.6;
    frond.rotation.y = a;
    frond.position.set(Math.cos(a) * 1.35, -0.15, Math.sin(a) * 1.35);
    frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

export function buildCottage(anisotropy: number, roofColor = '#b45309'): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f3e9d2', roughness: 0.88 });
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(anisotropy, '#6d4323'), roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.7, 5.4), new THREE.MeshStandardMaterial({ map: createStoneTexture(anisotropy), roughness: 0.88 }));
  base.position.y = 0.35;
  base.receiveShadow = true;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.8, 5.0), wallMat);
  walls.position.y = 2.6;
  walls.castShadow = true;
  walls.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.8, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.85;
  roof.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.1, 0.16), woodMat);
  door.position.set(0, 1.75, 2.52);
  const winMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 0.45, roughness: 0.25 });
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.16), winMat);
  w1.position.set(-1.9, 2.7, 2.52);
  const w2 = w1.clone();
  w2.position.x = 1.9;
  g.add(base, walls, roof, door, w1, w2);
  return g;
}

export function buildMarineFortress(anisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: createStoneTexture(anisotropy, '#cbd5e1'), roughness: 0.82 });
  const navyMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.55 });

  const keep = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 12), stoneMat);
  keep.position.y = 5;
  keep.castShadow = true;
  keep.receiveShadow = true;
  g.add(keep);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(9.5, 6.5, 8.5), stoneMat);
  upper.position.y = 13.2;
  upper.castShadow = true;
  g.add(upper);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.9, 9.6), roofMat);
  roof.position.y = 16.9;
  g.add(roof);

  // Corner turrets
  for (const sx of [-6.8, 6.8]) {
    for (const sz of [-5.8, 5.8]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 12.2, 10), stoneMat);
      tower.position.set(sx, 6.1, sz);
      tower.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.2, 10), navyMat);
      cap.position.set(sx, 13.2, sz);
      g.add(tower, cap);
    }
  }

  // Marine banner
  const banner = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 0.25), navyMat);
  banner.position.set(0, 7.6, 6.15);
  g.add(banner);
  return g;
}

export function buildDesertRuin(anisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const sandStone = new THREE.MeshStandardMaterial({ map: createStoneTexture(anisotropy, '#d4a373'), roughness: 0.88 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.28, metalness: 0.85 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10, 1.4, 10), sandStone);
  plinth.position.y = 0.7;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.1, 13.5, 4), sandStone);
  obelisk.rotation.y = Math.PI / 4;
  obelisk.position.y = 8.1;
  obelisk.castShadow = true;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.1, 4), goldMat);
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 15.8;
  g.add(plinth, obelisk, tip);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 6.2 - (i % 2) * 1.4, 8), sandStone);
    pil.position.set(Math.cos(a) * 6.5, (6.2 - (i % 2) * 1.4) / 2, Math.sin(a) * 6.5);
    pil.castShadow = true;
    g.add(pil);
  }
  return g;
}

export function buildForgeProp(anisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: createStoneTexture(anisotropy, '#475569'), roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.35, metalness: 0.85 });
  const fireMat = new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 1.4, roughness: 0.3 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 1.8), stoneMat);
  base.position.y = 0.55;
  const coals = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 1.1), fireMat);
  coals.position.y = 1.15;
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.6), ironMat);
  anvil.position.set(2.1, 0.55, 0.4);
  const anvilBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.4, 8), new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.9 }));
  anvilBase.position.set(2.1, 0.2, 0.4);
  g.add(base, coals, anvil, anvilBase);
  return g;
}

export function buildDock(anisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(anisotropy, '#7c5332'), roughness: 0.82 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#4a2f19', roughness: 0.9 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 1.2 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 24), woodMat);
  deck.position.y = 0.9;
  deck.receiveShadow = true;
  deck.castShadow = true;
  g.add(deck);

  for (let z = -10; z <= 10; z += 5) {
    for (const x of [-3.2, 3.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 8), postMat);
      post.position.set(x, 0.2, z);
      g.add(post);
      if (z === 10 || z === 0) {
        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), lanternMat);
        lamp.position.set(x, 2.2, z);
        g.add(lamp);
      }
    }
  }
  return g;
}
