// EasySplit - script.js

// ---------- 1. Data ----------
let members = [];    // list of names, e.g. ["Aarav", "Riya"]
let expenses = [];   // each expense: { desc, amount, paidBy, splitAmong }
let payments = [];   // each payment: { from, to, amount, date }
let currentPlan = []; // what is still due (used by the "Mark as paid" buttons)

function saveData() {
  localStorage.setItem("members", JSON.stringify(members));
  localStorage.setItem("expenses", JSON.stringify(expenses));
  localStorage.setItem("payments", JSON.stringify(payments));
}

function loadData() {
  const m = localStorage.getItem("members");
  const e = localStorage.getItem("expenses");
  const p = localStorage.getItem("payments");
  if (p) {
    payments = JSON.parse(p);
  }
  if (m) {
    members = JSON.parse(m);
  }
  if (e) {
    expenses = JSON.parse(e);
  }
}

// ---------- 2. Helper functions ----------

// round a number to 2 decimal places
function round2(num) {
  return Math.round(num * 100) / 100;
}

// stop users from typing html tags in the text boxes
function clean(text) {
  return text.replace(/</g, "").replace(/>/g, "");
}

// check if a member is used in any expense
function isMemberUsed(name) {
  for (let i = 0; i < expenses.length; i++) {
    if (expenses[i].paidBy === name || expenses[i].splitAmong.includes(name)) {
      return true;
    }
  }
  for (let i = 0; i < payments.length; i++) {
    if (payments[i].from === name || payments[i].to === name) {
      return true;
    }
  }
  return false;
}

// ---------- 3. Calculations ----------


function calculateBalances() {
  const result = {};

  for (let i = 0; i < members.length; i++) {
    result[members[i]] = { paid: 0, share: 0 };
  }

  for (let i = 0; i < expenses.length; i++) {
    const e = expenses[i];
    const eachShare = e.amount / e.splitAmong.length;

    result[e.paidBy].paid += e.amount;
    for (let j = 0; j < e.splitAmong.length; j++) {
      result[e.splitAmong[j]].share += eachShare;
    }
  }

  // repayments between members
  for (let i = 0; i < payments.length; i++) {
    result[payments[i].from].paid += payments[i].amount;
    result[payments[i].to].share += payments[i].amount;
  }
  return result;
}

// balance = paid - share
// (positive = will get money, negative = has to pay)
function netBalance(b) {
  return round2(b.paid - b.share);
}

// decide who should pay whom (biggest amounts are matched first)
function settleUp(balances) {
  const givers = [];     // people who have to pay
  const receivers = [];  // people who will get money

  for (const name in balances) {
    const net = netBalance(balances[name]);
    if (net > 0) {
      receivers.push({ name: name, amount: net });
    } else if (net < 0) {
      givers.push({ name: name, amount: -net });
    }
  }

  // biggest amount first
  givers.sort(function (a, b) { return b.amount - a.amount; });
  receivers.sort(function (a, b) { return b.amount - a.amount; });

  const plan = [];
  let g = 0;
  let r = 0;

  while (g < givers.length && r < receivers.length) {
    const pay = Math.min(givers[g].amount, receivers[r].amount);

    plan.push({ from: givers[g].name, to: receivers[r].name, amount: round2(pay) });

    givers[g].amount = round2(givers[g].amount - pay);
    receivers[r].amount = round2(receivers[r].amount - pay);

    if (givers[g].amount === 0) {
      g++;
    }
    if (receivers[r].amount === 0) {
      r++;
    }
  }
  return plan;
}

// ---------- 4. Show things on the page ----------
function showMembers() {
  let html = "";

  for (let i = 0; i < members.length; i++) {
    let button = "<button onclick='removeMember(" + i + ")'>x</button>";
    if (isMemberUsed(members[i])) {
      button = "<button disabled title='Used in an expense'>x</button>";
    }
    html += "<li>" + members[i] + " " + button + "</li>";
  }

  if (members.length === 0) {
    html = "<li>No members yet.</li>";
  }
  document.getElementById("member-list").innerHTML = html;
}

