// ==========================================
// 1. 全域變數宣告區
// ==========================================
let threeScene;            // Three.js 主 3D 場景容器
let camera;                // Three.js 主透視攝影機
let renderer;              // Three.js 主 WebGL 渲染器
let waterMesh;             // 淡藍色水面網格
let animatedActors = [];   // 儲存沿多點路徑移動的島民、單車、汽車與水上玩家
let bridgeProfiles = [];   // 儲存兩座跨海粉色欄杆巨橋高度曲線資料
let floatingClouds = [];   // 儲存空中漂浮雲朵群組
let spinningOrnaments = [];// 儲存旋轉浮動裝飾物
let bridgeLights = [];       // 儲存跨海橋燈飾
let bandLights = [];         // 儲存市區樂團舞台燈飾
let bandPerformers = [];     // 儲存市區樂團團員
let ferrisWheelRotor;      // 儲存市區摩天輪轉盤群組
let ferrisCabins = [];       // 儲存摩天輪各吊廂 mesh，供玩家搭乘
let dolphins = [];           // 儲存海豚群組
let seaCreatures = [];       // 儲存海龜、水母、蝠魟群組
let slideSwimmers = [];      // 儲存滑水道 NPC 動畫資料
let cruiseShip;            // 儲存海上豪華郵輪群組
let obstacleColliders = [];// 儲存所有不可穿過的障礙物
let clickableVillagers = []; // 儲存可點擊開啟日常問候對話的島民

// 5 個集章點與生活常識四選一考題資料
let stampSpots = [];
let activeStampSpot = null;
const STAMP_DEFINITIONS = [
  {
    id: 'stamp-1',
    label: '沙灘章',
    x: -18.2,
    z: 16.0,
    question: '切洋蔥時容易流眼淚，下列哪一種做法最能減少刺激氣體飄向眼睛？',
    options: [
      'A. 將洋蔥先冷藏或泡冰水後再切',
      'B. 用吹風機對著砧板吹熱風',
      'C. 切之前先用熱水把洋蔥煮熟',
      'D. 在完全密閉的保鮮盒裡用力拍扁'
    ],
    answerIndex: 0
  },
  {
    id: 'stamp-2',
    label: '海橋章',
    x: -9.8,
    z: 8.6,
    question: '吃香蕉時如果發現香蕉還沒熟透、偏硬微澀，放在室溫下哪種做法可以加速催熟？',
    options: [
      'A. 立刻丟進冷凍庫冰鎮',
      'B. 和蘋果或熟香蕉放在一起',
      'C. 泡在鹽水裡靜置兩小時',
      'D. 用保鮮膜緊緊包住並照紫外線燈'
    ],
    answerIndex: 1
  },
  {
    id: 'stamp-3',
    label: '市區章',
    x: -2.2,
    z: 1.8,
    question: '衣服不小心沾到原子筆墨水或油漬時，下列哪種處理方式較適當？',
    options: [
      'A. 立刻用滾燙熱水大力刷洗',
      'B. 放進微波爐加熱烘乾',
      'C. 先用酒精或中性洗劑局部輕點測試',
      'D. 直接用漂白水浸泡整件彩色衣物'
    ],
    answerIndex: 2
  },
  {
    id: 'stamp-4',
    label: '摩天輪章',
    x: 2.2,
    z: -2.0,
    question: '家裡煮開水或熱湯時，若水壺外鍋出現白色水垢，日常清潔常會搭配哪種材料？',
    options: [
      'A. 食用白醋或檸檬酸水溶液',
      'B. 沙拉油或凡士林',
      'C. 洗衣粉加細沙',
      'D. 玻璃清潔劑直接噴灑'
    ],
    answerIndex: 0
  },
  {
    id: 'stamp-5',
    label: '城堡章',
    x: 19.5,
    z: -16.5,
    question: '冰箱冷藏室放置食物時，下列哪一項做法最有助於維持食材新鮮與冷氣循環？',
    options: [
      'A. 把食物塞滿整個冰箱不留空隙',
      'B. 剛起鍋滾燙的湯鍋直接蓋緊放進去',
      'C. 生熟食分層密封擺放，不擋出風口',
      'D. 頻繁打開冰箱門確認裡面還有什麼'
    ],
    answerIndex: 2
  }
];

// 旁側正方形即時形象展示視窗變數
let previewScene;
let previewCamera;
let previewRenderer;
let previewRig = null;
let previewYaw = 0.45;
let isPreviewDragging = false;
let previewPrevX = 0;

// 玩家自訂外觀與狀態變數
let playerConfig = {
  nickname: '小島旅人',
  shirtColor: '#ff70a6',
  hairColor: '#3d2c2e',
  hasHat: true,
  hasBackpack: true,
  hasPet: true,
  hasFishingRod: true
};

let playerRig = null;            // 玩家 3D 角色骨架
let playerState = {
  x: 0.0,
  y: 0.0,
  z: 2.2,
  targetX: null,
  targetZ: null,
  mode: 'land',                  // 'land' | 'swim' | 'slide' | 'ferris'
  slideProgress: 0,
  ferrisCabinIndex: 0,
  animPhase: 0,
  pendingAction: null            // 'villager' | 'slide' | 'ferris' | 'stamp'
};

let slideCurvePts = [];          // 住宅區滑水道控制點
let ferrisWheelAnchor = null;    // 摩天輪世界座標與旋轉角度資訊
let raycaster = new THREE.Raycaster();
let pointerNDC = new THREE.Vector2();
let isCreatorOpen = true;

// 攝影機互動與「點哪裡放大哪裡」控制變數
let viewSize = 44;               // 攝影機距離中心點縮放距離
let camYaw = Math.PI / 4;        // 攝影機水平方位角
let camPitch = Math.PI / 4;      // 攝影機俯視仰角
let targetFov = 35;              // 目標 FOV
let focusCenter = new THREE.Vector3(0, 0.5, 0);
let targetFocusCenter = new THREE.Vector3(0, 0.5, 0);
let isDragging = false;
let prevMouseX = 0;
let pointerDownPos = { x: 0, y: 0 };

// ==========================================
// 2. p5.js 生命週期：setup() 初始化
// ==========================================
function setup() {
  noCanvas();

  threeScene = new THREE.Scene();
  threeScene.background = new THREE.Color(0xbde0fe);
  threeScene.fog = new THREE.FogExp2(0xbde0fe, 0.0036);

  camera = new THREE.PerspectiveCamera(targetFov, windowWidth / windowHeight, 0.1, 950);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(windowWidth, windowHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  document.body.appendChild(renderer.domElement);

  setupLights(threeScene);
  buildGrandWorld(threeScene);
  initPlayerInWorld();
  initPreviewViewport();
  bindUIEvents();
  renderStampProgressUI();

  window.addEventListener('wheel', onMouseWheelZoom, { passive: false });
  renderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);
  renderer.domElement.addEventListener('pointerup', onCanvasPointerUp);
}

function setupLights(scene) {
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.68);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xfff8e7, 0.95);
  dirLight.position.set(32, 52, 30);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 170;
  const shadowExtent = 56;
  dirLight.shadow.camera.left = -shadowExtent;
  dirLight.shadow.camera.right = shadowExtent;
  dirLight.shadow.camera.top = shadowExtent;
  dirLight.shadow.camera.bottom = -shadowExtent;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const luxuryPointLight = new THREE.PointLight(0xffd166, 1.25, 68);
  luxuryPointLight.position.set(14, 14, -12);
  scene.add(luxuryPointLight);
}

// ==========================================
// 3. p5.js 生命週期：draw() 每幀更新與渲染
// ==========================================
function draw() {
  const elapsedSec = millis() * 0.001;

  const clampedMouseY = constrain(mouseY, 0, windowHeight);
  targetFov = map(clampedMouseY, 0, windowHeight, 50, 20);
  camera.fov += (targetFov - camera.fov) * 0.12;
  camera.updateProjectionMatrix();

  focusCenter.lerp(targetFocusCenter, 0.1);

  const camX = focusCenter.x + viewSize * Math.cos(camPitch) * Math.sin(camYaw);
  const camY = focusCenter.y + viewSize * Math.sin(camPitch);
  const camZ = focusCenter.z + viewSize * Math.cos(camPitch) * Math.cos(camYaw);

  camera.position.set(camX, camY, camZ);
  camera.lookAt(focusCenter);

  updateGrandAnimations(elapsedSec);
  updatePlayerMovementAndInteractions(elapsedSec);
  updatePlayerNameTagScreenPosition();

  renderer.render(threeScene, camera);

  if (isCreatorOpen && previewRenderer && previewScene && previewCamera) {
    if (previewRig) {
      previewRig.root.rotation.y = previewYaw + Math.sin(elapsedSec * 1.4) * 0.18;
      previewRig.leftArm.rotation.x = Math.sin(elapsedSec * 3.2) * 0.25;
      previewRig.rightArm.rotation.x = -Math.sin(elapsedSec * 3.2) * 0.25;
    }
    previewRenderer.render(previewScene, previewCamera);
  }
}

// ==========================================
// 4. 集章點建構、空心/實心橘圈切換與考題邏輯
// ==========================================
function createStampSpotMarker(def) {
  const spotGroup = new THREE.Group();
  const baseY = getGroundHeightAt(def.x, def.z) + 0.08;
  spotGroup.position.set(def.x, baseY, def.z);

  const orangeHex = 0xff9e00;
  const ringMat = new THREE.MeshStandardMaterial({
    color: orangeHex,
    emissive: orangeHex,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
    flatShading: true
  });

  // 原本是空心的橘色圓圈（TorusGeometry 平放於地面）
  const hollowRingGeo = new THREE.TorusGeometry(0.72, 0.11, 10, 28);
  hollowRingGeo.rotateX(Math.PI / 2);
  const hollowRing = new THREE.Mesh(hollowRingGeo, ringMat);
  hollowRing.position.y = 0.04;
  hollowRing.receiveShadow = true;
  hollowRing.userData.stampId = def.id;
  spotGroup.add(hollowRing);

  // 答對後顯示的實心橘色圓圈
  const solidDiscGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.14, 28);
  const solidDiscMat = new THREE.MeshStandardMaterial({
    color: orangeHex,
    emissive: 0xff7b00,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.35,
    flatShading: true
  });
  const solidDisc = new THREE.Mesh(solidDiscGeo, solidDiscMat);
  solidDisc.position.y = 0.07;
  solidDisc.castShadow = true;
  solidDisc.receiveShadow = true;
  solidDisc.visible = false;
  solidDisc.userData.stampId = def.id;
  spotGroup.add(solidDisc);

  // 隱形點擊感應墊，讓玩家更容易點到集章點
  const hitPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.25, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitPad.position.y = 0.1;
  hitPad.userData.stampId = def.id;
  spotGroup.add(hitPad);

  return {
    id: def.id,
    label: def.label,
    x: def.x,
    z: def.z,
    question: def.question,
    options: def.options,
    answerIndex: def.answerIndex,
    solved: false,
    group: spotGroup,
    hollowRing: hollowRing,
    solidDisc: solidDisc,
    hitPad: hitPad
  };
}

function setStampSpotSolvedVisual(spot, solved) {
  spot.solved = solved;
  if (spot.hollowRing) spot.hollowRing.visible = !solved;
  if (spot.solidDisc) spot.solidDisc.visible = solved;
}

function renderStampProgressUI() {
  const container = document.getElementById('stampChipsContainer');
  const banner = document.getElementById('allCompleteBanner');
  if (!container) return;

  container.innerHTML = '';
  let solvedCount = 0;

  stampSpots.forEach((spot, idx) => {
    if (spot.solved) solvedCount++;
    const chip = document.createElement('span');
    chip.className = 'stamp-chip' + (spot.solved ? ' done' : '');
    chip.textContent = spot.solved ? `✔ ${idx + 1}.${spot.label}` : `○ ${idx + 1}.${spot.label}`;
    container.appendChild(chip);
  });

  const summary = document.createElement('span');
  summary.textContent = `（${solvedCount} / ${stampSpots.length}）`;
  container.appendChild(summary);

  if (banner) {
    banner.style.display = solvedCount === stampSpots.length ? 'block' : 'none';
  }
}

