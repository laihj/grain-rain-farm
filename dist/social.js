"use strict";

{
  const $ = (selector) => document.querySelector(selector);
  const views = ["offline", "name", "friends", "visit"];
  const offline = location.protocol === "file:";
  let player = null;
  let connections = { friends: [], incoming: [], outgoing: [] };
  let searchResults = null;
  let publishedSnapshot = "";
  let publishing = null;
  let busy = false;
  let movedSave = false;
  let checkingBirthday = false;
  let privateFriend = null;
  let lastPrivateNotice = 0;

  async function request(path, options) {
    const response = await fetch(`/api/${path}`, options && {
      method: options.method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options.body),
    });
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("无法连接农场服务。");
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "操作没有完成，请重试。");
    return data;
  }

  const chat = createFarmChat({ request, getPlayer: () => player });

  function publicFarm() {
    return {
      day: farm.day,
      level: farm.level,
      land: farm.land,
      animals: { cow: farm.pasture.cow.count, hen: farm.pasture.hen.count },
      pet: farm.pet && { kind: farm.pet.kind, bond: farm.pet.bond },
      character: farm.character,
    };
  }

  function syncFarm() {
    if (!player) return Promise.resolve();
    if (!publishing) {
      publishing = (async () => {
        while (true) {
          const farmSnapshot = publicFarm();
          const signature = JSON.stringify(farmSnapshot);
          if (signature === publishedSnapshot) return;
          const result = await request("farm", { method: "PUT", body: { farm: farmSnapshot } });
          publishedSnapshot = signature;
          restoreAccountChoices(result.choices);
          syncVisitEvents(result.farmEvents);
        }
      })().finally(() => { publishing = null; });
    }
    return publishing;
  }

  function syncVisitEvents(events) {
    const received = receiveVisitEvents(events);
    const losses = received.filter((event) => event.type === "loss").length;
    if (losses) notify(`好友来过农场，摘走了 ${losses} 份成熟作物。`);
  }

  publishFarm = () => {
    void syncFarm().catch(() => {
      if (socialDialog.open && !busy) showNotice("农场暂时未同步。重新连接后可刷新好友列表。");
    });
  };
  window.addEventListener("online", publishFarm);

  async function deliverBirthday(profile) {
    if (profile?.player) restoreAccountChoices(profile.choices);
    if (profile?.player) syncVisitEvents(profile.farmEvents);
    const years = profile?.player
      ? profile.birthdayYears ?? []
      : farmBirthday.giftYears(farm.birthday.joined, farm.birthday.delivered);
    const saved = receiveBirthdayGifts(years);
    if (profile?.player && years.length && saved) {
      await request("birthday", { method: "POST", body: { years } });
    }
  }

  async function checkBirthday() {
    if (checkingBirthday || document.visibilityState === "hidden") return;
    checkingBirthday = true;
    try {
      await deliverBirthday(offline ? null : await request("me"));
    } catch {
      // Keep undelivered gifts pending until the next successful check.
    } finally {
      checkingBirthday = false;
    }
  }

  function showNotice(message = "") {
    $("#social-notice").textContent = message;
  }

  function display(view) {
    if (view !== "visit") chat.leaveVisit();
    socialDialog.dataset.view = view;
    for (const name of views) $(`#social-${name}`).hidden = name !== view;
    if (view !== "visit") {
      $("#social-title").textContent = view === "name" ? "给角色取名" : "好友";
      $("#social-description").textContent = player ? `我的角色 · ${player.name}` : "";
    }
  }

  function setPlayer(knownPlayer) {
    player = knownPlayer;
    onlineHarvest = player ? async (index, plant) => {
      await syncFarm();
      const result = await request("harvest", { method: "POST", body: { index, cropId: plant.id } });
      syncVisitEvents(result.farmEvents);
      return result.harvested;
    } : null;
    for (const nameplate of document.querySelectorAll(".player-name")) {
      nameplate.textContent = player?.name ?? "";
      nameplate.hidden = !player;
    }
    $("#open-social").setAttribute("aria-label", player ? `好友，我的角色是${player.name}` : "好友");
    chat.refresh();
  }

  function task(action) {
    return async (event) => {
      event?.preventDefault();
      if (busy) return;
      busy = true;
      showNotice();
      try {
        await action(event);
      } catch (error) {
        showNotice(error instanceof TypeError ? "暂时连不上农场服务，请重试。" : error.message);
      } finally {
        busy = false;
      }
    };
  }

  function actionButton(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "transaction";
    button.textContent = label;
    button.addEventListener("click", task(action));
    return button;
  }

  function sendFriendAction(id, action, message) {
    return async () => {
      connections = await request("friends", { method: "POST", body: { id, action } });
      paintFriends();
      showNotice(message);
    };
  }

  function visit(entry) {
    return async () => {
      const visited = await request(`visit?id=${encodeURIComponent(entry.id)}`);
      display("visit");
      $("#social-title").textContent = `${visited.player.name}的农场`;
      drawVisit(visited.player, visited.farm);
      chat.enterVisit(visited.player.id);
      $("#leave-visit").focus();
    };
  }
  $("#gift-visit").addEventListener("click", async () => {
    const item = prompt("输入要赠送的物品 ID，例如 wheat、bread、milk：");
    if (!item) return;
    const result = await request("gift", { method: "POST", body: { item } });
    showNotice(result.message || "礼物已送出！");
  });

  function drawVisit(owner, state) {
    $("#social-description").textContent = `${state.level ?? 1} 级农场 · 第 ${state.day} 天 · 好友拜访`;
    const plots = $("#visit-plots");
    layoutPlots(plots, state.level ?? 1);
    plots.replaceChildren();
    state.land.forEach((plant, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "plot";
      placePlot(tile, index);
      drawPlot(tile, plant, index);
      tile.disabled = !isReady(plant);
      if (!tile.disabled) {
        tile.setAttribute("aria-label", `偷摘第 ${index + 1} 块田的${crops[plant.crop].name}`);
        tile.title = `偷摘${crops[plant.crop].name}`;
        const attempt = newGameId("visit");
        tile.addEventListener("click", task(() => stealCrop(owner, plant, index, attempt, tile)));
      }
      plots.append(tile);
    });
    const guardian = $("#visit-guardian");
    guardian.hidden = !state.pet;
    guardian.classList.remove("chasing");
    if (state.pet) guardian.innerHTML = art(state.pet.kind);
    $("#visit-pet").textContent = state.pet ? `${pets[state.pet.kind].name}正在守田。` : "这里还没有宠物守田。";
    $("#visit-animals").textContent = `牧场 · ${state.animals.cow} 头奶牛 · ${state.animals.hen} 只鸡`;
  }

  async function stealCrop(owner, plant, index, attempt, tile) {
    const result = await request("steal", {
      method: "POST", body: { id: owner.id, index, cropId: plant.id, attempt },
    });
    if (result.outcome === "caught") {
      const name = pets[result.pet].name;
      const guardian = $("#visit-guardian");
      const from = guardian.getBoundingClientRect();
      const to = tile.getBoundingClientRect();
      guardian.style.setProperty("--chase-x", `${to.left + (to.width - from.width) / 2 - from.left}px`);
      guardian.style.setProperty("--chase-y", `${to.top + (to.height - from.height) / 2 - from.top}px`);
      guardian.classList.add("chasing");
      showNotice(`被${name}发现了！`);
      await new Promise((resolve) => setTimeout(resolve, 420));
      if (socialDialog.open) socialDialog.close();
      if (sceneId !== "outdoor") showScene("outdoor");
      outdoorMap.focus();
      notify(`被${name}发现，已经回到自己的农场。`);
      return;
    }
    drawVisit(owner, result.farm);
    $("#leave-visit").focus();
    if (result.outcome === "stolen") {
      receiveVisitEvents([result.event]);
      showNotice(`摘到了 1 份${crops[result.event.crop].name}，已放入仓库。`);
    } else {
      showNotice("这份作物已经被摘走了，农场画面已更新。");
    }
  }

  function friendRow(entry) {
    const row = document.createElement("div");
    row.className = "social-player";
    const name = document.createElement("strong");
    name.textContent = entry.name;
    const controls = document.createElement("span");
    controls.className = "social-buttons";
    if (connections.friends.some(({ id }) => id === entry.id)) {
      controls.append(actionButton("私聊", () => openPrivateChat(entry)), actionButton("拜访", visit(entry)));
    } else if (connections.incoming.some(({ id }) => id === entry.id)) {
      controls.append(
        actionButton("接受", sendFriendAction(entry.id, "accept", `你和${entry.name}成为好友了。`)),
        actionButton("婉拒", sendFriendAction(entry.id, "decline", "已婉拒好友申请。")),
      );
    } else if (connections.outgoing.some(({ id }) => id === entry.id)) {
      const status = document.createElement("small");
      status.textContent = "等待接受";
      controls.append(status);
    } else {
      controls.append(actionButton("加好友", sendFriendAction(entry.id, "invite", `已向${entry.name}发送好友申请。`)));
    }
    row.append(name, controls);
    return row;
  }

  async function openPrivateChat(entry) {
    privateFriend = entry;
    $("#private-chat").hidden = false;
    $("#private-chat-title").textContent = `与${entry.name}私聊`;
    await loadPrivateChat();
    $("#private-chat-form input").focus();
  }

  async function loadPrivateChat() {
    if (!privateFriend) return;
    const result = await request(`private-chat?friend=${encodeURIComponent(privateFriend.id)}`);
    const log = $("#private-chat-log");
    log.replaceChildren();
    for (const message of result.messages) {
      const line = document.createElement("p");
      line.className = message.from === player.id ? "mine" : "theirs";
      line.textContent = `${message.sender.name}：${message.text}`;
      log.append(line);
    }
    await request("private-chat/read", { method: "POST", body: { friend: privateFriend.id } });
    log.scrollTop = log.scrollHeight;
  }

  $("#private-chat-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!privateFriend) return;
    const input = event.currentTarget.elements.text;
    const text = input.value.trim();
    if (!text) return;
    await request("private-chat", { method: "POST", body: { friend: privateFriend.id, text } });
    input.value = "";
    await loadPrivateChat();
    showNotice(`私聊已发送，${privateFriend.name}会收到新消息通知。`);
  });

  function fillList(target, entries, emptyMessage) {
    target.replaceChildren(...entries.map(friendRow));
    if (!entries.length && emptyMessage) {
      const note = document.createElement("p");
      note.textContent = emptyMessage;
      target.append(note);
    }
  }

  function paintFriends() {
    fillList($("#search-results"), searchResults || [], searchResults ? "没有找到这个名字的玩家。" : "");
    fillList($("#friend-requests"), [...connections.incoming, ...connections.outgoing], "暂无好友申请。");
    fillList($("#friend-list"), connections.friends, "搜索角色名，添加第一位好友。");
  }

  async function loadProfile() {
    const data = await request("me");
    setPlayer(data.player);
    if (player) connections = data;
    if (socialDialog.open && socialDialog.dataset.view !== "visit") {
      display(player ? "friends" : "name");
      if (player) paintFriends();
      else $("#profile-name").focus();
    }
    if (player) publishFarm();
    void deliverBirthday(data).catch(() => {});
    void checkPrivateNotices();
  }

  async function checkPrivateNotices() {
    if (!player) return;
    try {
      const result = await request("private-notices");
      if (result.count > lastPrivateNotice) showNotice(`${result.latest || "好友"}给你发来了私聊消息。`);
      lastPrivateNotice = result.count;
    } catch { /* reconnect on the next poll */ }
  }

  async function connect() {
    try {
      await loadProfile();
    } catch (error) {
      display("offline");
      $("#retry-social").hidden = offline;
      throw error;
    }
  }

  $("#open-social").addEventListener("click", () => {
    currentFarmer().cancel();
    socialDialog.showModal();
    if (offline) {
      const online = new URL($("#open-online").href);
      online.hash = new URLSearchParams({ farm: JSON.stringify(farm) }).toString();
      $("#open-online").href = online.href;
      display("offline");
    }
    else {
      display(player ? "friends" : "name");
      showNotice("正在连接农场服务…");
      void connect()
        .then(() => {
          showNotice(movedSave ? "原来的农场已带过来了。" : "");
          movedSave = false;
        })
        .catch(() => showNotice("暂时连不上农场服务，请重试。"));
    }
  });
  $("#retry-social").addEventListener("click", task(connect));
  socialDialog.addEventListener("close", chat.leaveVisit);
  $("#refresh-friends").addEventListener("click", task(loadProfile));
  $("#leave-visit").addEventListener("click", () => {
    display("friends");
    $("#player-query").focus();
  });
  $("#profile-form").addEventListener("submit", task(async () => {
    const name = $("#profile-name").value;
    const farmSnapshot = publicFarm();
    const result = await request("players", { method: "POST", body: { name, farm: farmSnapshot } });
    publishedSnapshot = JSON.stringify(farmSnapshot);
    setPlayer(result.player);
    await loadProfile();
    showNotice(`欢迎，${player.name}！现在可以搜索好友了。`);
  }));
  $("#player-search").addEventListener("submit", task(async () => {
    const query = $("#player-query").value.trim();
    if (!query) {
      showNotice("请输入要搜索的角色名。");
      return;
    }
    const result = await request(`players?q=${encodeURIComponent(query)}`);
    searchResults = result.players;
    connections = result;
    paintFriends();
  }));

  $("#export-farm").addEventListener("click", () => {
    const file = new Blob([JSON.stringify(farm, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "谷雨农场存档.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  function importFarm(text) {
    let imported;
    try {
      imported = text.length < 100_000 ? restoreFarm(JSON.parse(text)) : null;
    } catch {
      // Show the same message for an unreadable or invalid save.
    }
    if (!imported) throw new Error("无法读取这个农场存档。");
    preserveFarmChoices(imported, farm);
    preserveFarmChoices(imported, accountChoices);
    let hasSave = false;
    try { hasSave = Boolean(localStorage.getItem(storageKey)); } catch { /* The current farm is still in memory. */ }
    if (JSON.stringify(imported) === JSON.stringify(farm)) return true;
    if (hasSave && !window.confirm("导入会替换此浏览器里的现有农场。确认导入吗？")) return false;
    Object.assign(farm, imported);
    saveFarm();
    render();
    return true;
  }

  $("#import-farm").addEventListener("change", task(async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (file && importFarm(file.size < 100_000 ? await file.text() : "")) {
      showNotice("农场存档已导入。取好名字后就能和好友分享农场了。");
    }
  }));

  if (offline) {
    void checkBirthday();
  } else {
    const handoff = new URLSearchParams(location.hash.slice(1)).get("farm");
    if (handoff) {
      history.replaceState(null, "", location.pathname + location.search);
      try {
        movedSave = importFarm(handoff);
      } catch (error) {
        showNotice(error.message);
      }
    }
    if (movedSave) {
      if (farm.character) $("#open-social").click();
      else characterDialog.addEventListener("close", () => $("#open-social").click(), { once: true });
    } else void loadProfile().catch(() => {});
  }
  setInterval(checkBirthday, 60_000);
  setInterval(checkPrivateNotices, 5_000);
  document.addEventListener("visibilitychange", checkBirthday);
}
