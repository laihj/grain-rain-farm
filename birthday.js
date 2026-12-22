"use strict";

{
  const firstYear = 2026;
  const month = 12;
  const day = 18;
  const reward = Object.freeze({ coins: 80, berrySeeds: 3 });
  const calendar = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai", year: "numeric", month: "numeric", day: "numeric",
  });

  function dateKey(now = new Date()) {
    const parts = Object.fromEntries(calendar.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
    return parts.year * 10000 + parts.month * 100 + parts.day;
  }

  function anniversary(year) {
    return year * 10000 + month * 100 + day;
  }

  function giftYears(joined, delivered, today = dateKey()) {
    const years = [];
    const first = Math.max(firstYear, Math.floor(joined / 10000));
    for (let year = first; anniversary(year) <= today; year++) {
      if (anniversary(year) >= joined && !delivered.includes(year)) years.push(year);
    }
    return years;
  }

  const birthday = Object.freeze({ firstYear, anniversary, dateKey, giftYears, reward });
  if (typeof module === "object" && module.exports) module.exports = birthday;
  else globalThis.farmBirthday = birthday;
}