function openStampQuizModal(spot) {
  activeStampSpot = spot;
  const modal = document.getElementById('quizModal');
  const titleEl = document.getElementById('quizSpotTitle');
  const qEl = document.getElementById('quizQuestion');
  const optsEl = document.getElementById('quizOptions');
  const fbEl = document.getElementById('quizFeedback');
  if (!modal || !titleEl || !qEl || !optsEl || !fbEl) return;

  titleEl.textContent = `生活常識考題｜${spot.label}${spot.solved ? '（已集章 ✔）' : ''}`;
  qEl.textContent = spot.question;
  fbEl.className = '';
  fbEl.textContent = spot.solved ? '✔ 這題已經答對並取得實心橘色印章囉！' : '請選擇一個選項作答：';

  optsEl.innerHTML = '';
  spot.options.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-option-btn';
    btn.textContent = optText;
    btn.addEventListener('click', () => handleAnswerStampQuiz(spot, idx));
    optsEl.appendChild(btn);
  });

  modal.style.display = 'block';
}

function handleAnswerStampQuiz(spot, chosenIndex) {
  const fbEl = document.getElementById('quizFeedback');
  if (!fbEl) return;

  if (chosenIndex === spot.answerIndex) {
    setStampSpotSolvedVisual(spot, true);
    renderStampProgressUI();
    fbEl.className = 'feedback-right';
    fbEl.textContent = '✔ 答對了！原本地點已換成實心橘色圓圈，左上角進度已打勾！';
  } else {
    fbEl.className = 'feedback-wrong';
    fbEl.textContent = '✖ 答錯了！再想想看生活常識，選另一個選項試試看吧！';
  }
}

// ==========================================
// 5. UI 事件與旁側正方形形象展示框
// ==========================================
function initPreviewViewport() {
  const box = document.getElementById('previewBox');
  if (!box) return;

  previewScene = new THREE.Scene();
  previewScene.background = new THREE.Color(0xd8f3dc);

  previewCamera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  previewCamera.position.set(0, 1.35, 3.3);
  previewCamera.lookAt(0, 0.95, 0);

  previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  previewRenderer.setSize(240, 240);
  previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  box.innerHTML = '';
  box.appendChild(previewRenderer.domElement);

  const amb = new THREE.AmbientLight(0xffffff, 0.85);
  const dir = new THREE.DirectionalLight(0xfff8e7, 0.9);
  dir.position.set(3, 5, 4);
  previewScene.add(amb, dir);

  const stageDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.2, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.5, roughness: 0.3, flatShading: true })
  );
  stageDisc.position.y = -0.05;
  previewScene.add(stageDisc);

  rebuildPreviewCharacter();

  box.addEventListener('pointerdown', e => {
    isPreviewDragging = true;
    previewPrevX = e.clientX;
  });
  window.addEventListener('pointermove', e => {
    if (!isPreviewDragging) return;
    const dx = e.clientX - previewPrevX;
    previewYaw += dx * 0.012;
    previewPrevX = e.clientX;
  });
  window.addEventListener('pointerup', () => {
    isPreviewDragging = false;
  });
}

function rebuildPreviewCharacter() {
  if (!previewScene) return;
  if (previewRig) {
    previewScene.remove(previewRig.root);
    if (previewRig.pet) previewScene.remove(previewRig.pet);
  }

  previewRig = makeCuteCharacterRig({
    kind: 'walk',
    shirtColor: playerConfig.shirtColor,
    hairColor: playerConfig.hairColor,
    hasHat: playerConfig.hasHat,
    hasBackpack: playerConfig.hasBackpack,
    hasPet: playerConfig.hasPet,
    hasFishingRod: playerConfig.hasFishingRod,
    petColor: 0xffbe0b,
    attachPetToScene: false
  });
  previewRig.root.position.set(0, 0.02, 0);
  if (previewRig.pet) {
    previewRig.pet.position.set(0.75, 0.02, -0.35);
    previewScene.add(previewRig.pet);
  }
  previewScene.add(previewRig.root);
}

function releaseAllChattingVillagers() {
  clickableVillagers.forEach(v => {
    v.isChatting = false;
    if (v.actor) v.actor.isPausedForChat = false;
  });
}

function bindUIEvents() {
  const overlay = document.getElementById('creatorOverlay');
  const openBtn = document.getElementById('openCreatorBtn');
  const startBtn = document.getElementById('startGameBtn');
  const resetZoomBtn = document.getElementById('resetZoomBtn');
  const closeDlgBtn = document.getElementById('closeDialogueBtn');
  const closeQuizBtn = document.getElementById('closeQuizBtn');

  const nickInput = document.getElementById('nicknameInput');
  const shirtInput = document.getElementById('shirtColorInput');
  const hairInput = document.getElementById('hairColorInput');
  const hatInput = document.getElementById('hasHatInput');
  const bagInput = document.getElementById('hasBackpackInput');
  const petInput = document.getElementById('hasPetInput');
  const rodInput = document.getElementById('hasFishingRodInput');

  const syncFormToConfig = () => {
    if (nickInput) playerConfig.nickname = (nickInput.value || '小島旅人').trim();
    if (shirtInput) playerConfig.shirtColor = shirtInput.value;
    if (hairInput) playerConfig.hairColor = hairInput.value;
    if (hatInput) playerConfig.hasHat = hatInput.checked;
    if (bagInput) playerConfig.hasBackpack = bagInput.checked;
    if (petInput) playerConfig.hasPet = petInput.checked;
    if (rodInput) playerConfig.hasFishingRod = rodInput.checked;
    rebuildPreviewCharacter();
  };

  [nickInput, shirtInput, hairInput, hatInput, bagInput, petInput, rodInput].forEach(el => {
    if (!el) return;
    el.addEventListener('input', syncFormToConfig);
    el.addEventListener('change', syncFormToConfig);
  });

  if (openBtn && overlay) {
    openBtn.addEventListener('click', () => {
      syncFormToConfig();
      isCreatorOpen = true;
      overlay.style.display = 'flex';
    });
  }

  if (startBtn && overlay) {
    startBtn.addEventListener('click', () => {
      syncFormToConfig();
      applyPlayerConfigToWorld();
      isCreatorOpen = false;
      overlay.style.display = 'none';
      const tag = document.getElementById('playerNameTag');
      if (tag) tag.style.display = 'block';
    });
  }

  if (resetZoomBtn) {
    resetZoomBtn.addEventListener('click', () => {
      targetFocusCenter.set(0, 0.5, 0);
      viewSize = 44;
      releaseAllChattingVillagers();
      const dlg = document.getElementById('dialogueBox');
      if (dlg) dlg.style.display = 'none';
      const qModal = document.getElementById('quizModal');
      if (qModal) qModal.style.display = 'none';
      if (playerState.mode === 'ferris') {
        playerState.mode = 'land';
        playerState.y = getGroundHeightAt(playerState.x, playerState.z);
      }
    });
  }

  if (closeDlgBtn) {
    closeDlgBtn.addEventListener('click', () => {
      const dlg = document.getElementById('dialogueBox');
      if (dlg) dlg.style.display = 'none';
      releaseAllChattingVillagers();
    });
  }

  if (closeQuizBtn) {
    closeQuizBtn.addEventListener('click', () => {
      const qModal = document.getElementById('quizModal');
      if (qModal) qModal.style.display = 'none';
      activeStampSpot = null;
    });
  }
}

function initPlayerInWorld() {
  applyPlayerConfigToWorld();
}

function applyPlayerConfigToWorld() {
  const prevPos = { x: playerState.x, y: playerState.y, z: playerState.z };

  if (playerRig) {
    threeScene.remove(playerRig.root);
    if (playerRig.pet) threeScene.remove(playerRig.pet);
  }

  playerRig = makeCuteCharacterRig({
    kind: 'walk',
    shirtColor: playerConfig.shirtColor,
    hairColor: playerConfig.hairColor,
    hasHat: playerConfig.hasHat,
    hasBackpack: playerConfig.hasBackpack,
    hasPet: playerConfig.hasPet,
    hasFishingRod: playerConfig.hasFishingRod,
    petColor: 0xffbe0b,
    attachPetToScene: true
  });

  playerRig.root.position.set(prevPos.x, prevPos.y, prevPos.z);
  threeScene.add(playerRig.root);

  const tag = document.getElementById('playerNameTag');
  if (tag) {
    tag.textContent = playerConfig.nickname;
  }
}

// ==========================================
// 6. 滑鼠旋轉、縮放、點哪裡放大與點擊互動
// ==========================================
function mousePressed() {
  if (isCreatorOpen) return;
  if (mouseButton === LEFT) {
    isDragging = true;
    prevMouseX = mouseX;
  }
}

function mouseDragged() {
  if (isCreatorOpen) return;
  if (isDragging && mouseButton === LEFT) {
    const dx = mouseX - prevMouseX;
    camYaw -= dx * 0.008;
    prevMouseX = mouseX;
  }
}

function mouseReleased() {
  isDragging = false;
}

function onMouseWheelZoom(event) {
  if (isCreatorOpen) return;
  event.preventDefault();
  viewSize += event.deltaY * 0.022;
  viewSize = constrain(viewSize, 12, 95);
}

function windowResized() {
  camera.aspect = windowWidth / windowHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(windowWidth, windowHeight);
}

function onCanvasPointerDown(e) {
  if (isCreatorOpen) return;
  pointerDownPos.x = e.clientX;
  pointerDownPos.y = e.clientY;
}

function hasTagInAncestors(obj, tagName) {
  let curr = obj;
  while (curr) {
    if (curr.userData && curr.userData[tagName]) return true;
    curr = curr.parent;
  }
  return false;
}

function findStampIdInAncestors(obj) {
  let curr = obj;
  while (curr) {
    if (curr.userData && curr.userData.stampId) return curr.userData.stampId;
    curr = curr.parent;
  }
  return null;
}