function showForm() {
  let options = "<option value=''>Select...</option>";
  let boxes = "";

  for (let i = 0; i < members.length; i++) {
    options += "<option value='" + members[i] + "'>" + members[i] + "</option>";
    boxes += "<label><input type='checkbox' value='" + members[i] + "' checked> " + members[i] + "</label>";
  }

  document.getElementById("pay-from").innerHTML = options;
  document.getElementById("pay-to").innerHTML = options;
  document.getElementById("payer").innerHTML = options;
  document.getElementById("split-list").innerHTML = boxes;
}

function showExpenses() {
  let rows = "";

  for (let i = 0; i < expenses.length; i++) {
    const e = expenses[i];
    rows += "<tr>" +
      "<td>" + e.desc + "</td>" +
      "<td>" + e.paidBy + "</td>" +
      "<td>Rs. " + e.amount.toFixed(2) + "</td>" +
      "<td>" + e.splitAmong.join(", ") + "</td>" +
      "<td><button onclick='deleteExpense(" + i + ")'>Delete</button></td>" +
      "</tr>";
  }

  document.getElementById("expense-body").innerHTML = rows;
  document.getElementById("no-expenses").hidden = expenses.length > 0;
}

function showBalances() {
  const balances = calculateBalances();

  // balance table
  let rows = "";
  for (let i = 0; i < members.length; i++) {
    const name = members[i];
    const net = netBalance(balances[name]);

    let colorClass = "";
    if (net > 0) {
      colorClass = "green";
    } else if (net < 0) {
      colorClass = "red";
    }

    rows += "<tr>" +
      "<td>" + name + "</td>" +
      "<td>Rs. " + balances[name].paid.toFixed(2) + "</td>" +
      "<td>Rs. " + balances[name].share.toFixed(2) + "</td>" +
      "<td class='" + colorClass + "'>Rs. " + net.toFixed(2) + "</td>" +
      "</tr>";
  }
  document.getElementById("balance-body").innerHTML = rows;

  // settle up list
  const plan = settleUp(balances);
  currentPlan = plan;
  let list = "";

  for (let i = 0; i < plan.length; i++) {
    list += "<li>" + plan[i].from + " still has to pay " + plan[i].to + " Rs. " + plan[i].amount.toFixed(2) +
      " <button onclick='markPaid(" + i + ")'>Mark as paid</button></li>";
  }

  if (plan.length === 0) {
    if (expenses.length > 0) {
      list = "<li>All settled. Nothing is due.</li>";
    } else {
      list = "<li>Add some expenses to see who owes whom.</li>";
    }
  }
  document.getElementById("settle-list").innerHTML = list;
}

function showPayments() {
  let rows = "";

  for (let i = 0; i < payments.length; i++) {
    const p = payments[i];
    rows += "<tr>" +
      "<td>" + p.date + "</td>" +
      "<td>" + p.from + "</td>" +
      "<td>" + p.to + "</td>" +
      "<td>Rs. " + p.amount.toFixed(2) + "</td>" +
      "<td><button onclick='deletePayment(" + i + ")'>Delete</button></td>" +
      "</tr>";
  }

  document.getElementById("payment-body").innerHTML = rows;
  document.getElementById("no-payments").hidden = payments.length > 0;
}

// save the data and show everything again
function showAll() {
  saveData();
  showMembers();
  showForm();
  showExpenses();
  showPayments();
  showBalances();
}

// ---------- 5. Buttons and forms ----------
function addMember(event) {
  event.preventDefault();
  const input = document.getElementById("member-name");
  const name = clean(input.value.trim());

  if (name.length < 2) {
    document.getElementById("member-msg").textContent = "Name must have at least 2 letters.";
    return;
  }
  for (let i = 0; i < members.length; i++) {
    if (members[i].toLowerCase() === name.toLowerCase()) {
      document.getElementById("member-msg").textContent = "This name is already added.";
      return;
    }
  }
  if (members.length >= 10) {
    document.getElementById("member-msg").textContent = "Maximum 10 members allowed.";
    return;
  }

  members.push(name);
  document.getElementById("member-msg").textContent = "";
  input.value = "";
  showAll();
}

