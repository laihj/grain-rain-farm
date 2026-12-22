"use strict";

const { crops, upgrades, fields, plotCount, maxLevel } = farmRules;
const fish = {
  crucian: { name: "鲫鱼", price: 12, color: "#8caca1", highlight: "#d7e4c7" },
  perch: { name: "河鲈", price: 21, color: "#789754", highlight: "#c6cd79" },
  carp: { name: "金鲤", price: 34, color: "#da9753", highlight: "#ffe3a0" },
  mermaid: { name: "美人鱼", price: 180, color: "#d87fc1", highlight: "#f6c7e9" },
};
const animalGoods = {
  milk: { name: "牛奶", price: 24 },
  egg: { name: "鸡蛋", price: 10 },
  wool: { name: "羊毛", price: 28 },
};
const ores = {
  copper: { name: "铜矿", price: 14 },
  silver: { name: "银矿", price: 32 },
  gold: { name: "金矿", price: 64 },
};
const pickaxeTiers = [
  { gold: 14, silver: 30 },
  { gold: 25, silver: 33, materials: { copper: 4, silver: 1 } },
  { gold: 40, silver: 32, materials: { copper: 5, silver: 3, gold: 1 } },
];
const animals = {
  cow: { name: "奶牛", unit: "头", cost: 110, product: "milk", capacity: 4, level: 1 },
  hen: { name: "鸡", unit: "只", cost: 45, product: "egg", capacity: 6, level: 2 },
  sheep: { name: "羊", unit: "只", cost: 75, product: "wool", capacity: 4, level: 3 },
  pig: { name: "猪", unit: "头", cost: 95, product: "coin", capacity: 4, level: 4 },
};
const pets = {
  fairy: { name: "小精灵", detail: "最机灵，最容易发现偷菜的好友。", guard: 5 },
  dino: { name: "小恐龙", detail: "愿意陪你玩，也会守着田地。", guard: 4 },
  dog: { name: "小狗", detail: "喜欢蹦跳，也会守着田地。", guard: 3 },
  cat: { name: "小猫", detail: "安静敏锐，会帮你守田。", guard: 2 },
  rabbit: { name: "小兔子", detail: "跑得很快，也会提醒你。", guard: 1 },
  squirrel: { name: "小松鼠", detail: "会在森林里帮你寻找物品。", guard: 0 },
  snake: { name: "小蛇", detail: "喜欢在雪地里晒太阳。", guard: 1 },
  fox: { name: "小狐狸", detail: "机敏聪明，会巡逻农场。", guard: 2 },
  leopard: { name: "豹子", detail: "强壮敏捷，守护能力很强。", guard: 3 },
};
const sellableItems = { ...crops, ...fish, ...animalGoods, ...ores };
const seasons = ["春", "夏", "秋", "冬"];
const weatherInfo = {
  sun: { name: "晴天", hint: "晴天要自己给作物浇水。" },
  rain: { name: "雨天", hint: "下雨了！今天种下的作物也会自动浇水。" },
  snow: { name: "下雪", hint: "池塘结冰，暂停钓鱼。作物仍需要浇水。" },
};
const recipes = {
  bread: { name: "乡村面包", ingredients: { wheat: 2 }, energy: 6, level: 1 },
  stew: { name: "胡萝卜炖菜", ingredients: { carrot: 2, wheat: 1 }, energy: 10, level: 2 },
  pancake: { name: "金黄蛋饼", ingredients: { wheat: 1, egg: 1 }, energy: 9, level: 3 },
  shake: { name: "草莓牛奶", ingredients: { berry: 2, milk: 1 }, energy: 12, level: 4 },
};
const tools = [
  { id: "care", name: "照料", art: "glove", hint: "点击田块，自动播种、浇水或收获。" },
  { id: "plant", name: "播种", art: "seed", hint: "在种子袋选一种作物，再点击空田播种。" },
  { id: "water", name: "浇水", art: "water", hint: "给作物浇水，休息后它们会生长一天。" },
  { id: "fertilize", name: "施肥", art: "seed", hint: "给作物施肥，成熟时间缩短 1 天（每株只能施一次）。" },
  { id: "harvest", name: "收获", art: "basket", hint: "点击闪着金光的成熟作物，将它们收入仓库。" },
];

const characterColors = {
  girl: { h: "#cf548f", H: "#ff9fcb", t: "#b0477a", c: "#9a67ba", C: "#c69adb", p: "#8755a8", r: "#b183ce", k: "#654b75", l: "#e6a984" },
  boy: { h: "#356aca", H: "#78b5f1", c: "#e9ad38", C: "#ffe28a", p: "#3768a3", l: "#4a7eb6" },
};
const standingPixels = [
  "................",
  "......oooo......",
  ".....oHHhho.....",
  "....oHHhhhho....",
  "....ohhHhhho....",
  "....ohhsssho....",
  "....otssessdo...",
  "....otsssddo....",
  "....ttocccoo....",
  ".....oCCccso....",
  ".....occccso....",
  "....koppopok....",
  "....krrprrpk....",
  "......l..l......",
  ".....bb..bb.....",
  "................",
];
const bentPixels = [
  "................",
  "................",
  "........oooo....",
  ".......oHHhho...",
  "......oHHhhhho..",
  "......ohhHhhho..",
  "......otssshho..",
  "......otsessdo..",
  ".....occoodoo...",
  "....oCCccso.....",
  "....occpposoo...",
  "...koppopokso...",
  "...krrprrpk.....",
  ".....l..l.......",
  "....bb..bb......",
  "................",
];
const characterPoses = {
  idle: { pixels: standingPixels },
  bend: { pixels: bentPixels },
  hold: { pixels: standingPixels, arm: [
    ["o", [11, 9, 4, 3]], ["c", [11, 9, 2, 2]], ["s", [13, 10, 2, 1]],
  ] },
  lift: { pixels: standingPixels, arm: [
    ["o", [12, 6, 3, 5]], ["o", [14, 4, 2, 4]], ["c", [12, 8, 2, 2]], ["s", [13, 6, 2, 2]], ["s", [14, 5, 1, 1]],
  ] },
};

