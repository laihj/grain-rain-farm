import { createServer } from "node:http";
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import birthday from "./birthday.js";
import farmRules from "./crops.js";

const root = fileURLToPath(new URL(".", import.meta.url));
const dataDirectory = resolve(process.env.FARM_DATA_DIR || resolve(root, ".farm-data"));
const databasePath = resolve(dataDirectory, "players.json");
const assets = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/game.js", ["game.js", "text/javascript; charset=utf-8"]],
  ["/farmer.js", ["farmer.js", "text/javascript; charset=utf-8"]],
  ["/birthday.js", ["birthday.js", "text/javascript; charset=utf-8"]],
  ["/crops.js", ["crops.js", "text/javascript; charset=utf-8"]],
  ["/social.js", ["social.js", "text/javascript; charset=utf-8"]],
  ["/chat.js", ["chat.js", "text/javascript; charset=utf-8"]],
  ["/assets/farm.webp", ["assets/farm.webp", "image/webp"]],
]);

const sessionCookie = "grain_rain_player";
const cropDays = new Map(Object.entries(farmRules.crops).map(([id, crop]) => [id, crop.days]));
const pets = new Set(["fairy", "dino", "dog", "cat", "rabbit", "squirrel", "snake", "fox", "leopard"]);
const characters = new Set(["girl", "boy"]);
const gameId = (id) => typeof id === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(id);
const chatEpoch = randomUUID();
const roomMessages = new Map();
const chatLifetime = 20_000;
let chatSequence = 0;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function loadDatabase() {
  try {
    return JSON.parse(readFileSync(databasePath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return { players: [], friendships: [], privateMessages: [] };
  }
}

let database = loadDatabase();

function changeDatabase(change) {
  const next = structuredClone(database);
  const result = change(next);
  mkdirSync(dataDirectory, { recursive: true, mode: 0o700 });
  writeFileSync(`${databasePath}.tmp`, JSON.stringify(next), { mode: 0o600 });
  renameSync(`${databasePath}.tmp`, databasePath);
  database = next;
  return result;
}

function fingerprint(secret) {
  return createHash("sha256").update(secret).digest("hex");
}

function currentPlayer(request) {
  const cookie = request.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${sessionCookie}=([\u0061-f0-9]{64})(?:;|$)`));
  return cookie ? database.players.find((player) => player.session === fingerprint(cookie[1])) : undefined;
}

function playerName(value) {
  return typeof value === "string" ? value.normalize("NFKC").trim().replace(/\s+/gu, " ") : "";
}

function publicPlayer(player) {
  return { id: player.id, name: player.name };
}

function privateChoices(player) {
  return { character: player.character ?? null, pet: player.farm.pet ?? null };
}

function birthdayYears(player) {
  const joined = player.joined ?? birthday.anniversary(birthday.firstYear);
  return birthday.giftYears(joined, player.birthdayDelivered ?? []);
}

function connections(id) {
  const groups = { friends: [], incoming: [], outgoing: [] };
  for (const edge of database.friendships) {
    if (edge.from !== id && edge.to !== id) continue;
    const other = database.players.find((player) => player.id === (edge.from === id ? edge.to : edge.from));
    const group = edge.accepted ? "friends" : edge.to === id ? "incoming" : "outgoing";
    groups[group].push(publicPlayer(other));
  }
  return groups;
}

function snapshot(value) {
  const integer = (number, max) => Number.isInteger(number) && number >= 0 && number <= max;
  const level = integer(value?.level, farmRules.maxLevel) && value.level ? value.level : 1;
  const plots = farmRules.plotCount(level);
  if (!value || !integer(value.day, 1_000_000) || !value.day || !Array.isArray(value.land) ||
      value.land.length < farmRules.plotCount(1) || value.land.length > plots) {
    throw new RequestError(400, "农场数据无效。");
  }
  return {
    day: value.day,
    level,
    land: Array.from({ length: plots }, (_, index) => {
      const plant = value.land[index] ?? null;
      if (plant === null) return null;
      if (!plant || !cropDays.has(plant.crop) || !integer(plant.age, cropDays.get(plant.crop)) || typeof plant.watered !== "boolean") {
        throw new RequestError(400, "田块数据无效。");
      }
      return {
        id: gameId(plant.id) ? plant.id : `legacy-${index}-${plant.crop}`,
        crop: plant.crop, age: plant.age, watered: plant.watered, fertilized: Boolean(plant.fertilized),
      };
    }),
    animals: {
      cow: integer(value.animals?.cow, 4) ? value.animals.cow : 0,
      hen: integer(value.animals?.hen, 6) ? value.animals.hen : 0,
    },
    pet: pets.has(value.pet?.kind)
      ? { kind: value.pet.kind, bond: integer(value.pet.bond, 5) ? value.pet.bond : 0 }
      : null,
  };
}

function visibleFarm(player) {
  return snapshot(player.farm);
}

function removeCrop(player, index, cropId, kind) {
  (player.removedCrops ??= []).push({ id: cropId, kind });
  player.farm.land[index] = null;
}

function checkTile(index, cropId) {
  if (!Number.isInteger(index) || index < 0 || index >= farmRules.plotCount(farmRules.maxLevel) || !gameId(cropId)) {
    throw new RequestError(400, "找不到这块田。");
  }
}

function checkFriend(player, id) {
  const friend = connections(player.id).friends.find((entry) => entry.id === id);
  if (!friend) throw new RequestError(403, "成为好友后才能拜访农场。");
  return friend;
}

function checkChatRoom(player, room) {
  if (room !== player.id) checkFriend(player, room);
}

function privateThread(a, b) { return [a, b].sort().join(":"); }

function messagesFor(room) {
  const cutoff = Date.now() - chatLifetime;
  for (const [id, list] of roomMessages) {
    if (list.at(-1).sentAt < cutoff) roomMessages.delete(id);
  }
  return (roomMessages.get(room) ?? []).filter((message) => message.sentAt >= cutoff);
}

async function readBody(request) {
  if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
    throw new RequestError(415, "请求格式无效。");
  }
  const origin = request.headers.origin;
  if (origin) {
    let allowed = false;
    try {
      const url = new URL(origin);
      allowed = ["http:", "https:"].includes(url.protocol) && url.host === request.headers.host;
    } catch {
      // An opaque origin cannot submit game changes.
    }
    if (!allowed) throw new RequestError(403, "请求来源无效。");
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 16_384) throw new RequestError(413, "请求内容太大。");
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new RequestError(400, "无法读取请求内容。");
  }
}

function reply(response, status, value, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  response.end(JSON.stringify(value));
}

async function api(request, response, url) {
  const route = `${request.method} ${url.pathname}`;
  const player = currentPlayer(request);

  if (route === "GET /api/me") {
    return reply(response, 200, player
      ? { player: publicPlayer(player), ...connections(player.id), birthdayYears: birthdayYears(player),
        farmEvents: player.farmEvents ?? [], choices: privateChoices(player) }
      : { player: null });
  }

  if (route === "POST /api/players") {
    const body = await readBody(request);
    if (player) throw new RequestError(409, "这个浏览器已经绑定了一个角色。");
    const name = playerName(body.name);
    if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N}_ -]{1,15}$/u.test(name)) {
      throw new RequestError(400, "角色名需要 2–16 个字符，可用文字、数字、空格、下划线和连字符。");
    }
    const key = name.toLowerCase();
    const farm = snapshot(body.farm);
    const secret = randomBytes(32).toString("hex");
    const created = changeDatabase((next) => {
      if (next.players.some((candidate) => candidate.key === key)) {
        throw new RequestError(409, "这个名字已经有人用了，换一个试试。");
      }
      const registered = {
        id: randomUUID(), name, key, session: fingerprint(secret), farm,
        character: characters.has(body.farm.character) ? body.farm.character : null,
        joined: birthday.dateKey(), birthdayDelivered: [],
      };
      next.players.push(registered);
      return publicPlayer(registered);
    });
    const secure = process.env.FARM_SECURE_COOKIE === "1" ? "; Secure" : "";
    return reply(response, 201, { player: created }, {
      "Set-Cookie": `${sessionCookie}=${secret}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`,
    });
  }

  if (!player) throw new RequestError(401, "请先给角色取名。");

  if (route === "GET /api/chat") {
    const room = url.searchParams.get("room");
    checkChatRoom(player, room);
    const [epoch, sequence] = (url.searchParams.get("after") ?? "").split(":");
    const after = epoch === chatEpoch ? Number(sequence) : 0;
    const messages = messagesFor(room).filter(({ id }) => id > after);
    return reply(response, 200, { messages, cursor: `${chatEpoch}:${chatSequence}` });
  }

  if (route === "POST /api/chat") {
    const { room, text, position } = await readBody(request);
    checkChatRoom(player, room);
    const messageText = typeof text === "string" ? text.trim() : "";
    if (!messageText || messageText.length > 140) throw new RequestError(400, "聊天内容请填写 1–140 个字符。");
    const coordinate = (value, fallback) => Number.isFinite(value) ? Math.max(.04, Math.min(.96, value)) : fallback;
    const message = {
      id: ++chatSequence, sender: publicPlayer(player), text: messageText,
      character: player.character,
      x: coordinate(position?.x, .24), y: coordinate(position?.y, .38),
      sentAt: Date.now(),
    };
    const messages = messagesFor(room);
    messages.push(message);
    roomMessages.set(room, messages.slice(-40));
    return reply(response, 201, { message });
  }

  if (route === "GET /api/private-chat") {
    const friendId = url.searchParams.get("friend");
    checkFriend(player, friendId);
    const thread = privateThread(player.id, friendId);
    const messages = (database.privateMessages ?? []).filter((message) => message.thread === thread).slice(-100);
    return reply(response, 200, { messages, unread: messages.filter((message) => message.to === player.id && !message.read).length });
  }

  if (route === "GET /api/private-notices") {
    const messages = (database.privateMessages ?? []).filter((message) => message.to === player.id && !message.read);
    return reply(response, 200, { count: messages.length, latest: messages.at(-1)?.sender?.name ?? "" });
  }

  if (route === "POST /api/private-chat") {
    const { friend, text } = await readBody(request);
    checkFriend(player, friend);
    const messageText = typeof text === "string" ? text.trim() : "";
    if (!messageText || messageText.length > 140) throw new RequestError(400, "私聊内容请填写 1–140 个字符。");
    const message = { id: randomUUID(), thread: privateThread(player.id, friend), from: player.id, to: friend,
      sender: publicPlayer(player), text: messageText, sentAt: Date.now(), read: false };
    changeDatabase((next) => { next.privateMessages ??= []; next.privateMessages.push(message); next.privateMessages = next.privateMessages.slice(-2000); });
    return reply(response, 201, { message, notice: "好友收到了一条新的私聊消息。" });
  }

  if (route === "POST /api/private-chat/read") {
    const { friend } = await readBody(request);
    checkFriend(player, friend);
    const thread = privateThread(player.id, friend);
    changeDatabase((next) => { for (const message of next.privateMessages ?? []) if (message.thread === thread && message.to === player.id) message.read = true; });
    return reply(response, 200, { ok: true });
  }

  if (route === "POST /api/birthday") {
    const { years } = await readBody(request);
    if (!Array.isArray(years) || !years.every(Number.isInteger)) {
      throw new RequestError(400, "生日礼盒日期无效。");
    }
    const current = database.players.find(({ id }) => id === player.id);
    const due = birthdayYears(current);
    const delivered = [...new Set(years)].filter((year) => due.includes(year));
    if (delivered.length) {
      changeDatabase((next) => {
        const recipient = next.players.find(({ id }) => id === player.id);
        recipient.birthdayDelivered = [...(recipient.birthdayDelivered ?? []), ...delivered];
      });
    }
    return reply(response, 200, { ok: true });
  }

  if (route === "GET /api/players") {
    const query = playerName(url.searchParams.get("q")).toLowerCase();
    if (!query || query.length > 96) throw new RequestError(400, "请输入要搜索的角色名。");
    const players = database.players
      .filter((candidate) => candidate.id !== player.id && candidate.key.includes(query))
      .sort((a, b) => Number(b.key === query) - Number(a.key === query) || a.name.localeCompare(b.name, "zh"))
      .slice(0, 15)
      .map(publicPlayer);
    return reply(response, 200, { players, ...connections(player.id) });
  }

  if (route === "PUT /api/farm") {
    const body = await readBody(request);
    const farm = snapshot(body.farm);
    const result = changeDatabase((next) => {
      const owner = next.players.find(({ id }) => id === player.id);
      const removed = new Set(owner.removedCrops?.map(({ id }) => id));
      farm.land = farm.land.map((plant) => removed.has(plant?.id) ? null : plant);
      const chosenPet = owner.farm.pet;
      if (chosenPet && farm.pet?.kind !== chosenPet.kind) farm.pet = chosenPet;
      if (!owner.character && characters.has(body.farm.character)) owner.character = body.farm.character;
      owner.farm = farm;
      return { farmEvents: owner.farmEvents ?? [], choices: privateChoices(owner) };
    });
    return reply(response, 200, { ok: true, ...result });
  }

  if (route === "POST /api/harvest") {
    const { index, cropId } = await readBody(request);
    checkTile(index, cropId);
    const current = database.players.find(({ id }) => id === player.id);
    const prior = current.removedCrops?.find(({ id }) => id === cropId);
    if (prior) return reply(response, 200, { harvested: prior.kind === "harvested", farmEvents: current.farmEvents ?? [] });
    const plant = visibleFarm(current).land[index];
    if (plant?.id !== cropId || plant.age < cropDays.get(plant.crop)) {
      return reply(response, 200, { harvested: false, farmEvents: current.farmEvents ?? [] });
    }
    changeDatabase((next) => removeCrop(next.players.find(({ id }) => id === player.id), index, cropId, "harvested"));
    return reply(response, 200, { harvested: true, farmEvents: current.farmEvents ?? [] });
  }

  if (route === "POST /api/steal") {
    const { id, index, cropId, attempt } = await readBody(request);
    checkFriend(player, id);
    checkTile(index, cropId);
    if (!gameId(attempt)) throw new RequestError(400, "偷菜操作无效。");
    const current = database.players.find((entry) => entry.id === player.id);
    const owner = database.players.find((entry) => entry.id === id);
    const prior = current.stealAttempts?.find((item) => item.attempt === attempt);
    if (prior) {
      if (prior.id !== id || prior.cropId !== cropId) throw new RequestError(409, "请重新选择田块。");
      return reply(response, 200, { ...prior.result, farm: visibleFarm(owner) });
    }
    const farm = visibleFarm(owner);
    const plant = farm.land[index];
    if (plant?.id !== cropId || plant.age < cropDays.get(plant.crop)) {
      return reply(response, 200, { outcome: "gone", farm });
    }

    const result = changeDatabase((next) => {
      const visitor = next.players.find((entry) => entry.id === player.id);
      const host = next.players.find((entry) => entry.id === id);
      let outcome;
      const guardBonus = { fairy: 32, dino: 28, fox: 24, dog: 20, snake: 16, leopard: 12, cat: 8, rabbit: 4, squirrel: 0 };
      const chance = farm.pet ? 40 + (guardBonus[farm.pet.kind] ?? 0) + farm.pet.bond * 6 : 0;
      if (chance && randomInt(100) < chance) {
        outcome = { outcome: "caught", pet: farm.pet.kind };
      } else {
        const event = { id: randomUUID(), type: "gain", crop: plant.crop, cropId, index };
        (visitor.farmEvents ??= []).push(event);
        (host.farmEvents ??= []).push({ ...event, type: "loss" });
        removeCrop(host, index, cropId, "stolen");
        outcome = { outcome: "stolen", event };
      }
      (visitor.stealAttempts ??= []).push({ attempt, id, cropId, result: outcome });
      return { ...outcome, farm: visibleFarm(host) };
    });
    return reply(response, 200, result);
  }

  if (route === "POST /api/friends") {
    const { id, action } = await readBody(request);
    if (id === player.id || !database.players.some((other) => other.id === id)) {
      throw new RequestError(404, "找不到这位玩家。");
    }
    changeDatabase((next) => {
      const index = next.friendships.findIndex(({ from, to }) =>
        (from === player.id && to === id) || (from === id && to === player.id));
      const existing = next.friendships[index];
      if (action === "invite" && !existing) {
        next.friendships.push({ from: player.id, to: id, accepted: false });
      } else if ((action === "accept" || action === "decline") && existing?.from === id && !existing.accepted) {
        if (action === "accept") existing.accepted = true;
        else next.friendships.splice(index, 1);
      } else {
        throw new RequestError(409, "申请状态已变化，请刷新好友列表。");
      }
    });
    return reply(response, 200, connections(player.id));
  }

  if (route === "GET /api/visit") {
    const id = url.searchParams.get("id");
    const friend = checkFriend(player, id);
    return reply(response, 200, { player: friend, farm: visibleFarm(database.players.find((entry) => entry.id === id)) });
  }
  if (route === "POST /api/gift") {
    const body = await readJson(request);
    const sender = playerFor(request);
    const visitor = next.players.find((entry) => entry.id === sender.id);
    const target = next.players.find((entry) => entry.id === request.headers.get("x-visit-id"));
    if (!target) return json({ message: "请先进入好友农场。" }, 400);
    const item = String(body.item || "");
    if (!visitor?.farm?.produce?.[item] || visitor.farm.produce[item] < 1) return json({ message: "仓库里没有这件礼物。" }, 400);
    visitor.farm.produce[item]--; target.farm.produce[item] = (target.farm.produce[item] || 0) + 1;
    return json({ message: "礼物已送出！" });
  }

  throw new RequestError(404, "找不到这个接口。");
}

const server = createServer(async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  try {
    const url = new URL(request.url, "http://farm.local");
    if (url.pathname.startsWith("/api/")) {
      await api(request, response, url);
      return;
    }
    const file = assets.get(url.pathname);
    if (!file || !["GET", "HEAD"].includes(request.method)) {
      throw new RequestError(404, "找不到这个页面。");
    }
    const [path, mime] = file;
    const buffer = readFileSync(resolve(root, path));
    response.writeHead(200, { "Content-Type": mime, "Cache-Control": "no-cache" });
    response.end(request.method === "HEAD" ? undefined : buffer);
  } catch (error) {
    if (!(error instanceof RequestError)) console.error(error);
    if (!response.headersSent) {
      reply(response, error.status || 500, { error: error.status ? error.message : "农场服务暂时不可用，请稍后再试。" });
    } else response.end();
  }
});

const host = process.env.FARM_HOST || "0.0.0.0";
const port = Number(process.env.PORT || process.env.FARM_PORT || 4782);
server.listen(port, host, () => console.log(`谷雨农场运行在 http://${server.address().address}:${server.address().port}`));
