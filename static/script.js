const messagesEl = document.getElementById("messages")
const input      = document.getElementById("message")
const counter    = document.getElementById("counter")
const sendBtn    = document.getElementById("send")

const NAME_KEY = "user"
const MSG_KEY  = "text"
function extractFields(m) {
  return { name: m[NAME_KEY] ?? "???", msg: m[MSG_KEY] ?? "" }
}

//  Detección de URLs y previsualización de imágenes
const IMG_RE = /(https?:\/\/\S+\.(?:png|jpg|jpeg|gif|webp)(\?\S*)?)/i
const URL_RE = /(https?:\/\/[^\s]+)/g

function buildMessageHTML(rawText) {
  // para evitar XSS
  const safe = rawText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")

  const imgMatch = safe.match(IMG_RE)
  if (imgMatch) {
    const url = imgMatch[1]
    const textPart = safe.replace(url, `<a href="${url}" target="_blank">${url}</a>`)
    return `${textPart}<img class="preview" src="${url}" alt="preview">`
  }

  // Convierte URL en hipervínculo
  return safe.replace(URL_RE, url => `<a href="${url}" target="_blank">${url}</a>`)
}

//  Fetch de mensajes 
async function getMessages() {
  try {
    const res      = await fetch("/api/messages")
    const messages = await res.json()

    // estaba el scroll al fondo?
    const atBottom =
      messagesEl.scrollHeight - messagesEl.scrollTop <=
      messagesEl.clientHeight + 60

    //  posición actual
    const prevScrollTop    = messagesEl.scrollTop
    const prevScrollHeight = messagesEl.scrollHeight

    messagesEl.innerHTML = ""

    messages.forEach(m => {
      const { name, msg } = extractFields(m)
      const li = document.createElement("li")
      li.innerHTML =
        `<span class="msg-author">${name}</span>` +
        `<span class="msg-text">${buildMessageHTML(msg)}</span>`
      messagesEl.appendChild(li)
    })

    if (atBottom) {
      // Si estaba al fondo, baja al nuevo fondo
      messagesEl.scrollTop = messagesEl.scrollHeight
    } else {
      // Preserva la posición relativa
      messagesEl.scrollTop =
        prevScrollTop + (messagesEl.scrollHeight - prevScrollHeight)
    }
  } catch (e) {
    console.error("Error al obtener mensajes:", e)
  }
}

//  Envío de mensajes 
async function sendMessage() {
  const msg = input.value.trim()
  if (!msg) return

  sendBtn.disabled = true

  try {
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user: "Lazaro", text: msg })
    })
    input.value = ""
    counter.textContent = "0 / 140"
    await getMessages()
  } catch (e) {
    console.error("Error al enviar:", e)
  } finally {
    sendBtn.disabled = false
    input.focus()
  }
}

//  Event listeners 
input.addEventListener("input", () => {
  const len = input.value.length
  counter.textContent = `${len} / 140`
  counter.style.color = len >= 120 ? "#f87171" : "gray"
})

input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault()
    sendMessage()
  }
})

sendBtn.addEventListener("click", sendMessage)

// ── Inicio 
getMessages()
setInterval(getMessages, 1000)