// 定義 TaipeiAllDistrictsScene 類別，管理台北 12 行政區平台、橋樑、地標、植栽與角色動畫
class TaipeiAllDistrictsScene { // 開始定義類別
  constructor(container) { // 建構函式，接收容器 DOM 元素
    this.container = container; // 儲存容器參考
    this.scene = new THREE.Scene(); // 建立 Three.js 場景
    this.scene.background = new THREE.Color(0xcff0ff); // 設定淡藍色天空背景
    this.scene.fog = new THREE.FogExp2(0xcff0ff, 0.0055); // 設定淡藍色指數霧效增加景深

    this.viewSize = 54; // 初始 viewSize，控制滾輪縮放對應的攝影機距離
    this.fovDeg = 45; // 初始垂直視角為 45 度
    this.yaw = Math.PI * 0.25; // 水平方位角（右上方方向）
    this.pitch = Math.PI * 0.25; // 俯仰角 45 度（從右上方 45 度往下看）
    this.target = new THREE.Vector3(0, 0.5, 0); // 攝影機注視中心點

    this.isDragging = false; // 記錄滑鼠左鍵是否按住拖曳
    this.prevMouseX = 0; // 記錄上一次滑鼠 X 座標
    this.prevMouseY = 0; // 記錄上一次滑鼠 Y 座標

    this.clock = new THREE.Clock(); // 建立計時器以取得每影格時間差 delta
    this.walkers = []; // 存放步行路人資料
    this.cyclists = []; // 存放騎腳踏車公仔資料
    this.skaters = []; // 存放溜滑板路人資料
    this.drivers = []; // 存放開車路人資料
    this.platformBounds = []; // 存放各行政區平台範圍供角色點對點移動

    this.initRenderer(); // 初始化渲染器與柔和陰影
    this.initCamera(); // 初始化透視攝影機
    this.initLights(); // 初始化場景光源
    this.initWater(); // 建立淡藍色水面
    this.buildAllDistrictPlatforms(); // 建立地圖上全部 12 個行政區的方形平台與粉白斜條紋側面
    this.buildPinkRailingsAndBridges(); // 建立每塊平台的粉色欄杆與連接橋樑
    this.populateDistrictLandmarksAndProps(); // 加入各區特色、多邊形樹、長椅與路燈
    this.spawnAgents(); // 建立走路、騎腳踏車、溜滑板與開車角色
    this.bindEvents(); // 綁定滑鼠與視窗縮放事件
  } // 結束建構函式

  initRenderer() { // 初始化渲染器方法
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // 建立啟用反鋸齒的渲染器
    this.renderer.setSize(window.innerWidth, window.innerHeight); // 設定畫布大小為全螢幕
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // 限制最高像素比維持流暢度
    this.renderer.shadowMap.enabled = true; // 啟用陰影貼圖
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 使用 PCFSoftShadowMap 產生柔和陰影
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; // 啟用 ACES 色調映射
    this.renderer.toneMappingExposure = 1.05; // 設定曝光度
    this.container.innerHTML = ''; // 清空容器內容
    this.container.appendChild(this.renderer.domElement); // 將渲染畫布掛載至容器
  } // 結束 initRenderer

  initCamera() { // 初始化透視攝影機方法
    const aspect = window.innerWidth / window.innerHeight; // 計算螢幕寬高比
    this.camera = new THREE.PerspectiveCamera(this.fovDeg, aspect, 0.1, 320); // 建立 PerspectiveCamera
    this.updateCameraTransform(); // 更新攝影機位置與朝向
  } // 結束 initCamera

  setFovFromCursorY(mouseY, height) { // 依滑鼠游標上下移動調整視角為 50 度到 20 度
    const safeHeight = Math.max(1, height); // 避免高度為 0 的保護值
    const t = THREE.MathUtils.clamp(mouseY / safeHeight, 0, 1); // 正規化游標垂直位置至 0 ~ 1
    this.fovDeg = THREE.MathUtils.lerp(50, 20, t); // 上方為 50 度，下方為 20 度
    this.camera.fov = this.fovDeg; // 更新攝影機 fov
    this.camera.updateProjectionMatrix(); // 重新計算投影矩陣
  } // 結束 setFovFromCursorY

  adjustViewSize(delta) { // 依滑鼠滾輪調整 viewSize 並同步縮放
    this.viewSize = THREE.MathUtils.clamp(this.viewSize + delta, 20, 110); // 限制 viewSize 範圍
    this.updateCameraTransform(); // 更新攝影機距離
  } // 結束 adjustViewSize

  updateCameraTransform() { // 計算攝影機在右上方 45 度與自訂角度下的世界座標
    const halfFovRad = THREE.MathUtils.degToRad(this.fovDeg * 0.5); // 一半視角轉為弧度
    const distance = (this.viewSize * 0.5) / Math.tan(halfFovRad); // 依 viewSize 計算攝影機距離
    const cosPitch = Math.cos(this.pitch); // 俯仰角餘弦值
    const sinPitch = Math.sin(this.pitch); // 俯仰角正弦值
    const cosYaw = Math.cos(this.yaw); // 方位角餘弦值
    const sinYaw = Math.sin(this.yaw); // 方位角正弦值

    this.camera.position.set( // 設定攝影機世界座標
      this.target.x + distance * cosPitch * sinYaw, // X 座標
      this.target.y + distance * sinPitch, // Y 座標
      this.target.z + distance * cosPitch * cosYaw // Z 座標
    ); // 結束設定位置
    this.camera.lookAt(this.target); // 注視場景中心
  } // 結束 updateCameraTransform

  initLights() { // 初始化光源方法
    const hemiLight = new THREE.HemisphereLight(0xeaf8ff, 0x7ec8e3, 0.78); // 建立半球光
    hemiLight.position.set(0, 60, 0); // 設定半球光位置
    this.scene.add(hemiLight); // 加入場景

    const dirLight = new THREE.DirectionalLight(0xfff9ee, 1.25); // 建立主平行光產生柔和陰影
    dirLight.position.set(36, 48, 34); // 右上方光源位置
    dirLight.castShadow = true; // 啟用陰影投射
    dirLight.shadow.mapSize.width = 2048; // 陰影貼圖寬度
    dirLight.shadow.mapSize.height = 2048; // 陰影貼圖高度
    dirLight.shadow.camera.near = 5; // 陰影視錐近面
    dirLight.shadow.camera.far = 160; // 陰影視錐遠面
    const boxSize = 48; // 涵蓋 12 區平台的陰影範圍半徑
    dirLight.shadow.camera.left = -boxSize; // 左邊界
    dirLight.shadow.camera.right = boxSize; // 右邊界
    dirLight.shadow.camera.top = boxSize; // 上邊界
    dirLight.shadow.camera.bottom = -boxSize; // 下邊界
    dirLight.shadow.bias = -0.0005; // 減少陰影偽影
    this.scene.add(dirLight); // 加入場景

    const fillLight = new THREE.DirectionalLight(0xffd9ea, 0.32); // 柔和粉色補光
    fillLight.position.set(-30, 24, -28); // 反側上方補光
    this.scene.add(fillLight); // 加入場景
  } // 結束 initLights