const pixelArt = {
  forge: [
    ["#4a4138", [[3, 2, 10, 2], [3, 4, 3, 7], [10, 4, 3, 7], [5, 8, 6, 3], [2, 11, 12, 3], [1, 14, 14, 1]]],
    ["#9a8d72", [[4, 2, 8, 1], [4, 4, 1, 6], [11, 4, 1, 5], [3, 12, 10, 1]]],
    ["#b46c43", [[7, 4, 2, 4], [6, 7, 4, 2], [6, 10, 4, 1]]],
    ["#f4c46a", [[7, 9, 2, 1], [11, 6, 1, 1]]],
  ],
  chest: [
    ["#4e3027", [[4, 3, 8, 2], [2, 5, 12, 3], [1, 7, 14, 8]]],
    ["#b57546", [[4, 4, 8, 2], [3, 6, 10, 2], [2, 9, 12, 5]]],
    ["#d69b60", [[5, 4, 6, 1], [3, 6, 10, 1], [3, 10, 10, 1]]],
    ["#875337", [[2, 8, 12, 1], [4, 9, 1, 5], [11, 9, 1, 5]]],
    ["#f0c575", [[7, 7, 2, 4], [6, 8, 4, 2]]],
    ["#624630", [[8, 9, 1, 1]]],
  ],
  rock: [
    ["#443d38", [[5, 2, 6, 2], [3, 4, 10, 4], [2, 8, 12, 5], [4, 13, 9, 2]]],
    ["#786f65", [[5, 4, 5, 2], [4, 6, 7, 2], [4, 8, 8, 4], [6, 12, 5, 1]]],
    ["#9c8c77", [[5, 5, 3, 2], [5, 7, 4, 1], [4, 8, 2, 2]]],
    ["#c0aa7b", [[8, 8, 2, 1], [10, 10, 1, 2], [6, 11, 2, 1]]],
  ],
  pickaxe: [
    ["#704b35", [[10, 3, 2, 3], [8, 5, 3, 2], [6, 7, 3, 2], [4, 9, 3, 2], [2, 11, 3, 3]]],
    ["#d4a169", [[8, 6, 2, 1], [6, 8, 2, 1], [4, 10, 2, 1], [3, 12, 1, 1]]],
    ["#546263", [[6, 2, 6, 2], [10, 4, 3, 2], [12, 5, 2, 4]]],
    ["#b4c3bf", [[6, 2, 4, 1], [10, 3, 2, 1], [12, 5, 1, 2]]],
  ],
  corn: [
    ["#5b602d", [[6, 1, 5, 3], [5, 4, 7, 8], [4, 8, 8, 6], [7, 14, 3, 1]]],
    ["#e6b34c", [[7, 2, 3, 2], [6, 4, 5, 7], [7, 11, 3, 1]]],
    ["#ffe088", [[7, 4, 1, 6], [9, 3, 1, 3], [9, 7, 1, 3]]],
    ["#79974a", [[5, 8, 2, 4], [7, 12, 3, 2], [10, 8, 1, 4]]],
  ],
  tomato: [
    ["#844437", [[5, 4, 6, 2], [3, 6, 10, 2], [2, 8, 12, 4], [4, 12, 8, 2]]],
    ["#da7457", [[5, 6, 6, 1], [4, 7, 8, 2], [3, 9, 10, 2], [5, 11, 7, 2]]],
    ["#f6a879", [[5, 7, 2, 2], [4, 9, 2, 1]]],
    ["#48643a", [[7, 2, 2, 4], [4, 4, 8, 2], [6, 6, 4, 1]]],
    ["#7e9e57", [[7, 3, 1, 2], [5, 4, 2, 1], [9, 4, 2, 1]]],
  ],
  pumpkin: [
    ["#925738", [[5, 4, 6, 2], [3, 6, 10, 2], [1, 8, 14, 5], [3, 13, 10, 1], [5, 14, 6, 1]]],
    ["#ef9a50", [[5, 6, 6, 2], [3, 8, 10, 4], [5, 12, 6, 2]]],
    ["#ffc36f", [[6, 7, 4, 6], [4, 8, 1, 3], [11, 8, 1, 3]]],
    ["#ce793f", [[5, 9, 1, 2], [10, 9, 1, 2]]],
    ["#637342", [[8, 2, 2, 3], [7, 4, 4, 2]]],
  ],
  kennel: [
    ["#6a4936", [[7, 2, 3, 2], [5, 4, 7, 2], [3, 6, 11, 2], [2, 8, 13, 2], [3, 10, 11, 5]]],
    ["#c17a54", [[7, 3, 3, 1], [5, 5, 7, 1], [3, 7, 11, 1], [2, 9, 13, 1]]],
    ["#d5ad71", [[4, 10, 9, 4]]],
    ["#694734", [[7, 11, 4, 4], [8, 10, 2, 1]]],
  ],
  dino: [
    ["#3a5835", [[9, 2, 5, 6], [7, 5, 8, 5], [5, 8, 7, 5], [2, 9, 5, 3], [5, 12, 3, 3], [9, 12, 3, 3]]],
    ["#83ad51", [[10, 3, 3, 4], [8, 6, 6, 3], [6, 9, 5, 3], [3, 10, 4, 1], [6, 13, 1, 1], [10, 13, 1, 1]]],
    ["#abd16b", [[10, 3, 2, 1], [7, 9, 1, 2], [10, 8, 2, 3]]],
    ["#eddd9c", [[10, 10, 1, 2], [12, 7, 2, 1]]],
    ["#3a5835", [[12, 4, 1, 1], [13, 6, 1, 1]]],
  ],
  dog: [
    ["#604732", [[8, 3, 6, 6], [7, 5, 8, 5], [4, 8, 8, 5], [2, 7, 3, 4], [5, 12, 3, 3], [10, 12, 3, 3]]],
    ["#d39b5f", [[9, 4, 4, 3], [8, 7, 5, 2], [5, 9, 6, 3], [3, 8, 1, 2]]],
    ["#f4d6a8", [[11, 7, 3, 2], [9, 9, 2, 3], [6, 13, 1, 1], [11, 13, 1, 1]]],
    ["#905b44", [[8, 4, 2, 3], [7, 5, 2, 3]]],
    ["#604732", [[12, 5, 1, 1], [14, 7, 1, 1]]],
    ["#bc6657", [[9, 9, 3, 1]]],
  ],
  sprout: [
    ["#36462d", [[7, 6, 3, 7], [3, 4, 4, 4], [9, 2, 5, 5], [3, 12, 11, 3]]],
    ["#6a9245", [[4, 4, 3, 3], [9, 3, 4, 3], [8, 7, 1, 6]]],
    ["#a3bf65", [[10, 3, 3, 1], [4, 4, 2, 1]]],
    ["#a36c42", [[4, 12, 9, 2]]],
  ],
  friends: [
    ["#4c6140", [[3, 2, 5, 5], [8, 4, 5, 5], [2, 8, 7, 5], [8, 9, 7, 5]]],
    ["#9ca974", [[4, 3, 3, 3], [9, 5, 3, 3], [3, 9, 5, 3], [9, 10, 5, 3]]],
    ["#d6dcb1", [[4, 3, 2, 1], [9, 5, 2, 1]]],
  ],
  coin: [
    ["#9e652f", [[5, 2, 7, 13], [3, 4, 11, 9], [2, 6, 13, 5]]],
    ["#f7c757", [[5, 3, 6, 10], [4, 5, 8, 6]]],
    ["#fff0a2", [[6, 4, 4, 1], [5, 5, 1, 5]]],
    ["#c48435", [[8, 6, 2, 5], [7, 7, 1, 1]]],
  ],
  gift: [
    ["#744735", [[2, 5, 12, 9], [1, 5, 14, 3], [4, 2, 3, 3], [9, 2, 3, 3]]],
    ["#d47d58", [[2, 6, 12, 1], [3, 8, 10, 5]]],
    ["#f3cf76", [[7, 4, 2, 9], [5, 3, 2, 1], [9, 3, 2, 1]]],
    ["#ef9e71", [[3, 8, 3, 1], [10, 8, 3, 1]]],
  ],
  door: [
    ["#60432e", [[3, 1, 10, 14], [2, 13, 12, 2]]],
    ["#a67146", [[4, 2, 8, 11]]],
    ["#c88e58", [[5, 3, 2, 9], [9, 3, 2, 9]]],
    ["#f1c572", [[9, 8, 2, 2]]],
  ],
  bolt: [
    ["#90622e", [[7, 1, 6, 2], [6, 3, 6, 3], [4, 6, 10, 3], [7, 9, 6, 2], [6, 11, 5, 2], [6, 13, 2, 2]]],
    ["#f4c053", [[8, 2, 3, 3], [7, 5, 3, 2], [5, 7, 7, 1], [8, 8, 3, 2], [7, 10, 2, 2]]],
  ],
  sun: [
    ["#bc7b36", [[7, 0, 2, 3], [7, 13, 2, 3], [0, 7, 3, 2], [13, 7, 3, 2], [2, 2, 2, 2], [12, 2, 2, 2], [2, 12, 2, 2], [12, 12, 2, 2]]],
    ["#d39643", [[5, 4, 6, 8], [4, 5, 8, 6]]],
    ["#f6c963", [[6, 5, 4, 6], [5, 6, 6, 4]]],
    ["#ffe099", [[6, 6, 3, 2]]],
  ],
  rain: [
    ["#536c78", [[5, 2, 6, 2], [3, 4, 10, 2], [2, 6, 12, 4]]],
    ["#c3d1ce", [[6, 3, 4, 2], [4, 5, 8, 2], [3, 7, 10, 2]]],
    ["#629aac", [[4, 11, 1, 3], [8, 10, 1, 3], [11, 12, 1, 3]]],
  ],
  snow: [
    ["#76a6b4", [[7, 1, 2, 14], [1, 7, 14, 2], [3, 3, 2, 2], [11, 3, 2, 2], [3, 11, 2, 2], [11, 11, 2, 2]]],
    ["#f2f9ea", [[7, 4, 2, 8], [4, 7, 8, 2], [5, 5, 1, 1], [10, 5, 1, 1], [5, 10, 1, 1], [10, 10, 1, 1]]],
  ],
  moon: [
    ["#f7d98a", [[6, 2, 4, 2], [4, 4, 4, 2], [3, 6, 5, 5], [4, 11, 9, 2], [6, 13, 5, 1], [8, 10, 6, 1]]],
    ["#fff7cf", [[11, 3, 1, 5], [9, 5, 5, 1]]],
  ],
  shop: [
    ["#795339", [[2, 3, 12, 5], [3, 8, 10, 6]]],
    ["#f2d59d", [[4, 8, 8, 5]]],
    ["#b76c4e", [[2, 4, 12, 3]]],
    ["#fcdfac", [[4, 4, 2, 3], [8, 4, 2, 3], [12, 4, 1, 3]]],
    ["#53603d", [[8, 9, 3, 4]]],
  ],
  crate: [
    ["#704a34", [[2, 4, 12, 10], [1, 4, 14, 3]]],
    ["#c48d53", [[2, 5, 12, 1], [3, 7, 10, 5]]],
    ["#9b623b", [[3, 9, 10, 1], [5, 7, 2, 5], [10, 7, 2, 5]]],
  ],
  seed: [
    ["#796045", [[5, 1, 6, 3], [6, 4, 4, 2], [4, 6, 8, 2], [3, 8, 10, 6], [4, 14, 8, 1]]],
    ["#cba86d", [[6, 2, 4, 2], [5, 6, 6, 2], [4, 8, 8, 5]]],
    ["#ead3a1", [[5, 8, 6, 4]]],
    ["#537649", [[7, 9, 3, 2], [6, 10, 2, 2]]],
  ],
  journal: [
    ["#745138", [[3, 2, 9, 12], [12, 3, 2, 11]]],
    ["#b56f48", [[3, 3, 9, 10]]],
    ["#f2d7a4", [[5, 4, 6, 8], [4, 13, 9, 1]]],
    ["#9b7146", [[6, 6, 4, 1], [6, 8, 3, 1]]],
  ],
  glove: [
    ["#724d37", [[4, 2, 9, 9], [3, 7, 11, 5], [5, 12, 7, 3]]],
    ["#e3c08a", [[5, 3, 2, 7], [8, 3, 1, 7], [10, 4, 2, 7], [4, 8, 9, 3], [6, 11, 5, 2]]],
    ["#7c914c", [[6, 13, 5, 1]]],
  ],
  water: [
    ["#3e5956", [[5, 5, 8, 8], [12, 6, 3, 5], [2, 6, 3, 3], [3, 8, 3, 3], [1, 5, 2, 2]]],
    ["#77a4a0", [[6, 6, 6, 6], [2, 6, 2, 1], [3, 7, 2, 2], [13, 7, 1, 3]]],
    ["#b5ceae", [[6, 6, 5, 1], [6, 7, 1, 3]]],
  ],
  basket: [
    ["#765133", [[5, 2, 6, 2], [4, 3, 2, 5], [10, 3, 2, 5], [1, 7, 14, 3], [3, 10, 10, 4], [4, 14, 8, 1]]],
    ["#cf9852", [[2, 8, 12, 1], [4, 10, 8, 3]]],
    ["#a66c39", [[5, 10, 1, 3], [8, 10, 1, 3], [11, 10, 1, 3]]],
  ],
  drop: [
    ["#2f6472", [[7, 1, 2, 3], [6, 4, 4, 2], [5, 6, 6, 2], [4, 8, 8, 5], [6, 13, 4, 2]]],
    ["#87ced4", [[7, 4, 2, 2], [6, 6, 4, 2], [5, 8, 6, 4], [6, 12, 4, 1]]],
    ["#e5f3c9", [[6, 8, 1, 3]]],
  ],
  bobber: [
    ["#ead9aa", [[7, 1, 1, 5]]],
    ["#663d37", [[5, 5, 6, 1], [4, 6, 8, 5], [5, 11, 6, 1]]],
    ["#ef8270", [[5, 6, 6, 3]]],
    ["#fff2d1", [[5, 9, 6, 2]]],
    ["#81c7b4", [[1, 12, 3, 1], [12, 12, 3, 1], [5, 14, 6, 1]]],
  ],
  cow: [
    ["#51443a", [[3, 5, 10, 7], [1, 6, 3, 3], [10, 3, 5, 8], [4, 11, 2, 3], [10, 11, 2, 3]]],
    ["#ffefd1", [[4, 6, 8, 5], [10, 4, 4, 5], [12, 3, 2, 1], [9, 4, 1, 2]]],
    ["#866e57", [[4, 6, 3, 2], [6, 7, 2, 3], [8, 9, 3, 2], [11, 5, 1, 1], [14, 4, 1, 2]]],
    ["#de9d82", [[11, 8, 4, 2], [7, 11, 3, 1]]],
    ["#473b32", [[12, 6, 1, 1]]],
  ],
  hen: [
    ["#79573a", [[3, 7, 9, 5], [5, 12, 5, 1], [8, 4, 5, 5], [1, 6, 4, 4]]],
    ["#fff1d2", [[3, 8, 8, 3], [6, 11, 4, 1], [9, 5, 3, 4], [2, 7, 3, 2]]],
    ["#dec29b", [[4, 9, 4, 2]]],
    ["#bc5846", [[9, 2, 2, 3], [11, 3, 1, 2]]],
    ["#e3a64e", [[12, 6, 3, 2], [6, 13, 1, 2], [9, 13, 1, 2]]],
    ["#584338", [[11, 6, 1, 1]]],
  ],
  milk: [
    ["#776f57", [[6, 2, 4, 4], [5, 5, 6, 3], [4, 7, 8, 7], [5, 14, 6, 1]]],
    ["#edeee0", [[6, 5, 4, 3], [5, 8, 6, 5]]],
    ["#8ba6a5", [[6, 2, 4, 2], [5, 9, 6, 2]]],
    ["#faf7df", [[6, 8, 1, 5]]],
  ],
  egg: [
    ["#9b744c", [[6, 2, 4, 2], [5, 4, 6, 2], [4, 6, 8, 2], [3, 8, 10, 5], [5, 13, 6, 2]]],
    ["#f6dba6", [[6, 3, 4, 3], [5, 6, 6, 2], [4, 8, 8, 4], [5, 12, 6, 2]]],
    ["#fff4d2", [[6, 5, 2, 2], [5, 7, 2, 3]]],
  ],
  pot: [
    ["#443e35", [[4, 6, 8, 7], [2, 6, 12, 3], [5, 13, 6, 1]]],
    ["#9ba28c", [[3, 7, 10, 1], [5, 9, 6, 4]]],
    ["#e9dbb2", [[5, 10, 2, 2], [6, 3, 1, 2], [9, 1, 1, 4]]],
  ],
  bread: [
    ["#834f30", [[5, 3, 6, 1], [3, 4, 10, 2], [2, 6, 12, 6], [3, 12, 10, 2]]],
    ["#d69a57", [[5, 4, 6, 1], [4, 5, 8, 2], [3, 7, 10, 4], [4, 11, 8, 2]]],
    ["#f4c47b", [[6, 5, 2, 2], [5, 7, 2, 2], [10, 6, 2, 2], [9, 8, 2, 2]]],
  ],
  stew: [
    ["#754a38", [[2, 6, 12, 5], [4, 11, 8, 2], [5, 13, 6, 1]]],
    ["#dca677", [[3, 7, 10, 2], [4, 9, 8, 2], [5, 11, 6, 2]]],
    ["#f2c16c", [[4, 6, 8, 2], [5, 5, 6, 1]]],
    ["#b67042", [[5, 6, 2, 1], [8, 7, 2, 1]]],
    ["#7e954c", [[7, 4, 3, 2], [10, 5, 2, 1]]],
  ],
  pancake: [
    ["#8c593c", [[4, 5, 8, 8], [2, 7, 12, 4], [5, 13, 6, 1]]],
    ["#e2ac54", [[4, 6, 8, 6], [3, 8, 10, 2]]],
    ["#f5cd82", [[5, 7, 6, 3], [6, 10, 3, 1]]],
    ["#ad703f", [[4, 8, 1, 1], [10, 11, 1, 1], [11, 7, 1, 1]]],
  ],
  shake: [
    ["#785345", [[4, 4, 8, 8], [5, 12, 6, 3]]],
    ["#f5ccd0", [[5, 6, 6, 6], [6, 12, 4, 2]]],
    ["#d98382", [[5, 8, 6, 4], [6, 12, 4, 1]]],
    ["#ffe7cf", [[5, 5, 6, 1], [6, 7, 1, 5]]],
    ["#ac5954", [[8, 2, 1, 4], [9, 1, 3, 1]]],
  ],
  shoot: [
    ["#395332", [[7, 7, 2, 7], [3, 5, 5, 4], [9, 4, 4, 4]]],
    ["#8dae51", [[4, 6, 3, 2], [9, 5, 3, 2], [8, 8, 1, 5]]],
  ],
  leaves: [
    ["#354b29", [[7, 3, 3, 12], [3, 7, 5, 4], [10, 5, 4, 4], [2, 10, 5, 3], [10, 10, 5, 3]]],
    ["#729b46", [[8, 4, 1, 10], [4, 8, 3, 2], [10, 6, 3, 2], [3, 11, 3, 1], [10, 11, 4, 1]]],
    ["#add166", [[8, 4, 1, 3], [10, 6, 3, 1]]],
  ],
  wheat: [
    ["#71542c", [[4, 3, 2, 12], [8, 2, 2, 13], [12, 5, 2, 10], [2, 5, 6, 5], [6, 4, 6, 5], [10, 7, 6, 4]]],
    ["#d9a34d", [[5, 4, 1, 10], [9, 3, 1, 12], [12, 6, 1, 8], [3, 6, 4, 3], [7, 5, 4, 3], [11, 8, 4, 2]]],
    ["#f7cf75", [[3, 6, 2, 1], [7, 5, 2, 1], [11, 8, 2, 1], [5, 4, 1, 2], [9, 3, 1, 2]]],
  ],
  carrot: [
    ["#41623a", [[7, 2, 3, 5], [10, 1, 3, 5], [12, 3, 3, 3]]],
    ["#7da74d", [[8, 2, 1, 3], [11, 1, 1, 4], [13, 3, 2, 1]]],
    ["#9a4e2e", [[5, 6, 7, 3], [4, 8, 7, 3], [3, 10, 6, 3], [2, 12, 5, 2], [1, 14, 3, 1]]],
    ["#ef8d4a", [[6, 7, 5, 2], [5, 9, 5, 2], [4, 11, 4, 1], [3, 12, 3, 1], [2, 13, 2, 1]]],
    ["#ffb65b", [[6, 7, 3, 1], [4, 10, 3, 1]]],
  ],
  berry: [
    ["#3d6239", [[7, 1, 3, 4], [3, 3, 10, 3]]],
    ["#79a953", [[8, 2, 1, 2], [4, 4, 3, 1], [10, 3, 3, 1]]],
    ["#863d3c", [[3, 5, 10, 6], [4, 11, 8, 2], [6, 13, 4, 2]]],
    ["#e66d62", [[4, 6, 8, 5], [5, 11, 6, 1], [7, 12, 3, 2]]],
    ["#ffc47b", [[5, 7, 1, 1], [9, 8, 1, 1], [7, 10, 1, 1], [8, 12, 1, 1]]],
  ],
};
for (const [id, { color, highlight }] of Object.entries(fish)) {
  pixelArt[id] = [
    ["#4b5e49", [[5, 4, 6, 8], [3, 5, 10, 6], [1, 6, 3, 4], [12, 4, 3, 8]]],
    [color, [[5, 5, 5, 6], [3, 6, 9, 4], [12, 6, 2, 4], [13, 5, 1, 6]]],
    [highlight, [[5, 5, 4, 1], [3, 9, 7, 1], [6, 8, 3, 1]]],
    ["#343d2b", [[4, 7, 1, 1]]],
  ];
}
for (const [id, color, highlight] of [
  ["copper", "#c17d57", "#f0ad78"], ["silver", "#9aaeb8", "#e2ecea"], ["gold", "#e0ac4b", "#ffe48a"],
]) {
  pixelArt[id] = [
    ["#4f463e", [[6, 3, 5, 2], [3, 5, 9, 3], [2, 8, 12, 4], [4, 12, 8, 2]]],
    [color, [[6, 4, 4, 2], [4, 6, 7, 3], [3, 9, 10, 2], [5, 11, 6, 2]]],
    [highlight, [[6, 5, 3, 1], [5, 7, 3, 2], [9, 9, 3, 1]]],
    ["#746251", [[4, 10, 2, 1], [8, 12, 2, 1]]],
  ];
}

