import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const db = createClient(
  "https://tmdedaqgkwxeontnnkac.supabase.co",
  "sb_publishable_KagBYZuYHH9azooKO5K1dg_Ei2tyiIb",
);

let activeConversation = null;
let currentSession = null;
let sessionEpoch = 0;
let busy = false;
let voiceReplies = true;
let recognition = null;
let listening = false;
let wakeArmed = false;

const $ = (id) => document.getElementById(id);

function speakText(text) {
  if (!voiceReplies || !("speechSynthesis" in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-MX";
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find((voice) => /female|woman|sofia|paulina|monica|lucia|sabina/i.test(voice.name) && /^es(-MX|-US)?/i.test(voice.lang))
    || voices.find((voice) => /^es-MX/i.test(voice.lang))
    || voices.find((voice) => /^es/i.test(voice.lang));
  if (preferred) utterance.voice = preferred;
  utterance.rate = 1.02;
  utterance.pitch = 1.04;
  window.speechSynthesis.speak(utterance);
}
function submitVoiceCommand(command) {
  const clean = command.trim();
  if (!clean) return;
  $("prompt").value = clean;
  if (!currentSession || !activeConversation) {
    $("voiceStatus").textContent = "Te escuché. Inicia sesión y abre una conversación para responder.";
    return;
  }
  $("composer").requestSubmit();
}
function stopListening() {
  listening = false;
  wakeArmed = false;
  if (recognition) {
    recognition.onend = null;
    recognition.stop();
    recognition = null;
  }
  $("listen").disabled = false;
  $("stopListen").disabled = true;
  $("voiceStatus").textContent = "Escucha desactivada.";
}
function startListening() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    $("voiceStatus").textContent = "Este navegador no ofrece reconocimiento de voz. Usa el dictado del teclado o un navegador compatible.";
    return;
  }
  if (listening) return;
  recognition = new SpeechRecognition();
  recognition.lang = "es-MX";
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      if (!event.results[i].isFinal) continue;
      const transcript = event.results[i][0].transcript.trim();
      const normalized = transcript.toLocaleLowerCase("es-MX").replace(/[.!?,]/g, " ");
      const wake = normalized.match(/\b(f r i d a y|friday|fraid[eé]i)\b/i);
      if (wake) {
        const command = normalized.slice((wake.index ?? 0) + wake[0].length).trim();
        if (command) {
          wakeArmed = false;
          submitVoiceCommand(command);
        } else {
          wakeArmed = true;
          $("voiceStatus").textContent = "F.R.I.D.A.Y. está escuchando. Di tu instrucción.";
        }
      } else if (wakeArmed) {
        wakeArmed = false;
        submitVoiceCommand(transcript);
      }
    }
  };
  recognition.onerror = (event) => {
    $("voiceStatus").textContent = event.error === "not-allowed"
      ? "Permiso de micrófono denegado. Habilítalo en los ajustes del navegador."
      : "El reconocimiento de voz se interrumpió: " + event.error;
  };
  recognition.onend = () => {
    if (listening && document.visibilityState === "visible") {
      try { recognition.start(); } catch { /* Browser may still be shutting down. */ }
    } else if (listening) {
      $("voiceStatus").textContent = "La página está en segundo plano; la escucha quedó suspendida.";
    }
  };
  listening = true;
  $("listen").disabled = true;
  $("stopListen").disabled = false;
  $("voiceStatus").textContent = "Escucha activa en primer plano. Di «F.R.I.D.A.Y.» y después tu instrucción.";
  try { recognition.start(); } catch (error) {
    listening = false;
    $("listen").disabled = false;
    $("stopListen").disabled = true;
    $("voiceStatus").textContent = "No se pudo iniciar el micrófono: " + error.message;
  }
}
$("listen").addEventListener("click", startListening);
$("stopListen").addEventListener("click", stopListening);
$("voiceToggle").addEventListener("click", () => {
  voiceReplies = !voiceReplies;
  $("voiceToggle").textContent = "Voz: " + (voiceReplies ? "activada" : "desactivada");
  $("voiceToggle").setAttribute("aria-pressed", String(voiceReplies));
  if (!voiceReplies && "speechSynthesis" in window) window.speechSynthesis.cancel();
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" && listening) {
    if (recognition) recognition.stop();
    $("voiceStatus").textContent = "La escucha se suspende al salir de la página.";
  } else if (document.visibilityState === "visible" && listening && recognition) {
    try { recognition.start(); } catch { /* Recognition may already be active. */ }
  }
});

