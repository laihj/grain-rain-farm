"use strict";

{
  const crops = {
    wheat: { name: "小麦", days: 1, cost: 8, price: 16, xp: 4, level: 1 },
    carrot: { name: "胡萝卜", days: 2, cost: 14, price: 33, xp: 8, level: 1 },
    berry: { name: "草莓", days: 3, cost: 21, price: 54, xp: 12, level: 1 },
    corn: { name: "玉米", days: 3, cost: 22, price: 49, xp: 16, level: 2 },
    tomato: { name: "番茄", days: 4, cost: 30, price: 68, xp: 22, level: 3 },
    pumpkin: { name: "南瓜", days: 5, cost: 42, price: 96, xp: 30, level: 4 },
  };

  const upgrades = [
    { level: 2, xp: 30, cost: 80, seed: "corn" },
    { level: 3, xp: 90, cost: 150, seed: "tomato" },
    { level: 4, xp: 175, cost: 240, seed: "pumpkin" },
  ];

  const fields = [
    { columns: 4, rows: 3, energy: 20 },
    { columns: 4, rows: 4, energy: 25 },
    { columns: 5, rows: 4, energy: 30 },
    { columns: 6, rows: 4, energy: 35 },
  ];
  const plotCount = (level) => fields[level - 1].columns * fields[level - 1].rows;
  const rules = { crops, upgrades, fields, plotCount, maxLevel: fields.length };
  if (typeof module === "object" && module.exports) module.exports = rules;
  else globalThis.farmRules = rules;
}