function onCanvasPointerUp(e) {
  if (isCreatorOpen) return;
  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moveDist > 6) return;

  pointerNDC.x = (e.clientX / windowWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / windowHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  // 1. 檢查是否點中 5 個集章點之一
  const stampGroups = stampSpots.map(s => s.group);
  const stampHits = raycaster.intersectObjects(stampGroups, true);
  if (stampHits.length > 0) {
    const stampId = findStampIdInAncestors(stampHits[0].object);
    const spot = stampSpots.find(s => s.id === stampId);
    if (spot) {
      releaseAllChattingVillagers();
      targetFocusCenter.set(spot.x, 0.5, spot.z);
      viewSize = Math.max(16, viewSize * 0.75);

      if (playerState.mode === 'ferris') {
        playerState.mode = 'land';
        playerState.y = getGroundHeightAt(playerState.x, playerState.z);
      }
      playerState.mode = 'land';
      playerState.targetX = spot.x;
      playerState.targetZ = spot.z + 1.05;
      playerState.pendingAction = { type: 'stamp', spot: spot };
      return;
    }
  }

  // 2. 檢查是否點中島民：走過去後該島民會停下來跟玩家聊天
  for (const villager of clickableVillagers) {
    const hits = raycaster.intersectObject(villager.mesh, true);
    if (hits.length > 0) {
      releaseAllChattingVillagers();
      const vx = villager.mesh.position.x;
      const vz = villager.mesh.position.z;
      const angleToPlayer = Math.atan2(playerState.x - vx, playerState.z - vz);

      targetFocusCenter.set(vx, 1.0, vz);
      viewSize = Math.max(16, viewSize * 0.72);

      if (playerState.mode === 'ferris') {
        playerState.mode = 'land';
        playerState.y = getGroundHeightAt(playerState.x, playerState.z);
      }
      playerState.mode = 'land';
      playerState.targetX = vx + Math.sin(angleToPlayer) * 1.25;
      playerState.targetZ = vz + Math.cos(angleToPlayer) * 1.25;
      playerState.pendingAction = { type: 'villager', villager: villager };
      return;
    }
  }

  // 3. 檢查是否點中滑水道：走過去並開始滑行
  if (slideCurvePts.length > 0) {
    const allHits = raycaster.intersectObjects(threeScene.children, true);
    const slideHit = allHits.find(hit => hasTagInAncestors(hit.object, 'isSlide'));
    if (slideHit) {
      releaseAllChattingVillagers();
      const entryPt = slideCurvePts[0];
      targetFocusCenter.set(entryPt.x, 1.2, entryPt.z);
      viewSize = Math.max(18, viewSize * 0.75);

      if (playerState.mode === 'ferris') {
        playerState.mode = 'land';
        playerState.y = getGroundHeightAt(playerState.x, playerState.z);
      }
      playerState.mode = 'land';
      playerState.targetX = entryPt.x;
      playerState.targetZ = entryPt.z + 1.1;
      playerState.pendingAction = { type: 'slide' };
      return;
    }
  }

  // 4. 檢查是否點中摩天輪：走過去並搭乘摩天輪
  if (ferrisWheelAnchor) {
    const allHits = raycaster.intersectObjects(threeScene.children, true);
    const ferrisHit = allHits.find(hit => hasTagInAncestors(hit.object, 'isFerris'));
    if (ferrisHit) {
      releaseAllChattingVillagers();
      targetFocusCenter.set(ferrisWheelAnchor.x, 2.5, ferrisWheelAnchor.z);
      viewSize = Math.max(18, viewSize * 0.75);

      if (playerState.mode === 'ferris') {
        playerState.mode = 'land';
        playerState.x = ferrisWheelAnchor.x;
        playerState.z = ferrisWheelAnchor.z + 3.4;
        playerState.y = getGroundHeightAt(playerState.x, playerState.z);
        return;
      }

      playerState.mode = 'land';
      playerState.targetX = ferrisWheelAnchor.x;
      playerState.targetZ = ferrisWheelAnchor.z + 3.0;
      playerState.pendingAction = { type: 'ferris' };
      return;
    }
  }

  // 5. 點擊其他位置：移動並放大該處
  releaseAllChattingVillagers();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.25);
  const hitPoint = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
    const clampedX = Math.max(-42, Math.min(42, hitPoint.x));
    const clampedZ = Math.max(-42, Math.min(42, hitPoint.z));

    targetFocusCenter.set(clampedX, 0.5, clampedZ);
    viewSize = Math.max(16, viewSize * 0.82);

    if (playerState.mode === 'ferris') {
      playerState.mode = 'land';
      playerState.x = ferrisWheelAnchor ? ferrisWheelAnchor.x : playerState.x;
      playerState.z = ferrisWheelAnchor ? ferrisWheelAnchor.z + 3.2 : playerState.z;
    }

    playerState.mode = 'land';
    playerState.pendingAction = null;
    playerState.targetX = clampedX;
    playerState.targetZ = clampedZ;
  }
}

function openVillagerDialogue(villager) {
  const box = document.getElementById('dialogueBox');
  const speaker = document.getElementById('dialogueSpeaker');
  const text = document.getElementById('dialogueText');
  if (!box || !speaker || !text) return;

  villager.isChatting = true;
  if (villager.actor) {
    villager.actor.isPausedForChat = true;
    villager.mesh.lookAt(playerState.x, villager.mesh.position.y, playerState.z);
  }
  if (playerRig) {
    playerRig.root.lookAt(villager.mesh.position.x, playerRig.root.position.y, villager.mesh.position.z);
  }

  const lines = villager.greetings || ['你好呀！今天的海風很舒服呢！'];
  const picked = lines[Math.floor(Math.random() * lines.length)];
  speaker.textContent = `${villager.name}（停下腳步與你聊天）`;
  text.textContent = picked;
  box.style.display = 'block';
}

// ==========================================
// 7. 玩家移動、游泳、滑水道、摩天輪、集章觸發與碰撞
// ==========================================
function isWaterAt(x, z) {
  if (getBridgeHeightAt(x, z) !== null) return false;
  const onBeach = Math.abs(x - (-20.0)) <= 7.8 && Math.abs(z - 17.5) <= 7.8;
  const onCity = Math.abs(x - 0.0) <= 8.55 && Math.abs(z - 0.0) <= 8.55;
  const onCastle = Math.abs(x - 21.5) <= 8.8 && Math.abs(z - (-18.5)) <= 8.8;
  return !(onBeach || onCity || onCastle);
}

function getGroundHeightAt(x, z) {
  const brY = getBridgeHeightAt(x, z);
  if (brY !== null) return brY;
  if (isWaterAt(x, z)) return -0.24;
  return 0.0;
}

function resolveObstacleCollisions(nextX, nextZ, radius = 0.55) {
  let rx = nextX;
  let rz = nextZ;

  animatedActors.forEach(actor => {
    if (!actor.mesh) return;
    if (actor.isPausedForChat) return;
    const dx = rx - actor.mesh.position.x;
    const dz = rz - actor.mesh.position.z;
    const minDist = radius + (actor.kind === 'car' ? 1.15 : 0.45);
    const dist = Math.hypot(dx, dz);
    if (dist > 0.0001 && dist < minDist) {
      const push = (minDist - dist) / dist;
      rx += dx * push;
      rz += dz * push;
    }
  });

  obstacleColliders.forEach(obs => {
    const ox = obs.getX ? obs.getX() : obs.x;
    const oz = obs.getZ ? obs.getZ() : obs.z;
    const dx = rx - ox;
    const dz = rz - oz;
    const minDist = radius + obs.radius;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.0001 && dist < minDist) {
      const push = (minDist - dist) / dist;
      rx += dx * push;
      rz += dz * push;
    }
  });

  return { x: rx, z: rz };
}

function triggerPendingActionNow(act) {
  if (!act) return;
  if (act.type === 'stamp' && act.spot) {
    openStampQuizModal(act.spot);
  } else if (act.type === 'villager' && act.villager) {
    openVillagerDialogue(act.villager);
  } else if (act.type === 'slide' && slideCurvePts.length > 1) {
    playerState.mode = 'slide';
    playerState.slideProgress = 0;
  } else if (act.type === 'ferris' && ferrisCabins.length > 0) {
    playerState.mode = 'ferris';
    playerState.ferrisCabinIndex = Math.floor(millis() * 0.0005) % ferrisCabins.length;
  }
}

function updatePlayerMovementAndInteractions(timeSec) {
  if (!playerRig) return;
  const statusBadge = document.getElementById('statusBadge');

  if (playerState.mode === 'ferris' && ferrisCabins.length > 0) {
    const cabin = ferrisCabins[playerState.ferrisCabinIndex % ferrisCabins.length];
    const worldPos = new THREE.Vector3();
    cabin.getWorldPosition(worldPos);
    playerState.x = worldPos.x;
    playerState.y = worldPos.y + 0.35;
    playerState.z = worldPos.z;
    playerState.targetX = null;
    playerState.targetZ = null;

    playerRig.root.position.set(playerState.x, playerState.y, playerState.z);
    playerRig.avatar.rotation.x = 0;
    playerRig.leftArm.rotation.x = -0.35;
    playerRig.rightArm.rotation.x = -0.35;
    playerRig.leftLeg.rotation.x = -0.4;
    playerRig.rightLeg.rotation.x = -0.4;
    if (statusBadge) statusBadge.textContent = '狀態：搭乘摩天輪中';
    updatePlayerPet(timeSec);
    return;
  }

  if (playerState.mode === 'slide' && slideCurvePts.length > 1) {
    playerState.slideProgress += 0.009;
    if (playerState.slideProgress >= 1.0) {
      playerState.mode = 'swim';
      playerState.slideProgress = 0;
      const endPt = slideCurvePts[slideCurvePts.length - 1];
      playerState.targetX = endPt.x - 2.2;
      playerState.targetZ = endPt.z + 2.2;
      return;
    }

    const curr = evalSlidePath(slideCurvePts, playerState.slideProgress);
    const next = evalSlidePath(slideCurvePts, Math.min(1, playerState.slideProgress + 0.03));
    playerState.x = curr.x;
    playerState.y = curr.y + 0.16;
    playerState.z = curr.z;

    playerRig.root.position.set(playerState.x, playerState.y, playerState.z);
    playerRig.root.lookAt(next.x, next.y + 0.16, next.z);
    playerRig.avatar.rotation.x = 0.35;
    playerRig.leftArm.rotation.x = -0.95;
    playerRig.rightArm.rotation.x = -0.95;
    if (statusBadge) statusBadge.textContent = '狀態：滑水道滑行中';
    updatePlayerPet(timeSec);
    return;
  }

  let moving = false;
  if (playerState.targetX !== null && playerState.targetZ !== null) {
    const dx = playerState.targetX - playerState.x;
    const dz = playerState.targetZ - playerState.z;
    const dist = Math.hypot(dx, dz);
    const speed = playerState.mode === 'swim' ? 0.14 : 0.18;

    const triggerRadius = playerState.pendingAction ? 1.65 : 0.15;

    if (dist > triggerRadius) {
      moving = true;
      const step = Math.min(dist, speed);
      let nextX = playerState.x + (dx / dist) * step;
      let nextZ = playerState.z + (dz / dist) * step;

      const resolved = resolveObstacleCollisions(nextX, nextZ, 0.55);
      nextX = resolved.x;
      nextZ = resolved.z;

      if (Math.hypot(nextX - playerState.x, nextZ - playerState.z) < 0.004 && dist > 1.8) {
        const act = playerState.pendingAction;
        playerState.targetX = null;
        playerState.targetZ = null;
        playerState.pendingAction = null;
        moving = false;
        if (act) {
          triggerPendingActionNow(act);
          return;
        }
      } else {
        playerState.x = nextX;
        playerState.z = nextZ;
        playerRig.root.lookAt(playerState.x + dx, playerRig.root.position.y, playerState.z + dz);
      }
    } else {
      const act = playerState.pendingAction;
      playerState.targetX = null;
      playerState.targetZ = null;
      playerState.pendingAction = null;
      if (act) {
        triggerPendingActionNow(act);
        return;
      }
    }
  }

  // 走到尚未答對的集章點附近時自動跳出考題
  if (!playerState.pendingAction && !activeStampSpot) {
    for (const spot of stampSpots) {
      if (spot.solved) continue;
      if (Math.hypot(playerState.x - spot.x, playerState.z - spot.z) < 1.05) {
        playerState.targetX = null;
        playerState.targetZ = null;
        openStampQuizModal(spot);
        break;
      }
    }
  }

  const inWater = isWaterAt(playerState.x, playerState.z);
  playerState.mode = inWater ? 'swim' : 'land';
  const baseGroundY = getGroundHeightAt(playerState.x, playerState.z);

  if (playerState.mode === 'swim') {
    playerState.y = baseGroundY + Math.sin(timeSec * 4.5) * 0.05;
    playerRig.avatar.rotation.x = 0.48;
    const stroke = Math.sin(timeSec * (moving ? 10 : 4));
    playerRig.leftArm.rotation.x = stroke * 0.85;
    playerRig.rightArm.rotation.x = -stroke * 0.85;
    playerRig.leftLeg.rotation.x = -stroke * 0.55;
    playerRig.rightLeg.rotation.x = stroke * 0.55;
    if (statusBadge) statusBadge.textContent = '狀態：水面游泳中';
  } else {
    playerState.y = baseGroundY + (moving ? Math.abs(Math.cos(timeSec * 11)) * 0.04 : 0);
    playerRig.avatar.rotation.x = 0;
    const swing = moving ? Math.sin(timeSec * 11) * 0.65 : Math.sin(timeSec * 2) * 0.06;
    playerRig.leftLeg.rotation.x = swing;
    playerRig.rightLeg.rotation.x = -swing;
    playerRig.leftArm.rotation.x = -swing * 0.85;
    playerRig.rightArm.rotation.x = swing * 0.85;
    if (statusBadge) statusBadge.textContent = '狀態：陸地探索';
  }

  playerRig.root.position.set(playerState.x, playerState.y, playerState.z);
  updatePlayerPet(timeSec);
}