for (const [choice, colors] of Object.entries(characterColors)) {
  const palette = { o: "#42364a", s: "#f3be94", d: "#cd8769", e: "#493948", b: "#5b413c", ...colors };
  for (const [pose, { pixels, arm = [] }] of Object.entries(characterPoses)) {
    const layers = [];
    for (const [token, color] of Object.entries(palette)) {
      const squares = [];
      pixels.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === token) squares.push([x, y, 1, 1]);
        }
      });
      if (squares.length) layers.push([color, squares]);
    }
    for (const [token, rectangle] of arm) layers.push([palette[token], [rectangle]]);
    pixelArt[`${choice}-${pose}`] = layers;
  }
}

const sprites = {};
for (const [name, layers] of Object.entries(pixelArt)) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16;
  const brush = canvas.getContext("2d");
  for (const [color, rectangles] of layers) {
    brush.fillStyle = color;
    for (const rectangle of rectangles) brush.fillRect(...rectangle);
  }
  sprites[name] = canvas.toDataURL();
}
// 小精灵以人形角色为基础，翅膀由界面叠加绘制。
sprites.fairy = sprites["girl-idle"];
sprites.mermaid = sprites["carp"];
for (const kind of ["snake", "fox", "leopard"]) sprites[kind] = sprites.dog;

function art(name, className = "") {
  return `<span data-art="${name}" class="${className}"><img src="${sprites[name]}" alt=""></span>`;
}

for (const slot of document.querySelectorAll("[data-art]")) {
  const image = document.createElement("img");
  image.src = sprites[slot.dataset.art];
  image.alt = "";
  slot.append(image);
}

const storageKey = "grain-and-rain-farm-v1";
const energyLimit = (level) => fields[level - 1].energy;
const fishingCost = 2;
const miningCost = 2;
const mineSiteCount = 12;

function emptyProduce() {
  return Object.fromEntries(Object.keys(sellableItems).map((id) => [id, 0]));
}

function newPasture() {
  return Object.fromEntries(Object.entries(animals).map(([id, animal]) => [id, { count: animal.level === 1 ? 1 : 0, fed: 0, ready: 0, readyAge: 0, bond: 0, playedDay: 0 }]));
}

function emptyCupboard() {
  return Object.fromEntries(Object.keys(recipes).map((id) => [id, 0]));
}

function emptyChest() {
  return {
    seeds: Object.fromEntries(Object.keys(crops).map((id) => [id, 0])),
    produce: emptyProduce(),
    meals: emptyCupboard(),
  };
}

function seasonFor(day) {
  return seasons[Math.floor((day - 1) / 42) % seasons.length];
}

function chooseWeather(day) {
  if (seasonFor(day) === "冬") return "snow";
  return Math.random() < .32 ? "rain" : "sun";
}

function waterWithRain(state) {
  if (state.weather !== "rain") return;
  for (const plant of state.land) {
    if (plant && !isReady(plant)) plant.watered = true;
  }
}

const validGameId = (id) => typeof id === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(id);

function newGameId(prefix) {
  const digits = globalThis.crypto.getRandomValues(new Uint32Array(3));
  return `${prefix}-${[...digits].map((value) => value.toString(36)).join("-")}`;
}

function identifyPlant(plant, index) {
  if (!plant) return null;
  return { ...plant, id: validGameId(plant.id) ? plant.id : `legacy-${index}-${plant.crop}` };
}

function newFarm(weather = chooseWeather(1)) {
  const state = {
    day: 1,
    weather,
    level: 1,
    xp: 0,
    coins: 120,
    energy: energyLimit(1),
    harvested: 0,
    claimed: false,
    character: null,
    seeds: { wheat: 6, carrot: 4, berry: 3, corn: 0, tomato: 0, pumpkin: 0 },
    produce: emptyProduce(),
    pasture: newPasture(),
    meals: emptyCupboard(),
    chest: emptyChest(),
    fishTank: [],
    pet: null,
    pets: [],
    decor: "cozy",
    messages: [],
    visitEvents: [],
    minedSites: [],
    mineDepth: 1,
    pickaxeLevel: 1,
    birthday: { joined: farmBirthday.dateKey(), delivered: [] },
    land: [
      { crop: "wheat", age: 1, watered: false },
      { crop: "wheat", age: 1, watered: false },
      { crop: "carrot", age: 1, watered: false },
      null,
      { crop: "wheat", age: 1, watered: false },
      { crop: "berry", age: 0, watered: false },
      null,
      null,
      null, null, null, null,
    ],
  };
  state.land = state.land.map(identifyPlant);
  waterWithRain(state);
  return state;
}

function restoreFarm(saved) {
  const count = (value, max = Number.MAX_SAFE_INTEGER) =>
    Number.isInteger(value) && value >= 0 && value <= max;
  const level = count(saved?.level, maxLevel) && saved.level ? saved.level : 1;
  if (!saved || !count(saved.day, 1_000_000) || !saved.day || !count(saved.coins) ||
    !count(saved.energy, energyLimit(level)) || !count(saved.harvested) || typeof saved.claimed !== "boolean" ||
    !Array.isArray(saved.land) || saved.land.length < plotCount(1) || saved.land.length > plotCount(level) ||
    !saved.seeds || !saved.produce) return null;
  if (saved.land.some((plant) => plant !== null &&
    (!plant || !Object.hasOwn(crops, plant.crop) || !count(plant.age, crops[plant.crop].days) ||
      typeof plant.watered !== "boolean" || (plant.fertilized !== undefined && typeof plant.fertilized !== "boolean")))) return null;

  const weather = seasonFor(saved.day) === "冬"
    ? "snow"
    : ["sun", "rain"].includes(saved.weather) ? saved.weather : chooseWeather(saved.day);
  const base = newFarm(weather);
  base.level = level;
  base.xp = count(saved.xp) ? saved.xp : 0;
  base.pickaxeLevel = count(saved.pickaxeLevel, pickaxeTiers.length) && saved.pickaxeLevel ? saved.pickaxeLevel : 1;
  base.fishTank = Array.isArray(saved.fishTank)
    ? saved.fishTank.filter((id) => Object.hasOwn(fish, id)).slice(0, 6) : [];
  base.mineDepth = count(saved.mineDepth, 1000000) && saved.mineDepth ? saved.mineDepth : 1;
  base.decor = ["cozy", "blue", "green"].includes(saved.decor) ? saved.decor : "cozy";
  base.messages = Array.isArray(saved.messages) ? saved.messages.slice(-30) : [];
  if (Object.hasOwn(pets, saved.pet?.kind) && typeof saved.pet.kind === "string") {
    base.pet = {
      kind: saved.pet.kind,
      bond: count(saved.pet.bond, 5) ? saved.pet.bond : 0,
      playedDay: count(saved.pet.playedDay, saved.day) ? saved.pet.playedDay : 0,
    };
  }
  base.pets = Array.isArray(saved.pets) ? saved.pets.filter((pet) => Object.hasOwn(pets, pet.kind)).slice(0, 5) : (base.pet ? [base.pet] : []);
  base.visitEvents = validVisitEvents(saved.visitEvents);
  if (Array.isArray(saved.minedSites)) {
    base.minedSites = [...new Set(saved.minedSites.filter((index) => count(index, mineSiteCount - 1)))];
  }
  base.character = typeof saved.character === "string" && Object.hasOwn(characterColors, saved.character)
    ? saved.character : null;
  const joined = saved.birthday?.joined;
  base.birthday.joined = count(joined, 99991231) && joined >= 20000101
    ? joined : farmBirthday.anniversary(farmBirthday.firstYear);
  base.birthday.delivered = birthdayLedger(saved);
  for (const key of ["seeds", "produce", "meals"]) {
    for (const id of Object.keys(base[key])) {
      if (count(saved[key]?.[id])) base[key][id] = saved[key][id];
      if (count(saved.chest?.[key]?.[id])) base.chest[key][id] = saved.chest[key][id];
    }
  }
  for (const [id, animal] of Object.entries(animals)) {
    const pen = saved.pasture?.[id];
    if (pen && count(pen.count, animal.capacity) && pen.count && count(pen.fed, pen.count) && count(pen.ready)) {
      base.pasture[id] = { count: pen.count, fed: pen.fed, ready: pen.ready, readyAge: count(pen.readyAge, 1000000) ? pen.readyAge : 0, bond: count(pen.bond, 5) ? pen.bond : 0, playedDay: count(pen.playedDay, 1000000) ? pen.playedDay : 0 };
    }
  }
  const restored = {
    ...base, day: saved.day, coins: saved.coins, energy: saved.energy,
    harvested: saved.harvested, claimed: saved.claimed,
    land: Array.from({ length: plotCount(level) }, (_, index) => identifyPlant(saved.land[index], index)),
  };
  waterWithRain(restored);
  return restored;
}

let saveNeedsMigration = false;

function loadFarm() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const restored = restoreFarm(saved);
    if (restored) {
      saveNeedsMigration = saved.weather !== restored.weather || saved.land.length !== restored.land.length;
      return restored;
    }
  } catch {
    document.querySelector("#save-status").textContent = "浏览器存档暂不可用";
  }
  return newFarm();
}

function birthdayLedger(saved) {
  const years = saved?.birthday?.delivered;
  return Array.isArray(years)
    ? [...new Set(years.filter((year) => Number.isInteger(year) && year >= farmBirthday.firstYear && year <= 9999))]
    : [];
}

function creditBirthdayGifts(years) {
  const missing = years.filter((year) => !farm.birthday.delivered.includes(year));
  for (const year of missing) farm.birthday.delivered.push(year);
  farm.coins += farmBirthday.reward.coins * missing.length;
  farm.seeds.berry += farmBirthday.reward.berrySeeds * missing.length;
  return missing.length;
}

function validVisitEvents(events) {
  if (!Array.isArray(events)) return [];
  return events.filter((event) => event && validGameId(event.id) && validGameId(event.cropId)
    && (event.type === "gain" || event.type === "loss") && Object.hasOwn(crops, event.crop)
    && Number.isInteger(event.index) && event.index >= 0 && event.index < plotCount(maxLevel));
}

