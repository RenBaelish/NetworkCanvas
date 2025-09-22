document.addEventListener("DOMContentLoaded", () => {
  // === Inisialisasi Elemen DOM ===
  const canvas = document.getElementById("networkCanvas")
  const ctx = canvas.getContext("2d")
  const toolsPalette = document.getElementById("tools-palette")
  const statusBar = document.getElementById("status-bar")
  const textEditor = document.getElementById("text-editor")

  // === Definisi Alat & Perangkat ===
  const devices = {
    router: { name: "Router", imgSrc: "img/router.png" },
    switch: { name: "Switch", imgSrc: "img/switch.png" },
    server: { name: "Server", imgSrc: "img/server.png" },
    pc: { name: "PC", imgSrc: "img/pc.png" },
    laptop: { name: "Laptop", imgSrc: "img/laptop.png" },
    firewall: { name: "Firewall", imgSrc: "img/firewall.png" },
    cloud: { name: "Cloud", imgSrc: "img/cloud.png" },
    ap: { name: "Access Point", imgSrc: "img/accespoint.png" },
  }
  const tools = {
    select: { name: "Pilih & Pindah", icon: "\uf047" },
    connect: { name: "Hubungkan", icon: "\uf0c1" },
    text: { name: "Tambah Teks", icon: "\uf035" },
    delete: { name: "Hapus", icon: "\uf2ed" },
  }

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
        ctx.beginPath()
        ctx.moveTo(start.x, start.y)
        ctx.lineTo(end.x, end.y)
        ctx.strokeStyle = colors.connection
        ctx.lineWidth = 2
        ctx.stroke()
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
        if (img && img.complete) ctx.drawImage(img, el.x - imgSize / 2, el.y - imgSize / 2, imgSize, imgSize)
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
              connections.push({ id: Date.now(), startId: firstNode.id, endId: elementFound.id })
              updateStatus(`Terhubung.`)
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
    const allItems = { ...tools, ...devices }
    toolsPalette.innerHTML = ""
    Object.keys(allItems).forEach((key) => {
      const item = allItems[key]
      const el = document.createElement("div")
      el.className =
        "tool-item flex items-center justify-center md:justify-start p-2 h-12 md:h-auto rounded-lg cursor-pointer"
      el.dataset.tool = key
      const iconHtml = item.imgSrc
        ? `<img src="${item.imgSrc}" alt="${item.name}">`
        : `<i class="fa-solid ${item.icon}" style="font-family: 'Font Awesome 6 Free', sans-serif;">${item.icon}</i>`
      el.innerHTML = `${iconHtml}<span class="text-sm ml-3 hidden md:inline">${item.name}</span>`
      el.addEventListener("click", () => selectTool(key))
      toolsPalette.appendChild(el)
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

  function handleCanvasSizeChange() {
    const select = document.getElementById("canvas-size-select")
    const customInputs = document.getElementById("custom-size-inputs")

    if (select.value === "custom") {
      customInputs.classList.remove("hidden")
    } else {
      customInputs.classList.add("hidden")
      const [width, height] = select.value.split("x").map(Number)
      setCanvasSize(width, height)
    }
  }

  function applyCustomSize() {
    const width = Number.parseInt(document.getElementById("canvas-width").value)
    const height = Number.parseInt(document.getElementById("canvas-height").value)

    if (width >= 400 && width <= 3000 && height >= 300 && height <= 2000) {
      setCanvasSize(width, height)
    } else {
      alert("Ukuran tidak valid. Lebar: 400-3000px, Tinggi: 300-2000px")
    }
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

    canvasSizeSelect.addEventListener("change", handleCanvasSizeChange)
    applyCustomSizeBtn.addEventListener("click", applyCustomSize)

    window.addEventListener("resize", () => {
      // Only redraw, don't resize canvas automatically
      draw()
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
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    return { x, y }
  }

  preloadImages(initialize)
})
