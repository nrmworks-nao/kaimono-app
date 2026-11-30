// アプリのバージョン（ファイルを直したら、ここの数字と日付を変える）
const APP_VERSION = "1.5.0";
const APP_UPDATED = "2026-11-30";

// 保存するときの名前
const CART_KEY = "kaimono-cart"; // かごの中身
const HISTORY_KEY = "kaimono-history"; // 買い物の履歴
const BUDGET_KEY = "kaimono-budget"; // 予算
const THEME_KEY = "kaimono-theme"; // 画面の色（light か dark）

// 保存されたものがあれば読み込む
let cart = loadData(CART_KEY);
let history = loadData(HISTORY_KEY);
let budget = loadBudget();

// 画面の部品を取得する
const form = document.getElementById("itemForm");
const nameInput = document.getElementById("itemName");
const priceInput = document.getElementById("itemPrice");
const countInput = document.getElementById("itemCount");
const cartList = document.getElementById("cartList");
const totalText = document.getElementById("total");
const storeInput = document.getElementById("storeName");
const finishButton = document.getElementById("finishButton");
const historyList = document.getElementById("historyList");
const compareSelect = document.getElementById("compareSelect");
const compareTable = document.getElementById("compareTable");
const compareCanvas = document.getElementById("compareChart");
const priceCamera = document.getElementById("priceCamera");
const cameraMessage = document.getElementById("cameraMessage");
const priceCandidates = document.getElementById("priceCandidates");
const budgetForm = document.getElementById("budgetForm");
const dayBudgetInput = document.getElementById("dayBudget");
const monthBudgetInput = document.getElementById("monthBudget");
const dayBudgetText = document.getElementById("dayBudgetText");
const monthBudgetText = document.getElementById("monthBudgetText");
const themeButton = document.getElementById("themeButton");

// 表示中のグラフ（まだ描いていないときは null）
let chart = null;

// 保存されているデータを読み込む
function loadData(key) {
  const saved = localStorage.getItem(key);
  if (saved === null) {
    return []; // まだ何も保存されていない
  }
  return JSON.parse(saved); // 文字列を配列に戻す
}

// データを保存する
function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data)); // 配列を文字列にして保存
}

// 今ダークモードかどうかを調べる
function isDarkMode() {
  return document.documentElement.classList.contains("dark");
}

// 画面の色を切り替える（theme は "light" か "dark"）
function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
    themeButton.textContent = "☀️ ライト"; // 押すとライトモードになる
  } else {
    document.documentElement.classList.remove("dark");
    themeButton.textContent = "🌙 ダーク"; // 押すとダークモードになる
  }
}

// 切り替えボタンが押されたときの処理
themeButton.addEventListener("click", function () {
  const nextTheme = isDarkMode() ? "light" : "dark";

  localStorage.setItem(THEME_KEY, nextTheme); // 次に開いたときのために保存する
  applyTheme(nextTheme);
  showCompare(); // グラフの色も合わせて描き直す
});

// 保存されている予算を読み込む（まだなければ、どちらも0円＝未設定）
function loadBudget() {
  const saved = localStorage.getItem(BUDGET_KEY);
  if (saved === null) {
    return { day: 0, month: 0 };
  }
  return JSON.parse(saved);
}

// 今日の日付を「2026-11-23」の形で作る
function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// かごの合計金額を計算する
function getTotal(items) {
  let total = 0;
  items.forEach(function (item) {
    total += item.price * item.count;
  });
  return total;
}

// 使った金額を計算する
// 「2026-11-30」を渡すとその日の分、「2026-11」を渡すとその月の分を合計する
function getSpent(datePrefix) {
  let spent = getTotal(cart); // 今かごに入っている分も数える

  history.forEach(function (record) {
    if (record.date.startsWith(datePrefix)) {
      spent += record.total;
    }
  });

  return spent;
}

// 使った金額と予算を1行分表示する
function showBudgetRow(textElement, spent, limit) {
  textElement.classList.remove("over");

  // 予算が設定されていないとき
  if (limit === 0) {
    textElement.textContent = spent.toLocaleString() + "円（予算は未設定）";
    return;
  }

  const rest = limit - spent; // 残り

  if (rest >= 0) {
    textElement.textContent =
      spent.toLocaleString() + "円 / " + limit.toLocaleString() + "円　残り " + rest.toLocaleString() + "円";
  } else {
    textElement.textContent =
      spent.toLocaleString() + "円 / " + limit.toLocaleString() + "円　" + (-rest).toLocaleString() + "円オーバー";
    textElement.classList.add("over"); // 予算を超えたら赤字にする
  }
}