function updatePlayerPet(timeSec) {
  if (!playerRig || !playerRig.pet) return;
  const backOffset = new THREE.Vector3(-0.55, 0, -0.55).applyQuaternion(playerRig.root.quaternion);
  const px = playerRig.root.position.x + backOffset.x;
  const pz = playerRig.root.position.z + backOffset.z;
  const py = getGroundHeightAt(px, pz) + Math.abs(Math.sin(timeSec * 11)) * 0.07;
  playerRig.pet.position.set(px, py, pz);
  playerRig.pet.lookAt(playerRig.root.position.x, py, playerRig.root.position.z);
}

function updatePlayerNameTagScreenPosition() {
  const tag = document.getElementById('playerNameTag');
  if (!tag || !playerRig) return;

  const headWorldPos = new THREE.Vector3(
    playerRig.root.position.x,
    playerRig.root.position.y + 1.85,
    playerRig.root.position.z
  );
  const projected = headWorldPos.clone().project(camera);

  if (projected.z > 1) {
    tag.style.display = 'none';
    return;
  }

  const sx = (projected.x * 0.5 + 0.5) * windowWidth;
  const sy = (-projected.y * 0.5 + 0.5) * windowHeight;
  tag.style.left = `${sx}px`;
  tag.style.top = `${sy}px`;
  if (!isCreatorOpen) {
    tag.style.display = 'block';
  }
}

// ==========================================
// 8. 幾何物件建構函式
// ==========================================
function createCapsuleGeometry(radius, length, capSubdivisions = 8, radialSegments = 12) {
  if (typeof THREE.CapsuleGeometry === 'function') {
    return new THREE.CapsuleGeometry(radius, length, capSubdivisions, radialSegments);
  }
  const cyl = new THREE.CylinderGeometry(radius, radius, length, radialSegments, 1);
  const topSphere = new THREE.SphereGeometry(radius, radialSegments, capSubdivisions);
  topSphere.translate(0, length / 2, 0);
  const bottomSphere = new THREE.SphereGeometry(radius, radialSegments, capSubdivisions);
  bottomSphere.translate(0, -length / 2, 0);

  const parts = [cyl, topSphere, bottomSphere];
  let totalVertices = 0;
  parts.forEach(g => { totalVertices += g.attributes.position.count; });

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  let offset = 0;
  parts.forEach(g => {
    const pos = g.attributes.position.array;
    const norm = g.attributes.normal.array;
    positions.set(pos, offset * 3);
    normals.set(norm, offset * 3);
    offset += g.attributes.position.count;
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}

function getBridgeHeightAt(x, z) {
  let highestY = null;
  for (const br of bridgeProfiles) {
    const vx = x - br.x1;
    const vz = z - br.z1;
    const proj = (vx * br.dx + vz * br.dz) / br.lenSq;
    if (proj >= -0.05 && proj <= 1.05) {
      const clampedProj = Math.max(0, Math.min(1, proj));
      const closestX = br.x1 + br.dx * clampedProj;
      const closestZ = br.z1 + br.dz * clampedProj;
      const distToCenterLine = Math.hypot(x - closestX, z - closestZ);
      if (distToCenterLine <= br.width * 0.62) {
        const u = clampedProj - 0.5;
        const archY = br.baseY + Math.cos(u * Math.PI) * br.archHeight;
        if (highestY === null || archY > highestY) {
          highestY = archY;
        }
      }
    }
  }
  return highestY;
}

function makePinkWhiteStripeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fff9fb';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = -256; x < 512; x += 64) {
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x - 224, 256);
    ctx.lineTo(x - 256, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(x + 32, 0);
    ctx.lineTo(x + 38, 0);
    ctx.lineTo(x - 218, 256);
    ctx.lineTo(x - 224, 256);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let gx = 32; gx < 256; gx += 64) {
    for (let gy = 48; gy < 256; gy += 64) {
      ctx.beginPath();
      ctx.arc(gx, gy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  return tex;
}

function evalSlidePath(pts, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (pts.length - 1);
  const idx = Math.min(pts.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  return new THREE.Vector3().lerpVectors(pts[idx], pts[idx + 1], localT);
}

function makeResidentialPoolAndOceanSlide(poolX, poolZ, seaExitX, seaExitZ) {
  const complexGroup = new THREE.Group();
  complexGroup.userData.isSlide = true;

  const rimMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, flatShading: true });
  const poolWaterMat = new THREE.MeshStandardMaterial({
    color: 0x4cc9f0,
    roughness: 0.15,
    metalness: 0.2,
    flatShading: true
  });
  const slideMat = new THREE.MeshStandardMaterial({ color: 0xff70a6, flatShading: true });
  const chuteWaterMat = new THREE.MeshStandardMaterial({
    color: 0x90e0ef,
    emissive: 0x00bbf9,
    emissiveIntensity: 0.25,
    flatShading: true
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.2, flatShading: true });

  const poolW = 5.4;
  const poolD = 4.6;
  const poolFrame = new THREE.Mesh(new THREE.BoxGeometry(poolW, 0.56, poolD), rimMat);
  poolFrame.position.set(poolX, 0.28, poolZ);
  poolFrame.castShadow = true;
  poolFrame.receiveShadow = true;
  poolFrame.userData.isSlide = true;
  complexGroup.add(poolFrame);

  const poolGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(poolW + 0.18, 0.12, poolD + 0.18), goldMat);
  poolGoldTrim.position.set(poolX, 0.52, poolZ);
  poolGoldTrim.userData.isSlide = true;
  complexGroup.add(poolGoldTrim);

  const poolWater = new THREE.Mesh(new THREE.BoxGeometry(poolW - 0.55, 0.58, poolD - 0.55), poolWaterMat);
  poolWater.position.set(poolX, 0.29, poolZ);
  poolWater.receiveShadow = true;
  poolWater.userData.isSlide = true;
  complexGroup.add(poolWater);

  obstacleColliders.push({ x: poolX, z: poolZ, radius: 2.2 });

  const towerX = poolX - 1.4;
  const towerZ = poolZ + 1.5;
  const towerH = 2.6;
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, towerH, 1.3), rimMat);
  towerBase.position.set(towerX, towerH / 2, towerZ);
  towerBase.castShadow = true;
  towerBase.receiveShadow = true;
  towerBase.userData.isSlide = true;

  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.85, 4), slideMat);
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.position.set(towerX, towerH + 0.42, towerZ);
  towerRoof.castShadow = true;
  towerRoof.userData.isSlide = true;
  complexGroup.add(towerBase, towerRoof);
  obstacleColliders.push({ x: towerX, z: towerZ, radius: 0.75 });

  const startPt = new THREE.Vector3(towerX, towerH - 0.1, towerZ + 0.4);
  const midPt1 = new THREE.Vector3(poolX - 3.2, 1.45, poolZ + 5.8);
  const midPt2 = new THREE.Vector3(poolX - 6.8, 0.65, poolZ + 10.5);
  const endPt = new THREE.Vector3(seaExitX, -0.25, seaExitZ);

  const curvePts = [startPt, midPt1, midPt2, endPt];
  slideCurvePts = curvePts;
  const segCount = 24;

  for (let i = 0; i < segCount; i++) {
    const t0 = i / segCount;
    const t1 = (i + 1) / segCount;
    const tMid = (t0 + t1) * 0.5;

    const pA = evalSlidePath(curvePts, t0);
    const pB = evalSlidePath(curvePts, t1);
    const pC = evalSlidePath(curvePts, tMid);

    const segLength = Math.max(0.25, pA.distanceTo(pB) * 1.15);
    const dirVec = new THREE.Vector3().subVectors(pB, pA).normalize();
    const yaw = Math.atan2(dirVec.x, dirVec.z);
    const pitch = -Math.asin(Math.max(-0.85, Math.min(0.85, dirVec.y)));

    const chuteGroup = new THREE.Group();
    chuteGroup.position.copy(pC);
    chuteGroup.rotation.order = 'YXZ';
    chuteGroup.rotation.y = yaw;
    chuteGroup.rotation.x = pitch;
    chuteGroup.userData.isSlide = true;

    const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, segLength), slideMat);
    bottomPlate.castShadow = true;
    bottomPlate.receiveShadow = true;
    bottomPlate.userData.isSlide = true;
    chuteGroup.add(bottomPlate);

    const waterStrip = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, segLength), chuteWaterMat);
    waterStrip.position.y = 0.08;
    waterStrip.userData.isSlide = true;
    chuteGroup.add(waterStrip);

    [-0.52, 0.52].forEach(sx => {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, segLength), slideMat);
      sideWall.position.set(sx, 0.2, 0);
      sideWall.castShadow = true;
      sideWall.userData.isSlide = true;
      chuteGroup.add(sideWall);
    });

    complexGroup.add(chuteGroup);

    if (i % 3 === 0 && pC.y > -0.1) {
      const supportH = Math.max(0.4, pC.y + 0.35);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, supportH, 8), goldMat);
      pillar.position.set(pC.x, pC.y - supportH * 0.5, pC.z);
      pillar.castShadow = true;
      pillar.userData.isSlide = true;
      complexGroup.add(pillar);
      obstacleColliders.push({ x: pC.x, z: pC.z, radius: 0.25 });
    }
  }

  return {
    group: complexGroup,
    slidePts: curvePts
  };
}

function makeSlideToSeaAndSwimBackActor(slidePts, speed = 0.15) {
  const rig = makeCuteCharacterRig({
    kind: 'walk',
    shirtColor: 0xffbe0b,
    hairColor: 0x2b2d42,
    hasHat: true,
    hasBackpack: false,
    hasPet: false,
    hasFishingRod: false
  });

  const seaExit = slidePts[slidePts.length - 1].clone();
  const seaSwimLoopPts = [
    new THREE.Vector3(seaExit.x, -0.24, seaExit.z),
    new THREE.Vector3(seaExit.x - 2.6, -0.24, seaExit.z + 2.2),
    new THREE.Vector3(seaExit.x - 1.2, -0.24, seaExit.z + 4.4),
    new THREE.Vector3(seaExit.x + 1.8, -0.24, seaExit.z + 2.4),
    new THREE.Vector3(seaExit.x, -0.24, seaExit.z)
  ];

  slideSwimmers.push({
    rig: rig,
    slidePts: slidePts,
    swimPts: seaSwimLoopPts,
    phase: 0,
    speed: speed
  });

  return rig.root;
}