function applyVisitEvents(events) {
  const seen = new Set(farm.visitEvents.map(({ id }) => id));
  const applied = [];
  for (const event of validVisitEvents(events)) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    farm.visitEvents.push(event);
    if (event.type === "gain") farm.produce[event.crop]++;
    else if (farm.land[event.index]?.id === event.cropId) farm.land[event.index] = null;
    applied.push(event);
  }
  return applied;
}

function receiveVisitEvents(events) {
  const stored = readSavedFarm();
  const fromStorage = applyVisitEvents(stored?.visitEvents);
  const received = applyVisitEvents(events);
  if (received.length) saveFarm();
  if (received.length || fromStorage.length) render();
  return received;
}

function preserveFarmChoices(target, source) {
  if (typeof source?.character === "string" && Object.hasOwn(characterColors, source.character)) {
    target.character = source.character;
  }
  const companion = source?.pet;
  if (typeof companion?.kind === "string" && Object.hasOwn(pets, companion.kind) &&
      target.pet?.kind !== companion.kind) {
    target.pet = { kind: companion.kind, bond: companion.bond ?? 0, playedDay: companion.playedDay ?? 0 };
  }
}

function saveFarm() {
  let persisted = false;
  try {
    const stored = readSavedFarm();
    preserveFarmChoices(farm, stored);
    preserveFarmChoices(farm, accountChoices);
    creditBirthdayGifts(birthdayLedger(stored));
    applyVisitEvents(stored?.visitEvents);
    localStorage.setItem(storageKey, JSON.stringify(farm));
    document.querySelector("#save-status").textContent = "进度保存在此浏览器";
    persisted = true;
  } catch {
    document.querySelector("#save-status").textContent = "浏览器存档暂不可用，请保持此页面打开";
  }
  publishFarm();
  return persisted;
}

const farm = loadFarm();
const tutorialSteps = [
  "用方向键、WASD 或点击地图移动角色。靠近田地后可以进行操作。",
  "先选择种子，再点击空田播种；天气晴朗时记得浇水，雨天会自动浇水。",
  "作物成熟后点击收获，获得作物、金币经验，并解锁更多农场内容。",
  "右下角池塘可以钓鱼，左上角小屋里有厨房、箱子和床。",
  "农场左上角可以走出农场前往学校，遇到不懂的玩法就向老师提问。每天结束回到小屋上床睡觉，才会进入下一天。祝你经营愉快！",
];
function startTutorial() {
  let completed = false;
  try { completed = localStorage.getItem("grain-rain-tutorial-done") === "1"; } catch {}
  const dialog = document.querySelector("#tutorial");
  if (completed || farm.day > 1 || !dialog) return;
  let index = 0;
  const text = dialog.querySelector("#tutorial-text");
  const next = dialog.querySelector("#tutorial-next");
  const finish = () => { try { localStorage.setItem("grain-rain-tutorial-done", "1"); } catch {} dialog.close(); };
  const renderStep = () => { text.textContent = tutorialSteps[index]; next.textContent = index === tutorialSteps.length - 1 ? "开始游戏" : "下一步"; };
  next.onclick = () => { if (index >= tutorialSteps.length - 1) finish(); else { index++; renderStep(); } };
  dialog.querySelector("#tutorial-skip").onclick = finish;
  renderStep();
  dialog.showModal();
}
setTimeout(startTutorial, 450);
let accountChoices = null;
let publishFarm = () => {};
let onlineHarvest = null;
let harvestPending = false;
let selectedSeed = "wheat";
let selectedTool = "care";
let rainShowerRequired = false;
let gameMinutes = 360;
let lastPlayerMove = Date.now();
function markPlayerMove() { lastPlayerMove = Date.now(); }
function clockText() { const h = Math.floor(gameMinutes / 60) % 24; const m = gameMinutes % 60; return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`; }
function nightSpeed() { return gameMinutes <= 1320 ? 1 : 1 - Math.min(.72, (gameMinutes - 1320) / 180); }
setInterval(() => {
  // 游戏界面未打开或切到后台时，时间暂停；每个玩家的时钟只存在于自己的页面。
  if (document.visibilityState !== "visible" || document.hidden || Date.now() - lastPlayerMove > 30_000) return;
  gameMinutes = (gameMinutes + 60) % 1440;
  const clock = document.querySelector("#clock");
  if (clock) clock.textContent = clockText();
}, 60_000);
let facilityMode = "market";
let toastTimer;
let birthdayReceipt = 0;
let fishingStage = "ready";
let fishingLabel = "池塘钓鱼";
let fishingTimer;
let facilityWork = null;
let sceneId = "outdoor";
let sleepTimer = null;
const dialog = document.querySelector("#facility");
const workPreview = document.querySelector("#facility-animation");
const socialDialog = document.querySelector("#social");
const characterDialog = document.querySelector("#character-setup");
const outdoorMap = document.querySelector("#outdoor-map");
const homeMap = document.querySelector("#home-map");
const mineMap = document.querySelector("#mine-map");
const homeEntry = document.querySelector("#home-entry");
const bed = document.querySelector("#room-bed");
const toast = document.querySelector("#toast");
const pond = document.querySelector("#pond");
const pondLabel = document.querySelector("#pond-label");
const petHouse = document.querySelector("#pet-house");
const petWalker = document.querySelector("#pet-walker");
const reward = document.querySelector("#reward");
const upgradeButton = document.querySelector("#upgrade-farm");
const goalProgress = document.querySelector("#goal-progress");
const modalOpen = () => dialog.open || socialDialog.open || characterDialog.open;
const farmer = createFarmer(outdoorMap, {
  onMove: markPlayerMove,
  speedMultiplier: nightSpeed,
  isPaused: () => sceneId !== "outdoor" || modalOpen(),
  onMissingTarget: () => notify("走近田块或设施，再按 E 操作。"),
});
const houseFarmer = createFarmer(homeMap, {
  onMove: markPlayerMove,
  speedMultiplier: nightSpeed,
  isPaused: () => sceneId !== "home" || sleepTimer !== null || modalOpen(),
  onMissingTarget: () => notify("走近小屋里的家具或门，再按 E 操作。"),
  start: { x: .5, y: .77 },
});
document.querySelector("#room-bathroom").addEventListener("click", () => {
  if (farm.weather !== "rain" || !rainShowerRequired) return notify("今天不需要洗澡。下雨出门后回来再洗澡吧。");
  rainShowerRequired = false;
  notify("洗完澡了，现在可以上床休息。🚿");
});
const mineFarmer = createFarmer(mineMap, {
  onMove: markPlayerMove,
  speedMultiplier: nightSpeed,
  isPaused: () => sceneId !== "mine" || modalOpen(),
  onMissingTarget: () => notify("走近矿脉按 E 挖矿，或者到出口返回农场。"),
  start: { x: .5, y: .80 },
});
const playground = document.querySelector(".playground");
document.querySelector("#playground-entry").addEventListener("click", () => {
  playground.hidden = !playground.hidden;
  document.querySelector("#playground-entry").textContent = playground.hidden ? "🎪 游乐区" : "🚪 离开游乐区";
});
["slide", "seesaw", "fly-chair", "trampoline", "track-boat", "carousel", "swing"].forEach((id) => document.querySelector(`#${id}`).addEventListener("click", () => {
  const names = { slide: "滑滑梯", seesaw: "翘翘板", "fly-chair": "旋转飞椅", trampoline: "蹦床", "track-boat": "海盗船", carousel: "旋转木马", swing: "秋千" };
  const ride = document.querySelector(`#${id}`);
  ride.classList.remove("playing");
  void ride.offsetWidth;
  ride.classList.add("playing", `ride-${id}`);
  setTimeout(() => ride.classList.remove("playing", `ride-${id}`), 1500);
  if (id === "seesaw") {
    const accepted = window.confirm("向在农场里的好友发送翘翘板邀请？");
    notify(accepted ? "好友接受了邀请！你们一起玩翘翘板。" : "好友还没有接受邀请。");
    return;
  }
  notify(`你开心地玩了一会儿${names[id]}！`);
}));
document.querySelector("#snow-play").addEventListener("click", () => {
  if (seasonFor(farm.day) !== "冬") return;
  notify("你堆好了一个可爱的雪人！");
});
document.querySelector("#snowball").addEventListener("click", () => {
  if (seasonFor(farm.day) !== "冬") return;
  const accepted = window.confirm("向当前农场里的好友发出打雪仗邀请？");
  notify(accepted ? "好友接受了邀请！你们开始打雪仗，体力不受影响。" : "打雪仗邀请已取消。");
});
document.querySelector("#dive-fish").addEventListener("click", () => {
  if (farm.weather === "snow") return notify("池塘结冰了，暂时不能潜水抓鱼。");
  if (farm.energy < fishingCost) return notify("潜水抓鱼需要 2 点体力。");
  farm.energy -= fishingCost;
  const avatar = outdoorMap.querySelector(".farmer");
  avatar?.classList.remove("diving");
  void avatar?.offsetWidth;
  avatar?.classList.add("diving");
  notify("角色潜入水中，正在寻找鱼……");
  setTimeout(() => {
    const caught = Math.random() < 0.03 ? "mermaid" : (Math.random() < .55 ? "crucian" : Math.random() < .75 ? "perch" : "carp");
    farm.produce[caught]++;
    avatar?.classList.remove("diving");
    update(caught === "mermaid" ? "奇遇！你在水里抓到了一条美人鱼！" : `你潜水抓到了${fish[caught].name}。`);
  }, 1400);
});
const scenes = {
  outdoor: { map: outdoorMap, controller: farmer, title: "我的农场" },
  home: { map: homeMap, controller: houseFarmer, title: "农场小屋" },
  mine: { map: mineMap, controller: mineFarmer, title: "矿洞" },
};

function playerMap() {
  return scenes[sceneId].map;
}

function currentFarmer() {
  return scenes[sceneId].controller;
}

function restoreAccountChoices(choices) {
  if (!choices) return;
  const beforeCharacter = farm.character;
  const beforePet = farm.pet?.kind;
  accountChoices = choices;
  preserveFarmChoices(farm, choices);
  if (beforeCharacter === farm.character && beforePet === farm.pet?.kind) return;
  saveFarm();
  render();
  if (characterDialog.open && farm.character) characterDialog.close();
}

function receiveBirthdayGifts(years) {
  let newGifts = 0;
  let persisted = false;
  if (years.length) {
    creditBirthdayGifts(birthdayLedger(readSavedFarm()));
    newGifts = creditBirthdayGifts([...new Set(years)]);
    persisted = saveFarm();
    render();
  }
  const today = farmBirthday.dateKey();
  const year = Math.floor(today / 10000);
  const isBirthday = today === farmBirthday.anniversary(year);
  birthdayReceipt += newGifts;
  const letter = document.querySelector("#birthday-letter");
  letter.hidden = !isBirthday && !birthdayReceipt;
  if (!letter.hidden) {
    const count = birthdayReceipt || 1;
    const gift = `${farmBirthday.reward.coins * count} 金币和 ${farmBirthday.reward.berrySeeds * count} 份草莓种子`;
    document.querySelector("#birthday-title").textContent = isBirthday ? "谷雨农场生日 · 12 月 18 日" : "谷雨农场生日礼盒";
    document.querySelector("#birthday-note").textContent = farm.birthday.delivered.includes(year) || birthdayReceipt
      ? `${count > 1 ? `已送达 ${count} 份礼盒` : "生日礼盒已到账"}，${gift}。`
      : "生日快乐！今年的礼盒正在派送。";
  }
  return persisted;
}