function removeMember(index) {
  members.splice(index, 1);
  showAll();
}

function addExpense(event) {
  event.preventDefault();
  const msg = document.getElementById("expense-msg");
  const desc = clean(document.getElementById("desc").value.trim());
  const amount = round2(Number(document.getElementById("amount").value));
  const payer = document.getElementById("payer").value;

  // collect the names of ticked checkboxes
  const boxes = document.querySelectorAll("#split-list input");
  const splitAmong = [];
  for (let i = 0; i < boxes.length; i++) {
    if (boxes[i].checked) {
      splitAmong.push(boxes[i].value);
    }
  }

  if (members.length < 2) {
    msg.textContent = "Add at least 2 members first.";
    return;
  }
  if (desc.length < 3) {
    msg.textContent = "Description must have at least 3 letters.";
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    msg.textContent = "Enter an amount greater than 0.";
    return;
  }
  if (payer === "") {
    msg.textContent = "Select who paid.";
    return;
  }
  if (splitAmong.length === 0) {
    msg.textContent = "Select at least one person to split with.";
    return;
  }

  expenses.push({
    desc: desc,
    amount: amount,
    paidBy: payer,
    splitAmong: splitAmong
  });

  msg.textContent = "";
  document.getElementById("desc").value = "";
  document.getElementById("amount").value = "";
  showAll();
}

function deleteExpense(index) {
  expenses.splice(index, 1);
  showAll();
}

function addPayment(event) {
  event.preventDefault();
  const msg = document.getElementById("payment-msg");
  const from = document.getElementById("pay-from").value;
  const to = document.getElementById("pay-to").value;
  const amount = round2(Number(document.getElementById("pay-amount").value));

  if (members.length < 2) {
    msg.textContent = "Add at least 2 members first.";
    return;
  }
  if (from === "" || to === "") {
    msg.textContent = "Select who paid and who received.";
    return;
  }
  if (from === to) {
    msg.textContent = "A person cannot pay himself/herself.";
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    msg.textContent = "Enter an amount greater than 0.";
    return;
  }

  payments.push({
    from: from,
    to: to,
    amount: amount,
    date: new Date().toLocaleDateString()
  });

  msg.textContent = "";
  showAll();
}

// record the full due amount from the "still due" list as paid
function markPaid(index) {
  const p = currentPlan[index];
  payments.push({
    from: p.from,
    to: p.to,
    amount: p.amount,
    date: new Date().toLocaleDateString()
  });
  showAll();
}

function deletePayment(index) {
  payments.splice(index, 1);
  showAll();
}

function loadDemo() {
  const all = ["Aarav", "Riya", "Kabir", "Meera"];
  members = all.slice();
  expenses = [
    { desc: "Groceries", amount: 1200, paidBy: "Aarav", splitAmong: all.slice() },
    { desc: "Electricity", amount: 1600, paidBy: "Riya", splitAmong: all.slice() },
    { desc: "Pizza night", amount: 800, paidBy: "Kabir", splitAmong: ["Aarav", "Kabir", "Meera"] },
    { desc: "Wi-Fi", amount: 600, paidBy: "Meera", splitAmong: all.slice() }
  ];
  payments = [
    { from: "Kabir", to: "Riya", amount: 200, date: new Date().toLocaleDateString() }
  ];
  showAll();
}

function resetAll() {
  if (confirm("Delete all members and expenses?")) {
    members = [];
    expenses = [];
    payments = [];
    showAll();
  }
}

document.getElementById("member-form").addEventListener("submit", addMember);
document.getElementById("expense-form").addEventListener("submit", addExpense);
document.getElementById("payment-form").addEventListener("submit", addPayment);
document.getElementById("demo-btn").addEventListener("click", loadDemo);
document.getElementById("reset-btn").addEventListener("click", resetAll);

loadData();
showAll();
