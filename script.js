document.addEventListener("DOMContentLoaded", () => {
  // === Inisialisasi Elemen DOM ===
  const canvas = document.getElementById("networkCanvas")
  const ctx = canvas.getContext("2d")
  const toolsPalette = document.getElementById("tools-palette")
  const statusBar = document.getElementById("status-bar")
  const textEditor = document.getElementById("text-editor")
  const sidebarEl = document.getElementById("sidebar")
  const sidebarToggleBtn = document.getElementById("sidebar-toggle-btn")
  const sidebarBackdrop = document.getElementById("sidebar-backdrop")

  // === Definisi Alat & Perangkat ===
  const devices = {
    // Generics
    router: { name: "Router", imgSrc: "img/router/router.png", category: "Routers" },
    switch: { name: "Switch", imgSrc: "img/switch/switch.png", category: "Switches" },
    server: { name: "Server", imgSrc: "img/end-devices/server.png", category: "End Devices" },
    pc: { name: "PC", imgSrc: "img/end-devices/pc.png", category: "End Devices" },
    laptop: { name: "Laptop", imgSrc: "img/end-devices/laptop.png", category: "End Devices" },
    firewall: { name: "Firewall", imgSrc: "img/security/firewall.png", category: "Security" },
    cloud: { name: "Cloud", imgSrc: "img/others/cloud.png", category: "IoT / Others" },
    ap: { name: "Access Point", imgSrc: "img/wireless/access-point.png", category: "Wireless" }, // perbaiki 'accespoint' -> 'access-point'

    // Routers
    r1841: { name: "1841", imgSrc: "img/router/1841.png", category: "Routers" },
    r2811: { name: "2811", imgSrc: "img/router/2811.png", category: "Routers" },
    r2911: { name: "2911", imgSrc: "img/router/2911.png", category: "Routers" },
    r1941: { name: "1941", imgSrc: "img/router/1941.png", category: "Routers" },
    r800s: { name: "800 Series", imgSrc: "img/router/800-series.png", category: "Routers" },

    // Switches
    s2960: { name: "2960", imgSrc: "img/switch/2960.png", category: "Switches" },
    s3560: { name: "3560", imgSrc: "img/switch/3560.png", category: "Switches" },
    s3750: { name: "3750", imgSrc: "img/switch/3750.png", category: "Switches" },
    s2960_24tt: { name: "2960-24TT", imgSrc: "img/switch/2960-24tt.png", category: "Switches" },
    mls: { name: "Multi-layer Switch", imgSrc: "img/switch/multi-layer.png", category: "Switches" },

    // Hubs
    hub4: { name: "Hub 4-port", imgSrc: "img/hub/4-port.png", category: "Hubs" },
    hub8: { name: "Hub 8-port", imgSrc: "img/hub/8-port.png", category: "Hubs" },

    // End Devices
    ip_phone: { name: "IP Phone", imgSrc: "img/end-devices/ip-phone.png", category: "End Devices" },
    tablet: { name: "Tablet", imgSrc: "img/end-devices/tablet.png", category: "End Devices" },
    voip: { name: "VoIP Phone", imgSrc: "img/end-devices/voip-phone.png", category: "End Devices" },

    // Wireless
    wireless_router: { name: "Wireless Router", imgSrc: "img/wireless/wireless-router.png", category: "Wireless" },
    wireless_laptop: { name: "Wireless Laptop", imgSrc: "img/wireless/wireless-laptop.png", category: "Wireless" },

    // Security
    asa: { name: "ASA Firewall", imgSrc: "img/security/asa-firewall.png", category: "Security" },
    vpn: { name: "VPN Concentrator", imgSrc: "img/security/vpn-concentrator.png", category: "Security" },

    // IoT / Others
    sensor: { name: "Sensor", imgSrc: "img/iot/sensor.png", category: "IoT / Others" },
    actuator: { name: "Actuator", imgSrc: "img/iot/actuator.png", category: "IoT / Others" },
    smart_light: { name: "Smart Light", imgSrc: "img/iot/smart-light.png", category: "IoT / Others" },
    smart_door: { name: "Smart Door", imgSrc: "img/iot/smart-door.png", category: "IoT / Others" },
    smart_thermostat: { name: "Smart Thermostat", imgSrc: "img/iot/smart-thermostat.png", category: "IoT / Others" },
  }
  const tools = {
    select: { name: "Pilih & Pindah", icon: "\uf047" },
    connect: { name: "Hubungkan", icon: "\uf0c1" },
    text: { name: "Tambah Teks", icon: "\uf035" },
    delete: { name: "Hapus", icon: "\uf2ed" },
  }

  // === Definisi Alat & Perangkat ===
  const cableStyles = {
    "copper-straight": { color: "#6b7280", width: 2, dash: [] },
    "copper-crossover": { color: "#16a34a", width: 2, dash: [6, 4] },
    fiber: { color: "#f59e0b", width: 2.5, dash: [] },
    serial: { color: "#7c3aed", width: 2, dash: [2, 3] },
    phone: { color: "#10b981", width: 2, dash: [4, 4] },
    coaxial: { color: "#111827", width: 3, dash: [] },
  }
  let currentCableType = "copper-straight"

  // === State Aplikasi ===
  let canvasElements = [],
    connections = [],
    currentTool = "select",
    isDragging = false,
    selectedElement = null
  let dragOffsetX = 0,
    dragOffsetY = 0,
    isConnecting = false,
    firstNode = null,
    editingElement = null

  const colors = {
    deviceLabel: "#ffffff",
    ipLabel: "#ffffff",
    connection: "#6b7280",
    standaloneText: "#ffffff",
  }

  function saveCanvasState() {
    const state = {
      canvasElements: canvasElements,
      connections: connections,
      timestamp: Date.now(),
    }
    localStorage.setItem("networkCanvasState", JSON.stringify(state))
  }

  function loadCanvasState() {
    try {
      const saved = localStorage.getItem("networkCanvasState")
      if (saved) {
        const state = JSON.parse(saved)
        canvasElements = state.canvasElements || []
        connections = state.connections || []
        updateStatus("Canvas dimuat dari penyimpanan lokal.")
        return true
      }
    } catch (error) {
      console.error("Error loading canvas state:", error)
    }
    return false
  }

  function drawWithShadow(text, x, y, color, fontSize = 12) {
    ctx.font = `${fontSize}px 'Inter'`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"

    // Draw stroke (outline) first
    ctx.strokeStyle = "rgba(0, 0, 0, 0.8)"
    ctx.lineWidth = 2
    ctx.strokeText(text, x, y)

    // Then draw the white fill
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }

  function draw() {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    connections.forEach((conn) => {
      const start = canvasElements.find((el) => el.id === conn.startId)
      const end = canvasElements.find((el) => el.id === conn.endId)
      if (start && end) {
        const style = cableStyles[conn.type] || cableStyles["copper-straight"]
        ctx.beginPath()
        ctx.setLineDash(style.dash || [])
        ctx.moveTo(start.x, start.y)
        ctx.lineTo(end.x, end.y)
        ctx.strokeStyle = style.color
        ctx.lineWidth = style.width
        ctx.stroke()
        ctx.setLineDash([])
      }
    })
    if (isConnecting && firstNode) {
      const pos = getEventPos(lastEvent)
      ctx.beginPath()
      ctx.moveTo(firstNode.x, firstNode.y)
      ctx.lineTo(pos.x, pos.y)
      ctx.strokeStyle = "#2563eb"
      ctx.setLineDash([5, 5])
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.setLineDash([])
    }
    canvasElements.forEach((el) => {
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      if (el.kind === "device") {
        const device = devices[el.type]
        const img = device.imageObject
        const imgSize = 40
        if (img && img.complete) {
          ctx.drawImage(img, el.x - imgSize / 2, el.y - imgSize / 2, imgSize, imgSize)
        } else {
          const r = 22
          ctx.beginPath()
          ctx.arc(el.x, el.y, r, 0, Math.PI * 2)
          ctx.fillStyle = "#eef2ff"
          ctx.fill()
          ctx.lineWidth = 1.5
          ctx.strokeStyle = "#93c5fd"
          ctx.stroke()
          // Inisial
          ctx.fillStyle = "#1e40af"
          ctx.font = "12px 'Inter'"
          const label = (device?.name || "Dev")
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 3)
            .toUpperCase()
          ctx.fillText(label, el.x, el.y)
        }
        drawWithShadow(device.name, el.x, el.y + 25, colors.deviceLabel, 12)
        if (el.label) {
          drawWithShadow(el.label, el.x, el.y + 40, colors.ipLabel, 11)
        }
      } else if (el.kind === "text") {
        drawWithShadow(el.text, el.x, el.y, colors.standaloneText, 14)
      }
    })

    saveCanvasState()
  }

  function downloadCanvasAsPNG() {
    const link = document.createElement("a")
    link.download = `network-canvas-${new Date().toISOString().slice(0, 10)}.png`
    link.href = canvas.toDataURL()
    link.click()
    updateStatus("Canvas diunduh sebagai PNG.")
  }

  function downloadCanvasAsPDF() {
    const { jsPDF } = window.jspdf
    const pdf = new jsPDF({
      orientation: canvas.width > canvas.height ? "landscape" : "portrait",
      unit: "px",
      format: [canvas.width, canvas.height],
    })

    const imgData = canvas.toDataURL("image/png")
    pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height)
    pdf.save(`network-canvas-${new Date().toISOString().slice(0, 10)}.pdf`)
    updateStatus("Canvas diunduh sebagai PDF.")
  }

  // === Logika Edit Teks ===
  function startTextEdit(element) {
    if (!element) return
    editingElement = element
    textEditor.classList.remove("hidden")
    let textToEdit, yOffset, fontSize
    if (element.kind === "device") {
      textToEdit = element.label || ""
      yOffset = 40
      fontSize = 11
    } else {
      textToEdit = element.text
      yOffset = 0
      fontSize = 14
    }
    ctx.font = `${fontSize}px 'Inter'`
    const textWidth = ctx.measureText(textToEdit || "M").width + 20
    const textHeight = fontSize * 1.5
    textEditor.value = textToEdit
    textEditor.style.left = `${element.x - textWidth / 2}px`
    textEditor.style.top = `${element.y + yOffset - textHeight / 2}px`
    textEditor.style.width = `${textWidth}px`
    textEditor.style.height = `${textHeight}px`
    textEditor.style.fontSize = `${fontSize}px`
    textEditor.focus()
    // Scroll ke editor jika di mobile agar keyboard tidak menutupi
    setTimeout(() => {
      textEditor.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 100)
  }
  function handleDoubleClick(e) {
    const pos = getEventPos(e)
    const element = getElementAtPos(pos)
    startTextEdit(element)
  }
  function saveTextEdit() {
    if (!editingElement) return
    const newValue = textEditor.value.trim()
    if (editingElement.kind === "device") {
      editingElement.label = newValue
    } else {
      if (newValue === "") {
        canvasElements = canvasElements.filter((el) => el.id !== editingElement.id)
      } else {
        editingElement.text = newValue
      }
    }
    textEditor.classList.add("hidden")
    editingElement = null
    draw()
  }
  textEditor.addEventListener("blur", saveTextEdit)
  textEditor.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      saveTextEdit()
    }
  })

  // === Event Handlers ===
  let lastEvent = null
  // **PERBAIKAN:** Logika baru untuk deteksi ketukan ganda di mobile
  let lastTap = 0
  let lastTapElementId = null

  function handleStart(e) {
    if (e.target === textEditor) return
    saveTextEdit()
    e.preventDefault()
    lastEvent = e
    const pos = getEventPos(e)
    const elementFound = getElementAtPos(pos)

    // Logika deteksi ketukan ganda untuk mobile
    if (e.type === "touchstart") {
      const currentTime = new Date().getTime()
      const tapLength = currentTime - lastTap
      if (tapLength < 300 && tapLength > 0 && elementFound && elementFound.id === lastTapElementId) {
        // Ini adalah ketukan ganda
        startTextEdit(elementFound)
        e.preventDefault()
        return // Hentikan eksekusi lebih lanjut
      }
      lastTap = currentTime
      lastTapElementId = elementFound ? elementFound.id : null
    }

    // Logika normal untuk klik/ketukan tunggal
    switch (currentTool) {
      case "select":
        if (elementFound) {
          isDragging = true
          selectedElement = elementFound
          dragOffsetX = pos.x - selectedElement.x
          dragOffsetY = pos.y - selectedElement.y
        }
        break
      case "text":
        canvasElements.push({ id: Date.now(), kind: "text", text: "Teks Baru", x: pos.x, y: pos.y })
        updateStatus("Teks ditambahkan. Ketuk 2x untuk edit.")
        break
      case "connect":
        if (elementFound && elementFound.kind === "device") {
          if (!isConnecting) {
            isConnecting = true
            firstNode = elementFound
            updateStatus(`Menghubungkan dari ${devices[firstNode.type].name}...`)
          } else {
            if (firstNode.id !== elementFound.id) {
              connections.push({
                id: Date.now(),
                startId: firstNode.id,
                endId: elementFound.id,
                type: currentCableType,
              })
              updateStatus(`Terhubung dengan kabel: ${currentCableType}.`)
            }
            isConnecting = false
            firstNode = null
          }
        }
        break
      case "delete":
        if (elementFound) {
          if (elementFound.kind === "device") {
            connections = connections.filter((c) => c.startId !== elementFound.id && c.endId !== elementFound.id)
          }
          canvasElements = canvasElements.filter((el) => el.id !== elementFound.id)
          updateStatus(`Elemen dihapus.`)
        } else {
          const conn = getConnectionAtPos(pos)
          if (conn) {
            connections = connections.filter((c) => c.id !== conn.id)
            updateStatus(`Kabel dihapus.`)
          }
        }
        break
      default:
        if (devices[currentTool]) {
          canvasElements.push({ id: Date.now(), kind: "device", type: currentTool, x: pos.x, y: pos.y, label: "" })
          updateStatus(`Menambahkan ${devices[currentTool].name}. Ketuk 2x untuk beri label.`)
        }
        break
    }
    draw()
  }
  function handleMove(e) {
    e.preventDefault()
    lastEvent = e
    if (!isDragging && !isConnecting) return
    const pos = getEventPos(e)
    if (isDragging && selectedElement) {
      selectedElement.x = pos.x - dragOffsetX
      selectedElement.y = pos.y - dragOffsetY
    }
    draw()
  }
  function handleEnd(e) {
    e.preventDefault()
    isDragging = false
    selectedElement = null
  }

  // === Fungsi Pembantu ===
  function populateTools() {
    const groups = [
      { key: "Tools", items: Object.keys(tools).map((k) => ({ key: k, data: tools[k], isTool: true })) },
      { key: "Routers", items: [] },
      { key: "Switches", items: [] },
      { key: "Hubs", items: [] },
      { key: "End Devices", items: [] },
      { key: "Wireless", items: [] },
      { key: "Security", items: [] },
      // Connections section removed from sidebar per request
      { key: "IoT / Others", items: [] },
    ]

    // Distribusikan device ke grup
    Object.keys(devices).forEach((key) => {
      const d = devices[key]
      const group = groups.find((g) => g.key === d.category)
      if (group) group.items.push({ key, data: d, isTool: false })
    })

    toolsPalette.innerHTML = ""

    groups.forEach((group) => {
      const section = document.createElement("section")
      section.className = "palette-section mb-2"

      const title = document.createElement("button")
      title.type = "button"
      title.className = "palette-title w-full"
      title.setAttribute("aria-expanded", "true")
      title.innerHTML = `<span>${group.key}</span><i class="fa-solid fa-chevron-down text-xs"></i>`

      const grid = document.createElement("div")
      grid.className = "palette-grid"

      // isi item
      group.items.forEach((item) => {
        const el = document.createElement("div")
        el.className = "tool-item rounded-lg cursor-pointer"
        el.tabIndex = 0

        if (item.isTool) {
          el.dataset.tool = item.key
          const iconHtml = `<i class="fa-solid" aria-hidden="true">${tools[item.key]?.icon || ""}</i>`
          el.innerHTML = `${iconHtml}<span class="label">${tools[item.key].name}</span>`
          el.addEventListener("click", () => selectTool(item.key))
        } else {
          // Device card with icon + name
          el.dataset.tool = item.key
          const iconHtml = devices[item.key].imgSrc
            ? `<img src="${devices[item.key].imgSrc}" alt="${devices[item.key].name}">`
            : `<i class="fa-solid fa-box" aria-hidden="true"></i>`
          el.innerHTML = `${iconHtml}<span class="label">${devices[item.key].name}</span>`
          el.addEventListener("click", () => selectTool(item.key))
        }

        grid.appendChild(el)
      })

      // toggle expand/collapse
      title.addEventListener("click", () => {
        const expanded = title.getAttribute("aria-expanded") === "true"
        title.setAttribute("aria-expanded", String(!expanded))
        grid.style.display = expanded ? "none" : "grid"
        title.querySelector("i")?.classList.toggle("rotate-180", expanded)
      })

      section.appendChild(title)
      section.appendChild(grid)
      toolsPalette.appendChild(section)
    })
  }
  function selectTool(tool) {
    currentTool = tool
    isConnecting = false
    firstNode = null
    document.querySelectorAll(".tool-item").forEach((el) => el.classList.toggle("selected", el.dataset.tool === tool))
    updateStatus(`Alat aktif: ${tools[tool]?.name || devices[tool]?.name}`)
  }
  function getElementAtPos(pos) {
    const hitSize = 20
    return [...canvasElements].reverse().find((el) => {
      if (el.kind === "device") {
        return pos.x >= el.x - hitSize && pos.x <= el.x + hitSize && pos.y >= el.y - hitSize && pos.y <= el.y + hitSize
      } else if (el.kind === "text") {
        ctx.font = "14px 'Inter'"
        const m = ctx.measureText(el.text)
        return pos.x >= el.x - m.width / 2 && pos.x <= el.x + m.width / 2 && pos.y >= el.y - 7 && pos.y <= el.y + 7
      }
      return false
    })
  }

  function setCanvasSize(width, height) {
    const container = document.getElementById("canvas-container")
    canvas.style.width = width + "px"
    canvas.style.height = height + "px"

    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    draw()
    updateStatus(`Ukuran canvas diubah ke ${width}x${height}`)
  }

  function initialize() {
    populateTools()
    selectTool("select")

    setCanvasSize(1024, 768)

    // Load saved canvas state
    loadCanvasState()
    draw()

    const clearBtn = document.getElementById("clear-canvas-btn")
    const cancelBtn = document.getElementById("cancel-clear-btn")
    const confirmBtn = document.getElementById("confirm-clear-btn")
    const modal = document.getElementById("confirm-modal")
    const downloadPngBtn = document.getElementById("download-png-btn")
    const downloadPdfBtn = document.getElementById("download-pdf-btn")

    const canvasSizeSelect = document.getElementById("canvas-size-select")
    const applyCustomSizeBtn = document.getElementById("apply-custom-size")
    const cableTypeSelect = document.getElementById("cable-type-select")

    canvasSizeSelect.addEventListener("change", handleCanvasSizeChange)
    applyCustomSizeBtn.addEventListener("click", applyCustomSize)

    if (cableTypeSelect) {
      cableTypeSelect.addEventListener("change", (e) => {
        currentCableType = e.target.value
        if (currentTool === "connect") {
          updateStatus(`Alat aktif: Hubungkan (${currentCableType})`)
        }
      })
    }

    window.addEventListener("resize", () => {
      // Only redraw, don't resize canvas automatically
      draw()
      const isMobile = window.matchMedia("(max-width: 767px)").matches
      if (!isMobile) {
        sidebarEl?.classList.remove("open")
        sidebarBackdrop?.classList.add("hidden")
        sidebarBackdrop?.classList.remove("show")
      }
    })

    clearBtn.addEventListener("click", () => modal.classList.remove("hidden"))
    cancelBtn.addEventListener("click", () => modal.classList.add("hidden"))
    confirmBtn.addEventListener("click", () => {
      canvasElements = []
      connections = []
      isConnecting = false
      firstNode = null
      updateStatus("Kanvas dibersihkan.")
      localStorage.removeItem("networkCanvasState")
      draw()
      modal.classList.add("hidden")
    })

    downloadPngBtn.addEventListener("click", downloadCanvasAsPNG)
    downloadPdfBtn.addEventListener("click", downloadCanvasAsPDF)

    // Gunakan event yang berbeda untuk desktop dan mobile
    canvas.addEventListener("dblclick", handleDoubleClick) // Untuk desktop
    canvas.addEventListener("mousedown", handleStart)
    canvas.addEventListener("mousemove", handleMove)
    canvas.addEventListener("mouseup", handleEnd)
    canvas.addEventListener("mouseout", handleEnd)

    // Event 'touchstart' sekarang berisi logika untuk deteksi ketukan tunggal dan ganda
    canvas.addEventListener("touchstart", handleStart)
    canvas.addEventListener("touchmove", handleMove)
    canvas.addEventListener("touchend", handleEnd)

    function toggleSidebar() {
      const isMobile = window.matchMedia("(max-width: 767px)").matches
      if (isMobile) {
        sidebarEl?.classList.toggle("open")
        const showing = sidebarEl?.classList.contains("open")
        if (sidebarBackdrop) {
          sidebarBackdrop.classList.toggle("hidden", !showing)
          sidebarBackdrop.classList.toggle("show", showing)
        }
      } else {
        sidebarEl?.classList.toggle("collapsed")
      }
    }
    sidebarToggleBtn?.addEventListener("click", toggleSidebar)
    sidebarBackdrop?.addEventListener("click", toggleSidebar)
  }
  function preloadImages(callback) {
    let loaded = 0
    const deviceKeys = Object.keys(devices)
    const totalImages = deviceKeys.length
    if (totalImages === 0) {
      callback()
      return
    }
    deviceKeys.forEach((key) => {
      const device = devices[key]
      const img = new Image()
      img.crossOrigin = "anonymous"
      device.imageObject = img
      img.onload = img.onerror = () => {
        loaded++
        if (loaded === totalImages) callback()
      }
      img.src = device.imgSrc
    })
  }

  function updateStatus(message) {
    statusBar.textContent = message
  }

  function getEventPos(event) {
    const rect = canvas.getBoundingClientRect()
    let clientX, clientY
    if (event.touches && event.touches.length) {
      clientX = event.touches[0].clientX
      clientY = event.touches[0].clientY
    } else if (event.changedTouches && event.changedTouches.length) {
      clientX = event.changedTouches[0].clientX
      clientY = event.changedTouches[0].clientY
    } else {
      clientX = event.clientX
      clientY = event.clientY
    }
    const x = clientX - rect.left
    const y = clientY - rect.top
    return { x, y }
  }

  function getConnectionAtPos(pos) {
    const threshold = 6 // piksel
    for (let i = connections.length - 1; i >= 0; i--) {
      const conn = connections[i]
      const start = canvasElements.find((el) => el.id === conn.startId)
      const end = canvasElements.find((el) => el.id === conn.endId)
      if (!start || !end) continue
      const d = pointToSegmentDistance(pos.x, pos.y, start.x, start.y, end.x, end.y)
      if (d <= threshold) return conn
    }
    return null
  }

  function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
    const A = px - x1
    const B = py - y1
    const C = x2 - x1
    const D = y2 - y1

    const dot = A * C + B * D
    const len_sq = C * C + D * D
    let param = -1
    if (len_sq !== 0) param = dot / len_sq

    let xx, yy
    if (param < 0) {
      xx = x1
      yy = y1
    } else if (param > 1) {
      xx = x2
      yy = y2
    } else {
      xx = x1 + param * C
      yy = y1 + param * D
    }

    const dx = px - xx
    const dy = py - yy
    return Math.sqrt(dx * dx + dy * dy)
  }

  function handleCanvasSizeChange(e) {
    const size = e.target.value.split("x")
    setCanvasSize(Number.parseInt(size[0]), Number.parseInt(size[1]))
  }

  function applyCustomSize() {
    const widthInput = document.getElementById("custom-width")
    const heightInput = document.getElementById("custom-height")
    const width = Number.parseInt(widthInput.value)
    const height = Number.parseInt(heightInput.value)
    if (!isNaN(width) && !isNaN(height)) {
      setCanvasSize(width, height)
    }
  }

  // Catatan: Ini aman karena hanya mengubah properti imgSrc pada objek devices yang sudah ada.
  try {
    // Generic
    if (devices.router) devices.router.imgSrc = "img/router/router.png"
    if (devices.switch) devices.switch.imgSrc = "img/switch/switch.png"
    if (devices.server) devices.server.imgSrc = "img/end-devices/server.png"
    if (devices.pc) devices.pc.imgSrc = "img/end-devices/pc.png"
    if (devices.laptop) devices.laptop.imgSrc = "img/end-devices/laptop.png"
    if (devices.firewall) devices.firewall.imgSrc = "img/security/firewall.png"
    if (devices.cloud) devices.cloud.imgSrc = "img/others/cloud.png"
    if (devices.ap) devices.ap.imgSrc = "img/wireless/access-point.png"

    // Routers
    if (devices.r1841) devices.r1841.imgSrc = "img/router/1841.png"
    if (devices.r2811) devices.r2811.imgSrc = "img/router/2811.png"
    if (devices.r2911) devices.r2911.imgSrc = "img/router/2911.png"
    if (devices.r1941) devices.r1941.imgSrc = "img/router/1941.png"
    if (devices.r800s) devices.r800s.imgSrc = "img/router/800-series.png"

    // Switches
    if (devices.s2960) devices.s2960.imgSrc = "img/switch/2960.png"
    if (devices.s3560) devices.s3560.imgSrc = "img/switch/3560.png"
    if (devices.s3750) devices.s3750.imgSrc = "img/switch/3750.png"
    if (devices.s2960_24tt) devices.s2960_24tt.imgSrc = "img/switch/2960-24tt.png"
    if (devices.mls) devices.mls.imgSrc = "img/switch/multi-layer.png"

    // Hubs
    if (devices.hub4) devices.hub4.imgSrc = "img/hub/4-port.png"
    if (devices.hub8) devices.hub8.imgSrc = "img/hub/8-port.png"

    // End Devices
    if (devices.ip_phone) devices.ip_phone.imgSrc = "img/end-devices/ip-phone.png"
    if (devices.tablet) devices.tablet.imgSrc = "img/end-devices/tablet.png"
    if (devices.voip) devices.voip.imgSrc = "img/end-devices/voip-phone.png"

    // Wireless
    if (devices.wireless_router) devices.wireless_router.imgSrc = "img/wireless/wireless-router.png"
    if (devices.wireless_laptop) devices.wireless_laptop.imgSrc = "img/wireless/wireless-laptop.png"

    // Security
    if (devices.asa) devices.asa.imgSrc = "img/security/asa-firewall.png"
    if (devices.vpn) devices.vpn.imgSrc = "img/security/vpn-concentrator.png"

    // IoT / Others
    if (devices.sensor) devices.sensor.imgSrc = "img/iot/sensor.png"
    if (devices.actuator) devices.actuator.imgSrc = "img/iot/actuator.png"
    if (devices.smart_light) devices.smart_light.imgSrc = "img/iot/smart-light.png"
    if (devices.smart_door) devices.smart_door.imgSrc = "img/iot/smart-door.png"
    if (devices.smart_thermostat) devices.smart_thermostat.imgSrc = "img/iot/smart-thermostat.png"
  } catch (err) {
    console.log("[v0] Unable to set device image paths:", err)
  }

  preloadImages(initialize)
})