function readSavedFarm() {
  try {
    return JSON.parse(localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function notify(message) {
  (dialog.open ? dialog : document.body).append(toast);
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

const plotButtons = [];

function layoutPlots(grid, level) {
  const { columns, rows } = fields[level - 1];
  grid.dataset.level = level;
  grid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
  grid.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
  grid.setAttribute("aria-label", `${plotCount(level)} 块农田`);
}

function placePlot(button, index) {
  if (index < 16) {
    button.style.gridColumn = index % 4 + 1;
    button.style.gridRow = Math.floor(index / 4) + 1;
  } else {
    button.style.gridColumn = 5 + Math.floor((index - 16) / 4);
    button.style.gridRow = (index - 16) % 4 + 1;
  }
}

const toolButtons = new Map();
for (const [index, tool] of tools.entries()) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tool";
  button.innerHTML = `${art(tool.art)}<span>${tool.name}</span><kbd aria-hidden="true">${index + 1}</kbd>`;
  button.addEventListener("click", () => selectTool(tool.id));
  document.querySelector("#tools").append(button);
  toolButtons.set(tool.id, button);
}

const seedButtons = new Map();
for (const [id, crop] of Object.entries(crops)) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "seed-row";
  button.innerHTML = `${art(id)}<span class="item-text"><strong>${crop.name}</strong><small>${crop.days} 天成熟 · +${crop.xp} 经验</small></span><span class="stock"></span>`;
  button.addEventListener("click", () => {
    if (crop.level > farm.level) return;
    selectedSeed = id;
    selectTool("plant");
  });
  document.querySelector("#seeds").append(button);
  seedButtons.set(id, button);
}

function selectTool(id) {
  selectedTool = id;
  renderSelection();
}

function renderSelection() {
  if (crops[selectedSeed].level > farm.level) selectedSeed = "wheat";
  for (const [id, button] of toolButtons) {
    button.setAttribute("aria-pressed", String(id === selectedTool));
  }
  for (const [id, button] of seedButtons) {
    button.hidden = crops[id].level > farm.level;
    button.setAttribute("aria-pressed", String(id === selectedSeed));
    button.querySelector(".stock").textContent = `× ${farm.seeds[id]}`;
  }
  const tool = tools.find(({ id }) => id === selectedTool);
  const seedNote = selectedTool === "plant" ? ` · 已选${crops[selectedSeed].name}` : "";
  document.querySelector("#field-hint").textContent = tool.hint + seedNote;
}

function isReady(plant) {
  return plant !== null && plant.age >= crops[plant.crop].days - (plant.fertilized ? 1 : 0);
}

function drawPlot(element, plant, index) {
  const ready = isReady(plant);
  element.classList.toggle("watered", Boolean(plant?.watered));
  element.classList.toggle("ready", ready);
  let status = "空田";
  let image = "";
  if (plant) {
    const crop = crops[plant.crop];
    if (ready) {
      status = `${crop.name}，已成熟`;
      image = art(plant.crop);
    } else {
      status = `${crop.name}，还需 ${crop.days - plant.age} 天${plant.watered ? "，已浇水" : "，待浇水"}`;
      image = art(plant.age ? "leaves" : "shoot");
      if (plant.watered) image += art("drop", "drop");
    }
  }
  element.setAttribute("aria-label", `第 ${index + 1} 块田，${status}`);
  element.title = status;
  element.innerHTML = '<span class="soil"></span>' + image;
}

function renderPlots() {
  const grid = document.querySelector("#plots");
  layoutPlots(grid, farm.level);
  while (plotButtons.length > farm.land.length) {
    const button = plotButtons.pop();
    farmer.unregister(button);
    button.remove();
  }
  while (plotButtons.length < farm.land.length) {
    const index = plotButtons.length;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "plot";
    placePlot(button, index);
    grid.append(button);
    farmer.register(button, () => useTool(index));
    plotButtons.push(button);
  }
  farm.land.forEach((plant, index) => drawPlot(plotButtons[index], plant, index));
}

function render() {
  renderCharacter();
  document.querySelector("#home-map").dataset.decor = farm.decor;
  renderLevel();
  renderMine();
  petHouse.dataset.pet = farm.pet?.kind ?? "";
  const walkers = document.querySelectorAll(".pet-walker");
  walkers.forEach((walker, index) => {
    const companion = farm.pets?.[index];
    walker.hidden = !companion;
    walker.dataset.follower = index;
    walker.style.animationDelay = `${index * -3}s`;
    if (companion) {
      walker.dataset.pet = companion.kind;
      walker.querySelector("img").src = sprites[companion.kind];
    }
  });
  const outdoor = document.querySelector("#outdoor-map");
  while (outdoor.querySelectorAll(".pet-walker").length < (farm.pets?.length || 0)) {
    const walker = petWalker.cloneNode(true);
    walker.hidden = false;
    outdoor.append(walker);
  }
  document.querySelector("#date").textContent = `${seasonFor(farm.day)}季 · 第 ${((farm.day - 1) % 42) + 1} 天`;
  const winter = seasonFor(farm.day) === "冬";
  document.querySelector("#snow-play").hidden = !winter;
  document.querySelector("#snowball").hidden = !winter;
  renderWeather();
  document.querySelector("#coins").textContent = farm.coins;
  document.querySelector("#energy").textContent = `${farm.energy} / ${energyLimit(farm.level)}`;
  document.querySelector("#goal-count").textContent = `${Math.min(farm.harvested, 3)} / 3`;
  goalProgress.value = farm.harvested;
  reward.disabled = farm.harvested < 3 || farm.claimed;
  document.querySelector("#reward-label").textContent = farm.claimed
    ? "已领取"
    : farm.harvested >= 3 ? "领取 60 金币" : "奖励 60 金币";
  renderSelection();
  renderPlots();
  if (dialog.open) renderFacility();
}

function renderLevel() {
  const next = upgrades[farm.level - 1];
  const progress = document.querySelector("#farm-xp-progress");
  document.querySelector("#farm-level").textContent = `${farm.level} 级`;
  document.querySelector("#farm-capacity").textContent = `${farm.land.length} 块田 · 体力上限 ${energyLimit(farm.level)}`;
  document.querySelector("#farm-xp").textContent = next ? `${farm.xp} / ${next.xp}` : `${farm.xp}`;
  progress.hidden = !next;
  upgradeButton.hidden = !next;
  const hint = document.querySelector("#level-hint");
  if (!next) {
    hint.textContent = "农场已达到最高等级。";
    return;
  }
  progress.max = next.xp;
  progress.value = farm.xp;
  const missing = Math.max(0, next.xp - farm.xp);
  const unlock = `下一级新增 ${plotCount(next.level) - farm.land.length} 块田，体力上限 ${energyLimit(next.level)}，解锁${crops[next.seed].name}种子。`;
  hint.textContent = missing ? `还差 ${missing} 经验。${unlock}` : unlock;
  upgradeButton.disabled = missing > 0 || farm.coins < next.cost;
  upgradeButton.textContent = `花 ${next.cost} 金币升至 ${next.level} 级`;
}

upgradeButton.addEventListener("click", () => {
  const next = upgrades[farm.level - 1];
  if (!next || farm.xp < next.xp || farm.coins < next.cost) return;
  const addedPlots = plotCount(next.level) - farm.land.length;
  farm.energy += energyLimit(next.level) - energyLimit(farm.level);
  farm.land.push(...Array(addedPlots).fill(null));
  farm.coins -= next.cost;
  farm.level = next.level;
  update(`农场升到 ${farm.level} 级！新增 ${addedPlots} 块田，体力上限升到 ${energyLimit(farm.level)} 点。`);
});

function renderWeather() {
  const weather = farm.weather;
  const card = document.querySelector("#date-card");
  if (card.dataset.weather !== weather) {
    card.dataset.weather = weather;
    outdoorMap.dataset.weather = weather;
    document.querySelector("#weather-icon img").src = sprites[weather];
    document.querySelector("#weather-label").textContent = weatherInfo[weather].name;
    document.querySelector("#day-hint").textContent = `${weatherInfo[weather].hint} 在小屋床上睡觉进入下一天。`;
  }
  renderPond();
}

function renderCharacter() {
  const choice = farm.character;
  for (const { map } of Object.values(scenes)) {
    const avatar = map.querySelector(".farmer");
    avatar.hidden = !choice;
    if (avatar.dataset.character === choice) continue;
    if (!choice) {
      delete avatar.dataset.character;
      continue;
    }
    for (const frame of avatar.querySelectorAll("[data-frame]")) {
      frame.querySelector("img").src = sprites[`${choice}-${frame.dataset.frame}`];
    }
    avatar.dataset.character = choice;
  }
  if (choice) bed.querySelector(".bed-sleeper").src = sprites[`${choice}-idle`];
}

document.querySelector("#character-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (farm.character) return;
  const choice = new FormData(event.currentTarget).get("character");
  if (!Object.hasOwn(characterColors, choice)) return;
  farm.character = choice;
  saveFarm();
  renderCharacter();
  characterDialog.close();
});
characterDialog.addEventListener("cancel", (event) => event.preventDefault());
window.addEventListener("DOMContentLoaded", () => {
  if (!farm.character) characterDialog.showModal();
}, { once: true });

function update(message) {
  saveFarm();
  render();
  notify(message);
}

function useTool(index) {
  if (harvestPending) return notify("上一份收成还在确认，请稍等。");
  const tile = plotButtons[index];
  const plant = farm.land[index];
  const action = selectedTool === "care"
    ? plant ? isReady(plant) ? "harvest" : "water" : "plant"
    : selectedTool;

  if (action === "plant") {
    const seed = selectedSeed;
    if (plant) return notify("这块田已经种上了作物。");
    if (crops[seed].level > farm.level) return notify("提升农场等级后才能播种这种作物。");
    if (!farm.seeds[seed]) return notify("这种种子用完了，可以在集市补充。");
    if (!farm.energy) return notify("体力用完了，休息后再来吧。");
    farmer.work("plant", tile, () => {
      farm.seeds[seed]--;
      farm.energy--;
      const rainy = farm.weather === "rain";
      farm.land[index] = { id: newGameId("crop"), crop: seed, age: 0, watered: rainy };
      update(`种下了${crops[seed].name}。${rainy ? "雨水已经浇过了。" : "记得给它浇水！"}`);
    });
    return;
  }

  if (action === "water") {
    if (!plant) return notify("先在这块田里种下种子。");
    if (isReady(plant)) return notify("作物已经成熟，可以收获了。");
    if (farm.weather === "rain") return notify("雨水已经浇过这块田，今天省下浇水的体力。");
    if (plant.watered) return notify("这株作物今天已经浇过水了。");
    if (!farm.energy) return notify("体力用完了，休息后再来吧。");
    farmer.work("water", tile, () => {
      plant.watered = true;
      farm.energy--;
      update(`给${crops[plant.crop].name}浇了水。`);
    });
    return;
  }

  if (action === "fertilize") {
    if (!plant) return notify("先在这块田里种下种子。");
    if (isReady(plant)) return notify("作物已经成熟，不需要再施肥了。");
    if (plant.fertilized) return notify("这株作物已经施过肥了。");
    if (!farm.energy) return notify("体力用完了，休息后再来吧。");
    farmer.work("plant", tile, () => {
      plant.fertilized = true;
      farm.energy--;
      update(`给${crops[plant.crop].name}施了肥，成熟时间缩短 1 天。`);
    });
    return;
  }

  if (!isReady(plant)) return notify(plant ? "作物还没成熟，再等一等吧。" : "这块田还没有作物。");
  if (!farm.energy) return notify("体力用完了，休息后再来吧。");
  farmer.work("harvest", tile, () => {
    if (!onlineHarvest) finishHarvest(index, plant);
    else {
      harvestPending = true;
      void onlineHarvest(index, plant).then((allowed) => {
        if (allowed) finishHarvest(index, plant);
        else notify("这份作物已经被摘走了。");
      }).catch(() => notify("暂时无法确认收成，稍后可以再试。"))
        .finally(() => { harvestPending = false; });
    }
  }, sprites[plant.crop]);
}

function finishHarvest(index, plant) {
  if (farm.land[index]?.id !== plant.id) return;
  const crop = crops[plant.crop];
  const amount = harvestYield();
  const grade = amount === 10 ? "大丰收" : amount === 5 ? "丰收" : "普通收获";
  farm.produce[plant.crop] += amount;
  farm.harvested += amount;
  farm.xp += crop.xp * amount;
  farm.energy--;
  farm.land[index] = null;
  update(farm.harvested >= 3 && farm.harvested - amount < 3
    ? `获得 ${crop.xp} 农场经验。第一篮收成完成！可以领取田间手记奖励。`
    : `${grade}！收获了 ${amount} 份${crop.name}，获得 ${crop.xp * amount} 农场经验。`);
}

function harvestYield() {
  const roll = Math.random();
  return roll < 0.05 ? 10 : roll < 0.25 ? 5 : 1;
}

function renderFacility() {
  const items = document.querySelector("#facility-items");
  if (facilityMode === "forge") {
    document.querySelector("#facility-title").textContent = "镐子升级机";
    document.querySelector("#facility-description").textContent = "消耗仓库里的矿石强化镐子，提高金矿出现率。";
    renderForge(items);
    return;
  }
  if (facilityMode === "storage") {
    document.querySelector("#facility-title").textContent = "小屋储物箱";
    document.querySelector("#facility-description").textContent = "把暂时不用的东西存起来，要使用或出售时再取出。";
    renderChest(items);
    return;
  }
  if (facilityMode === "pet") {
    document.querySelector("#facility-title").textContent = "宠物屋";
    document.querySelector("#facility-description").textContent = farm.pet
      ? "每天第一次陪宠物玩会增加默契。默契越高，宠物越容易发现偷菜的好友。"
      : "宠物会陪你玩，也会守田。领养后会保存，不能更换。";
    renderPetHouse(items);
    return;
  }
  if (facilityMode === "forest") {
    document.querySelector("#facility-title").textContent = "森林小动物";
    document.querySelector("#facility-description").textContent = `最多养 5 只宠物，当前 ${farm.pets.length} / 5。`;
    renderForest(items);
    return;
  }
  if (facilityMode === "snowmountain") {
    document.querySelector("#facility-title").textContent = "雪山小动物";
    document.querySelector("#facility-description").textContent = `雪山很冷，但能遇到稀有宠物。当前 ${farm.pets.length} / 5。`;
    renderPetDiscovery(items, ["snake", "fox", "leopard"]);
    return;
  }
  if (facilityMode === "school") {
    document.querySelector("#facility-title").textContent = "农场学校";
    document.querySelector("#facility-description").textContent = "遇到不懂的问题，就来这里问老师。";
    renderSchool(items);
    return;
  }
  if (facilityMode === "decorate") {
    document.querySelector("#facility-title").textContent = "装饰小屋";
    document.querySelector("#facility-description").textContent = "选择喜欢的小屋风格，装饰会自动保存。";
    renderDecor(items);
    return;
  }
  if (facilityMode === "board") {
    document.querySelector("#facility-title").textContent = "农场留言板";
    document.querySelector("#facility-description").textContent = "写下想对好友说的话，留言会保存在农场。";
    renderBoard(items);
    return;
  }
  if (facilityMode === "kitchen") {
    document.querySelector("#facility-title").textContent = "小屋厨房";
    document.querySelector("#facility-description").textContent =
      `当前体力 ${farm.energy} / ${energyLimit(farm.level)}`;
    renderKitchen(items);
    return;
  }
  if (facilityMode === "shop") {
    document.querySelector("#facility-title").textContent = "农场小铺";
    document.querySelector("#facility-description").textContent = "把厨房做好的料理摆上小铺，卖给来访的玩家。";
    renderShop(items);
    return;
  }
  if (facilityMode === "fishtank") {
    document.querySelector("#facility-title").textContent = "小屋鱼缸";
    document.querySelector("#facility-description").textContent = `鱼缸 ${farm.fishTank.length} / 6 · 钓到的鱼可以收藏，也可以在集市卖掉。`;
    renderFishTank(items);
    return;
  }
  if (facilityMode === "pasture") {
    document.querySelector("#facility-title").textContent = "牧场";
    document.querySelector("#facility-description").textContent =
      `每只动物喂食消耗 1 点体力，隔天有产出。现有 ${farm.coins} 金币。`;
    renderPasture(items);
    return;
  }

  const market = facilityMode === "market";
  document.querySelector("#facility-title").textContent = market ? "集市" : "仓库";
  document.querySelector("#facility-description").textContent = market
    ? `挑些种子带回农场。现有 ${farm.coins} 金币。`
    : `这里存着你的收成。现有 ${farm.coins} 金币。`;
  const focusedCrop = items.contains(document.activeElement) ? document.activeElement.dataset.crop : null;
  items.replaceChildren();
  for (const [id, item] of Object.entries(market ? crops : sellableItems)) {
    const locked = item.level > farm.level;
    const row = document.createElement("div");
    const stock = market ? farm.seeds[id] : farm.produce[id];
    if (!market && locked && !stock) continue;
    const price = market ? item.cost : item.price;
    const name = market ? `${item.name}种子` : item.name;
    row.className = "facility-row";
    const details = `库存 ${stock} · 每份 ${price} 金币${market ? ` · 收获 +${item.xp} 经验` : ""}`;
    row.innerHTML = `${art(id)}<span class="item-text"><strong>${name}</strong><small>${details}</small></span>`;
    const button = document.createElement("button");
    button.className = "transaction";
    button.type = "button";
    button.dataset.crop = id;
    button.textContent = market ? (locked ? `${item.level} 级解锁` : "买 1 份") : "卖 1 份";
    button.setAttribute("aria-label", `${button.textContent}${name}`);
    button.disabled = market ? locked || farm.coins < price : stock === 0;
    button.addEventListener("click", () => transact(id));
    row.append(button);
    items.append(row);
    if (focusedCrop === id) {
      (button.disabled ? dialog.querySelector(".close") : button).focus();
    }
  }
}

function renderShop(items) {
  items.replaceChildren();
  for (const [id, recipe] of Object.entries(recipes)) {
    const row = document.createElement("div");
    row.className = "facility-row";
    const stock = farm.meals[id];
    const price = Math.max(8, recipe.energy * 4);
    row.innerHTML = `${art(id)}<span class="item-text"><strong>${recipe.name}</strong><small>餐柜 ${stock} 份 · 售价 ${price} 金币</small></span>`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "transaction";
    button.textContent = "卖 1 份";
    button.disabled = !stock;
    button.addEventListener("click", () => {
      if (!farm.meals[id]) return;
      farm.meals[id]--;
      farm.coins += price;
      update(`小铺卖出了 1 份${recipe.name}，获得 ${price} 金币。`);
    });
    row.append(button);
    items.append(row);
  }
}

function renderDecor(items) {
  items.replaceChildren();
  for (const [id, name] of [["cozy", "温馨木屋"], ["blue", "清凉蓝屋"], ["green", "森林绿屋"]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "transaction";
    button.textContent = farm.decor === id ? `${name}（当前）` : name;
    button.addEventListener("click", () => { farm.decor = id; update(`小屋已换成${name}风格。`); });
    items.append(button);
  }
}

function renderBoard(items) {
  items.replaceChildren();
  const input = document.createElement("input");
  input.placeholder = "写给好友的留言…";
  input.className = "chat-form";
  const send = document.createElement("button");
  send.className = "transaction";
  send.textContent = "留言";
  send.addEventListener("click", () => {
    const text = input.value.trim();
    if (!text) return;
    farm.messages.push({ text, day: farm.day });
    farm.messages = farm.messages.slice(-30);
    update("留言已写在农场留言板上。");
  });
  items.append(input, send);
  for (const message of farm.messages.slice().reverse()) {
    const line = document.createElement("p");
    line.textContent = `第 ${message.day} 天：${message.text}`;
    items.append(line);
  }
}

function renderForest(items) {
  renderPetDiscovery(items, ["fairy", "dino", "dog", "cat", "rabbit", "squirrel"]);
}

function renderSchool(items) {
  items.replaceChildren();
  const form = document.createElement("form");
  form.className = "school-qa";
  form.innerHTML = `<p>这里是谷雨农场学校。你可以询问游戏里的任何玩法。</p><div class="social-input-row"><input name="question" maxlength="120" placeholder="例如：怎么种菜？" required><button class="transaction">提问</button></div><p class="school-answer" role="status"></p>`;
  form.addEventListener("submit", (event) => { event.preventDefault(); const q = form.question.value.trim(); const has = (...words) => words.some((word) => q.includes(word)); let a = "我不确定这个问题，不想乱回答。请换一种问法，或询问：种田、钓鱼、动物、宠物、矿洞、厨房、天气、睡觉、好友。"; if (has("钓鱼", "钓", "池塘", "潜水", "美人鱼")) a = "池塘可以钓鱼，潜水还能抓到普通鱼，冬天下雪时水面结冰，不能钓鱼。"; else if (has("宠物", "领养", "森林", "雪山")) a = "森林和雪山可以寻找宠物，最多养 5 只，宠物屋里可以互动。"; else if (has("矿", "矿洞", "稿子")) a = "进入矿洞挖矿，越深层越容易找到金矿，还能用矿石升级稿子。"; else if (has("种", "作物", "播种", "浇水", "施肥")) a = "选择播种工具点击空田，晴天要浇水；施肥可以让成熟时间缩短 1 天。"; else if (has("动物", "牛", "鸡", "羊", "猪", "牛奶", "鸡蛋")) a = "农场等级会解锁牛、鸡、羊和猪，可以喂食、互动并收取动物产品。"; else if (has("厨房", "烹饪", "做饭")) a = "进入小屋左上角的厨房，用收获的作物和动物产品制作料理。"; else if (has("天气", "下雨", "下雪", "晴天")) a = "每天会随机天气；下雨不用浇水，冬天只有下雪，水塘会结冰。"; else if (has("睡觉", "床", "下一天")) a = "回到小屋上床可以进入下一天；上午 6 点到中午 12 点不能睡觉。"; else if (has("好友", "社交", "私聊", "聊天")) a = "取好角色名后可以搜索玩家、加好友、拜访农场、私聊和送礼物。"; form.querySelector(".school-answer").textContent = `老师：${a}`; });
  items.append(form);
}

function renderPetDiscovery(items, kinds) {
  items.replaceChildren();
  for (const kind of kinds) {
    const pet = pets[kind];
    const row = document.createElement("div");
    row.className = "facility-row";
    const owned = farm.pets.some((entry) => entry.kind === kind);
    row.innerHTML = `${art(kind, "pet-portrait")}<span class="item-text"><strong>${pet.name}</strong><small>${owned ? "已经在宠物队伍中" : pet.detail}</small></span>`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "transaction";
    button.textContent = owned ? "已领养" : "领养";
    button.disabled = owned || farm.pets.length >= 5;
    button.addEventListener("click", () => {
      if (farm.pets.length >= 5 || farm.pets.some((entry) => entry.kind === kind)) return;
      button.disabled = true;
      const avatar = outdoorMap.querySelector(".farmer");
      avatar?.classList.remove("catching-pet");
      void avatar?.offsetWidth;
      avatar?.classList.add("catching-pet");
      notify(`正在靠近${pet.name}，准备捕捉……`);
      setTimeout(() => {
      const companion = { kind, bond: 0, playedDay: 0 };
      farm.pets.push(companion);
      if (!farm.pet) farm.pet = companion;
      avatar?.classList.remove("catching-pet");
      update(`领养了${pet.name}，它会和其他宠物一起守护农田。`);
      }, 900);
    });
    row.append(button);
    items.append(row);
  }
}

function renderFishTank(items) {
  items.replaceChildren();
  const tank = document.createElement("p");
  tank.className = "chest-empty";
  tank.textContent = farm.fishTank.length ? `鱼缸里有：${farm.fishTank.map((id) => fish[id].name).join("、")}` : "鱼缸还是空的，去池塘钓几条鱼吧。";
  items.append(tank);
  for (const [id, item] of Object.entries(fish)) {
    const row = document.createElement("div");
    row.className = "facility-row";
    const stock = farm.produce[id];
    row.innerHTML = `${art(id)}<span class="item-text"><strong>${item.name}</strong><small>仓库 ${stock} · 鱼缸 ${farm.fishTank.filter((fishId) => fishId === id).length}</small></span>`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "transaction";
    button.textContent = "放入鱼缸";
    button.disabled = !stock || farm.fishTank.length >= 6;
    button.addEventListener("click", () => {
      if (!farm.produce[id] || farm.fishTank.length >= 6) return;
      farm.produce[id]--;
      farm.fishTank.push(id);
      update(`把 1 条${item.name}放进了鱼缸。`);
    });
    row.append(button);
    items.append(row);
  }
}

function renderForge(items) {
  const focused = items.contains(document.activeElement);
  const level = farm.pickaxeLevel;
  const tier = pickaxeTiers[level - 1];
  const next = pickaxeTiers[level];
  const current = document.createElement("div");
  current.className = "forge-level";
  current.innerHTML = `${art("pickaxe")}<strong>${level} 级镐子 · 金矿出现率 ${tier.gold}%</strong>`;
  items.replaceChildren(current);
  if (!next) {
    const complete = document.createElement("p");
    complete.className = "chest-empty";
    complete.textContent = "镐子已升到最高等级。";
    items.append(complete);
    if (focused) dialog.querySelector(".close").focus();
    return;
  }

  const materials = document.createElement("div");
  materials.className = "forge-materials";
  for (const [id, amount] of Object.entries(next.materials)) {
    const line = document.createElement("p");
    const stock = farm.produce[id];
    line.classList.toggle("material-short", stock < amount);
    line.textContent = `${ores[id].name} × ${amount}（仓库有 ${stock}）`;
    materials.append(line);
  }
  const upgrade = document.createElement("button");
  upgrade.type = "button";
  upgrade.className = "transaction";
  upgrade.textContent = `升到 ${level + 1} 级 · 金矿出现率 ${next.gold}%`;
  upgrade.disabled = Object.entries(next.materials).some(([id, amount]) => farm.produce[id] < amount);
  upgrade.addEventListener("click", upgradePickaxe);
  items.append(materials, upgrade);
  if (focused) (upgrade.disabled ? dialog.querySelector(".close") : upgrade).focus();
}

function upgradePickaxe() {
  const next = pickaxeTiers[farm.pickaxeLevel];
  if (!next || Object.entries(next.materials).some(([id, amount]) => farm.produce[id] < amount)) return;
  animateFacilityWork("forge", "forge", "正在强化镐子…", () => {
    for (const [id, amount] of Object.entries(next.materials)) farm.produce[id] -= amount;
    farm.pickaxeLevel++;
    update(`镐子升到 ${farm.pickaxeLevel} 级，挖到金矿的概率提高到 ${next.gold}%。`);
  });
}

const chestCategories = [
  { key: "produce", title: "仓库", items: sellableItems, suffix: "" },
  { key: "seeds", title: "种子袋", items: crops, suffix: "种子" },
  { key: "meals", title: "餐柜", items: recipes, suffix: "" },
];

function renderChest(items) {
  const focused = items.contains(document.activeElement) ? document.activeElement.dataset.transfer : null;
  items.replaceChildren();
  let nextFocus = null;
  for (const { key, title, items: catalog, suffix } of chestCategories) {
    const listing = Object.entries(catalog).filter(([id]) => farm[key][id] || farm.chest[key][id]);
    if (!listing.length) continue;
    const heading = document.createElement("h3");
    heading.className = "chest-heading";
    heading.textContent = title;
    items.append(heading);
    for (const [id, item] of listing) {
      const name = item.name + suffix;
      const row = document.createElement("div");
      row.className = "facility-row chest-row";
      row.innerHTML = `${art(id)}<span class="item-text"><strong>${name}</strong><small>${title} ${farm[key][id]} · 箱内 ${farm.chest[key][id]}</small></span>`;
      const controls = document.createElement("div");
      controls.className = "chest-actions";
      for (const storing of [true, false]) {
        const button = document.createElement("button");
        const source = storing ? farm[key] : farm.chest[key];
        button.className = "transaction";
        button.type = "button";
        button.dataset.transfer = `${key}:${id}:${storing}`;
        button.textContent = storing ? "存 1 份" : "取 1 份";
        button.setAttribute("aria-label", `${button.textContent}${name}`);
        button.disabled = !source[id];
        button.addEventListener("click", () => transferChestItem(key, id, storing, name));
        controls.append(button);
      }
      row.append(controls);
      items.append(row);
      if (focused?.startsWith(`${key}:${id}:`)) {
        const available = Array.from(controls.children).filter((button) => !button.disabled);
        nextFocus = available.find((button) => button.dataset.transfer === focused) ?? available[0];
      }
    }
  }
  if (!items.childElementCount) {
    const empty = document.createElement("p");
    empty.className = "chest-empty";
    empty.textContent = "这里还没有可以存取的物品。";
    items.append(empty);
  }
  if (focused) (nextFocus ?? dialog.querySelector(".close")).focus();
}

function transferChestItem(key, id, storing, name) {
  const inventory = farm[key];
  const chest = farm.chest[key];
  const from = storing ? inventory : chest;
  const to = storing ? chest : inventory;
  if (!from[id] || to[id] >= Number.MAX_SAFE_INTEGER) return;
  from[id]--;
  to[id]++;
  update(storing ? `存入 1 份${name}。` : `取出 1 份${name}。`);
}

function renderPetHouse(items) {
  items.replaceChildren();
  const choices = farm.pets?.length ? farm.pets.map((entry) => entry.kind) : Object.keys(pets);
  for (const kind of choices) {
    const pet = pets[kind];
    const companion = farm.pets?.find((entry) => entry.kind === kind) || farm.pet;
    const card = document.createElement("div");
    card.className = "pet-card";
    const details = companion ? `守护农田 · 默契 ${companion.bond} / 5` : pet.detail;
    card.innerHTML = `${art(kind, "pet-portrait")}<div class="item-text"><strong>${pet.name}</strong><small>${details}</small></div>`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "transaction";
    button.textContent = companion ? "陪它玩" : "选择";
    button.setAttribute("aria-label", companion ? `陪${pet.name}玩` : `选择${pet.name}`);
    button.addEventListener("click", () => {
      if (!companion) {
        farm.pet = { kind, bond: 0, playedDay: 0 };
        farm.pets = [farm.pet];
        update(`${pet.name}住进了宠物屋，开始帮你守田！`);
        return;
      }
      animateFacilityWork("pet", kind, `正在跟${pet.name}玩…`, () => {
        const grewCloser = companion.playedDay !== farm.day && companion.bond < 5;
        companion.playedDay = farm.day;
        if (grewCloser) companion.bond++;
        if (grewCloser && kind === "fairy" && companion.bond >= 5) {
          const done = fairyFarmWork();
          companion.bond = 0;
          update(`小精灵完成了农田工作：${done}，默契度已重置。全程没有消耗体力！`);
          return;
        }
        if (grewCloser && kind === "cat" && companion.bond >= 5) {
          const fishIds = Object.keys(fish);
          for (let i = 0; i < 3; i++) {
            const caught = fishIds[Math.floor(Math.random() * fishIds.length)];
            farm.produce[caught]++;
          }
          companion.bond = 0;
          update("小猫随机抓来了 3 条鱼，默契度已重置！");
          return;
        }
        update(grewCloser ? `和${pet.name}玩得很开心，默契增加了 1 点！` : `${pet.name}高兴地跳了起来！`);
      });
    });
    card.append(button);
    if (companion) {
      const release = document.createElement("button");
      release.type = "button";
      release.className = "transaction";
      release.textContent = "放生";
      release.addEventListener("click", () => releasePet(kind));
      card.append(release);
    }
    items.append(card);
  }
}

function releasePet(kind) {
  if (!farm.pets?.length) return;
  farm.pets = farm.pets.filter((pet) => pet.kind !== kind);
  farm.pet = farm.pets[0] ?? null;
  update(`已放生${pets[kind].name}。现在可以去寻找新的宠物。`);
}

function fairyFarmWork() {
  let harvested = 0;
  for (let i = 0; i < farm.land.length; i++) {
    const plant = farm.land[i];
    if (!plant) continue;
    const crop = crops[plant.crop];
    if (plant.age >= crop.days) {
      farm.produce[plant.crop]++;
      farm.harvested++;
      farm.xp += crop.xp;
      farm.land[i] = null;
      harvested++;
    } else if (!plant.watered && farm.weather !== "rain") plant.watered = true;
  }
  return `收获 ${harvested} 株作物并浇好了其他田地`;
}

function canCook(ingredients) {
  return Object.entries(ingredients).every(([id, amount]) => farm.produce[id] >= amount);
}

function renderKitchen(items) {
  const focusedAction = items.contains(document.activeElement) ? document.activeElement.dataset.action : null;
  const guide = document.createElement("section");
  guide.className = "kitchen-guide";
  guide.innerHTML = `
    <h3>厨房操作说明书</h3>
    <ol>
      <li>收获作物或在牧场收取牛奶、鸡蛋，食材会进入仓库。</li>
      <li>农场升级会解锁更多食谱。查看食谱所需数量，食材够了再点「烹饪」。</li>
      <li>体力未满时，点「吃一份」恢复体力，最多恢复到 ${energyLimit(farm.level)} 点。</li>
    </ol>`;
  items.replaceChildren(guide);

  for (const [id, recipe] of Object.entries(recipes)) {
    const locked = recipe.level > farm.level;
    const row = document.createElement("section");
    row.className = "recipe";
    const ingredients = Object.entries(recipe.ingredients).map(([ingredient, amount]) => {
      const stock = farm.produce[ingredient];
      const shortage = stock < amount ? ' class="ingredient-short"' : "";
      return `<span${shortage}>${sellableItems[ingredient].name} × ${amount}（库存 ${stock}）</span>`;
    }).join(" · ");
    row.innerHTML = `${art(id)}<div><h3>${recipe.name}${locked ? ` · ${recipe.level} 级解锁` : ""}</h3><p>${locked ? "提升农场等级后解锁" : ingredients}</p><p>餐柜 ${farm.meals[id]} 份 · 恢复 ${recipe.energy} 体力</p></div>`;
    const controls = document.createElement("div");
    controls.className = "recipe-actions";
    const actions = [
      { id: "cook", label: locked ? "未解锁" : "烹饪", disabled: locked || !canCook(recipe.ingredients), run: () => cookMeal(id) },
      { id: "eat", label: "吃一份", disabled: locked || !farm.meals[id] || farm.energy >= energyLimit(farm.level), run: () => eatMeal(id) },
    ];
    for (const action of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "transaction";
      button.dataset.action = `${id}-${action.id}`;
      button.textContent = action.label;
      button.setAttribute("aria-label", `${action.label}${recipe.name}`);
      button.disabled = action.disabled;
      button.addEventListener("click", action.run);
      controls.append(button);
    }
    row.append(controls);
    items.append(row);
    if (focusedAction?.startsWith(`${id}-`)) {
      const available = [...controls.children].filter((button) => !button.disabled);
      const nextFocus = available.find((button) => button.dataset.action === focusedAction)
        ?? available[0] ?? dialog.querySelector(".close");
      nextFocus.focus();
    }
  }
}

function cookMeal(id) {
  const recipe = recipes[id];
  if (recipe.level > farm.level) return notify(`农场升到 ${recipe.level} 级后才能制作${recipe.name}。`);
  if (!canCook(recipe.ingredients)) return;
  animateFacilityWork("cook", "pot", `正在搅拌${recipe.name}…`, () => {
    for (const [ingredient, amount] of Object.entries(recipe.ingredients)) {
      farm.produce[ingredient] -= amount;
    }
    farm.meals[id]++;
    update(`做好了 1 份${recipe.name}，已放进餐柜。`);
  }, id);
}

function eatMeal(id) {
  if (facilityWork || !farm.meals[id] || farm.energy >= energyLimit(farm.level)) return;
  const recipe = recipes[id];
  if (recipe.level > farm.level) return notify(`农场升到 ${recipe.level} 级后才能食用${recipe.name}。`);
  const restored = Math.min(energyLimit(farm.level) - farm.energy, recipe.energy);
  farm.meals[id]--;
  farm.energy += restored;
  update(`吃了${recipe.name}，恢复了 ${restored} 点体力。`);
}

function renderPasture(items) {
  const focusedAction = items.contains(document.activeElement) ? document.activeElement.dataset.action : null;
  items.replaceChildren();
  for (const [id, animal] of Object.entries(animals)) {
    const pen = farm.pasture[id];
    if (animal.level > farm.level) continue;
    const product = animal.product === "coin" ? "金币" : animalGoods[animal.product].name;
    const unfed = pen.count - pen.fed;
    const card = document.createElement("section");
    card.className = "pasture-card";
    card.innerHTML = `${art(id, "animal-portrait")}<div><h3>${animal.name} · ${pen.count}${animal.unit}</h3><p>今日已喂 ${pen.fed} / ${pen.count}<br>待收取${product} × ${pen.ready}<br>亲密度 ${pen.bond} / 5</p></div>`;
    const controls = document.createElement("div");
    controls.className = "pasture-actions";
    const actions = [
      { id: "feed", label: unfed ? `喂食 · ${unfed} 体力` : "今日已喂", disabled: !unfed || farm.energy < unfed, run: () => feedAnimals(id) },
      { id: "collect", label: `收${product}`, disabled: !pen.ready, run: () => collectAnimalGoods(id) },
      { id: "bond", label: pen.bond >= 5 ? "亲密度已满" : "互动", disabled: pen.playedDay === farm.day || pen.bond >= 5, run: () => playWithAnimal(id) },
      { id: "buy", label: pen.count >= animal.capacity ? "栏舍已满" : `添养 · ${animal.cost} 金币`, disabled: pen.count >= animal.capacity || farm.coins < animal.cost, run: () => buyAnimal(id) },
      { id: "sell", label: `出售 · ${Math.floor(animal.cost / 2)} 金币`, disabled: !pen.count, run: () => sellAnimal(id) },
    ];
    for (const action of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = action.id === "buy" ? "transaction animal-buy" : "transaction";
      button.dataset.action = `${id}-${action.id}`;
      button.textContent = action.label;
      button.disabled = action.disabled;
      button.addEventListener("click", action.run);
      controls.append(button);
    }
    card.append(controls);
    items.append(card);
    if (focusedAction?.startsWith(`${id}-`)) {
      const enabledButtons = [...controls.children].filter((button) => !button.disabled);
      const nextFocus = enabledButtons.find((button) => button.dataset.action === focusedAction)
        ?? enabledButtons[0] ?? dialog.querySelector(".close");
      nextFocus.focus();
    }
  }
}

function playWithAnimal(id) {
  const pen = farm.pasture[id];
  const animal = animals[id];
  if (!pen || !pen.count || pen.playedDay === farm.day) return;
  animateFacilityWork("pet", id, `正在和${animal.name}互动…`, () => {
    pen.playedDay = farm.day;
    pen.bond++;
    if (pen.bond >= 5 && pen.count < animal.capacity) {
      pen.count++;
      pen.bond = 0;
      farm.coins++;
      update(`和${animal.name}的亲密度满了！新增 1 只${animal.name}，亲密度已重置，并获得 1 金币。`);
    } else update(`和${animal.name}互动成功，亲密度增加 1 点。`);
  });
}

function sellAnimal(id) {
  const pen = farm.pasture[id];
  const animal = animals[id];
  if (!pen?.count) return;
  pen.count--;
  pen.fed = Math.min(pen.fed, pen.count);
  if (!pen.count) {
    pen.fed = 0;
    pen.ready = 0;
    pen.readyAge = 0;
    pen.bond = 0;
  }
  farm.coins += Math.floor(animal.cost / 2);
  update(`出售了 1 只${animal.name}，获得 ${Math.floor(animal.cost / 2)} 金币。`);
}

function feedAnimals(id) {
  if (harvestPending) return notify("上一份收成还在确认，请稍等。");
  const pen = farm.pasture[id];
  const unfed = pen.count - pen.fed;
  if (!unfed || farm.energy < unfed) return;
  const animal = animals[id];
  animateFacilityWork("feed", id, `正在给${animal.name}撒饲料…`, () => {
    farm.energy -= unfed;
    pen.fed += unfed;
    update(`${animal.name}吃饱了，明天可以来收取${animalGoods[animal.product].name}。`);
  });
}

function collectAnimalGoods(id) {
  const pen = farm.pasture[id];
  if (!pen.ready) return;
  const product = animals[id].product;
  const amount = pen.ready;
  const name = animalGoods[product].name;
  animateFacilityWork("collect", product, `正在拿起${name}…`, () => {
    if (product === "coin") farm.coins += amount * 20;
    else farm.produce[product] += amount;
    pen.ready = 0;
    pen.readyAge = 0;
    update(product === "coin" ? `收了 ${amount} 份猪产金币，获得 ${amount * 20} 金币。` : `收了 ${amount} 份${name}，已放入仓库。`);
  });
}

function buyAnimal(id) {
  const pen = farm.pasture[id];
  const animal = animals[id];
  if (facilityWork || pen.count >= animal.capacity || farm.coins < animal.cost) return;
  farm.coins -= animal.cost;
  pen.count++;
  update(`牧场多了 1 ${animal.unit}${animal.name}。`);
}

function clearFacilityWork() {
  if (!facilityWork) return;
  clearTimeout(facilityWork.poseTimer);
  clearTimeout(facilityWork.finishTimer);
  facilityWork = null;
  workPreview.hidden = true;
  delete workPreview.dataset.action;
  delete workPreview.dataset.phase;
  delete dialog.dataset.working;
}

function animateFacilityWork(action, prop, message, commit, result) {
  if (facilityWork || !dialog.open) return;
  const appearance = farm.character ?? "boy";
  const character = workPreview.querySelector(".work-character");
  const isCooking = action === "cook";
  const isCollecting = action === "collect";
  character.src = sprites[`${appearance}-${isCollecting ? "bend" : "hold"}`];
  workPreview.querySelector(".work-prop").src = sprites[prop];
  if (result) workPreview.querySelector(".work-result").src = sprites[result];
  document.querySelector("#facility-action-label").textContent = message;
  workPreview.dataset.action = action;
  workPreview.hidden = false;
  dialog.dataset.working = action;
  facilityWork = {
    poseTimer: setTimeout(() => {
      character.src = sprites[`${appearance}-${action === "feed" ? "bend" : "lift"}`];
      if (isCooking) workPreview.dataset.phase = "ready";
    }, isCooking ? 630 : 215),
    finishTimer: setTimeout(() => {
      clearFacilityWork();
      if (dialog.open) commit();
    }, isCooking ? 930 : 720),
  };
}

function transact(id) {
  if (facilityMode === "market") {
    const crop = crops[id];
    if (crop.level > farm.level || farm.coins < crop.cost) return;
    farm.coins -= crop.cost;
    farm.seeds[id]++;
    update(`买了 1 份${crop.name}种子。`);
  } else {
    if (!farm.produce[id]) return;
    const item = sellableItems[id];
    farm.produce[id]--;
    farm.coins += item.price;
    update(`卖出 1 份${item.name}，获得 ${item.price} 金币。`);
  }
}

function setFishingStage(stage, label) {
  fishingStage = stage;
  fishingLabel = label;
  renderPond();
}

function renderPond() {
  const frozen = farm.weather === "snow";
  pond.disabled = frozen;
  pond.dataset.stage = frozen ? "frozen" : fishingStage;
  pondLabel.textContent = frozen ? "池塘结冰" : fishingLabel;
  pond.title = frozen ? "池塘结冰，今天不能钓鱼" : "抛竿消耗 2 点体力";
}

function resetFishing() {
  clearTimeout(fishingTimer);
  setFishingStage("ready", "池塘钓鱼");
}

farmer.register(pond, () => {
  if (harvestPending) return notify("上一份收成还在确认，请稍等。");
  if (farm.weather === "snow") return;
  if (fishingStage === "waiting" || fishingStage === "reeling") return;
  if (fishingStage === "bite") {
    const roll = Math.random();
    const id = roll < .55 ? "crucian" : roll < .87 ? "perch" : "carp";
    if (farmer.work("reel", pond, () => {
      resetFishing();
      farm.produce[id]++;
      update(`钓到一条${fish[id].name}，已放入仓库！`);
    }, sprites[id], resetFishing)) {
      clearTimeout(fishingTimer);
      setFishingStage("reeling", "正在收竿…");
    }
    return;
  }

  if (farm.energy < fishingCost) return notify("抛竿需要 2 点体力，休息后再来吧。");
  farmer.work("cast", pond, () => {
    farm.energy -= fishingCost;
    setFishingStage("waiting", "等鱼咬钩…");
    update("鱼线抛好了。等池塘按钮亮起，再点一次收竿。");
    fishingTimer = setTimeout(() => {
      setFishingStage("bite", "咬钩了！收竿");
      notify("鱼咬钩了！点击池塘按钮收竿。");
      fishingTimer = setTimeout(() => {
        resetFishing();
        notify("鱼游走了。再抛一竿试试吧。");
      }, 4500);
    }, 1600 + Math.random() * 1700);
  });
});

document.querySelectorAll("[data-open]").forEach((button) => {
  const mode = button.dataset.open;
  const open = () => {
    currentFarmer().cancel();
    facilityMode = mode;
    toast.classList.remove("visible");
    renderFacility();
    dialog.showModal();
  };
  if (mode === "kitchen" || mode === "storage" || mode === "forge" || mode === "shop" || mode === "fishtank" || mode === "decorate" || mode === "board") {
    houseFarmer.register(button, open);
  } else if (mode === "pasture" || mode === "pet" || mode === "forest" || mode === "snowmountain") {
    farmer.register(button, open);
  } else {
    button.addEventListener("click", open);
  }
});
dialog.addEventListener("close", () => {
  clearFacilityWork();
  toast.classList.remove("visible");
  document.body.append(toast);
});
function showScene(id) {
  currentFarmer().cancel();
  sceneId = id;
  for (const name of Object.keys(scenes)) {
    document.querySelector(`#${name}-scene`).hidden = name !== sceneId;
  }
  document.querySelector("#go-home").hidden = sceneId !== "outdoor";
  document.querySelector("#location-title").textContent = scenes[sceneId].title;
  currentFarmer().refresh();
  playerMap().focus();
}

farmer.register(homeEntry, () => showScene("home"));
houseFarmer.register(document.querySelector("#home-exit"), () => { showScene("outdoor"); if (farm.weather === "rain") rainShowerRequired = true; });
document.querySelector("#go-home").addEventListener("click", () => homeEntry.click());
farmer.register(document.querySelector("#mine-entry"), () => showScene("mine"));
mineFarmer.register(document.querySelector("#mine-exit"), () => showScene("outdoor"));

const mineRocks = Array.from({ length: mineSiteCount }, (_, index) => {
  const rock = document.createElement("button");
  rock.type = "button";
  rock.className = "mine-rock";
  rock.innerHTML = art("rock");
  document.querySelector("#mine-rocks").append(rock);
  mineFarmer.register(rock, () => mineOre(index));
  return rock;
});

document.querySelector("#ore-values").textContent = Object.values(ores)
  .map(({ name, price }) => `${name} ${price} 金币`).join(" · ");

function renderMine() {
  document.querySelector("#mine-count").textContent = `第 ${farm.mineDepth} 层 · 可采矿脉 ${mineSiteCount - farm.minedSites.length} / ${mineSiteCount}`;
  const goldChance = mineGoldChance(farm.mineDepth, farm.pickaxeLevel);
  document.querySelector("#mine-pickaxe").textContent =
    `${farm.pickaxeLevel} 级镐子 · 本层金矿出现率 ${goldChance}%（每下潜一层 +2%）`;
  for (const [index, rock] of mineRocks.entries()) {
    rock.disabled = farm.minedSites.includes(index);
    rock.setAttribute("aria-label", `第 ${index + 1} 处矿脉，${rock.disabled ? "今天已采" : "可挖矿"}`);
    rock.title = rock.disabled ? "睡一晚后可以再挖" : "挖矿，消耗 2 点体力";
  }
}

document.querySelector("#mine-descend").addEventListener("click", () => {
  if (sceneId !== "mine" || harvestPending) return;
  farm.mineDepth++;
  farm.minedSites = [];
  saveFarm();
  renderMine();
  notify(`已下潜到第 ${farm.mineDepth} 层，金矿出现率提高到 ${mineGoldChance(farm.mineDepth, farm.pickaxeLevel)}%。`);
});

function mineOre(index) {
  if (sceneId !== "mine" || harvestPending || farm.minedSites.includes(index)) return;
  if (farm.energy < miningCost) return notify("挖矿需要 2 点体力，休息后再来吧。");
  const oreId = rollOre(Math.random(), farm.pickaxeLevel, farm.mineDepth);
  const ore = ores[oreId];
  mineFarmer.work("mine", mineRocks[index], () => {
    farm.minedSites.push(index);
    farm.energy -= miningCost;
    farm.produce[oreId]++;
    update(`挖到了 1 份${ore.name}，已放入仓库。售价 ${ore.price} 金币。`);
  }, sprites[oreId]);
}

function mineGoldChance(depth, level) {
  return Math.min(85, pickaxeTiers[level - 1].gold + Math.max(0, depth - 1) * 2);
}

function rollOre(roll, level, depth = 1) {
  const { gold, silver } = pickaxeTiers[level - 1];
  const goldChance = mineGoldChance(depth, level);
  if (roll >= (100 - goldChance) / 100) return "gold";
  return roll >= (100 - gold - silver) / 100 ? "silver" : "copper";
}

houseFarmer.register(bed, () => {
  if (sceneId !== "home" || sleepTimer !== null) return;
  if (gameMinutes >= 360 && gameMinutes < 720) return notify("现在是白天，上午 6 点到中午 12 点不能睡觉进入下一天。");
  if (farm.weather === "rain" && rainShowerRequired) return notify("今天下过雨，出门回来后要先去卫生间洗澡，才能上床。🚿");
  if (harvestPending) return notify("上一份收成还在确认，请稍等。");
  houseFarmer.cancel();
  homeMap.classList.add("sleeping");
  notify("上床休息，睡到明天。");
  sleepTimer = setTimeout(() => {
    sleepTimer = null;
    homeMap.classList.remove("sleeping");
    advanceDay();
  }, 850);
});

function advanceDay() {
  resetFishing();
  let grown = 0;
  for (const plant of farm.land) {
    if (plant?.watered) {
      if (!isReady(plant)) {
        plant.age = Math.min(crops[plant.crop].days, plant.age + 1);
        grown++;
      }
      plant.watered = false;
    }
  }
  const produced = [];
  const grownAnimals = [];
  for (const [id, pen] of Object.entries(farm.pasture)) {
    if (pen.fed) {
      pen.ready += pen.fed;
      produced.push(`${pen.fed} 份${animals[id].product === "coin" ? "金币" : animalGoods[animals[id].product].name}`);
      pen.fed = 0;
    }
    if (pen.ready) pen.readyAge = (pen.readyAge || 0) + 1;
    if (pen.readyAge >= 2 && pen.ready >= 2 && pen.count < animals[id].capacity) {
      pen.ready -= 2;
      pen.readyAge = pen.ready ? pen.readyAge : 0;
      pen.count++;
      grownAnimals.push(animals[id].name);
    }
  }
  farm.day++;
  farm.minedSites = [];
  farm.weather = chooseWeather(farm.day);
  waterWithRain(farm);
  farm.energy = energyLimit(farm.level);
  const changes = [];
  if (grown) changes.push(`${grown} 株作物长大了`);
  if (produced.length) changes.push(`牧场有${produced.join("和")}可收取`);
  if (grownAnimals.length) changes.push(`${grownAnimals.join("和")}的产品放太久，转化成了新的动物`);
  update(`第 ${farm.day} 天，${weatherInfo[farm.weather].name}。${changes.length ? changes.join("，") : "体力已恢复"}。`);
}
reward.addEventListener("click", () => {
  if (farm.harvested < 3 || farm.claimed) return;
  farm.claimed = true;
  farm.coins += 60;
  update("田间手记奖励已领取，获得 60 金币。");
});
window.addEventListener("keydown", (event) => {
  if (event.target?.closest?.("input, textarea, [contenteditable]")) return;
  if (sceneId !== "outdoor" || modalOpen() || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  const tool = /^[1-4]$/.test(event.key) ? tools[Number(event.key) - 1] : null;
  if (tool) selectTool(tool.id);
});

render();
if (saveNeedsMigration) saveFarm();