const notice = (message, kind = "hint") => {
  $("notice").textContent = message;
  $("notice").className = kind;
};
const authNotice = (message, kind = "hint") => {
  $("authMsg").textContent = message;
  $("authMsg").className = kind;
};

function clearPrivateView() {
  activeConversation = null;
  $("messages").replaceChildren();
  $("chats").replaceChildren();
  if ($("memoryList")) $("memoryList").replaceChildren();
  if ($("memoryContent")) $("memoryContent").value = "";
  if ($("memoryCategory")) $("memoryCategory").value = "";
  if ($("saveMemory")) $("saveMemory").disabled = false;
  if ($("memoryStatus")) $("memoryStatus").textContent = "Inicia sesión para consultar tus recuerdos.";
}

function sync(session) {
  const previousUserId = currentSession?.user?.id ?? null;
  const nextUserId = session?.user?.id ?? null;
  if (previousUserId !== nextUserId) {
    sessionEpoch += 1;
    busy = false;
    clearPrivateView();
  }

  currentSession = session;
  const authenticated = Boolean(session);
  $("auth").classList.toggle("hidden", authenticated);
  $("account").classList.toggle("hidden", !authenticated);
  $("memoryCard").classList.toggle("hidden", !authenticated);
  $("approvalCard").classList.toggle("hidden", !authenticated);
  $("who").textContent = session?.user?.email || "";
  $("status").textContent = authenticated ? "CUENTA ACTIVA" : "ACCESO DISPONIBLE";
  $("state").textContent = authenticated ? "SESIÓN AUTENTICADA" : "SISTEMA PREPARADO";
  if (!authenticated) notice("Inicia sesión y selecciona o crea una conversación para habilitar el chat.");
  syncComposer();
}

function syncComposer() {
  const enabled = Boolean(currentSession && activeConversation && !busy);
  $("prompt").disabled = !enabled;
  $("send").disabled = !enabled;
}

async function loadChats() {
  if (!currentSession) return;
  const epoch = sessionEpoch;
  const userId = currentSession.user.id;
  const { data, error } = await db
    .from("conversations")
    .select("id,title")
    .order("created_at", { ascending: false })
    .limit(20);

  if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
  if (error) {
    notice("No se pudieron cargar conversaciones: " + error.message, "error");
    return;
  }

  const root = $("chats");
  root.replaceChildren();
  for (const conversation of data || []) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = conversation.title || "Conversación";
    button.addEventListener("click", () => openChat(conversation.id));
    root.append(button);
  }
}