// 今日と今月の、使った金額と予算を表示する
function showBudget() {
  const today = getToday(); // 例「2026-11-30」
  const thisMonth = today.slice(0, 7); // 例「2026-11」

  showBudgetRow(dayBudgetText, getSpent(today), budget.day);
  showBudgetRow(monthBudgetText, getSpent(thisMonth), budget.month);
}

// 「予算を保存する」が押されたときの処理
budgetForm.addEventListener("submit", function (event) {
  event.preventDefault(); // ページの再読み込みを止める

  // 空のままなら0円（未設定）として扱う
  budget = {
    day: Number(dayBudgetInput.value),
    month: Number(monthBudgetInput.value),
  };

  localStorage.setItem(BUDGET_KEY, JSON.stringify(budget));
  showBudget();
});

// 「かごに入れる」が押されたときの処理
form.addEventListener("submit", function (event) {
  event.preventDefault(); // ページの再読み込みを止める

  // 入力された内容から商品を1つ作る
  const item = {
    name: nameInput.value,
    price: Number(priceInput.value),
    count: Number(countInput.value),
  };

  cart.push(item); // かごに追加する
  showCart(); // 画面を更新する

  // 入力欄を空に戻す
  nameInput.value = "";
  priceInput.value = "";
  countInput.value = "1";
  nameInput.focus();
});

// 「買い物を記録する」が押されたときの処理
finishButton.addEventListener("click", function () {
  if (cart.length === 0) {
    return; // かごが空なら何もしない
  }

  // 今回の買い物を1件の記録にまとめる
  const record = {
    date: getToday(),
    store: storeInput.value || "お店の名前なし",
    items: cart,
    total: getTotal(cart),
  };

  history.push(record); // 履歴に追加する
  saveData(HISTORY_KEY, history);

  cart = []; // かごを空にする
  storeInput.value = "";
  showCart();
  showHistory();
  showCompareOptions();
});

// 商品ではない行を見分けるための言葉
const SKIP_WORDS = ["合計", "小計", "税", "年", "月", "預", "釣", "点数", "現金", "ポイント"];

// 写真が選ばれた（撮影された）ときの処理
priceCamera.addEventListener("change", function () {
  const file = priceCamera.files[0];
  if (!file) {
    return; // 写真が選ばれなかった
  }

  cameraMessage.textContent = "読み取り中です…";
  priceCandidates.innerHTML = ""; // 前の結果を消す

  // 写真から日本語の文字を読み取る
  Tesseract.recognize(file, "jpn")
    .then(function (result) {
      showReadResult(result.data.text);
    })
    .catch(function () {
      cameraMessage.textContent = "読み取りに失敗しました。手入力してください。";
    });

  priceCamera.value = ""; // 同じ写真をもう一度選べるようにする
});

// 読み取った文字から「商品名＋金額」の行を探す
function findItems(text) {
  const items = [];

  text.split("\n").forEach(function (line) {
    // 「文字　空白　数字」で終わる行だけを対象にする
    const match = line.trim().match(/^(.+?)\s+[¥\\]?([\d,]+)\s*円?$/);
    if (match === null) {
      return;
    }

    const name = match[1].replace(/\s/g, ""); // 商品名（空白を取り除く）
    const price = Number(match[2].replace(/,/g, "")); // 金額（カンマを取り除く）

    // 合計や日付の行、数字だけの行は商品ではないので除く
    const isSkipLine = SKIP_WORDS.some(function (word) {
      return name.includes(word);
    });
    const isOnlyNumbers = /^[\d:\/\-.]+$/.test(name);

    if (isSkipLine || isOnlyNumbers || price <= 0) {
      return;
    }

    items.push({ name: name, price: price });
  });

  return items;
}

// 読み取った結果を画面に並べる
function showReadResult(text) {
  const items = findItems(text);

  // 商品の行が見つかったとき（レシートなど）
  if (items.length > 0) {
    cameraMessage.textContent = "内容を確認して、かごに入れてください";
    items.forEach(function (item) {
      addReadItemRow(item);
    });

    // お店の名前がまだ空なら、読み取った名前を入れる
    if (storeInput.value === "") {
      storeInput.value = findStoreName(text);
    }
    return;
  }

  // 商品の行がないときは、数字だけを候補にする（値札など）
  showPriceCandidates(text);
}

