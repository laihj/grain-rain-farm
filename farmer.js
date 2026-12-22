"use strict";

function createFarmer(map, { isPaused, onMissingTarget, onMove = () => {}, speedMultiplier = () => 1, start = { x: .25, y: .32 } }) {
  const avatar = map.querySelector(".farmer");
  const marker = map.querySelector(".walk-marker");
  const effect = map.querySelector(".field-effect");
  const liftedItem = effect?.querySelector(".lifted-item");
  const fieldTiming = {
    plant: { impact: 120, finish: 545, startPose: "bend" },
    water: { impact: 150, finish: 805, startPose: "hold", impactPose: "pour" },
    harvest: { impact: 165, finish: 690, startPose: "bend", impactPose: "lift" },
    cast: { impact: 145, finish: 630, startPose: "lift", impactPose: "hold" },
    reel: { impact: 105, finish: 630, startPose: "hold", impactPose: "lift" },
    mine: { impact: 185, finish: 690, startPose: "lift", impactPose: "bend" },
  };
  const directionKeys = {
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0],
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
  };
  const pressed = new Set();
  const spots = new Map();
  const position = { ...start };
  let size = { width: Math.max(map.clientWidth, 1), height: Math.max(map.clientHeight, 1) };
  let destination = null;
  let nearby = null;
  let frame = null;
  let lastTime = null;
  let task = null;

  function restrict(point) {
    return {
      x: Math.max(.035, Math.min(.965, point.x)),
      y: Math.max(.09, Math.min(.96, point.y)),
    };
  }

  function place(element, point) {
    element.style.left = `${point.x * 100}%`;
    element.style.top = `${point.y * 100}%`;
  }

  function pointFor(button, rect) {
    const box = button.getBoundingClientRect();
    let x = box.left + box.width / 2;
    let y = box.bottom + 2;
    if (button.id === "home-entry") {
      x = box.left + box.width + 12;
      y = box.bottom + 15;
    } else if (button.id === "room-bed") {
      x = box.left + box.width + 12;
      y = box.top + box.height * .78;
    } else if (button.id === "room-chest" || button.id === "room-forge") {
      x = box.left + box.width + 12;
    } else if (button.id === "home-exit" || button.id === "mine-exit") {
      y = box.top - 3;
    } else if (button.id === "pet-house" || button.id === "mine-entry") {
      x = box.left - 14;
    } else if (button.dataset.open === "pasture") {
      x = box.left + box.width / 4;
      y = box.bottom + 22;
    } else if (button.id === "pond") {
      x = box.left - Math.max(12, size.width * .035);
      y = box.top + box.height / 2;
    } else if (button.classList.contains("plot") || button.classList.contains("mine-rock")) {
      x = box.left + box.width * .32;
    }
    return restrict({
      x: (x - rect.left - map.clientLeft) / size.width,
      y: (y - rect.top - map.clientTop) / size.height,
    });
  }

  function distance(point) {
    return Math.hypot((point.x - position.x) * size.width, (point.y - position.y) * size.height);
  }

  function updateNearby() {
    let closest = null;
    let limit = Math.max(23, size.height * .065);
    if (!destination) {
      for (const [button, point] of spots) {
        if (button.disabled) continue;
        const gap = distance(point);
        if (gap < limit) {
          closest = button;
          limit = gap;
        }
      }
    }
    if (nearby !== closest) {
      nearby?.classList.remove("nearby");
      nearby = closest;
      nearby?.classList.add("nearby");
    }
  }

  function refresh() {
    size = { width: Math.max(map.clientWidth, 1), height: Math.max(map.clientHeight, 1) };
    const rect = map.getBoundingClientRect();
    for (const button of spots.keys()) spots.set(button, pointFor(button, rect));
    if (destination?.button) {
      destination.point = spots.get(destination.button);
      place(marker, destination.point);
    }
    updateNearby();
  }
  const resizeObserver = new ResizeObserver(refresh);
  resizeObserver.observe(map);
  place(avatar, position);

  function moveBy(x, y) {
    onMove();
    if (Math.abs(x) > .1) avatar.dataset.facing = x < 0 ? "left" : "right";
    Object.assign(position, restrict({ x: position.x + x / size.width, y: position.y + y / size.height }));
    place(avatar, position);
    avatar.classList.add("walking");
    updateNearby();
  }

  function clearDestination() {
    destination = null;
    marker.hidden = true;
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastTime = null;
    avatar.classList.remove("walking");
  }

  function stopWalking() {
    pressed.clear();
    clearDestination();
    stop();
    updateNearby();
  }

  function cancel() {
    stopWalking();
    clearWork(true);
  }

  function clearWork(interrupted = false) {
    if (!task) return;
    const onCancel = task.onCancel;
    clearTimeout(task.impactTimer);
    clearTimeout(task.finishTimer);
    task.tile.classList.remove("picking");
    task = null;
    effect.hidden = true;
    delete effect.dataset.action;
    delete avatar.dataset.pose;
    delete avatar.dataset.fishing;
    delete avatar.dataset.mining;
    if (interrupted) onCancel?.();
  }

  function showEffect(action, tile, itemImage) {
    const mapBox = map.getBoundingClientRect();
    const avatarBox = avatar.getBoundingClientRect();
    const tileBox = tile.getBoundingClientRect();
    const facingLeft = avatar.dataset.facing === "left";
    const fishing = action === "cast" || action === "reel";
    const lifting = action === "harvest" || action === "reel" || action === "mine";
    const target = {
      x: tileBox.left + tileBox.width * (fishing ? .36 : .5),
      y: fishing
        ? Math.min(tileBox.bottom + 8, mapBox.top + size.height - 12)
        : tileBox.top + tileBox.height * (lifting ? .43 : .56),
    };
    const hand = {
      x: avatarBox.left + avatarBox.width * (facingLeft ? .2 : .8),
      y: avatarBox.top + avatarBox.height * (lifting ? .28 : .62),
    };
    const start = lifting ? target : hand;
    const end = lifting ? hand : target;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    effect.style.left = `${start.x - mapBox.left - map.clientLeft}px`;
    effect.style.top = `${start.y - mapBox.top - map.clientTop}px`;
    effect.style.setProperty("--travel-x", `${dx}px`);
    effect.style.setProperty("--travel-y", `${dy}px`);
    if (fishing) {
      effect.style.setProperty("--line-length", `${Math.hypot(dx, dy)}px`);
      effect.style.setProperty("--line-angle", `${Math.atan2(dy, dx)}rad`);
    }
    if (itemImage) {
      liftedItem.src = itemImage;
      effect.style.setProperty("--item-size", `${avatarBox.width * .66}px`);
    }
    effect.dataset.action = action;
    effect.hidden = false;
  }

  function work(action, tile, commit, itemImage, onCancel) {
    if (!effect || task || isPaused()) return false;
    pressed.clear();
    stop();
    const box = tile.getBoundingClientRect();
    const mapLeft = map.getBoundingClientRect().left + map.clientLeft;
    const cropX = box.left + box.width * .5;
    avatar.dataset.facing = cropX < mapLeft + position.x * size.width ? "left" : "right";
    const timing = fieldTiming[action];
    avatar.dataset.pose = timing.startPose;
    if (action === "cast" || action === "reel") avatar.dataset.fishing = action;
    if (action === "mine") avatar.dataset.mining = "true";
    task = {
      tile,
      onCancel,
      impactTimer: setTimeout(() => {
        if (timing.impactPose) avatar.dataset.pose = timing.impactPose;
        if (action === "harvest") tile.classList.add("picking");
        showEffect(action, tile, itemImage);
      }, timing.impact),
      finishTimer: setTimeout(() => {
        clearWork();
        commit();
      }, timing.finish),
    };
    return true;
  }

  function schedule() {
    if (frame === null) frame = requestAnimationFrame(walk);
  }

  function walk(now) {
    frame = null;
    if (isPaused()) {
      cancel();
      return;
    }
    const elapsed = Math.min((now - (lastTime ?? now - 16)) / 1000, .04);
    lastTime = now;
    const step = Math.max(size.height * 1.4, 270) * elapsed * Math.max(.18, speedMultiplier());

    if (destination) {
      const { point, act } = destination;
      const gap = distance(point);
      if (gap <= step) {
        moveBy((point.x - position.x) * size.width, (point.y - position.y) * size.height);
        clearDestination();
        updateNearby();
        stop();
        act?.();
        return;
      }
      moveBy((point.x - position.x) * size.width * step / gap,
        (point.y - position.y) * size.height * step / gap);
      schedule();
      return;
    }

    let x = 0;
    let y = 0;
    for (const key of pressed) {
      x += directionKeys[key][0];
      y += directionKeys[key][1];
    }
    x = Math.sign(x);
    y = Math.sign(y);
    const length = Math.hypot(x, y);
    if (length) {
      moveBy(x * step / length, y * step / length);
      schedule();
    } else {
      stop();
      updateNearby();
    }
  }

  function go(point, button = null, act = null) {
    if (task || isPaused() || button?.disabled) return;
    pressed.clear();
    if ((button && button === nearby) || distance(point) <= 2) {
      clearDestination();
      stop();
      updateNearby();
      act?.();
      return;
    }
    destination = { point, button, act };
    place(marker, point);
    marker.hidden = false;
    updateNearby();
    schedule();
  }

  map.addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    const rect = map.getBoundingClientRect();
    map.focus({ preventScroll: true });
    go(restrict({
      x: (event.clientX - rect.left - map.clientLeft) / size.width,
      y: (event.clientY - rect.top - map.clientTop) / size.height,
    }));
  });

  window.addEventListener("keydown", (event) => {
    if (event.target?.closest?.("input, textarea, [contenteditable]")) return;
    if (isPaused() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (directionKeys[event.code]) {
      event.preventDefault();
      if (event.repeat || task) return;
      clearDestination();
      pressed.add(event.code);
      schedule();
    } else if (event.code === "KeyE" && !event.repeat) {
      event.preventDefault();
      if (task) return;
      if (nearby && !nearby.disabled) nearby.click();
      else if (!destination) onMissingTarget();
    }
  });
  window.addEventListener("keyup", (event) => {
    if (pressed.delete(event.code)) schedule();
  });
  window.addEventListener("blur", cancel);

  return {
    cancel,
    stopWalking,
    position: () => ({ ...position }),
    refresh,
    work,
    register(button, act) {
      spots.set(button, pointFor(button, map.getBoundingClientRect()));
      resizeObserver.observe(button);
      button.addEventListener("click", () => go(spots.get(button), button, act));
    },
    unregister(button) {
      if (destination?.button === button) cancel();
      resizeObserver.unobserve(button);
      spots.delete(button);
      updateNearby();
    },
  };
}