async function loadMemories() {
  if (!currentSession) return;
  const epoch = sessionEpoch;
  const userId = currentSession.user.id;
  const { data, error } = await db.from("personal_memories")
    .select("id,category,content,updated_at")
    .order("updated_at", { ascending: false })
    .limit(100);
  if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
  if (error) {
    $("memoryStatus").textContent = "No se pudieron cargar los recuerdos: " + error.message;
    return;
  }
  const root = $("memoryList");
  root.replaceChildren();
  for (const memory of data || []) {
    const item = document.createElement("div");
    item.className = "bubble";
    const heading = document.createElement("strong");
    heading.textContent = memory.category + ": ";
    const body = document.createElement("span");
    body.textContent = memory.content;
    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "Editar";
    edit.addEventListener("click", async () => {
      const revised = window.prompt("Editar recuerdo", memory.content);
      if (revised === null || !revised.trim() || epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
      const { error: editError } = await db.from("personal_memories").update({ content: revised.trim(), updated_at: new Date().toISOString() }).eq("id", memory.id);
      if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
      if (editError) {
        $("memoryStatus").textContent = "No se pudo editar: " + editError.message;
        return;
      }
      if (epoch === sessionEpoch && currentSession?.user?.id === userId) await loadMemories();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Eliminar";
    remove.addEventListener("click", async () => {
      remove.disabled = true;
      if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
      const { error: deleteError } = await db.from("personal_memories").delete().eq("id", memory.id);
      if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
      if (deleteError) {
        $("memoryStatus").textContent = "No se pudo eliminar el recuerdo: " + deleteError.message;
        remove.disabled = false;
        return;
      }
      if (epoch === sessionEpoch && currentSession?.user?.id === userId) await loadMemories();
    });
    item.append(heading, body, document.createElement("br"), edit, remove);
    root.append(item);
  }
  $("memoryStatus").textContent = (data || []).length + " recuerdos guardados. Solo tu cuenta puede consultarlos o modificarlos.";
}

$("memoryForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentSession) return;
  const epoch = sessionEpoch;
  const userId = currentSession.user.id;
  const category = $("memoryCategory").value.trim();
  const content = $("memoryContent").value.trim();
  if (!category || !content) return;
  $("saveMemory").disabled = true;
  $("memoryStatus").textContent = "Guardando recuerdo…";
  const { error } = await db.from("personal_memories").insert({
    user_id: userId,
    category,
    content,
    source_type: "manual",
    sensitivity: "normal",
  });
  if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
  if (error) {
    $("memoryStatus").textContent = "No se pudo guardar: " + error.message;
  } else {
    $("memoryContent").value = "";
    $("memoryStatus").textContent = "Recuerdo guardado.";
    await loadMemories();
  }
  if (epoch === sessionEpoch && currentSession?.user?.id === userId) {
    $("saveMemory").disabled = false;
  }
});


async function loadApprovals() {
  if (!currentSession) return;
  const epoch = sessionEpoch;
  const userId = currentSession.user.id;
  const { data, error } = await db.from("action_approvals")
    .select("id,action_type,target,summary,details,status,created_at,expires_at")
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(30);
  if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
  if (error) {
    $("approvalStatus").textContent = "No se pudieron cargar las autorizaciones: " + error.message;
    return;
  }
  const root = $("approvalList");
  root.replaceChildren();
  for (const approval of data || []) {
    const item = document.createElement("div");
    item.className = "bubble";
    const heading = document.createElement("strong");
    heading.textContent = approval.action_type + " — " + approval.target;
    const summary = document.createElement("p");
    summary.textContent = approval.summary;
    const details = document.createElement("pre");
    details.className = "hint";
    details.style.whiteSpace = "pre-wrap";
    details.style.overflowWrap = "anywhere";
    details.textContent = JSON.stringify(approval.details || {}, null, 2);
    const expiry = document.createElement("p");
    expiry.className = "hint";
    expiry.textContent = "Caduca: " + new Date(approval.expires_at).toLocaleString("es-MX");
    const approve = document.createElement("button");
    approve.type = "button";
    approve.textContent = "Autorizar";
    const reject = document.createElement("button");
    reject.type = "button";
    reject.textContent = "Rechazar";
    const respond = async (decision, button) => {
      if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
      approve.disabled = true;
      reject.disabled = true;
      const { data: accepted, error: responseError } = await db.rpc("respond_to_action_approval", {
        p_approval_id: approval.id,
        p_decision: decision,
      });
      if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
      if (responseError || accepted !== true) {
        $("approvalStatus").textContent = responseError?.message || "La solicitud expiró o ya fue respondida.";
        approve.disabled = false;
        reject.disabled = false;
        return;
      }
      if (epoch === sessionEpoch && currentSession?.user?.id === userId) await loadApprovals();
    };
    approve.addEventListener("click", () => respond("approved", approve));
    reject.addEventListener("click", () => respond("rejected", reject));
    item.append(heading, summary, details, expiry, approve, reject);
    root.append(item);
  }
  $("approvalStatus").textContent = (data || []).length
    ? (data || []).length + " solicitudes pendientes. Revisa cada acción antes de decidir."
    : "No hay solicitudes pendientes.";
}

async function refresh() {
  const startingEpoch = sessionEpoch;
  const { data, error } = await db.auth.getSession();
  if (startingEpoch !== sessionEpoch && currentSession?.user?.id !== data?.session?.user?.id) return;
  if (error) {
    authNotice("No se pudo comprobar la sesión: " + error.message, "error");
    return;
  }
  sync(data.session);
  if (data.session) { await loadChats(); await loadMemories(); await loadApprovals(); }
}

async function openChat(id) {
  if (!currentSession) return;
  const epoch = sessionEpoch;
  activeConversation = id;
  busy = true;
  syncComposer();

  try {
    const { data, error } = await db
      .from("messages")
      .select("role,content")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });

    if (epoch !== sessionEpoch || activeConversation !== id) return;
    if (error) {
      notice("No se pudo abrir la conversación: " + error.message, "error");
      return;
    }

    const root = $("messages");
    root.replaceChildren();
    for (const message of data || []) {
      const element = document.createElement("div");
      element.className = "bubble" + (message.role === "user" ? " user" : "");
      element.textContent = message.content;
      root.append(element);
    }
    root.scrollTop = root.scrollHeight;
    await loadChats();
    notice("Conversación lista.");
  } finally {
    if (epoch === sessionEpoch) {
      busy = false;
      syncComposer();
    }
  }
}