// 読み取った文字から、お店の名前を探す（最初に出てくる行を使う）
function findStoreName(text) {
  const lines = text.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // 空の行、短すぎる行、数字や記号だけの行は飛ばす
    const isOnlyNumbers = /^[\d\s:\/\-.,¥\\]+$/.test(line);
    if (line.length < 2 || isOnlyNumbers) {
      continue;
    }

    return line; // 最初に見つかった行をお店の名前にする
  }

  return ""; // 見つからなかった
}

// 読み取った商品を1行分表示する（商品名と金額は直せる）
function addReadItemRow(item) {
  const row = document.createElement("div");
  row.className = "read-item";

  const nameBox = document.createElement("input");
  nameBox.type = "text";
  nameBox.value = item.name;

  const priceBox = document.createElement("input");
  priceBox.type = "number";
  priceBox.value = item.price;

  const addButton = document.createElement("button");
  addButton.type = "button";
  addButton.textContent = "入れる";
  addButton.addEventListener("click", function () {
    // 直したあとの内容でかごに入れる
    cart.push({
      name: nameBox.value,
      price: Number(priceBox.value),
      count: 1,
    });
    showCart();
    row.remove(); // 入れた行は消す
  });

  row.appendChild(nameBox);
  row.appendChild(priceBox);
  row.appendChild(addButton);
  priceCandidates.appendChild(row);
}

// 読み取った文字から数字を探し、値段の候補のボタンを並べる
function showPriceCandidates(text) {
  // 日付などの行を除いてから、数字のかたまりを探す
  const lines = text.split("\n").filter(function (line) {
    return !line.includes("年") && !line.includes(":");
  });
  const found = lines.join(" ").replace(/,/g, "").match(/\d+/g) || [];

  // 重複と0を除いて、最大6個まで候補にする
  const candidates = [];
  found.forEach(function (value) {
    const number = Number(value);
    if (number > 0 && !candidates.includes(number) && candidates.length < 6) {
      candidates.push(number);
    }
  });

  if (candidates.length === 0) {
    cameraMessage.textContent = "数字を読み取れませんでした。手入力してください。";
    return;
  }

  cameraMessage.textContent = "値段を選んでください";

  candidates.forEach(function (number) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = number.toLocaleString() + "円";
    button.addEventListener("click", function () {
      priceInput.value = number; // 値段欄に入れる
      priceCandidates.innerHTML = "";
      cameraMessage.textContent = "";
    });
    priceCandidates.appendChild(button);
  });
}

// 比べる商品が選ばれたときの処理
compareSelect.addEventListener("change", function () {
  showCompare();
});

// かごの中身と合計を画面に表示する
function showCart() {
  cartList.innerHTML = ""; // いったん空にする

  cart.forEach(function (item, index) {
    const subtotal = item.price * item.count; // 小計

    // 1行分の表示を作る
    const li = document.createElement("li");

    const text = document.createElement("span");
    text.textContent =
      item.name + "　" + item.price + "円 × " + item.count + " = " + subtotal.toLocaleString() + "円";

    // 個数を1つ減らすボタン（1個のときは押せない）
    const minusButton = document.createElement("button");
    minusButton.textContent = "−";
    minusButton.className = "count-button";
    minusButton.disabled = item.count <= 1;
    minusButton.addEventListener("click", function () {
      item.count -= 1;
      showCart();
    });

    // 個数を1つ増やすボタン
    const plusButton = document.createElement("button");
    plusButton.textContent = "＋";
    plusButton.className = "count-button";
    plusButton.addEventListener("click", function () {
      item.count += 1;
      showCart();
    });

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "削除";
    deleteButton.className = "delete-button";
    deleteButton.addEventListener("click", function () {
      cart.splice(index, 1); // かごから取り除く
      showCart();
    });

    // ボタンを横に並べる入れ物
    const buttons = document.createElement("div");
    buttons.className = "cart-buttons";
    buttons.appendChild(minusButton);
    buttons.appendChild(plusButton);
    buttons.appendChild(deleteButton);

    li.appendChild(text);
    li.appendChild(buttons);
    cartList.appendChild(li);
  });

  // 合計を3桁区切りで表示する
  totalText.textContent = getTotal(cart).toLocaleString();

  saveData(CART_KEY, cart); // かごの中身を保存する

  showBudget(); // 予算の残りも更新する
}