function makeCityBandStage(x, y, z, rotY = 0) {
  const stageGroup = new THREE.Group();
  stageGroup.position.set(x, y, z);
  stageGroup.rotation.y = rotY;
  obstacleColliders.push({ x: x, z: z, radius: 3.6 });

  const stageMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, flatShading: true });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0xf72585, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.2, flatShading: true });
  const speakerMat = new THREE.MeshStandardMaterial({ color: 0x1d3557, flatShading: true });

  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 4.6), stageMat);
  baseSlab.position.y = 0.275;
  baseSlab.castShadow = true;
  baseSlab.receiveShadow = true;
  stageGroup.add(baseSlab);

  const stageCarpet = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 4.0), carpetMat);
  stageCarpet.position.y = 0.58;
  stageCarpet.receiveShadow = true;
  stageGroup.add(stageCarpet);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(7.32, 0.12, 4.72), goldMat);
  goldTrim.position.y = 0.52;
  stageGroup.add(goldTrim);

  const trussPostL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), goldMat);
  trussPostL.position.set(-3.3, 2.2, -1.9);
  trussPostL.castShadow = true;
  const trussPostR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), goldMat);
  trussPostR.position.set(3.3, 2.2, -1.9);
  trussPostR.castShadow = true;
  const trussTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 0.22), goldMat);
  trussTop.position.set(0, 3.85, -1.9);
  trussTop.castShadow = true;
  stageGroup.add(trussPostL, trussPostR, trussTop);

  const spotlightColors = [0xff006e, 0xffbe0b, 0x00bbf9, 0x8ac926];
  [-2.2, -0.75, 0.75, 2.2].forEach((lx, idx) => {
    const col = spotlightColors[idx % spotlightColors.length];
    const lampMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.45,
      flatShading: true
    });
    const lampOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lampMat);
    lampOrb.position.set(lx, 3.55, -1.75);
    stageGroup.add(lampOrb);

    bandLights.push({
      mesh: lampOrb,
      material: lampMat,
      phase: idx * 0.9
    });
  });

  [-3.85, 3.85].forEach(sx => {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.9), speakerMat);
    cab.position.set(sx, 1.1, -1.3);
    cab.castShadow = true;
    cab.receiveShadow = true;
    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 12), goldMat);
    woofer.rotation.x = Math.PI / 2;
    woofer.position.set(sx, 0.85, -0.84);
    stageGroup.add(cab, woofer);
  });

  const bassDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.45, 14), new THREE.MeshStandardMaterial({ color: 0xff595e, flatShading: true }));
  bassDrum.rotation.x = Math.PI / 2;
  bassDrum.position.set(-1.9, 1.0, -0.75);
  bassDrum.castShadow = true;
  const cymbal = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.05, 0.05, 14), goldMat);
  cymbal.position.set(-2.45, 1.48, -0.55);
  stageGroup.add(bassDrum, cymbal);

  const drummer = makeCuteCharacterRig({
    kind: 'walk',
    shirtColor: 0xffbe0b,
    hairColor: 0x2b2d42,
    hasHat: true,
    hasBackpack: false,
    hasPet: false,
    hasFishingRod: false
  });
  drummer.root.position.set(-1.9, 0.62, -1.25);
  stageGroup.add(drummer.root);
  bandPerformers.push({ rig: drummer, role: 'drummer', phase: 0 });

  const kbStand = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 0.55), stageMat);
  kbStand.position.set(1.85, 0.94, -0.65);
  kbStand.castShadow = true;
  const kbDeck = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.52), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }));
  kbDeck.position.set(1.85, 1.32, -0.65);
  kbDeck.castShadow = true;
  stageGroup.add(kbStand, kbDeck);

  const keyboardist = makeCuteCharacterRig({
    kind: 'walk',
    shirtColor: 0x00bbf9,
    hairColor: 0x6a4c93,
    hasHat: false,
    hasBackpack: false,
    hasPet: false,
    hasFishingRod: false
  });
  keyboardist.root.position.set(1.85, 0.62, -1.15);
  stageGroup.add(keyboardist.root);
  bandPerformers.push({ rig: keyboardist, role: 'keyboardist', phase: 1.4 });

  const guitarist = makeCuteCharacterRig({
    kind: 'walk',
    shirtColor: 0x8338ec,
    hairColor: 0x3d2c2e,
    hasHat: true,
    hasBackpack: false,
    hasPet: false,
    hasFishingRod: false
  });
  guitarist.root.position.set(-0.75, 0.62, 0.45);
  const guitarBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.1), new THREE.MeshStandardMaterial({ color: 0xff595e, flatShading: true }));
  guitarBody.position.set(0, 0.72, 0.22);
  guitarBody.rotation.z = 0.4;
  guitarist.root.add(guitarBody);
  stageGroup.add(guitarist.root);
  bandPerformers.push({ rig: guitarist, role: 'guitarist', phase: 2.5 });

  const vocalist = makeCuteCharacterRig({
    kind: 'walk',
    shirtColor: 0xff006e,
    hairColor: 0xffca3a,
    hasHat: false,
    hasBackpack: false,
    hasPet: false,
    hasFishingRod: false
  });
  vocalist.root.position.set(0.85, 0.62, 0.65);
  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.15, 8), goldMat);
  micStand.position.set(0.85, 1.18, 1.05);
  stageGroup.add(vocalist.root, micStand);
  bandPerformers.push({ rig: vocalist, role: 'vocalist', phase: 3.8 });

  return stageGroup;
}

function makeCuteCharacterRig(options = {}) {
  const {
    kind = 'walk',
    shirtColor = 0xff70a6,
    hairColor = 0x3d2c2e,
    hasHat = true,
    hasBackpack = false,
    hasPet = false,
    hasFishingRod = false,
    petColor = 0xffbe0b,
    attachPetToScene = true
  } = options;

  const rigRoot = new THREE.Group();
  const avatarGroup = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcdb2, flatShading: true });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, flatShading: true });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, flatShading: true });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3a86ff, flatShading: true });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.4, roughness: 0.3, flatShading: true });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x8338ec, flatShading: true });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x8d5b4c, flatShading: true });

  const headRadius = 0.34;
  const torsoRadius = 0.22;
  const torsoLength = 0.48;
  const legHipY = 0.44;
  const shoulderY = legHipY + torsoLength + torsoRadius * 1.45;

  const torsoGeo = createCapsuleGeometry(torsoRadius, torsoLength, 8, 12);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.position.set(0, legHipY + torsoLength * 0.5 + torsoRadius * 0.4, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  avatarGroup.add(torsoMesh);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 14, 14), skinMat);
  headMesh.position.set(0, shoulderY + headRadius * 0.78, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  avatarGroup.add(headMesh);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius * 1.04, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
    hairMat
  );
  hairCap.position.set(0, shoulderY + headRadius * 0.82, -0.02);
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;
  avatarGroup.add(hairCap);

  if (hasHat) {
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(headRadius * 0.78, 0.34, 8), hatMat);
    hatCone.position.set(0, shoulderY + headRadius * 1.72, 0.02);
    hatCone.castShadow = true;
    avatarGroup.add(hatCone);
  }

  if (hasBackpack) {
    const backpack = new THREE.Mesh(createCapsuleGeometry(0.16, 0.28, 6, 10), bagMat);
    backpack.position.set(0, legHipY + torsoLength * 0.62, -0.25);
    backpack.castShadow = true;
    avatarGroup.add(backpack);
  }

  const armGeo = createCapsuleGeometry(0.08, 0.28, 6, 10);
  armGeo.translate(0, -0.18, 0);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-(torsoRadius + 0.06), shoulderY, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, shirtMat);
  leftArmMesh.castShadow = true;
  leftArmPivot.add(leftArmMesh);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(torsoRadius + 0.06, shoulderY, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, shirtMat);
  rightArmMesh.castShadow = true;
  rightArmPivot.add(rightArmMesh);

  if (hasFishingRod) {
    const rodGroup = new THREE.Group();
    rodGroup.position.set(0, -0.26, 0.04);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 1.35, 8), rodMat);
    pole.position.set(0, 0.2, 0.42);
    pole.rotation.x = 0.82;
    pole.castShadow = true;

    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.85, 4),
      new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true })
    );
    line.position.set(0, -0.15, 0.96);

    const floatBobber = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xff595e, flatShading: true })
    );
    floatBobber.position.set(0, -0.58, 0.96);

    rodGroup.add(pole, line, floatBobber);
    rightArmPivot.add(rodGroup);
  }

  avatarGroup.add(leftArmPivot, rightArmPivot);

  const legGeo = createCapsuleGeometry(0.09, 0.28, 6, 10);
  legGeo.translate(0, -0.18, 0);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.13, legHipY, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
  leftLegMesh.castShadow = true;
  leftLegPivot.add(leftLegMesh);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.13, legHipY, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
  rightLegMesh.castShadow = true;
  rightLegPivot.add(rightLegMesh);

  avatarGroup.add(leftLegPivot, rightLegPivot);

  let pedalLeft = null;
  let pedalRight = null;

  if (kind === 'bike') {
    avatarGroup.position.set(0, 0.24, -0.06);
    avatarGroup.rotation.x = 0.16;
    leftArmPivot.rotation.x = -1.15;
    rightArmPivot.rotation.x = -1.15;

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, flatShading: true });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.6, roughness: 0.25, flatShading: true });
    const wGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.09, 12);
    wGeo.rotateZ(Math.PI / 2);

    const frontWheel = new THREE.Mesh(wGeo, wheelMat);
    frontWheel.position.set(0, 0.26, 0.52);
    frontWheel.castShadow = true;

    const backWheel = new THREE.Mesh(wGeo, wheelMat);
    backWheel.position.set(0, 0.26, -0.52);
    backWheel.castShadow = true;

    const frameBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.02), frameMat);
    frameBar.position.set(0, 0.42, 0);
    frameBar.castShadow = true;

    const seatPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), hatMat);
    seatPost.position.set(0, 0.62, -0.08);

    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.07), hatMat);
    handleBar.position.set(0, 0.72, 0.44);

    pedalLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.16), hatMat);
    pedalLeft.position.set(-0.14, 0.26, 0.05);
    pedalRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.16), hatMat);
    pedalRight.position.set(0.14, 0.26, -0.05);

    rigRoot.add(frontWheel, backWheel, frameBar, seatPost, handleBar, pedalLeft, pedalRight);
  } else if (kind === 'skateboard') {
    avatarGroup.position.set(0, 0.14, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.95), new THREE.MeshStandardMaterial({ color: 0xff006e, flatShading: true }));
    board.position.set(0, 0.1, 0);
    board.castShadow = true;
    rigRoot.add(board);
  } else if (kind === 'jetski') {
    avatarGroup.position.set(0, 0.46, -0.1);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 1.95), new THREE.MeshStandardMaterial({ color: 0xff006e, flatShading: true }));
    hull.position.y = 0.18;
    hull.castShadow = true;
    rigRoot.add(hull);
  } else if (kind === 'paddleboard') {
    avatarGroup.position.set(0, 0.14, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 2.2), new THREE.MeshStandardMaterial({ color: 0xffbe0b, flatShading: true }));
    board.position.y = 0.08;
    board.castShadow = true;
    const paddle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), hatMat);
    paddle.position.set(0.36, 0.72, 0.15);
    paddle.rotation.x = 0.25;
    rigRoot.add(board, paddle);
  }

  rigRoot.add(avatarGroup);

  let petGroup = null;
  if (hasPet) {
    petGroup = new THREE.Group();
    const petMat = new THREE.MeshStandardMaterial({ color: petColor, flatShading: true });
    const petBody = new THREE.Mesh(createCapsuleGeometry(0.11, 0.22, 6, 8), petMat);
    petBody.rotation.x = Math.PI / 2;
    petBody.position.set(0, 0.16, 0);
    petBody.castShadow = true;

    const petHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), petMat);
    petHead.position.set(0, 0.28, 0.14);
    petHead.castShadow = true;

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), hatMat);
    earL.position.set(-0.08, 0.42, 0.14);
    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), hatMat);
    earR.position.set(0.08, 0.42, 0.14);

    petGroup.add(petBody, petHead, earL, earR);
    petGroup.position.set(-0.65, 0, -0.45);
    if (attachPetToScene && threeScene) {
      threeScene.add(petGroup);
    }
  }

  return {
    root: rigRoot,
    avatar: avatarGroup,
    leftArm: leftArmPivot,
    rightArm: rightArmPivot,
    leftLeg: leftLegPivot,
    rightLeg: rightLegPivot,
    pedalLeft: pedalLeft,
    pedalRight: pedalRight,
    pet: petGroup
  };
}

function makeLuxurySquarePlatform(x, z, size, topHexColor) {
  const group = new THREE.Group();
  const thickness = 1.8;
  const geo = new THREE.BoxGeometry(size, thickness, size);
  const stripeTex = makePinkWhiteStripeTexture();

  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, flatShading: true });
  const topMat = new THREE.MeshStandardMaterial({ color: topHexColor, flatShading: true });
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });

  const mats = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
  const mesh = new THREE.Mesh(geo, mats);
  mesh.position.set(x, -thickness / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    metalness: 0.65,
    roughness: 0.25,
    flatShading: true
  });
  const borderTop = new THREE.Mesh(new THREE.BoxGeometry(size + 0.2, 0.14, size + 0.2), goldMat);
  borderTop.position.set(x, -0.04, z);
  borderTop.castShadow = true;
  borderTop.receiveShadow = true;
  group.add(borderTop);

  return group;
}

