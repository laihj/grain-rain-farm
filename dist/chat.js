"use strict";

function createFarmChat({ request, getPlayer }) {
  const visitMap = document.querySelector("#visit-map");
  const forms = [document.querySelector("#farm-chat"), document.querySelector("#visit-chat")];
  const bubbles = new Map();
  const visitorPosition = { x: .23, y: .45 };
  let visitRoom = null;
  let visitorAvatar = null;
  let polledRoom = null;
  let cursor = "";
  let reading = false;
  let frame = null;

  function activeRoom() {
    return visitRoom ?? getPlayer()?.id ?? null;
  }

  function currentMap() {
    return visitRoom ? visitMap : playerMap();
  }

  function makeAvatar(character, name, position) {
    const element = document.createElement("div");
    element.className = "chat-avatar";
    element.setAttribute("aria-hidden", "true");
    element.style.left = `${position.x * 100}%`;
    element.style.top = `${position.y * 100}%`;
    element.innerHTML = art(character === "girl" ? "girl-idle" : "boy-idle");
    const label = document.createElement("span");
    label.className = "player-name";
    label.textContent = name;
    element.append(label);
    currentMap().append(element);
    return element;
  }

  function clearBubble(key) {
    const record = bubbles.get(key);
    if (!record) return;
    record.bubble.remove();
    record.temporaryAvatar?.remove();
    bubbles.delete(key);
  }

  function animateBubbles(now) {
    frame = null;
    for (const [key, record] of bubbles) {
      if (now >= record.expires) {
        clearBubble(key);
        continue;
      }

      const anchor = record.anchor();
      const rect = anchor?.getBoundingClientRect();
      if (!rect?.width || rect.bottom < 0 || rect.top > innerHeight) {
        record.bubble.style.visibility = "hidden";
        continue;
      }
      const width = record.bubble.offsetWidth;
      const center = rect.left + rect.width / 2;
      const x = Math.max(8, Math.min(innerWidth - width - 8, center - width / 2));
      const y = Math.max(6, rect.top - record.bubble.offsetHeight - 17);
      record.bubble.style.visibility = "";
      record.bubble.style.transform = `translate(${x}px, ${y}px)`;
      record.bubble.style.setProperty("--arrow-x", `${Math.max(7, Math.min(width - 7, center - x))}px`);
    }
    if (bubbles.size) frame = requestAnimationFrame(animateBubbles);
  }

  function speak(key, text, anchor, temporaryAvatar) {
    clearBubble(key);
    const layer = document.querySelector(visitRoom ? "#visit-bubbles" : "#farm-bubbles");
    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    bubble.textContent = text;
    layer.append(bubble);
    bubbles.set(key, {
      anchor, bubble, temporaryAvatar, expires: performance.now() + Math.min(8500, 5000 + text.length * 25),
    });
    if (frame === null) frame = requestAnimationFrame(animateBubbles);
  }

  function ownAvatar() {
    return visitRoom ? visitorAvatar : currentMap().querySelector(".farmer");
  }

  async function poll() {
    const room = activeRoom();
    if (!room || reading || document.visibilityState === "hidden") return;
    if (polledRoom !== room) {
      polledRoom = room;
      cursor = "";
    }
    reading = true;
    try {
      const result = await request(`chat?room=${encodeURIComponent(room)}&after=${encodeURIComponent(cursor)}`);
      if (room !== activeRoom()) return;
      cursor = result.cursor;
      for (const message of result.messages) {
        if (message.sender.id === getPlayer()?.id) continue;
        const visitor = makeAvatar(message.character, message.sender.name, message);
        speak(message.sender.id, message.text, () => visitor, visitor);
      }
    } catch {
      // The next poll reconnects without disturbing the player's current action.
    } finally {
      reading = false;
    }
  }

  function setForm(form, visible) {
    form.hidden = !visible;
    const toggle = document.querySelector(`[aria-controls="${form.id}"]`);
    toggle.setAttribute("aria-expanded", String(visible));
    if (visible) {
      currentFarmer().stopWalking();
      form.querySelector("input").focus();
    }
  }

  for (const form of forms) {
    const input = form.querySelector("input");
    const sendButton = form.querySelector('button[type="submit"]');
    const status = form.querySelector(".chat-status");
    const toggle = document.querySelector(`[aria-controls="${form.id}"]`);
    toggle.addEventListener("click", () => setForm(form, form.hidden));
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setForm(form, false);
      toggle.focus();
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text || sendButton.disabled) return;
      const room = activeRoom();
      const visiting = Boolean(visitRoom);
      sendButton.disabled = true;
      status.textContent = "";
      try {
        if (room) {
          const position = visiting || sceneId !== "outdoor" ? visitorPosition : farmer.position();
          await request("chat", { method: "POST", body: { room, text, position } });
        }
        input.value = "";
        if (room === activeRoom() && visiting === Boolean(visitRoom)) {
          speak("self", text, ownAvatar);
          if (!form.hidden) input.focus();
        }
      } catch {
        status.textContent = "没有发送成功，请重试。";
      } finally {
        sendButton.disabled = false;
      }
    });
  }

  function clearScene() {
    for (const key of bubbles.keys()) clearBubble(key);
    visitorAvatar?.remove();
    visitorAvatar = null;
    setForm(forms[1], false);
  }

  setInterval(poll, 1400);
  document.addEventListener("visibilitychange", poll);

  return {
    refresh: () => { void poll(); },
    enterVisit(room) {
      clearScene();
      visitRoom = room;
      visitorAvatar = makeAvatar(farm.character, getPlayer()?.name ?? "", visitorPosition);
      void poll();
    },
    leaveVisit() {
      if (!visitRoom) return;
      clearScene();
      visitRoom = null;
      void poll();
    },
  };
}