async function functionError(error) {
  if (error?.context?.clone) {
    try {
      const body = await error.context.clone().json();
      if (body?.error) return body.error;
    } catch {
      // Fall through to the SDK's safe message.
    }
  }
  return error?.message || "No se pudo completar la solicitud.";
}

$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = $("authForm").querySelector('button[type="submit"],button:not([type])');
  submit.disabled = true;
  try {
    const { error } = await db.auth.signInWithPassword({
      email: $("email").value.trim(),
      password: $("password").value,
    });
    if (error) throw error;
    authNotice("Sesión iniciada.", "good");
    await refresh();
  } catch (error) {
    authNotice(error.message || "No se pudo iniciar sesión.", "error");
  } finally {
    submit.disabled = false;
  }
});

$("signup").addEventListener("click", async () => {
  const email = $("email").value.trim();
  const password = $("password").value;
  if (!email || password.length < 8) {
    authNotice("Introduce correo y contraseña de al menos 8 caracteres.", "error");
    return;
  }

  $("signup").disabled = true;
  try {
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: "https://mauriciolozoya.github.io/friday/" },
    });
    if (error) throw error;
    if (data.session) {
      authNotice("Cuenta creada.", "good");
      await refresh();
    } else {
      authNotice("Cuenta creada. Revisa tu correo para confirmar la dirección.", "good");
    }
  } catch (error) {
    authNotice(error.message || "No se pudo crear la cuenta.", "error");
  } finally {
    $("signup").disabled = false;
  }
});

$("logout").addEventListener("click", async () => {
  $("logout").disabled = true;
  try {
    const { error } = await db.auth.signOut();
    if (error) throw error;
    sync(null);
    notice("Sesión cerrada.");
  } catch (error) {
    notice(error.message || "No se pudo cerrar la sesión.", "error");
  } finally {
    $("logout").disabled = false;
  }
});

$("newchat").addEventListener("click", async () => {
  if (!currentSession) return;
  const epoch = sessionEpoch;
  const userId = currentSession.user.id;
  $("newchat").disabled = true;
  try {
    const { data, error } = await db
      .from("conversations")
      .insert({ user_id: userId, title: "Nueva conversación" })
      .select("id")
      .single();
    if (epoch !== sessionEpoch || currentSession?.user?.id !== userId) return;
    if (error) throw error;
    await openChat(data.id);
  } catch (error) {
    if (epoch === sessionEpoch && currentSession?.user?.id === userId) {
      notice("No se pudo crear la conversación: " + (error.message || "Error desconocido."), "error");
    }
  } finally {
    if (epoch === sessionEpoch && currentSession?.user?.id === userId) {
      $("newchat").disabled = false;
    }
  }
});

$("composer").addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = $("prompt").value.trim();
  const conversationId = activeConversation;
  const epoch = sessionEpoch;
  if (!message || !conversationId || !currentSession || busy) return;

  busy = true;
  syncComposer();
  notice("F.R.I.D.A.Y. está procesando…");

  try {
    const { data, error } = await db.functions.invoke("friday-chat", {
      body: { conversation_id: conversationId, message },
    });
    if (error) throw new Error(await functionError(error));
    if (data?.error) throw new Error(data.error);
    if (epoch !== sessionEpoch || conversationId !== activeConversation) return;
    if (typeof data?.answer === "string") speakText(data.answer);

    $("prompt").value = "";
    busy = false;
    await openChat(conversationId);
    notice("Respuesta recibida.");
  } catch (error) {
    if (epoch === sessionEpoch) notice(error.message || "No se pudo completar la solicitud.", "error");
  } finally {
    if (epoch === sessionEpoch) {
      busy = false;
      syncComposer();
      if (currentSession) $("prompt").focus();
    }
  }
});

// Keep auth callbacks synchronous: no network work inside onAuthStateChange.
db.auth.onAuthStateChange((_event, session) => {
  sync(session);
});

void refresh();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(() => notice("No se pudo activar el modo instalable sin conexión.", "error"));
  });
}