function makeMegaPinkBridge(x1, z1, x2, z2, width = 4.2) {
  const bridgeRoot = new THREE.Group();
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const archPeak = 1.35;
  const bridgeBaseY = 0.05;

  bridgeProfiles.push({
    x1: x1,
    z1: z1,
    dx: dx,
    dz: dz,
    lenSq: dx * dx + dz * dz,
    width: width,
    baseY: bridgeBaseY + 0.16,
    archHeight: archPeak
  });

  bridgeRoot.position.set((x1 + x2) / 2, bridgeBaseY, (z1 + z2) / 2);
  bridgeRoot.rotation.y = yaw;

  const deckMat = new THREE.MeshStandardMaterial({ color: 0xfff0f5, flatShading: true });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff5d8f, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.2, flatShading: true });

  const segments = 16;
  const segLen = (len / segments) * 1.06;
  for (let i = 0; i < segments; i++) {
    const u = (i + 0.5) / segments - 0.5;
    const archHeight = Math.cos(u * Math.PI) * archPeak;
    const tiltAngle = Math.sin(u * Math.PI) * 0.16;
    const zPos = u * len;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.32, segLen), deckMat);
    slab.position.set(0, archHeight, zPos);
    slab.rotation.x = tiltAngle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    bridgeRoot.add(slab);

    const girder = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 0.24, segLen), goldMat);
    girder.position.set(0, archHeight - 0.24, zPos);
    girder.rotation.x = tiltAngle;
    girder.castShadow = true;
    bridgeRoot.add(girder);

    [-width / 2 + 0.16, width / 2 - 0.16].forEach((sideX, sideIdx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.05, 6), pinkMat);
      post.position.set(sideX, archHeight + 0.55, zPos);
      post.rotation.x = tiltAngle;
      post.castShadow = true;
      bridgeRoot.add(post);

      const railSeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, segLen), pinkMat);
      railSeg.position.set(sideX, archHeight + 1.08, zPos);
      railSeg.rotation.x = tiltAngle;
      railSeg.castShadow = true;
      bridgeRoot.add(railSeg);

      const topPyramid = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 4), goldMat);
      topPyramid.position.set(sideX, archHeight + 1.3, zPos);
      bridgeRoot.add(topPyramid);

      const glowingLampMat = new THREE.MeshStandardMaterial({
        color: 0xfff3b0,
        emissive: 0xffbe0b,
        emissiveIntensity: 1.35,
        roughness: 0.15,
        metalness: 0.5,
        flatShading: true
      });
      const lampOrnament = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glowingLampMat);
      const lampBaseY = archHeight + 1.56;
      lampOrnament.position.set(sideX, lampBaseY, zPos);
      bridgeRoot.add(lampOrnament);

      bridgeLights.push({
        mesh: lampOrnament,
        material: glowingLampMat,
        baseY: lampBaseY,
        phase: i * 0.45 + sideIdx * 0.6
      });
    });
  }

  [-width / 2 + 0.1, width / 2 - 0.1].forEach(sideX => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.6, 0.55), pinkMat);
    pylon.position.set(sideX, 2.3, 0);
    pylon.castShadow = true;
    const capCone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 4), goldMat);
    capCone.position.set(sideX, 5.2, 0);
    capCone.castShadow = true;
    bridgeRoot.add(pylon, capCone);
  });

  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.42, 0.65), goldMat);
  crossBeam.position.set(0, 4.2, 0);
  crossBeam.castShadow = true;
  const archCrown = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.3, 6), pinkMat);
  archCrown.position.set(0, 5.0, 0);
  archCrown.castShadow = true;
  bridgeRoot.add(crossBeam, archCrown);

  return bridgeRoot;
}

function makePolyTree(x, y, z, usePurple = false, scale = 1.0, hasGoldFruit = false) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);
  tree.scale.set(scale, scale, scale);
  obstacleColliders.push({ x: x, z: z, radius: 1.05 * scale });

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 1.9, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8d5b4c, flatShading: true });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const palette = usePurple
    ? [0x9b5de5, 0xc77dff, 0xb5179e]
    : [0x52b788, 0x74c69d, 0x40916c];

  const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), new THREE.MeshStandardMaterial({ color: palette[0], flatShading: true }));
  b1.position.set(0, 2.25, 0);
  b1.castShadow = true;
  b1.receiveShadow = true;
  tree.add(b1);

  const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88, 0), new THREE.MeshStandardMaterial({ color: palette[1], flatShading: true }));
  b2.position.set(0.68, 1.9, 0.35);
  b2.castShadow = true;
  b2.receiveShadow = true;
  tree.add(b2);

  const b3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: palette[2], flatShading: true }));
  b3.position.set(-0.58, 2.55, -0.32);
  b3.castShadow = true;
  b3.receiveShadow = true;
  tree.add(b3);

  if (hasGoldFruit) {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.2, flatShading: true });
    [[0.9, 2.2, 0.6], [-0.8, 2.1, 0.5], [0.2, 3.1, -0.2]].forEach(([gx, gy, gz]) => {
      const fruit = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
      fruit.position.set(gx, gy, gz);
      tree.add(fruit);
    });
  }

  return tree;
}

function makeLuxuryBench(x, y, z, rotY = 0) {
  const bench = new THREE.Group();
  bench.position.set(x, y, z);
  bench.rotation.y = rotY;
  obstacleColliders.push({ x: x, z: z, radius: 0.75 });

  const seatMat = new THREE.MeshStandardMaterial({ color: 0xe6ccb2, flatShading: true });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xff8fab, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.6, roughness: 0.25, flatShading: true });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, flatShading: true });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.65), seatMat);
  seat.position.y = 0.45;
  seat.castShadow = true;
  seat.receiveShadow = true;
  bench.add(seat);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.45), cushionMat);
  cushion.position.set(0, 0.53, 0.02);
  cushion.receiveShadow = true;
  bench.add(cushion);

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.52, 0.12), seatMat);
  back.position.set(0, 0.74, -0.26);
  back.rotation.x = -0.15;
  back.castShadow = true;
  bench.add(back);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.08, 0.16), trimMat);
  topTrim.position.set(0, 1.0, -0.3);
  topTrim.castShadow = true;
  bench.add(topTrim);

  const legGeo = new THREE.BoxGeometry(0.14, 0.45, 0.58);
  const legL = new THREE.Mesh(legGeo, legMat);
  legL.position.set(-0.8, 0.225, 0);
  legL.castShadow = true;
  bench.add(legL);

  const legR = new THREE.Mesh(legGeo, legMat);
  legR.position.set(0.8, 0.225, 0);
  legR.castShadow = true;
  bench.add(legR);

  return bench;
}

function makeLuxuryStreetLamp(x, y, z) {
  const lamp = new THREE.Group();
  lamp.position.set(x, y, z);
  obstacleColliders.push({ x: x, z: z, radius: 0.45 });

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.65, roughness: 0.25, flatShading: true });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffbe0b,
    emissiveIntensity: 1.0
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.35, 6), goldMat);
  base.position.y = 0.175;
  base.castShadow = true;
  lamp.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 8), poleMat);
  post.position.y = 1.5;
  post.castShadow = true;
  lamp.add(post);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 6), goldMat);
  ring.position.y = 2.6;
  lamp.add(ring);

  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), bulbMat);
  bulb.position.y = 3.15;
  lamp.add(bulb);

  return lamp;
}

function makeLuxuryFerrisWheel(x, y, z, rotY = 0) {
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(x, y, z);
  wheelGroup.rotation.y = rotY;
  wheelGroup.userData.isFerris = true;
  ferrisWheelAnchor = { x: x, y: y, z: z, rotY: rotY };
  ferrisCabins = [];
  obstacleColliders.push({ x: x, z: z, radius: 1.9 });

  const radius = 3.6;
  const hubHeight = 4.4;
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.2, flatShading: true });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff70a6, flatShading: true });
  const cabinColors = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xff924c, 0x00bbf9, 0xf15bb5];

  const legGeo = new THREE.CylinderGeometry(0.12, 0.16, 4.9, 6);
  [-0.9, 0.9].forEach(zSide => {
    const leftLeg = new THREE.Mesh(legGeo, goldMat);
    leftLeg.position.set(-2.2, 2.2, zSide);
    leftLeg.rotation.z = -0.45;
    leftLeg.castShadow = true;
    leftLeg.userData.isFerris = true;

    const rightLeg = new THREE.Mesh(legGeo, goldMat);
    rightLeg.position.set(2.2, 2.2, zSide);
    rightLeg.rotation.z = 0.45;
    rightLeg.castShadow = true;
    rightLeg.userData.isFerris = true;

    wheelGroup.add(leftLeg, rightLeg);
  });

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.3, 12), goldMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(0, hubHeight, 0);
  axle.castShadow = true;
  axle.userData.isFerris = true;
  wheelGroup.add(axle);

  const rotor = new THREE.Group();
  rotor.position.set(0, hubHeight, 0);
  rotor.userData.isFerris = true;

  [-0.85, 0.85].forEach(zSide => {
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.1, 8, 24), pinkMat);
    outerRim.position.z = zSide;
    outerRim.castShadow = true;
    outerRim.userData.isFerris = true;

    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.72, 0.07, 8, 20), goldMat);
    innerRim.position.z = zSide;
    innerRim.userData.isFerris = true;
    rotor.add(outerRim, innerRim);
  });

  const cabinCount = 8;
  for (let i = 0; i < cabinCount; i++) {
    const angle = (Math.PI * 2 / cabinCount) * i;
    const cx = Math.cos(angle) * radius;
    const cy = Math.sin(angle) * radius;

    [-0.85, 0.85].forEach(zSide => {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius, 0.07, 0.07), goldMat);
      spoke.position.set(cx / 2, cy / 2, zSide);
      spoke.rotation.z = angle;
      spoke.castShadow = true;
      spoke.userData.isFerris = true;
      rotor.add(spoke);
    });

    const cabinGroup = new THREE.Group();
    cabinGroup.position.set(cx, cy, 0);
    cabinGroup.userData.isFerris = true;
    const cabinBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.65, 1.3),
      new THREE.MeshStandardMaterial({ color: cabinColors[i % cabinColors.length], flatShading: true })
    );
    cabinBox.castShadow = true;
    cabinBox.userData.isFerris = true;
    const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 1.38), goldMat);
    cabinRoof.position.y = 0.38;
    cabinRoof.userData.isFerris = true;
    cabinGroup.add(cabinBox, cabinRoof);
    rotor.add(cabinGroup);
    ferrisCabins.push(cabinGroup);
  }

  wheelGroup.add(rotor);
  ferrisWheelRotor = rotor;

  return wheelGroup;
}

function makeDolphin(startX, startZ, radiusX, radiusZ, speed, phase) {
  const dolphin = new THREE.Group();
  const dolphinMat = new THREE.MeshStandardMaterial({ color: 0x48cae4, flatShading: true });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, flatShading: true });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), dolphinMat);
  body.scale.set(0.85, 0.92, 2.35);
  body.castShadow = true;
  dolphin.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 10), bellyMat);
  belly.scale.set(0.76, 0.62, 1.95);
  belly.position.set(0, -0.1, 0.05);
  dolphin.add(belly);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 8), dolphinMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.88);
  snout.castShadow = true;
  dolphin.add(snout);

  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.lineTo(0.45, 0.52);
  dorsalShape.lineTo(-0.32, 0.05);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.06, bevelEnabled: false });
  dorsalGeo.center();
  dorsalGeo.rotateY(Math.PI / 2);
  const dorsalFin = new THREE.Mesh(dorsalGeo, dolphinMat);
  dorsalFin.position.set(0, 0.34, 0.02);
  dorsalFin.castShadow = true;
  dolphin.add(dorsalFin);

  [-1, 1].forEach(side => {
    const pecFin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 5), dolphinMat);
    pecFin.position.set(side * 0.34, -0.14, 0.22);
    pecFin.rotation.z = side * 1.15;
    pecFin.rotation.x = -0.35;
    pecFin.castShadow = true;
    dolphin.add(pecFin);
  });

  const tailStalk = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 8), dolphinMat);
  tailStalk.rotation.x = -Math.PI / 2;
  tailStalk.position.set(0, 0.02, -0.82);
  dolphin.add(tailStalk);

  [-1, 1].forEach(side => {
    const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.54, 4), dolphinMat);
    fluke.scale.set(1, 1, 0.28);
    fluke.position.set(side * 0.26, 0.04, -1.08);
    fluke.rotation.z = side * 1.35;
    fluke.castShadow = true;
    dolphin.add(fluke);
  });

  dolphins.push({
    mesh: dolphin,
    centerX: startX,
    centerZ: startZ,
    radiusX: radiusX,
    radiusZ: radiusZ,
    speed: speed,
    phase: phase
  });

  return dolphin;
}