  initWater() { // 建立淡藍色水面
    const waterGeo = new THREE.PlaneGeometry(360, 360, 32, 32); // 建立大型水面平面
    waterGeo.rotateX(-Math.PI / 2); // 轉為水平面
    const waterMat = new THREE.MeshStandardMaterial({ // 建立水面材質
      color: 0x8fd8f8, // 淡藍色水色
      roughness: 0.25, // 低粗糙度
      metalness: 0.08, // 輕微金屬感
      transparent: true, // 啟用透明
      opacity: 0.92 // 不透明度
    }); // 結束水面材質
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat); // 建立水面網格
    this.waterMesh.position.y = -1.2; // 位於平台底部下方
    this.waterMesh.receiveShadow = true; // 接收陰影
    this.scene.add(this.waterMesh); // 加入場景
  } // 結束 initWater

  createPinkWhiteStripeTexture(pinkHex = '#ff94be') { // 建立平台側面粉白斜條紋貼圖
    const canvas = document.createElement('canvas'); // 建立 2D 畫布
    canvas.width = 256; // 設定畫布寬度
    canvas.height = 256; // 設定畫布高度
    const ctx = canvas.getContext('2d'); // 取得繪圖上下文

    ctx.fillStyle = '#ffffff'; // 填入白色底色
    ctx.fillRect(0, 0, canvas.width, canvas.height); // 繪製底色矩形

    ctx.fillStyle = pinkHex; // 設定粉色條紋顏色
    const step = 24; // 斜條紋寬度單位
    for (let i = -canvas.height; i < canvas.width + canvas.height; i += step * 2) { // 繪製粉白斜條紋
      ctx.beginPath(); // 開始路徑
      ctx.moveTo(i, 0); // 左上角
      ctx.lineTo(i + step, 0); // 右上角
      ctx.lineTo(i + step - canvas.height, canvas.height); // 右下角
      ctx.lineTo(i - canvas.height, canvas.height); // 左下角
      ctx.closePath(); // 閉合路徑
      ctx.fill(); // 填滿粉色
    } // 結束斜條紋繪製

    const tex = new THREE.CanvasTexture(canvas); // 建立 Three.js 紋理
    tex.wrapS = THREE.RepeatWrapping; // 水平重複
    tex.wrapT = THREE.RepeatWrapping; // 垂直重複
    tex.repeat.set(3, 1); // 設定重複次數
    return tex; // 回傳紋理
  } // 結束 createPinkWhiteStripeTexture

  buildAllDistrictPlatforms() { // 依地圖上的 12 個行政區建立全部方形平台
    this.districts = [ // 定義全部 12 區資料
      { id: 'beitou', name: '北投區', x: -16, z: -22, w: 11, d: 11, h: 1.5, color: 0xf6b26b, feature: 'hotspring' }, // 北投橘黃
      { id: 'shilin', name: '士林區', x: -3, z: -22, w: 11, d: 11, h: 1.5, color: 0x9aa4e8, feature: 'museum' }, // 士林藍紫
      { id: 'neihu', name: '內湖區', x: 11, z: -20, w: 11, d: 11, h: 1.5, color: 0xa6e388, feature: 'lakeBridge' }, // 內湖草綠
      { id: 'datong', name: '大同區', x: -20, z: -6, w: 10, d: 10, h: 1.5, color: 0x8be88b, feature: 'oldStreet' }, // 大同翠綠
      { id: 'zhongshan', name: '中山區', x: -8, z: -8, w: 10, d: 10, h: 1.5, color: 0xa87d9c, feature: 'ferris' }, // 中山紫灰
      { id: 'songshan', name: '松山區', x: 4, z: -8, w: 10, d: 10, h: 1.5, color: 0x76d4eb, feature: 'airportTower' }, // 松山水藍
      { id: 'nangang', name: '南港區', x: 16, z: -6, w: 10, d: 10, h: 1.5, color: 0xb0b5ba, feature: 'techHub' }, // 南港灰銀
      { id: 'wanhua', name: '萬華區', x: -21, z: 7, w: 10, d: 10, h: 1.5, color: 0xc28de0, feature: 'templeGate' }, // 萬華粉紫
      { id: 'zhongzheng', name: '中正區', x: -9, z: 6, w: 10, d: 10, h: 1.5, color: 0x76e0d6, feature: 'archGate' }, // 中正青綠
      { id: 'daan', name: '大安區', x: 2, z: 6, w: 10, d: 10, h: 1.5, color: 0x6ea4f5, feature: 'parkPavilion' }, // 大安寶藍
      { id: 'xinyi', name: '信義區', x: 14, z: 7, w: 10, d: 10, h: 1.5, color: 0xe6e879, feature: 'tower101' }, // 信義鵝黃
      { id: 'wenshan', name: '文山區', x: 5, z: 20, w: 12, d: 11, h: 1.5, color: 0x8fb3c4, feature: 'teaHill' } // 文山灰藍
    ]; // 結束 12 區定義

    const stripeTex = this.createPinkWhiteStripeTexture('#ff92bc'); // 建立粉白斜條紋側邊貼圖
    const sideMat = new THREE.MeshStandardMaterial({ // 建立側面粉白斜條紋材質
      map: stripeTex, // 套用斜條紋貼圖
      roughness: 0.55, // 設定粗糙度
      metalness: 0.05 // 設定金屬度
    }); // 結束側面材質

    this.districts.forEach((d) => { // 逐一建立每個行政區的方形平台
      const topMat = new THREE.MeshStandardMaterial({ // 建立平台頂面材質
        color: d.color, // 套用該行政區地圖代表色
        roughness: 0.7, // 設定粗糙度
        metalness: 0.05 // 設定金屬度
      }); // 結束頂面材質

      const mats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]; // 六面材質配置
      const geo = new THREE.BoxGeometry(d.w, d.h, d.d); // 建立方形平台幾何體
      const mesh = new THREE.Mesh(geo, mats); // 建立平台網格
      mesh.position.set(d.x, -d.h * 0.5, d.z); // 讓平台頂面精準對齊 y = 0 水平基準
      mesh.castShadow = true; // 投射柔和陰影
      mesh.receiveShadow = true; // 接收柔和陰影
      this.scene.add(mesh); // 加入場景

      const topY = 0; // 平台頂面高度
      this.platformBounds.push({ // 儲存平台邊界與中心資訊
        ...d, // 展開行政區屬性
        topY, // 記錄頂面高度
        minX: d.x - d.w * 0.5 + 1.1, // 內部安全 X 下界
        maxX: d.x + d.w * 0.5 - 1.1, // 內部安全 X 上界
        minZ: d.z - d.d * 0.5 + 1.1, // 內部安全 Z 下界
        maxZ: d.z + d.d * 0.5 - 1.1 // 內部安全 Z 上界
      }); // 結束儲存邊界
    }); // 結束迴圈
  } // 結束 buildAllDistrictPlatforms

  addRailingSegment(x1, y, z1, x2, z2, pinkMat) { // 在兩點之間建立粉色欄杆段
    const dx = x2 - x1; // 計算 X 差值
    const dz = z2 - z1; // 計算 Z 差值
    const len = Math.hypot(dx, dz); // 計算欄杆長度
    if (len < 0.2) return; // 長度過短則略過

    const angle = Math.atan2(dx, dz); // 計算水平旋轉角度
    const group = new THREE.Group(); // 建立欄杆群組
    group.position.set((x1 + x2) * 0.5, y, (z1 + z2) * 0.5); // 移至線段中點
    group.rotation.y = angle; // 旋轉對齊方向

    const postCount = Math.max(2, Math.floor(len / 1.8) + 1); // 計算立柱數量
    const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.75, 8); // 建立圓柱立柱幾何體
    for (let i = 0; i < postCount; i++) { // 放置立柱
      const t = postCount === 1 ? 0.5 : i / (postCount - 1); // 計算插值比例
      const localZ = (t - 0.5) * len; // 計算局部 Z 座標
      const post = new THREE.Mesh(postGeo, pinkMat); // 建立立柱網格
      post.position.set(0, 0.375, localZ); // 放置於平台表面上方
      post.castShadow = true; // 投射陰影
      group.add(post); // 加入群組
    } // 結束立柱迴圈

    const barGeo = new THREE.BoxGeometry(0.08, 0.08, len); // 建立橫桿幾何體
    const topBar = new THREE.Mesh(barGeo, pinkMat); // 建立上橫桿
    topBar.position.set(0, 0.68, 0); // 設定高度
    topBar.castShadow = true; // 投射陰影
    group.add(topBar); // 加入群組

    const midBar = new THREE.Mesh(barGeo, pinkMat); // 建立中段橫桿
    midBar.position.set(0, 0.38, 0); // 設定高度
    midBar.castShadow = true; // 投射陰影
    group.add(midBar); // 加入群組

    this.scene.add(group); // 將欄杆群組加入場景
  } // 結束 addRailingSegment

  addBridgeBetween(pA, pB, pinkMat) { // 在相鄰兩塊平台之間建立連接橋樑
    const start = new THREE.Vector3(pA.x, 0, pA.z); // 起點平台中心
    const end = new THREE.Vector3(pB.x, 0, pB.z); // 終點平台中心
    const dir = new THREE.Vector3().subVectors(end, start); // 計算方向向量
    dir.normalize(); // 單位化方向向量

    const halfA = Math.max(pA.w, pA.d) * 0.45; // 平台 A 半徑估計
    const halfB = Math.max(pB.w, pB.d) * 0.45; // 平台 B 半徑估計
    const p1 = start.clone().addScaledVector(dir, halfA); // 橋樑起點
    const p2 = end.clone().addScaledVector(dir, -halfB); // 橋樑終點
    const bridgeLen = Math.max(1.5, p1.distanceTo(p2)); // 橋樑長度

    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5); // 橋樑中點
    const angle = Math.atan2(dir.x, dir.z); // 橋樑朝向角度

    const bridgeGroup = new THREE.Group(); // 建立橋樑群組
    bridgeGroup.position.set(mid.x, 0, mid.z); // 定位於中點
    bridgeGroup.rotation.y = angle; // 旋轉對齊兩平台連線

    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf7d6a8, roughness: 0.65 }); // 橋面木色材質
    const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, bridgeLen), deckMat); // 建立橋面方塊
    deckMesh.position.y = 0.22; // 略高於平台表面
    deckMesh.castShadow = true; // 投射陰影
    deckMesh.receiveShadow = true; // 接收陰影
    bridgeGroup.add(deckMesh); // 加入橋面

    const railGeo = new THREE.BoxGeometry(0.08, 0.55, bridgeLen); // 橋側粉色護欄幾何體
    const leftRail = new THREE.Mesh(railGeo, pinkMat); // 左側護欄
    leftRail.position.set(-1.12, 0.58, 0); // 左側位置
    leftRail.castShadow = true; // 投射陰影
    bridgeGroup.add(leftRail); // 加入左側護欄

    const rightRail = new THREE.Mesh(railGeo, pinkMat); // 右側護欄
    rightRail.position.set(1.12, 0.58, 0); // 右側位置
    rightRail.castShadow = true; // 投射陰影
    bridgeGroup.add(rightRail); // 加入右側護欄

    this.scene.add(bridgeGroup); // 加入場景
    return { p1, p2, width: 2.0 }; // 回傳橋樑端點
  } // 結束 addBridgeBetween

  buildPinkRailingsAndBridges() { // 為每塊平台建立粉色欄杆並在部分平台間架橋
    const pinkMat = new THREE.MeshStandardMaterial({ // 建立粉色欄杆材質
      color: 0xff85b3, // 柔和粉色
      roughness: 0.45, // 適中粗糙度
      metalness: 0.1 // 微弱金屬光澤
    }); // 結束粉色欄杆材質

    const bridgePairs = [ // 部分相鄰行政區橋樑配對
      ['beitou', 'shilin'], // 北投 <-> 士林
      ['shilin', 'neihu'], // 士林 <-> 內湖
      ['datong', 'zhongshan'], // 大同 <-> 中山
      ['zhongshan', 'songshan'], // 中山 <-> 松山
      ['songshan', 'nangang'], // 松山 <-> 南港
      ['wanhua', 'zhongzheng'], // 萬華 <-> 中正
      ['zhongzheng', 'daan'], // 中正 <-> 大安
      ['daan', 'xinyi'], // 大安 <-> 信義
      ['zhongshan', 'zhongzheng'], // 中山 <-> 中正
      ['daan', 'wenshan'] // 大安 <-> 文山
    ]; // 結束橋樑配對

    const findDistrict = (id) => this.platformBounds.find((p) => p.id === id); // 依代號尋找平台
    this.bridges = []; // 儲存橋樑資訊

    bridgePairs.forEach(([idA, idB]) => { // 建立橋樑
      const pA = findDistrict(idA); // 起點平台
      const pB = findDistrict(idB); // 終點平台
      if (pA && pB) { // 兩者存在則建橋
        const bInfo = this.addBridgeBetween(pA, pB, pinkMat); // 建立橋樑
        this.bridges.push({ from: pA, to: pB, ...bInfo }); // 記錄資訊
      } // 結束判斷
    }); // 結束迴圈

    this.platformBounds.forEach((p) => { // 為每塊平台四邊加粉色欄杆
      const hx = p.w * 0.5 - 0.18; // 半寬內縮
      const hz = p.d * 0.5 - 0.18; // 半深內縮
      const y = p.topY; // 平台頂面高度

      const corners = [ // 四個角落
        [p.x - hx, p.z - hz], // 左上
        [p.x + hx, p.z - hz], // 右上
        [p.x + hx, p.z + hz], // 右下
        [p.x - hx, p.z + hz] // 左下
      ]; // 結束角落

      for (let i = 0; i < 4; i++) { // 處理四條邊
        const [x1, z1] = corners[i]; // 起點
        const [x2, z2] = corners[(i + 1) % 4]; // 終點
        const midX = (x1 + x2) * 0.5; // 中點 X
        const midZ = (z1 + z2) * 0.5; // 中點 Z

        const nearBridge = this.bridges.some( // 檢查是否靠近橋口
          (b) => Math.hypot(b.p1.x - midX, b.p1.z - midZ) < 2.2 || Math.hypot(b.p2.x - midX, b.p2.z - midZ) < 2.2
        ); // 結束判斷

        if (!nearBridge) { // 無橋則整段欄杆
          this.addRailingSegment(x1, y, z1, x2, z2, pinkMat); // 加入整段欄杆
        } else { // 有橋則留出通道
          const gap = 1.35; // 通道半寬
          const len = Math.hypot(x2 - x1, z2 - z1); // 邊長
          if (len > gap * 2 + 0.6) { // 足夠空間放兩側欄杆
            const ux = (x2 - x1) / len; // X 單位向量
            const uz = (z2 - z1) / len; // Z 單位向量
            const gx1 = midX - ux * gap; // 左缺口 X
            const gz1 = midZ - uz * gap; // 左缺口 Z
            const gx2 = midX + ux * gap; // 右缺口 X
            const gz2 = midZ + uz * gap; // 右缺口 Z
            this.addRailingSegment(x1, y, z1, gx1, gz1, pinkMat); // 左側欄杆
            this.addRailingSegment(gx2, y, gz2, x2, z2, pinkMat); // 右側欄杆
          } // 結束長度判斷
        } // 結束分支
      } // 結束四邊迴圈
    }); // 結束平台迴圈
  } // 結束 buildPinkRailingsAndBridges

  createPolygonTree(x, y, z, usePurple = false) { // 圓柱樹幹＋三顆大小不同多面體球拼出多邊形樹
    const tree = new THREE.Group(); // 樹群組
    tree.position.set(x, y, z); // 設定位置

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 }); // 樹幹材質
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.35, 7), trunkMat); // 圓柱樹幹
    trunk.position.y = 0.675; // 貼齊平台
    trunk.castShadow = true; // 投射陰影
    trunk.receiveShadow = true; // 接收陰影
    tree.add(trunk); // 加入樹幹

    const palette = usePurple // 選擇紫色或綠色多面體球色系
      ? [0xb57edc, 0x9b5de5, 0xc8a2c8] // 紫色多面體球
      : [0x4caf50, 0x66bb6a, 0x388e3c]; // 綠色多面體球

    const radii = [0.78, 0.58, 0.42]; // 三顆大小不同的多面體球半徑
    const offsets = [ // 三顆球相對位置
      [0, 1.65, 0], // 主球
      [0.42, 1.42, 0.25], // 側球
      [-0.35, 1.85, -0.22] // 上側球
    ]; // 結束位置

    for (let i = 0; i < 3; i++) { // 建立三顆多面體球
      const mat = new THREE.MeshStandardMaterial({ // 多面體球材質
        color: palette[i % palette.length], // 顏色
        roughness: 0.65, // 粗糙度
        flatShading: true // 平面著色凸顯多邊形
      }); // 結束材質
      const polySphere = new THREE.Mesh(new THREE.IcosahedronGeometry(radii[i], 0), mat); // 多面體球網格
      polySphere.position.set(offsets[i][0], offsets[i][1], offsets[i][2]); // 位置
      polySphere.castShadow = true; // 投射陰影
      polySphere.receiveShadow = true; // 接收陰影
      tree.add(polySphere); // 加入群組
    } // 結束迴圈

    this.scene.add(tree); // 加入場景
  } // 結束 createPolygonTree

  createBench(x, y, z, rotY = 0) { // 用方塊與圓柱拼出長椅
    const bench = new THREE.Group(); // 長椅群組
    bench.position.set(x, y, z); // 位置
    bench.rotation.y = rotY; // 旋轉角度

    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.65 }); // 木頭材質
    const legMat = new THREE.MeshStandardMaterial({ color: 0x4a4e69, roughness: 0.5 }); // 椅腳材質

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.55), woodMat); // 座面方塊
    seat.position.y = 0.42; // 座面高度
    seat.castShadow = true; // 投射陰影
    seat.receiveShadow = true; // 接收陰影
    bench.add(seat); // 加入座面

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.1), woodMat); // 椅背方塊
    back.position.set(0, 0.68, -0.22); // 椅背位置
    back.castShadow = true; // 投射陰影
    bench.add(back); // 加入椅背

    const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8); // 圓柱椅腳
    const legCoords = [ // 四隻椅腳位置
      [-0.62, 0.21, 0.18], // 前左
      [0.62, 0.21, 0.18], // 前右
      [-0.62, 0.21, -0.18], // 後左
      [0.62, 0.21, -0.18] // 後右
    ]; // 結束座標
    legCoords.forEach(([lx, ly, lz]) => { // 建立椅腳
      const leg = new THREE.Mesh(legGeo, legMat); // 椅腳網格
      leg.position.set(lx, ly, lz); // 設定位置
      leg.castShadow = true; // 投射陰影
      bench.add(leg); // 加入群組
    }); // 結束迴圈

    this.scene.add(bench); // 加入場景
  } // 結束 createBench

  createStreetLamp(x, y, z) { // 用圓柱、方塊與球體拼出路燈
    const lamp = new THREE.Group(); // 路燈群組
    lamp.position.set(x, y, z); // 位置

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.4, metalness: 0.3 }); // 燈桿材質
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.36), poleMat); // 底座方塊
    base.position.y = 0.08; // 底座高度
    base.castShadow = true; // 投射陰影
    lamp.add(base); // 加入底座

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 10), poleMat); // 圓柱燈桿
    pole.position.y = 1.2; // 燈桿高度
    pole.castShadow = true; // 投射陰影
    lamp.add(pole); // 加入燈桿

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.07), poleMat); // 橫臂方塊
    arm.position.set(0.2, 2.3, 0); // 橫臂位置
    arm.castShadow = true; // 投射陰影
    lamp.add(arm); // 加入橫臂

    const bulbMat = new THREE.MeshStandardMaterial({ // 燈泡材質
      color: 0xfff3b0, // 暖黃色
      emissive: 0xffd166, // 自發光顏色
      emissiveIntensity: 0.65, // 自發光強度
      roughness: 0.2 // 光滑度
    }); // 結束燈泡材質
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), bulbMat); // 球體燈泡
    bulb.position.set(0.42, 2.22, 0); // 燈泡位置
    bulb.castShadow = true; // 投射陰影
    lamp.add(bulb); // 加入燈泡

    this.scene.add(lamp); // 加入場景
  } // 結束 createStreetLamp

  addDistrictFeature(d) { // 為每個行政區建立專屬特色地標
    const g = new THREE.Group(); // 地標群組
    g.position.set(d.x, d.topY, d.z); // 定位於平台頂面

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.6 }); // 牆面材質
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.5 }); // 強調色材質
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x2b9348, roughness: 0.6 }); // 屋頂色材質

    switch (d.feature) { // 依行政區特色建構造型
      case 'tower101': { // 信義區高塔意象
        for (let i = 0; i < 4; i++) { // 四層塔身方塊
          const seg = new THREE.Mesh(new THREE.BoxGeometry(2.1 - i * 0.25, 1.3, 2.1 - i * 0.25), wallMat); // 塔身
          seg.position.y = 0.65 + i * 1.3; // 堆疊高度
          seg.castShadow = true; // 投射陰影
          seg.receiveShadow = true; // 接收陰影
          g.add(seg); // 加入群組
        } // 結束迴圈
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 1.5, 8), accentMat); // 頂部圓柱尖塔
        spire.position.y = 5.95; // 尖塔位置
        spire.castShadow = true; // 投射陰影
        g.add(spire); // 加入尖塔
        break; // 結束
      } // 結束 case
      case 'hotspring': { // 北投區溫泉亭與硫磺球
        const pillarGeo = new THREE.CylinderGeometry(0.1, 0.1, 1.4, 8); // 亭柱
        const coords = [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]; // 四柱位置
        coords.forEach(([px, pz]) => { // 放置四根柱子
          const p = new THREE.Mesh(pillarGeo, accentMat); // 柱子
          p.position.set(px, 0.7, pz); // 設定位置
          p.castShadow = true; // 投射陰影
          g.add(p); // 加入群組
        }); // 結束迴圈
        const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 2.8), roofMat); // 亭頂
        roof.position.y = 1.5; // 亭頂高度
        roof.castShadow = true; // 投射陰影
        g.add(roof); // 加入亭頂
        const sulfurBall = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffe66d, roughness: 0.4 })); // 硫磺球體
        sulfurBall.position.set(0, 0.35, 0); // 置於亭中
        sulfurBall.castShadow = true; // 投射陰影
        g.add(sulfurBall); // 加入硫磺球
        break; // 結束
      } // 結束 case
      default: { // 其餘行政區特色建築
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 1.6), wallMat); // 主建築方塊
        b1.position.y = 0.75; // 高度
        b1.castShadow = true; // 投射陰影
        b1.receiveShadow = true; // 接收陰影
        g.add(b1); // 加入建築

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.5, 12), accentMat); // 圓柱屋頂飾物
        cap.position.set(0, 1.75, 0); // 位置
        cap.castShadow = true; // 投射陰影
        g.add(cap); // 加入飾物

        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), roofMat); // 球體景觀球
        orb.position.set(1.2, 0.28, 0.8); // 位置
        orb.castShadow = true; // 投射陰影
        g.add(orb); // 加入景觀球
        break; // 結束
      } // 結束 default
    } // 結束 switch

    this.scene.add(g); // 加入場景
  } // 結束 addDistrictFeature

  populateDistrictLandmarksAndProps() { // 放置各區地標、多邊形樹、長椅與路燈
    this.platformBounds.forEach((d, idx) => { // 逐一處理每個行政區
      this.addDistrictFeature(d); // 加入特色地標
      const usePurpleTree = idx % 3 === 1; // 部分平台採用紫色多面體球樹
      this.createPolygonTree(d.x - d.w * 0.28, d.topY, d.z - d.d * 0.25, usePurpleTree); // 左後多邊形樹
      this.createPolygonTree(d.x + d.w * 0.28, d.topY, d.z + d.d * 0.26, idx % 4 === 2); // 右前多邊形樹
      this.createBench(d.x - d.w * 0.24, d.topY, d.z + d.d * 0.12, 0.4); // 長椅
      this.createStreetLamp(d.x + d.w * 0.24, d.topY, d.z - d.d * 0.14); // 路燈
    }); // 結束迴圈
  } // 結束 populateDistrictLandmarksAndProps

  createCapsule(radius, length, mat) { // 建立膠囊幾何體網格
    const geo = new THREE.CapsuleGeometry(radius, length, 6, 12); // 膠囊幾何體
    const mesh = new THREE.Mesh(geo, mat); // 建立網格
    mesh.castShadow = true; // 投射陰影
    mesh.receiveShadow = true; // 接收陰影
    return mesh; // 回傳網格
  } // 結束 createCapsule

  createCuteCharacter(options = {}) { // 建立 Q 版大頭人物（球當頭，膠囊作身體與手腳，頭身比約 1:1.5）
    const { // 解構自訂外觀參數
      shirtColor = 0xff6b6b, // 上衣顏色
      hairColor = 0x3d2b1f, // 頭髮顏色
      hasHat = false, // 是否戴帽子
      hatColor = 0xffd166, // 帽子顏色
      hasBackpack = false, // 是否背背包
      backpackColor = 0x4ea8de, // 背包顏色
      hasPet = false, // 是否帶寵物
      petColor = 0xf4a261 // 寵物顏色
    } = options; // 結束參數解構

    const root = new THREE.Group(); // 角色根群組
    const headRadius = 0.28; // 大頭球半徑
    const bodyRadius = 0.14; // 膠囊身體半徑
    const bodyCylLen = 0.56; // 膠囊身體圓柱段長度

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe0bd, roughness: 0.6 }); // 膚色材質
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.6 }); // 上衣材質
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.7 }); // 頭髮材質
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.7 }); // 褲子材質

    const bodyMesh = this.createCapsule(bodyRadius, bodyCylLen, shirtMat); // 膠囊身體
    bodyMesh.position.y = 0.68; // 身體高度
    root.add(bodyMesh); // 加入身體

    const headGroup = new THREE.Group(); // 頭部群組
    headGroup.position.set(0, 1.32, 0); // 位於身體上方

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 16, 16), skinMat); // 球體頭部
    headMesh.castShadow = true; // 投射陰影
    headGroup.add(headMesh); // 加入頭部

    const hairMesh = new THREE.Mesh( // 頭髮半球
      new THREE.SphereGeometry(headRadius * 1.04, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), // 半球幾何體
      hairMat // 髮色材質
    ); // 結束頭髮建立
    hairMesh.position.y = 0.02; // 頭髮位置
    hairMesh.castShadow = true; // 投射陰影
    headGroup.add(hairMesh); // 加入頭髮

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1d1e2c, roughness: 0.3 }); // 眼睛材質
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat); // 左眼
    leftEye.position.set(-0.09, 0.0, headRadius * 0.92); // 左眼位置
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat); // 右眼
    rightEye.position.set(0.09, 0.0, headRadius * 0.92); // 右眼位置
    headGroup.add(leftEye, rightEye); // 加入雙眼

    if (hasHat) { // 若戴帽子則加入帽沿與帽頂
      const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 }); // 帽子材質
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.05, 14), hatMat); // 帽沿
      brim.position.set(0, headRadius * 0.78, 0.03); // 帽沿位置
      brim.castShadow = true; // 投射陰影
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hatMat); // 帽頂
      crown.position.set(0, headRadius * 0.78, 0); // 帽頂位置
      crown.castShadow = true; // 投射陰影
      headGroup.add(brim, crown); // 加入帽子
    } // 結束帽子判斷

    root.add(headGroup); // 加入頭部群組

    if (hasBackpack) { // 若背背包則加入背後背包
      const packMat = new THREE.MeshStandardMaterial({ color: backpackColor, roughness: 0.65 }); // 背包材質
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.14), packMat); // 背包方塊
      pack.position.set(0, 0.74, -bodyRadius - 0.06); // 背在身後
      pack.castShadow = true; // 投射陰影
      root.add(pack); // 加入背包
    } // 結束背包判斷

    const leftShoulder = new THREE.Group(); // 左肩關節
    leftShoulder.position.set(-(bodyRadius + 0.05), 0.94, 0); // 左肩位置
    const leftArm = this.createCapsule(0.05, 0.24, skinMat); // 左臂膠囊
    leftArm.position.y = -0.14; // 往下延伸
    leftShoulder.add(leftArm); // 加入左臂

    const rightShoulder = new THREE.Group(); // 右肩關節
    rightShoulder.position.set(bodyRadius + 0.05, 0.94, 0); // 右肩位置
    const rightArm = this.createCapsule(0.05, 0.24, skinMat); // 右臂膠囊
    rightArm.position.y = -0.14; // 往下延伸
    rightShoulder.add(rightArm); // 加入右臂

    root.add(leftShoulder, rightShoulder); // 加入雙肩

    const leftHip = new THREE.Group(); // 左髖關節
    leftHip.position.set(-0.09, 0.44, 0); // 左腿起點
    const leftLeg = this.createCapsule(0.055, 0.24, pantsMat); // 左腿膠囊
    leftLeg.position.y = -0.15; // 往下延伸
    leftHip.add(leftLeg); // 加入左腿

    const rightHip = new THREE.Group(); // 右髖關節
    rightHip.position.set(0.09, 0.44, 0); // 右腿起點
    const rightLeg = this.createCapsule(0.055, 0.24, pantsMat); // 右腿膠囊
    rightLeg.position.y = -0.15; // 往下延伸
    rightHip.add(rightLeg); // 加入右腿

    root.add(leftHip, rightHip); // 加入雙腿

    let petGroup = null; // 跟隨寵物群組
    if (hasPet) { // 若帶有寵物
      petGroup = new THREE.Group(); // 建立寵物群組
      const pMat = new THREE.MeshStandardMaterial({ color: petColor, roughness: 0.6 }); // 寵物材質
      const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.32), pMat); // 寵物身體
      pBody.position.y = 0.14; // 高度
      pBody.castShadow = true; // 投射陰影
      const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), pMat); // 寵物頭部
      pHead.position.set(0, 0.26, 0.16); // 頭部位置
      pHead.castShadow = true; // 投射陰影
      petGroup.add(pBody, pHead); // 加入寵物
      this.scene.add(petGroup); // 加入場景
    } // 結束寵物判斷

    return { root, leftShoulder, rightShoulder, leftHip, rightHip, petGroup }; // 回傳角色與關節
  } // 結束 createCuteCharacter

  createBicycleMesh() { // 建立腳踏車模型
    const bike = new THREE.Group(); // 腳踏車群組
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xff595e, roughness: 0.45 }); // 車架顏色
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x22223b, roughness: 0.8 }); // 輪胎顏色
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.5 }); // 把手顏色

    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.07, 14); // 車輪圓柱
    wheelGeo.rotateZ(Math.PI / 2); // 轉為滾動方向

    const frontWheel = new THREE.Mesh(wheelGeo, tireMat); // 前輪
    frontWheel.position.set(0, 0.28, 0.45); // 前輪位置
    frontWheel.castShadow = true; // 投射陰影

    const rearWheel = new THREE.Mesh(wheelGeo, tireMat); // 後輪
    rearWheel.position.set(0, 0.28, -0.45); // 後輪位置
    rearWheel.castShadow = true; // 投射陰影

    const frameBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.85), frameMat); // 車架橫桿
    frameBar.position.set(0, 0.45, 0); // 橫桿高度
    frameBar.castShadow = true; // 投射陰影

    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), metalMat); // 車把手
    handleBar.position.set(0, 0.68, 0.34); // 把手位置
    handleBar.castShadow = true; // 投射陰影

    bike.add(frontWheel, rearWheel, frameBar, handleBar); // 加入腳踏車元件
    return bike; // 回傳腳踏車
  } // 結束 createBicycleMesh

  createCarMesh(colorHex = 0x4cc9f0) { // 建立方塊汽車
    const car = new THREE.Group(); // 汽車群組
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 }); // 車身材質
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe0fbfc, roughness: 0.25 }); // 車窗材質
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1d1e2c, roughness: 0.8 }); // 輪胎材質

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.8), bodyMat); // 車身方塊
    chassis.position.y = 0.36; // 車身高度
    chassis.castShadow = true; // 投射陰影
    chassis.receiveShadow = true; // 接收陰影

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.36, 0.95), cabinMat); // 車頂座艙
    cabin.position.set(0, 0.72, -0.1); // 座艙位置
    cabin.castShadow = true; // 投射陰影

    const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12); // 輪胎幾何體
    wheelGeo.rotateZ(Math.PI / 2); // 轉為滾動方向
    const wCoords = [[-0.56, 0.2, 0.55], [0.56, 0.2, 0.55], [-0.56, 0.2, -0.55], [0.56, 0.2, -0.55]]; // 四輪位置
    wCoords.forEach(([wx, wy, wz]) => { // 建立四輪
      const w = new THREE.Mesh(wheelGeo, wheelMat); // 車輪網格
      w.position.set(wx, wy, wz); // 位置
      w.castShadow = true; // 投射陰影
      car.add(w); // 加入汽車
    }); // 結束迴圈

    car.add(chassis, cabin); // 加入車身與座艙
    return car; // 回傳汽車
  } // 結束 createCarMesh

  pickRandomPointInPlatform(p) { // 在指定平台內隨機挑選安全座標點
    return new THREE.Vector3( // 回傳 3D 點位
      THREE.MathUtils.lerp(p.minX, p.maxX, Math.random()), // 隨機 X
      p.topY, // 平台表面高度
      THREE.MathUtils.lerp(p.minZ, p.maxZ, Math.random()) // 隨機 Z
    ); // 結束回傳
  } // 結束 pickRandomPointInPlatform

  spawnAgents() { // 建立步行路人、騎腳踏車公仔、溜滑板路人與開車路人
    const shirts = [0xff6b6b, 0x4ecdc4, 0xffe66d, 0x9b5de5, 0xf77f00, 0x06d6a0]; // 上衣顏色清單
    const hairs = [0x2b1d0e, 0x6f4e37, 0xd4a373, 0x1a1a2e, 0x9e2a2b]; // 頭髮顏色清單
    const hats = [0xff595e, 0xffca3a, 0x1982c4, 0x8ac926]; // 帽子顏色清單

    for (let i = 0; i < 18; i++) { // 建立 18 位走路路人
      const p = this.platformBounds[i % this.platformBounds.length]; // 分配平台
      const charData = this.createCuteCharacter({ // 建立不同外觀的角色
        shirtColor: shirts[i % shirts.length], // 上衣顏色
        hairColor: hairs[i % hairs.length], // 頭髮顏色
        hasHat: i % 2 === 0, // 是否戴帽子
        hatColor: hats[i % hats.length], // 帽子顏色
        hasBackpack: i % 3 === 0, // 是否背背包
        backpackColor: shirts[(i + 2) % shirts.length], // 背包顏色
        hasPet: i % 4 === 0, // 是否帶寵物
        petColor: hairs[(i + 1) % hairs.length] // 寵物顏色
      }); // 結束建立

      const startPos = this.pickRandomPointInPlatform(p); // 起點
      charData.root.position.copy(startPos); // 放置角色
      this.scene.add(charData.root); // 加入場景

      this.walkers.push({ // 加入步行者清單
        ...charData, // 角色元件與關節
        platform: p, // 所在平台
        target: this.pickRandomPointInPlatform(p), // 目標點
        speed: 1.4 + (i % 4) * 0.25, // 行走速度
        phase: i * 1.1 // 步態相位
      }); // 結束加入
    } // 結束步行者迴圈

    for (let i = 0; i < 8; i++) { // 建立 8 位騎腳踏車公仔
      const p = this.platformBounds[(i * 2) % this.platformBounds.length]; // 分配平台
      const bike = this.createBicycleMesh(); // 建立腳踏車
      const rider = this.createCuteCharacter({ // 建立騎車公仔
        shirtColor: shirts[(i + 1) % shirts.length], // 上衣顏色
        hairColor: hairs[(i + 2) % hairs.length], // 頭髮顏色
        hasHat: true, // 戴帽子
        hatColor: hats[i % hats.length], // 帽子顏色
        hasBackpack: i % 2 === 1, // 背背包
        hasPet: false // 不帶寵物
      }); // 結束建立

      rider.root.position.set(0, 0.24, -0.05); // 坐在腳踏車上
      rider.leftShoulder.rotation.x = -0.95; // 左手往前握把手
      rider.rightShoulder.rotation.x = -0.95; // 右手往前握把手
      bike.add(rider.root); // 掛載公仔到腳踏車

      const startPos = this.pickRandomPointInPlatform(p); // 起點
      bike.position.copy(startPos); // 放置腳踏車
      this.scene.add(bike); // 加入場景

      this.cyclists.push({ // 加入單車清單
        bike, // 腳踏車
        rider, // 公仔關節
        platform: p, // 所在平台
        target: this.pickRandomPointInPlatform(p), // 目標點
        speed: 2.8 + (i % 3) * 0.4, // 速度
        pedalPhase: i * 0.8 // 踩踏相位
      }); // 結束加入
    } // 結束單車迴圈

    const boardMat = new THREE.MeshStandardMaterial({ color: 0xffbe0b, roughness: 0.4 }); // 滑板材質
    for (let i = 0; i < 6; i++) { // 建立 6 位溜滑板路人
      const p = this.platformBounds[(i * 2 + 1) % this.platformBounds.length]; // 分配平台
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.75), boardMat); // 滑板方塊
      board.position.y = 0.06; // 高度
      board.castShadow = true; // 投射陰影

      const skaterChar = this.createCuteCharacter({ // 建立滑板角色
        shirtColor: shirts[(i + 3) % shirts.length], // 上衣顏色
        hairColor: hairs[i % hairs.length], // 頭髮顏色
        hasHat: i % 2 === 1, // 帽子
        hatColor: hats[(i + 1) % hats.length], // 帽子顏色
        hasBackpack: true // 背背包
      }); // 結束建立
      skaterChar.root.position.y = 0.08; // 站在滑板上
      board.add(skaterChar.root); // 組合滑板與角色

      const startPos = this.pickRandomPointInPlatform(p); // 起點
      board.position.copy(startPos); // 放置滑板
      this.scene.add(board); // 加入場景

      this.skaters.push({ // 加入滑板清單
        board, // 滑板
        char: skaterChar, // 角色關節
        platform: p, // 所在平台
        target: this.pickRandomPointInPlatform(p), // 目標點
        speed: 3.3 + (i % 3) * 0.35, // 速度
        phase: i * 1.4 // 擺動相位
      }); // 結束加入
    } // 結束滑板迴圈

    const carColors = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xf77f00]; // 汽車顏色
    for (let i = 0; i < 6; i++) { // 建立 6 位開車路人
      const p = this.platformBounds[(i * 2) % this.platformBounds.length]; // 分配平台
      const car = this.createCarMesh(carColors[i % carColors.length]); // 建立汽車
      const startPos = this.pickRandomPointInPlatform(p); // 起點
      car.position.copy(startPos); // 放置汽車
      this.scene.add(car); // 加入場景

      this.drivers.push({ // 加入開車清單
        car, // 汽車
        platform: p, // 所在平台
        target: this.pickRandomPointInPlatform(p), // 目標點
        speed: 4.2 + (i % 3) * 0.5 // 速度
      }); // 結束加入
    } // 結束開車迴圈
  } // 結束 spawnAgents

  moveTowardTarget(obj3D, targetVec, speed, dt) { // 朝目標點移動並轉向，抵達回傳 true
    const toTarget = new THREE.Vector3().subVectors(targetVec, obj3D.position); // 位移向量
    toTarget.y = 0; // 限制水平面
    const dist = toTarget.length(); // 水平距離
    if (dist < 0.25) return true; // 抵達目標點附近

    toTarget.normalize(); // 單位化方向
    obj3D.position.x += toTarget.x * speed * dt; // 更新 X
    obj3D.position.z += toTarget.z * speed * dt; // 更新 Z
    obj3D.rotation.y = Math.atan2(toTarget.x, toTarget.z); // 轉向目標點
    return false; // 尚未抵達
  } // 結束 moveTowardTarget

  update(dt) { // 更新所有角色與載具動畫
    const clampedDt = Math.min(dt, 0.05); // 限制單影格最大時間差

    this.walkers.forEach((w) => { // 更新走路路人
      const arrived = this.moveTowardTarget(w.root, w.target, w.speed, clampedDt); // 移動
      if (arrived) w.target = this.pickRandomPointInPlatform(w.platform); // 走到一點換下一點

      w.phase += clampedDt * w.speed * 3.4; // 更新相位
      const swing = Math.sin(w.phase) * 0.65; // 擺動幅度

      w.leftHip.rotation.x = swing; // 左腳前後擺動
      w.rightHip.rotation.x = -swing; // 右腳與左腳相反
      w.leftShoulder.rotation.x = -swing * 0.85; // 左手與左腳相反
      w.rightShoulder.rotation.x = swing * 0.85; // 右手與右腳相反

      if (w.petGroup) { // 更新跟隨寵物
        const backOffset = new THREE.Vector3(-0.45, 0, -0.55).applyAxisAngle(new THREE.Vector3(0, 1, 0), w.root.rotation.y); // 相對偏移
        w.petGroup.position.set(w.root.position.x + backOffset.x, w.platform.topY, w.root.position.z + backOffset.z); // 寵物位置
        w.petGroup.rotation.y = w.root.rotation.y; // 同步朝向
      } // 結束寵物更新
    }); // 結束步行者更新

    this.cyclists.forEach((c) => { // 更新騎腳踏車公仔
      const arrived = this.moveTowardTarget(c.bike, c.target, c.speed, clampedDt); // 移動腳踏車
      if (arrived) c.target = this.pickRandomPointInPlatform(c.platform); // 抵達換下一點

      c.pedalPhase += clampedDt * c.speed * 4.5; // 更新踩踏相位
      c.rider.leftShoulder.rotation.x = -0.95; // 雙手往前握把手
      c.rider.rightShoulder.rotation.x = -0.95; // 雙手往前握把手
      c.rider.leftHip.rotation.x = -0.45 + Math.sin(c.pedalPhase) * 0.55; // 左腳 sin 踩踏板
      c.rider.rightHip.rotation.x = -0.45 + Math.sin(c.pedalPhase + Math.PI) * 0.55; // 右腳 sin 反向踩踏板
    }); // 結束單車更新

    this.skaters.forEach((s) => { // 更新溜滑板路人
      const arrived = this.moveTowardTarget(s.board, s.target, s.speed, clampedDt); // 移動滑板
      if (arrived) s.target = this.pickRandomPointInPlatform(s.platform); // 抵達換下一點

      s.phase += clampedDt * 5.0; // 更新擺動相位
      const balanceSwing = Math.sin(s.phase) * 0.35; // 平衡擺動
      s.char.leftHip.rotation.x = 0.25; // 前腳微弓
      s.char.rightHip.rotation.x = -0.25; // 後腳微蹬
      s.char.leftShoulder.rotation.z = balanceSwing; // 左手平衡
      s.char.rightShoulder.rotation.z = -balanceSwing; // 右手反向平衡
    }); // 結束滑板更新

    this.drivers.forEach((d) => { // 更新開車路人
      const arrived = this.moveTowardTarget(d.car, d.target, d.speed, clampedDt); // 移動汽車
      if (arrived) d.target = this.pickRandomPointInPlatform(d.platform); // 抵達換下一點
    }); // 結束開車更新
  } // 結束 update

  render() { // 推進時間並渲染畫面
    const dt = this.clock.getDelta(); // 取得時間差
    this.update(dt); // 更新狀態
    this.renderer.render(this.scene, this.camera); // 渲染場景
  } // 結束 render

  bindEvents() { // 綁定滑鼠與視窗事件
    const dom = this.renderer.domElement; // 取得渲染畫布

    dom.addEventListener('mousedown', (e) => { // 滑鼠按下
      if (e.button === 0) { // 左鍵按下開始旋轉
        this.isDragging = true; // 拖曳旗標設為 true
        this.prevMouseX = e.clientX; // 記錄 X
        this.prevMouseY = e.clientY; // 記錄 Y
      } // 結束左鍵判斷
    }); // 結束 mousedown

    window.addEventListener('mousemove', (e) => { // 滑鼠移動
      if (!this.isDragging) return; // 未按左鍵不旋轉
      const dx = e.clientX - this.prevMouseX; // 水平位移
      const dy = e.clientY - this.prevMouseY; // 垂直位移
      this.prevMouseX = e.clientX; // 更新 X
      this.prevMouseY = e.clientY; // 更新 Y

      this.yaw -= dx * 0.008; // 更新方位角
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.006, 0.25, Math.PI * 0.46); // 更新俯仰角
      this.updateCameraTransform(); // 套用攝影機角度
    }); // 結束 mousemove

    window.addEventListener('mouseup', (e) => { // 滑鼠放開
      if (e.button === 0) { // 放開左鍵
        this.isDragging = false; // 結束拖曳
      } // 結束判斷
    }); // 結束 mouseup

    dom.addEventListener( // 滑鼠滾輪
      'wheel', // 事件名稱
      (e) => { // 回呼函式
        e.preventDefault(); // 防止頁面捲動
        const delta = e.deltaY > 0 ? 3 : -3; // 調整 viewSize 增減量
        this.adjustViewSize(delta); // 執行縮放
      }, // 結束回呼
      { passive: false } // 允許 preventDefault
    ); // 結束 wheel

    window.addEventListener('resize', () => { // 視窗大小改變
      this.camera.aspect = window.innerWidth / window.innerHeight; // 更新寬高比
      this.camera.updateProjectionMatrix(); // 更新投影矩陣
      this.renderer.setSize(window.innerWidth, window.innerHeight); // 更新渲染器大小
    }); // 結束 resize
  } // 結束 bindEvents
} // 結束 TaipeiAllDistrictsScene 類別