// 買い物の履歴を画面に表示する（新しい順）
function showHistory() {
  historyList.innerHTML = ""; // いったん空にする

  // 元の配列を変えないように、コピーしてから逆順にする
  const newestFirst = history.slice().reverse();

  newestFirst.forEach(function (record) {
    // 1回分の買い物（タップすると中身が開く）
    const details = document.createElement("details");

    const summary = document.createElement("summary");
    summary.textContent =
      record.date + "　" + record.store + "　" + record.total.toLocaleString() + "円";
    details.appendChild(summary);

    // その買い物で買った商品の一覧
    const ul = document.createElement("ul");
    record.items.forEach(function (item) {
      const subtotal = item.price * item.count; // 小計
      const li = document.createElement("li");
      li.textContent =
        item.name + "　" + item.price + "円 × " + item.count + " = " + subtotal.toLocaleString() + "円";
      ul.appendChild(li);
    });
    details.appendChild(ul);

    historyList.appendChild(details);
  });
}

// 比べる商品の選択肢を作る
function showCompareOptions() {
  const selectedName = compareSelect.value; // 今選ばれている商品を覚えておく

  // 履歴に出てくる商品名を、重複なしで集める
  const names = [];
  history.forEach(function (record) {
    record.items.forEach(function (item) {
      if (!names.includes(item.name)) {
        names.push(item.name);
      }
    });
  });

  compareSelect.innerHTML = ""; // いったん空にする

  // 最初の選択肢
  const firstOption = document.createElement("option");
  firstOption.value = "";
  firstOption.textContent = "商品を選ぶ";
  compareSelect.appendChild(firstOption);

  // 商品名の選択肢
  names.forEach(function (name) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    compareSelect.appendChild(option);
  });

  // 覚えておいた商品を選び直す
  if (names.includes(selectedName)) {
    compareSelect.value = selectedName;
  }

  showCompare();
}

// 選ばれた商品の値段を、グラフと表で表示する
function showCompare() {
  compareTable.innerHTML = ""; // いったん空にする

  // 前に描いたグラフがあれば消す
  if (chart !== null) {
    chart.destroy();
    chart = null;
  }

  const selectedName = compareSelect.value;
  if (selectedName === "") {
    return; // 商品が選ばれていない
  }

  // 履歴から、選ばれた商品の記録だけを集める（古い順）
  const rows = [];
  history.forEach(function (record) {
    record.items.forEach(function (item) {
      if (item.name === selectedName) {
        rows.push({ date: record.date, store: record.store, price: item.price });
      }
    });
  });

  // グラフ用に、横軸の名前と値段を取り出す
  const labels = [];
  const prices = [];
  rows.forEach(function (row) {
    labels.push(row.date + " " + row.store);
    prices.push(row.price);
  });

  // グラフの文字と線の色を、今の画面の色に合わせる
  Chart.defaults.color = isDarkMode() ? "#dddddd" : "#666666";
  Chart.defaults.borderColor = isDarkMode() ? "#444444" : "#dddddd";

  // 折れ線グラフを描く
  chart = new Chart(compareCanvas, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: selectedName + "の値段（円）",
          data: prices,
        },
      ],
    },
    options: {
      scales: {
        y: { beginAtZero: true }, // 縦軸を0から始める
      },
    },
  });

  // 一番安い値段を調べる
  let cheapest = rows[0].price;
  rows.forEach(function (row) {
    if (row.price < cheapest) {
      cheapest = row.price;
    }
  });

  // 表の見出しを作る
  const headRow = document.createElement("tr");
  ["日付", "お店", "値段"].forEach(function (title) {
    const th = document.createElement("th");
    th.textContent = title;
    headRow.appendChild(th);
  });
  compareTable.appendChild(headRow);

  // 表の中身を作る（新しい順）
  rows.reverse().forEach(function (row) {
    const tr = document.createElement("tr");
    if (row.price === cheapest) {
      tr.className = "cheapest"; // 一番安い行に色をつける
    }

    [row.date, row.store, row.price.toLocaleString() + "円"].forEach(function (value) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });

    compareTable.appendChild(tr);
  });
}

// 保存されている予算を、入力欄に入れておく
if (budget.day > 0) {
  dayBudgetInput.value = budget.day;
}
if (budget.month > 0) {
  monthBudgetInput.value = budget.month;
}

// 保存されている画面の色にする（保存がなければライトモード）
applyTheme(localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light");

// ページを開いたときに、保存されていたデータを表示する
showCart();
showHistory();
showCompareOptions();

// 画面の一番下にバージョン情報を表示する
document.getElementById("version").textContent =
  "バージョン " + APP_VERSION + "（" + APP_UPDATED + " 更新）";