function makeSeaCreature(type, centerX, centerZ, radiusX, radiusZ, speed, phase) {
  const group = new THREE.Group();
  const animParts = {};

  if (type === 'turtle') {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, flatShading: true });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x52b788, flatShading: true });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x74c69d, flatShading: true });

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), shellMat);
    shell.scale.set(1.05, 0.55, 1.25);
    shell.position.y = 0.02;
    shell.castShadow = true;
    group.add(shell);

    const shellRim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 6, 16), rimMat);
    shellRim.rotation.x = Math.PI / 2;
    shellRim.scale.set(1.05, 1.25, 1);
    shellRim.position.y = 0.02;
    group.add(shellRim);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), skinMat);
    head.scale.set(0.95, 0.85, 1.25);
    head.position.set(0, 0.04, 0.86);
    head.castShadow = true;
    group.add(head);

    const leftFrontFin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 5), skinMat);
    leftFrontFin.position.set(-0.68, -0.02, 0.34);
    leftFrontFin.rotation.z = 1.25;
    leftFrontFin.rotation.y = -0.3;
    leftFrontFin.castShadow = true;

    const rightFrontFin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 5), skinMat);
    rightFrontFin.position.set(0.68, -0.02, 0.34);
    rightFrontFin.rotation.z = -1.25;
    rightFrontFin.rotation.y = 0.3;
    rightFrontFin.castShadow = true;

    const leftBackFin = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), skinMat);
    leftBackFin.position.set(-0.44, -0.03, -0.58);
    leftBackFin.rotation.z = 1.1;
    leftBackFin.rotation.x = -0.5;

    const rightBackFin = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), skinMat);
    rightBackFin.position.set(0.44, -0.03, -0.58);
    rightBackFin.rotation.z = -1.1;
    rightBackFin.rotation.x = -0.5;

    group.add(leftFrontFin, rightFrontFin, leftBackFin, rightBackFin);
    animParts.leftFrontFin = leftFrontFin;
    animParts.rightFrontFin = rightFrontFin;
  } else if (type === 'jellyfish') {
    const bellMat = new THREE.MeshStandardMaterial({
      color: 0xf72585,
      emissive: 0xff70a6,
      emissiveIntensity: 0.85,
      flatShading: true
    });
    const tentacleMat = new THREE.MeshStandardMaterial({
      color: 0xcdb4db,
      emissive: 0xc77dff,
      emissiveIntensity: 0.55,
      flatShading: true
    });

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), bellMat);
    bell.position.y = 0.25;
    group.add(bell);

    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 / 6) * i;
      const tentacle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.012, 0.68, 6), tentacleMat);
      tentacle.position.set(Math.cos(ang) * 0.2, -0.15, Math.sin(ang) * 0.2);
      group.add(tentacle);
    }
  } else {
    const rayMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, flatShading: true });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, flatShading: true });

    const bodyCore = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), rayMat);
    bodyCore.scale.set(1.15, 0.28, 1.35);
    bodyCore.castShadow = true;
    group.add(bodyCore);

    const bellyCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), bellyMat);
    bellyCore.scale.set(1.05, 0.22, 1.2);
    bellyCore.position.y = -0.04;
    group.add(bellyCore);

    const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.45, 4), rayMat);
    leftWing.rotation.z = Math.PI / 2;
    leftWing.rotation.y = 0.2;
    leftWing.scale.set(0.22, 1, 0.78);
    leftWing.position.set(-0.78, 0, 0.05);
    leftWing.castShadow = true;

    const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.45, 4), rayMat);
    rightWing.rotation.z = -Math.PI / 2;
    rightWing.rotation.y = -0.2;
    rightWing.scale.set(0.22, 1, 0.78);
    rightWing.position.set(0.78, 0, 0.05);
    rightWing.castShadow = true;

    [-0.18, 0.18].forEach(hx => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), rayMat);
      horn.position.set(hx, 0.01, 0.52);
      horn.rotation.x = Math.PI * 0.42;
      horn.rotation.z = hx > 0 ? -0.25 : 0.25;
      group.add(horn);
    });

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 1.25, 6), rayMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, 0, -1.02);
    group.add(leftWing, rightWing, tail);

    animParts.leftWing = leftWing;
    animParts.rightWing = rightWing;
  }

  seaCreatures.push({
    mesh: group,
    type: type,
    centerX: centerX,
    centerZ: centerZ,
    radiusX: radiusX,
    radiusZ: radiusZ,
    speed: speed,
    phase: phase,
    animParts: animParts
  });

  return group;
}

function makeLuxuryCruiseShip(centerX, centerZ, orbitRx, orbitRz, speed) {
  const ship = new THREE.Group();
  const hullWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
  const hullNavy = new THREE.MeshStandardMaterial({ color: 0x1d3557, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.2, flatShading: true });
  const funnelMat = new THREE.MeshStandardMaterial({ color: 0xff595e, flatShading: true });

  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.8, 9.4), hullNavy);
  lowerHull.position.y = 0.25;
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  ship.add(lowerHull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.95, 2.5, 4), hullNavy);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 0.42, 1);
  bow.position.set(0, 0.25, 5.5);
  bow.castShadow = true;
  ship.add(bow);

  const midDeck = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.95, 8.2), hullWhite);
  midDeck.position.set(0, 1.08, -0.2);
  midDeck.castShadow = true;
  const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.14, 8.3), goldMat);
  goldStripe.position.set(0, 1.54, -0.2);
  ship.add(midDeck, goldStripe);

  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.78, 5.8), hullWhite);
  upperDeck.position.set(0, 1.9, -0.5);
  upperDeck.castShadow = true;
  const bridgeBox = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.48, 1.15), new THREE.MeshStandardMaterial({ color: 0x90e0ef, flatShading: true }));
  bridgeBox.position.set(0, 2.42, 1.5);
  ship.add(upperDeck, bridgeBox);

  [-1.2, -2.6].forEach(fz => {
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 1.35, 8), funnelMat);
    funnel.position.set(0, 2.8, fz);
    funnel.castShadow = true;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 8), goldMat);
    ring.position.set(0, 3.42, fz);
    ship.add(funnel, ring);
  });

  cruiseShip = {
    mesh: ship,
    centerX: centerX,
    centerZ: centerZ,
    radiusX: orbitRx,
    radiusZ: orbitRz,
    speed: speed
  };

  obstacleColliders.push({
    getX: () => ship.position.x,
    getZ: () => ship.position.z,
    radius: 3.4
  });

  return ship;
}

function makeFloatingCloud(x, y, z, scale = 1.0) {
  const cloud = new THREE.Group();
  cloud.position.set(x, y, z);
  cloud.scale.set(scale, scale, scale);

  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
  const goldAccent = new THREE.MeshStandardMaterial({ color: 0xffe599, flatShading: true });

  const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), cloudMat);
  c1.position.set(0, 0, 0);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.85), cloudMat);
  c2.position.set(0.82, -0.1, 0.1);
  const c3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), cloudMat);
  c3.position.set(-0.78, -0.1, -0.1);
  const c4 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.65), goldAccent);
  c4.position.set(0, -0.42, 0);

  cloud.add(c1, c2, c3, c4);
  floatingClouds.push({
    mesh: cloud,
    baseX: x,
    baseY: y,
    phase: Math.random() * Math.PI * 2
  });

  return cloud;
}

function makeMultiPointTraveler(waypoints, speed, charOptions = {}, villagerMeta = null) {
  const kind = charOptions.kind || 'walk';
  const root = new THREE.Group();
  let rig = null;

  if (kind === 'car') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: charOptions.shirtColor || 0xff595e, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.6, roughness: 0.25, flatShading: true });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, flatShading: true });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 1.9), bodyMat);
    body.position.y = 0.35;
    body.castShadow = true;
    root.add(body);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.96), goldMat);
    bumper.position.y = 0.25;
    root.add(bumper);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 1.05), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }));
    roof.position.set(0, 0.74, -0.1);
    roof.castShadow = true;
    root.add(roof);

    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    [[-0.6, 0.22, 0.58], [0.6, 0.22, 0.58], [-0.6, 0.22, -0.58], [0.6, 0.22, -0.58]].forEach(p => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(...p);
      root.add(w);
    });
  } else {
    rig = makeCuteCharacterRig(charOptions);
    root.add(rig.root);
  }

  const pts = waypoints.map(p => new THREE.Vector3(p.x, p.y, p.z));
  const segIndex = 0;
  root.position.copy(pts[0]);
  if (pts.length > 1) {
    root.lookAt(pts[1].x, pts[1].y, pts[1].z);
  }

  const actorObj = {
    mesh: root,
    rig: rig,
    waypoints: pts,
    segIndex: segIndex,
    t: Math.random() * 0.4,
    dir: 1,
    speed: speed,
    kind: kind,
    animPhase: Math.random() * Math.PI * 2,
    isPausedForChat: false
  };
  animatedActors.push(actorObj);

  if (villagerMeta) {
    clickableVillagers.push({
      mesh: root,
      actor: actorObj,
      isChatting: false,
      name: villagerMeta.name,
      greetings: villagerMeta.greetings
    });
  }

  return root;
}

// ==========================================
// 9. 世界建構與每幀動畫更新
// ==========================================
function buildGrandWorld(scene) {
  animatedActors = [];
  bridgeProfiles = [];
  floatingClouds = [];
  spinningOrnaments = [];
  bridgeLights = [];
  bandLights = [];
  bandPerformers = [];
  ferrisCabins = [];
  dolphins = [];
  seaCreatures = [];
  slideSwimmers = [];
  obstacleColliders = [];
  clickableVillagers = [];
  stampSpots = [];

  const waterGeo = new THREE.PlaneGeometry(520, 520, 120, 120);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x48cae4,
    roughness: 0.22,
    metalness: 0.18,
    flatShading: true
  });
  waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.35;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  scene.add(makeLuxurySquarePlatform(-20.0, 17.5, 16.0, 0xffe599));
  scene.add(makeLuxurySquarePlatform(0.0, 0.0, 17.5, 0xf4a261));
  scene.add(makeLuxurySquarePlatform(21.5, -18.5, 18.0, 0xa8dadc));

  scene.add(makeMegaPinkBridge(-14.2, 12.2, -5.6, 5.2, 4.0));
  scene.add(makeMegaPinkBridge(5.8, -5.2, 15.2, -13.2, 4.2));

  scene.add(makeLuxuryFerrisWheel(4.2, 0, -4.6, Math.PI * 0.2));
  scene.add(makeCityBandStage(-4.6, 0, 4.4, Math.PI * 0.22));

  const slidePack = makeResidentialPoolAndOceanSlide(18.5, -15.5, 14.2, -7.8);
  scene.add(slidePack.group);
  scene.add(makeSlideToSeaAndSwimBackActor(slidePack.slidePts, 0.16));

  // 建立 5 個集章點（初始皆為空心橘色圓圈）
  STAMP_DEFINITIONS.forEach(def => {
    const spot = createStampSpotMarker(def);
    stampSpots.push(spot);
    scene.add(spot.group);
  });

  scene.add(makePolyTree(-24.5, 0, 21.0, false, 1.15, true));
  scene.add(makePolyTree(-15.5, 0, 21.5, false, 0.95, false));
  scene.add(makePolyTree(-24.8, 0, 13.0, false, 1.0, false));
  scene.add(makePolyTree(25.5, 0, -23.0, true, 1.2, true));
  scene.add(makePolyTree(17.5, 0, -22.5, true, 1.0, false));
  scene.add(makePolyTree(-3.8, 0, -5.5, false, 0.9, false));

  scene.add(makeLuxuryBench(-17.5, 0, 14.5, 0.5));
  scene.add(makeLuxuryBench(2.2, 0, 4.8, -0.4));
  scene.add(makeLuxuryBench(20.0, 0, -13.5, 0.2));

  scene.add(makeLuxuryStreetLamp(-16.0, 0, 17.5));
  scene.add(makeLuxuryStreetLamp(0.0, 0, 6.2));
  scene.add(makeLuxuryStreetLamp(6.2, 0, 0.0));
  scene.add(makeLuxuryStreetLamp(18.0, 0, -18.5));

  scene.add(makeDolphin(-9.0, 18.0, 5.5, 4.2, 0.65, 0.0));
  scene.add(makeDolphin(-11.0, 19.5, 4.8, 3.8, 0.65, 0.8));
  scene.add(makeSeaCreature('turtle', -28.0, 8.0, 5.0, 4.0, 0.35, 1.2));
  scene.add(makeSeaCreature('jellyfish', 8.0, 18.0, 4.5, 3.5, 0.28, 2.1));
  scene.add(makeSeaCreature('ray', 24.0, 4.0, 6.0, 4.5, 0.42, 3.4));
  scene.add(makeLuxuryCruiseShip(2.0, 24.0, 9.5, 5.0, 0.16));

  scene.add(makeFloatingCloud(-14, 13, -10, 1.1));
  scene.add(makeFloatingCloud(12, 15, 8, 1.25));
  scene.add(makeFloatingCloud(4, 17, -22, 1.0));

  scene.add(makeMultiPointTraveler(
    [
      { x: -19.5, y: 0, z: 16.5 },
      { x: -12.0, y: 0, z: 10.2 },
      { x: -2.0, y: 0, z: 2.0 },
      { x: 3.5, y: 0, z: -2.5 }
    ],
    0.045,
    { kind: 'walk', shirtColor: 0xff70a6, hairColor: 0x3d2c2e, hasHat: true, hasBackpack: true },
    {
      name: '沙灘嚮導米亞',
      greetings: [
        '嗨！跨海粉色大橋通往市區跟城堡區，沿途風景超棒的！',
        '島上有 5 個橘色集章點，點選或走過去就能挑戰生活常識考題喔！'
      ]
    }
  ));

  scene.add(makeMultiPointTraveler(
    [
      { x: 1.5, y: 0, z: 3.5 },
      { x: 5.5, y: 0, z: 1.2 },
      { x: 4.0, y: 0, z: -3.0 },
      { x: 0.0, y: 0, z: -1.5 }
    ],
    0.042,
    { kind: 'walk', shirtColor: 0x00bbf9, hairColor: 0x2b2d42, hasHat: false, hasBackpack: false },
    {
      name: '市區音樂迷阿哲',
      greetings: [
        '聽到了嗎？廣場樂團的節奏超有活力！',
        '點我旁邊的摩天輪就能搭上去看整個海島全景！'
      ]
    }
  ));

  scene.add(makeMultiPointTraveler(
    [
      { x: 20.5, y: 0, z: -17.0 },
      { x: 24.5, y: 0, z: -15.0 },
      { x: 22.0, y: 0, z: -20.5 },
      { x: 18.5, y: 0, z: -18.5 }
    ],
    0.04,
    { kind: 'walk', shirtColor: 0x8ac926, hairColor: 0x6a4c93, hasHat: true, hasBackpack: true },
    {
      name: '城堡園丁諾亞',
      greetings: [
        '歡迎來到城堡區！紫色的魔法樹是不是很有童話感？',
        '滑水道一路滑進海裡超涼快的，你也去試試看吧！'
      ]
    }
  ));

  scene.add(makeMultiPointTraveler(
    [
      { x: -22.0, y: 0, z: 15.0 },
      { x: -17.0, y: 0, z: 19.5 },
      { x: -17.5, y: 0, z: 14.5 }
    ],
    0.065,
    { kind: 'bike', shirtColor: 0xffbe0b, hairColor: 0x3d2c2e, hasHat: true }
  ));

  scene.add(makeMultiPointTraveler(
    [
      { x: -5.5, y: 0, z: -3.5 },
      { x: 4.5, y: 0, z: 4.5 },
      { x: 5.2, y: 0, z: -4.2 },
      { x: -4.8, y: 0, z: -4.8 }
    ],
    0.075,
    { kind: 'car', shirtColor: 0xff595e }
  ));
}

function updateGrandAnimations(timeSec) {
  // 集章點呼吸光效
  stampSpots.forEach((spot, idx) => {
    const pulse = 1.0 + Math.sin(timeSec * 3.5 + idx) * 0.06;
    if (!spot.solved && spot.hollowRing) {
      spot.hollowRing.scale.set(pulse, pulse, 1);
    } else if (spot.solved && spot.solidDisc) {
      spot.solidDisc.position.y = 0.07 + Math.sin(timeSec * 2.5 + idx) * 0.02;
    }
  });

  if (ferrisWheelRotor) {
    ferrisWheelRotor.rotation.z = timeSec * 0.25;
  }

  bridgeLights.forEach(item => {
    item.mesh.position.y = item.baseY + Math.sin(timeSec * 3.0 + item.phase) * 0.08;
    item.mesh.rotation.y = timeSec * 1.6 + item.phase;
    item.material.emissiveIntensity = 1.15 + Math.sin(timeSec * 4.2 + item.phase) * 0.45;
  });

  bandLights.forEach(item => {
    item.material.emissiveIntensity = 1.1 + Math.sin(timeSec * 6.5 + item.phase) * 0.65;
  });

  bandPerformers.forEach(perf => {
    const bounce = Math.abs(Math.sin(timeSec * 5.0 + perf.phase)) * 0.08;
    perf.rig.root.position.y = 0.62 + bounce;
    perf.rig.leftArm.rotation.x = Math.sin(timeSec * 8.0 + perf.phase) * 0.55;
    perf.rig.rightArm.rotation.x = -Math.sin(timeSec * 8.0 + perf.phase) * 0.55;
  });

  slideSwimmers.forEach(sw => {
    sw.phase = (sw.phase + sw.speed * 0.016) % 1.0;
    if (sw.phase < 0.55) {
      const tSlide = sw.phase / 0.55;
      const p = evalSlidePath(sw.slidePts, tSlide);
      const pNext = evalSlidePath(sw.slidePts, Math.min(1, tSlide + 0.04));
      sw.rig.root.position.set(p.x, p.y + 0.16, p.z);
      sw.rig.root.lookAt(pNext.x, pNext.y + 0.16, pNext.z);
      sw.rig.avatar.rotation.x = 0.35;
    } else {
      const tSwim = (sw.phase - 0.55) / 0.45;
      const p = evalSlidePath(sw.swimPts, tSwim);
      const pNext = evalSlidePath(sw.swimPts, Math.min(1, tSwim + 0.05));
      sw.rig.root.position.set(p.x, p.y + Math.sin(timeSec * 4.5) * 0.04, p.z);
      sw.rig.root.lookAt(pNext.x, pNext.y, pNext.z);
      sw.rig.avatar.rotation.x = 0.45;
      sw.rig.leftArm.rotation.x = Math.sin(timeSec * 9) * 0.7;
      sw.rig.rightArm.rotation.x = -Math.sin(timeSec * 9) * 0.7;
    }
  });

  dolphins.forEach(d => {
    const ang = timeSec * d.speed + d.phase;
    const x = d.centerX + Math.cos(ang) * d.radiusX;
    const z = d.centerZ + Math.sin(ang) * d.radiusZ;
    const jumpY = -0.15 + Math.max(0, Math.sin(ang * 2.0)) * 0.85;
    const nextAng = ang + 0.06;
    const nx = d.centerX + Math.cos(nextAng) * d.radiusX;
    const nz = d.centerZ + Math.sin(nextAng) * d.radiusZ;
    const ny = -0.15 + Math.max(0, Math.sin(nextAng * 2.0)) * 0.85;
    d.mesh.position.set(x, jumpY, z);
    d.mesh.lookAt(nx, ny, nz);
  });

  seaCreatures.forEach(sc => {
    const ang = timeSec * sc.speed + sc.phase;
    const x = sc.centerX + Math.cos(ang) * sc.radiusX;
    const z = sc.centerZ + Math.sin(ang) * sc.radiusZ;
    const y = sc.type === 'jellyfish' ? 0.1 + Math.sin(timeSec * 2.5 + sc.phase) * 0.25 : -0.22;
    const nextAng = ang + 0.05;
    const nx = sc.centerX + Math.cos(nextAng) * sc.radiusX;
    const nz = sc.centerZ + Math.sin(nextAng) * sc.radiusZ;
    sc.mesh.position.set(x, y, z);
    sc.mesh.lookAt(nx, y, nz);

    if (sc.animParts.leftFrontFin && sc.animParts.rightFrontFin) {
      const flap = Math.sin(timeSec * 5.0 + sc.phase) * 0.35;
      sc.animParts.leftFrontFin.rotation.y = -0.3 + flap;
      sc.animParts.rightFrontFin.rotation.y = 0.3 - flap;
    }
    if (sc.animParts.leftWing && sc.animParts.rightWing) {
      const wingFlap = Math.sin(timeSec * 4.5 + sc.phase) * 0.28;
      sc.animParts.leftWing.rotation.z = Math.PI / 2 + wingFlap;
      sc.animParts.rightWing.rotation.z = -Math.PI / 2 - wingFlap;
    }
  });

  if (cruiseShip) {
    const ang = timeSec * cruiseShip.speed;
    const x = cruiseShip.centerX + Math.cos(ang) * cruiseShip.radiusX;
    const z = cruiseShip.centerZ + Math.sin(ang) * cruiseShip.radiusZ;
    const nx = cruiseShip.centerX + Math.cos(ang + 0.04) * cruiseShip.radiusX;
    const nz = cruiseShip.centerZ + Math.sin(ang + 0.04) * cruiseShip.radiusZ;
    cruiseShip.mesh.position.set(x, 0, z);
    cruiseShip.mesh.lookAt(nx, 0, nz);
  }

  floatingClouds.forEach(cl => {
    cl.mesh.position.x = cl.baseX + Math.sin(timeSec * 0.35 + cl.phase) * 2.2;
    cl.mesh.position.y = cl.baseY + Math.cos(timeSec * 0.8 + cl.phase) * 0.25;
  });

  animatedActors.forEach(actor => {
    if (actor.isPausedForChat) return;
    if (!actor.waypoints || actor.waypoints.length < 2) return;

    const a = actor.waypoints[actor.segIndex];
    const bIdx = (actor.segIndex + actor.dir + actor.waypoints.length) % actor.waypoints.length;
    const b = actor.waypoints[bIdx];
    const segLen = Math.max(0.01, a.distanceTo(b));
    actor.t += (actor.speed * 0.16) / segLen;

    if (actor.t >= 1) {
      actor.t = 0;
      actor.segIndex = bIdx;
    }

    const currA = actor.waypoints[actor.segIndex];
    const nextIdx = (actor.segIndex + actor.dir + actor.waypoints.length) % actor.waypoints.length;
    const nextB = actor.waypoints[nextIdx];
    const pos = new THREE.Vector3().lerpVectors(currA, nextB, actor.t);
    const groundY = getGroundHeightAt(pos.x, pos.z);
    actor.mesh.position.set(pos.x, groundY, pos.z);
    actor.mesh.lookAt(nextB.x, groundY, nextB.z);

    if (actor.rig) {
      const swing = Math.sin(timeSec * 10 + actor.animPhase) * 0.55;
      actor.rig.leftLeg.rotation.x = swing;
      actor.rig.rightLeg.rotation.x = -swing;
      actor.rig.leftArm.rotation.x = -swing * 0.7;
      actor.rig.rightArm.rotation.x = swing * 0.7;
    }
  });
}