// =========================================================
// 1. INHERITANCE & POLYMORPHISM: Staff Hierarchy
// =========================================================
class Staff {
  #staffId;
  #name;
  #role;

  constructor(staffId, name, role) {
    this.#staffId = staffId;
    this.#name = name;
    this.#role = role;
  }

  get staffId() { return this.#staffId; }
  get name() { return this.#name; }
  get role() { return this.#role; }

  performDuty() {
    return `${this.#name} (${this.#role}) is on shift.`;
  }
}

class Waiter extends Staff {
  constructor(staffId, name) {
    super(staffId, name, "Waiter");
  }
  performDuty() {
    return "Seats guests, routes orders to kitchen & serves Ready dishes.";
  }
}

class Chef extends Staff {
  constructor(staffId, name) {
    super(staffId, name, "Chef");
  }
  performDuty() {
    return "Prepares Ordered items and marks dishes Cooking → Ready.";
  }
}

class Cashier extends Staff {
  constructor(staffId, name) {
    super(staffId, name, "Cashier");
  }
  performDuty() {
    return "Applies tax/discounts, splits bills & settles payments.";
  }
}

// =========================================================
// 2. STATE PATTERN: OrderItem Lifecycle
// =========================================================
class OrderItemState {
  constructor(name, nextLabel) {
    this.name = name;
    this.nextLabel = nextLabel;
  }
  next(item, staff) {
    throw new Error(`No further transitions from ${this.name}.`);
  }
}

class OrderedState extends OrderItemState {
  constructor() { super("Ordered", "Start Cooking"); }
  next(item, staff) {
    if (!(staff instanceof Chef)) {
      throw new Error("Only a Chef can move an item from Ordered to Cooking.");
    }
    item.setState(new CookingState());
  }
}

class CookingState extends OrderItemState {
  constructor() { super("Cooking", "Mark Ready"); }
  next(item, staff) {
    if (!(staff instanceof Chef)) {
      throw new Error("Only a Chef can mark a Cooking item as Ready.");
    }
    item.setState(new ReadyState());
  }
}

class ReadyState extends OrderItemState {
  constructor() { super("Ready", "Mark Served"); }
  next(item, staff) {
    if (!(staff instanceof Waiter)) {
      throw new Error("Only a Waiter can deliver a Ready dish to Served.");
    }
    item.setState(new ServedState());
  }
}

class ServedState extends OrderItemState {
  constructor() { super("Served", null); }
  next() {
    throw new Error("Item has already been Served.");
  }
}

// =========================================================
// 3. ENCAPSULATION & DOMAIN ENTITIES
// =========================================================
class Customer {
  #id;
  #name;
  #phone;
  #partySize;

  constructor(id, name, phone, partySize) {
    if (!name.trim()) throw new Error("Customer name is required.");
    if (partySize < 1) throw new Error("Party size must be at least 1.");
    this.#id = id;
    this.#name = name.trim();
    this.#phone = phone.trim();
    this.#partySize = Number(partySize);
  }

  get id() { return this.#id; }
  get name() { return this.#name; }
  get phone() { return this.#phone; }
  get partySize() { return this.#partySize; }
}

class Table {
  #tableNumber;
  #capacity;
  #bookedSlots;

  constructor(tableNumber, capacity) {
    this.#tableNumber = tableNumber;
    this.#capacity = capacity;
    this.#bookedSlots = new Set();
  }

  get tableNumber() { return this.#tableNumber; }
  get capacity() { return this.#capacity; }

  isAvailable(slot, partySize) {
    return this.#capacity >= partySize && !this.#bookedSlots.has(slot);
  }

  hasSlot(slot) {
    return this.#bookedSlots.has(slot);
  }

  reserveSlot(slot) {
    if (this.#bookedSlots.has(slot)) {
      throw new Error(`Table T${this.#tableNumber} is already booked for ${slot}.`);
    }
    this.#bookedSlots.add(slot);
  }

  releaseSlot(slot) {
    this.#bookedSlots.delete(slot);
  }
}

class Reservation {
  #reservationId;
  #customer;
  #table;
  #timeSlot;

  constructor(reservationId, customer, table, timeSlot) {
    this.#reservationId = reservationId;
    this.#customer = customer; // Association
    this.#table = table;       // Association
    this.#timeSlot = timeSlot;
  }

  get reservationId() { return this.#reservationId; }
  get customer() { return this.#customer; }
  get table() { return this.#table; }
  get timeSlot() { return this.#timeSlot; }
}

class MenuItem {
  #itemId;
  #name;
  #category;
  #price;
  #totalOrdered = 0;

  constructor(itemId, name, category, price) {
    if (price < 0) throw new Error("Price cannot be negative.");
    this.#itemId = itemId;
    this.#name = name;
    this.#category = category;
    this.#price = price;
  }

  get itemId() { return this.#itemId; }
  get name() { return this.#name; }
  get category() { return this.#category; }
  get price() { return this.#price; }
  get totalOrdered() { return this.#totalOrdered; }

  incrementSales(qty = 1) {
    this.#totalOrdered += qty;
  }
}

class OrderItem {
  #menuItem;
  #quantity;
  #state;

  constructor(menuItem, quantity = 1) {
    this.#menuItem = menuItem;
    this.#quantity = quantity;
    this.#state = new OrderedState();
  }

  get menuItem() { return this.#menuItem; }
  get quantity() { return this.#quantity; }
  get state() { return this.#state; }
  get lineTotal() { return this.#menuItem.price * this.#quantity; }

  addQuantity(qty) {
    this.#quantity += qty;
  }

  setState(newState) {
    this.#state = newState;
  }

  advanceState(staff) {
    this.#state.next(this, staff);
  }
}

class Order {
  #orderId;
  #reservation;
  #items = []; // Composition: Order owns OrderItems
  #isSettled = false;

  constructor(orderId, reservation) {
    this.#orderId = orderId;
    this.#reservation = reservation;
  }

  get orderId() { return this.#orderId; }
  get reservation() { return this.#reservation; }
  get items() { return [...this.#items]; }
  get isSettled() { return this.#isSettled; }

  addItem(menuItem, staff) {
    if (!(staff instanceof Waiter)) {
      throw new Error("Only a Waiter can add items to an order.");
    }
    if (this.#isSettled) {
      throw new Error("Cannot modify a settled order.");
    }
    const existing = this.#items.find(
      (i) => i.menuItem.itemId === menuItem.itemId && i.state.name === "Ordered"
    );
    if (existing) {
      existing.addQuantity(1);
    } else {
      this.#items.push(new OrderItem(menuItem, 1));
    }
    menuItem.incrementSales(1);
  }

  getSubtotal() {
    return this.#items.reduce((sum, item) => sum + item.lineTotal, 0);
  }

  markSettled() {
    this.#isSettled = true;
  }
}

class Bill {
  #billId;
  #order;
  #taxPercent = 5;
  #servicePercent = 10;
  #discount = 0;
  #splitCount = 1;

  constructor(billId, order) {
    this.#billId = billId;
    this.#order = order; // Composition: Bill bound to Order
  }

  get billId() { return this.#billId; }
  get order() { return this.#order; }

  configure({ taxPercent, servicePercent, discount, splitCount }) {
    this.#taxPercent = Math.max(0, Number(taxPercent) || 0);
    this.#servicePercent = Math.max(0, Number(servicePercent) || 0);
    this.#discount = Math.max(0, Number(discount) || 0);
    this.#splitCount = Math.max(1, Math.floor(Number(splitCount) || 1));
  }

  calculateBreakdown() {
    const subtotal = this.#order.getSubtotal();
    const taxAmount = (subtotal * this.#taxPercent) / 100;
    const serviceAmount = (subtotal * this.#servicePercent) / 100;
    const appliedDiscount = Math.min(this.#discount, subtotal + taxAmount + serviceAmount);
    const grandTotal = Math.max(0, subtotal + taxAmount + serviceAmount - appliedDiscount);
    const perPerson = grandTotal / this.#splitCount;

    return {
      subtotal,
      taxPercent: this.#taxPercent,
      taxAmount,
      servicePercent: this.#servicePercent,
      serviceAmount,
      discount: appliedDiscount,
      grandTotal,
      splitCount: this.#splitCount,
      perPerson
    };
  }
}

// =========================================================
// 4. APPLICATION CONTROLLER & SEED DATA
// =========================================================
class RestaurantSystem {
  constructor() {
    this.staffMembers = [
      new Waiter("S1", "Rohan (Waiter)"),
      new Chef("S2", "Chef Meera (Kitchen)"),
      new Cashier("S3", "Ananya (Cashier)")
    ];
    this.activeStaff = this.staffMembers[0];

    this.tables = [
      new Table(1, 2),
      new Table(2, 2),
      new Table(3, 4),
      new Table(4, 4),
      new Table(5, 6),
      new Table(6, 8)
    ];

    this.menu = [
      new MenuItem("M1", "Paneer Tikka", "Starter", 240),
      new MenuItem("M2", "Crispy Corn", "Starter", 190),
      new MenuItem("M3", "Butter Chicken", "Main Course", 340),
      new MenuItem("M4", "Dal Makhani", "Main Course", 260),
      new MenuItem("M5", "Garlic Naan (2 pcs)", "Breads", 90),
      new MenuItem("M6", "Veg Dum Biryani", "Rice", 280),
      new MenuItem("M7", "Mango Lassi", "Beverage", 120),
      new MenuItem("M8", "Gulab Jamun", "Dessert", 110)
    ];

    this.reservations = [];
    this.waitingList = [];
    this.orders = [];
    this.settledBills = [];

    this.#seedDemoData();
  }

  #seedDemoData() {
    const c1 = new Customer("C101", "Vikram Rao", "9849012345", 4);
    const res1 = this.bookTable(c1, "19:00-20:30", "reservation");
    const ord1 = this.getOrCreateOrder(res1.reservationId);
    ord1.addItem(this.menu[0], this.staffMembers[0]);
    ord1.addItem(this.menu[2], this.staffMembers[0]);
    ord1.addItem(this.menu[4], this.staffMembers[0]);
  }

  bookTable(customer, timeSlot, entryType) {
    // Best-fit table allocation by smallest sufficient capacity
    const candidate = this.tables
      .filter((t) => t.isAvailable(timeSlot, customer.partySize))
      .sort((a, b) => a.capacity - b.capacity)[0];

    if (!candidate) {
      if (entryType === "walkin") {
        this.waitingList.push({ customer, timeSlot });
        return null;
      }
      throw new Error(`No table available for ${customer.partySize} guests at ${timeSlot}.`);
    }

    candidate.reserveSlot(timeSlot);
    const resId = `RES-${100 + this.reservations.length + 1}`;
    const reservation = new Reservation(resId, customer, candidate, timeSlot);
    this.reservations.push(reservation);
    this.getOrCreateOrder(resId);
    return reservation;
  }

  cancelReservation(reservationId) {
    const idx = this.reservations.findIndex((r) => r.reservationId === reservationId);
    if (idx === -1) return;
    const [removed] = this.reservations.splice(idx, 1);
    removed.table.releaseSlot(removed.timeSlot);
    this.orders = this.orders.filter((o) => o.reservation.reservationId !== reservationId || o.isSettled);
  }

  seatNextFromWaitlist() {
    if (this.waitingList.length === 0) {
      throw new Error("Walk-in waiting list is empty.");
    }
    for (let i = 0; i < this.waitingList.length; i++) {
      const entry = this.waitingList[i];
      const table = this.tables
        .filter((t) => t.isAvailable(entry.timeSlot, entry.customer.partySize))
        .sort((a, b) => a.capacity - b.capacity)[0];
      if (table) {
        this.waitingList.splice(i, 1);
        return this.bookTable(entry.customer, entry.timeSlot, "reservation");
      }
    }
    throw new Error("Still no matching free table for guests in the waiting list.");
  }

  getOrCreateOrder(reservationId) {
    let order = this.orders.find(
      (o) => o.reservation.reservationId === reservationId && !o.isSettled
    );
    if (!order) {
      const res = this.reservations.find((r) => r.reservationId === reservationId);
      if (!res) throw new Error("Select a valid active reservation first.");
      order = new Order(`ORD-${200 + this.orders.length + 1}`, res);
      this.orders.push(order);
    }
    return order;
  }

  settleOrder(orderId, billConfig) {
    if (!(this.activeStaff instanceof Cashier)) {
      throw new Error("Switch active staff role to Cashier to settle bills.");
    }
    const order = this.orders.find((o) => o.orderId === orderId && !o.isSettled);
    if (!order) throw new Error("No unsettled order selected.");
    if (order.items.length === 0) throw new Error("Cannot settle an empty order.");

    const bill = new Bill(`BILL-${500 + this.settledBills.length + 1}`, order);
    bill.configure(billConfig);
    const summary = bill.calculateBreakdown();

    order.markSettled();
    this.settledBills.push({ bill, summary });
    this.cancelReservation(order.reservation.reservationId);
    return { bill, summary };
  }
}

// =========================================================
// 5. UI BINDINGS & RENDERING
// =========================================================
const system = new RestaurantSystem();

function showToast(message, isError = false) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.borderColor = isError ? "var(--danger)" : "var(--primary)";
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function initTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
      renderAll();
    });
  });
}

function initStaffSwitcher() {
  const select = document.getElementById("activeStaffSelect");
  const badge = document.getElementById("staffDutyBadge");

  system.staffMembers.forEach((s) => {
    const opt = document.createElement("option");
    opt.value = s.staffId;
    opt.textContent = s.name;
    select.appendChild(opt);
  });

  const updateBadge = () => {
    badge.textContent = system.activeStaff.performDuty();
  };

  select.addEventListener("change", () => {
    system.activeStaff = system.staffMembers.find((s) => s.staffId === select.value);
    updateBadge();
    renderKitchen();
  });

  updateBadge();
}

function initReservationEvents() {
  const form = document.getElementById("reservationForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const cust = new Customer(
        `C-${Date.now().toString().slice(-4)}`,
        document.getElementById("custName").value,
        document.getElementById("custPhone").value,
        document.getElementById("partySize").value
      );
      const slot = document.getElementById("timeSlot").value;
      const type = document.getElementById("bookingType").value;

      const res = system.bookTable(cust, slot, type);
      if (res) {
        showToast(`Allocated Table T${res.table.tableNumber} to ${cust.name} (${slot}).`);
      } else {
        showToast(`Tables full at ${slot}. ${cust.name} added to Walk-In Waiting List.`);
      }
      form.reset();
      document.getElementById("partySize").value = 2;
      renderAll();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById("seatWaitlistBtn").addEventListener("click", () => {
    try {
      const seated = system.seatNextFromWaitlist();
      showToast(`Seated ${seated.customer.name} at Table T${seated.table.tableNumber}!`);
      renderAll();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById("slotFilter").addEventListener("change", renderTablesAndReservations);
}

function initBillingEvents() {
  ["billOrderSelect", "taxInput", "serviceInput", "discountInput", "splitInput"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderBilling);
  });

  document.getElementById("settleBillBtn").addEventListener("click", () => {
    try {
      const orderId = document.getElementById("billOrderSelect").value;
      const { bill, summary } = system.settleOrder(orderId, {
        taxPercent: document.getElementById("taxInput").value,
        servicePercent: document.getElementById("serviceInput").value,
        discount: document.getElementById("discountInput").value,
        splitCount: document.getElementById("splitInput").value
      });
      showToast(`Settled ${bill.billId} (₹${summary.grandTotal.toFixed(2)}) & freed table.`);
      renderAll();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function renderTablesAndReservations() {
  const filterSlot = document.getElementById("slotFilter").value;
  const grid = document.getElementById("tablesGrid");
  grid.innerHTML = "";

  system.tables.forEach((t) => {
    const busy = filterSlot === "ALL"
      ? system.reservations.some((r) => r.table.tableNumber === t.tableNumber)
      : t.hasSlot(filterSlot);

    const tile = document.createElement("div");
    tile.className = `table-tile ${busy ? "booked" : ""}`;
    tile.innerHTML = `
      <div class="t-head">
        <span>Table T${t.tableNumber}</span>
        <span class="badge ${busy ? "busy" : "free"}">${busy ? "Occupied" : "Open"}</span>
      </div>
      <span class="muted">Capacity: ${t.capacity} Guests</span>
    `;
    grid.appendChild(tile);
  });

  const tbody = document.getElementById("reservationsTableBody");
  tbody.innerHTML = "";
  system.reservations.forEach((r) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${r.reservationId}</td>
      <td>${r.customer.name}</td>
      <td>${r.customer.partySize}</td>
      <td>T${r.table.tableNumber}</td>
      <td>${r.timeSlot}</td>
      <td><button class="btn danger sm" data-cancel="${r.reservationId}">Release</button></td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll("[data-cancel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      system.cancelReservation(btn.dataset.cancel);
      showToast("Reservation released & table freed.");
      renderAll();
    });
  });

  const waitEl = document.getElementById("waitingListContainer");
  waitEl.innerHTML = system.waitingList.length === 0
    ? `<li class="muted">No walk-in parties waiting.</li>`
    : system.waitingList
        .map(
          (w, idx) =>
            `<li><span>#${idx + 1} <strong>${w.customer.name}</strong> (${w.customer.partySize} guests)</span><span class="muted">${w.timeSlot}</span></li>`
        )
        .join("");
}

function renderOrdersAndMenu() {
  const resSelect = document.getElementById("orderTableSelect");
  const prevVal = resSelect.value;
  resSelect.innerHTML = system.reservations
    .map(
      (r) =>
        `<option value="${r.reservationId}">T${r.table.tableNumber} — ${r.customer.name} (${r.timeSlot})</option>`
    )
    .join("");
  if (prevVal && system.reservations.some((r) => r.reservationId === prevVal)) {
    resSelect.value = prevVal;
  }

  const menuGrid = document.getElementById("menuGrid");
  menuGrid.innerHTML = "";
  system.menu.forEach((item) => {
    const card = document.createElement("div");
    card.className = "menu-item";
    card.innerHTML = `
      <div>
        <div class="m-cat">${item.category}</div>
        <div class="m-title">${item.name}</div>
      </div>
      <div class="m-foot">
        <strong>₹${item.price}</strong>
        <button class="btn primary sm" data-add-item="${item.itemId}">+ Add</button>
      </div>
    `;
    menuGrid.appendChild(card);
  });

  menuGrid.querySelectorAll("[data-add-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      try {
        const resId = resSelect.value;
        const order = system.getOrCreateOrder(resId);
        const menuItem = system.menu.find((m) => m.itemId === btn.dataset.addItem);
        order.addItem(menuItem, system.activeStaff);
        showToast(`Added ${menuItem.name} to Table T${order.reservation.table.tableNumber}.`);
        renderAll();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  renderKitchen();
}

function renderKitchen() {
  const board = document.getElementById("kitchenBoard");
  const activeOrders = system.orders.filter((o) => !o.isSettled);

  if (activeOrders.length === 0) {
    board.innerHTML = `<p class="muted">No active kitchen orders.</p>`;
    return;
  }

  board.innerHTML = "";
  activeOrders.forEach((order) => {
    const card = document.createElement("div");
    card.className = "kitchen-order";
    const itemsHtml = order.items.length === 0
      ? `<p class="muted">No dishes added yet.</p>`
      : order.items
          .map(
            (oi, idx) => `
          <div class="order-item-row">
            <span><strong>${oi.quantity}×</strong> ${oi.menuItem.name}</span>
            <div>
              <span class="state-pill state-${oi.state.name}">${oi.state.name}</span>
              ${
                oi.state.nextLabel
                  ? `<button class="btn secondary sm" data-order="${order.orderId}" data-idx="${idx}">${oi.state.nextLabel}</button>`
                  : ""
              }
            </div>
          </div>`
          )
          .join("");

    card.innerHTML = `
      <div class="kitchen-order-head">
        <span>${order.orderId} • Table T${order.reservation.table.tableNumber} (${order.reservation.customer.name})</span>
        <span>Subtotal: ₹${order.getSubtotal()}</span>
      </div>
      ${itemsHtml}
    `;
    board.appendChild(card);
  });

  board.querySelectorAll("[data-order]").forEach((btn) => {
    btn.addEventListener("click", () => {
      try {
        const order = system.orders.find((o) => o.orderId === btn.dataset.order);
        const item = order.items[Number(btn.dataset.idx)];
        item.advanceState(system.activeStaff);
        showToast(`${item.menuItem.name} is now ${item.state.name}.`);
        renderAll();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

function renderBilling() {
  const select = document.getElementById("billOrderSelect");
  const activeOrders = system.orders.filter((o) => !o.isSettled);
  const current = select.value;

  select.innerHTML = activeOrders
    .map(
      (o) =>
        `<option value="${o.orderId}">${o.orderId} — Table T${o.reservation.table.tableNumber} (${o.reservation.customer.name})</option>`
    )
    .join("");

  if (current && activeOrders.some((o) => o.orderId === current)) {
    select.value = current;
  }

  const preview = document.getElementById("receiptPreview");
  const selectedOrder = activeOrders.find((o) => o.orderId === select.value);

  if (!selectedOrder) {
    preview.innerHTML = `<p class="muted">No active orders available for billing.</p>`;
    return;
  }

  const tempBill = new Bill("PREVIEW", selectedOrder);
  tempBill.configure({
    taxPercent: document.getElementById("taxInput").value,
    servicePercent: document.getElementById("serviceInput").value,
    discount: document.getElementById("discountInput").value,
    splitCount: document.getElementById("splitInput").value
  });
  const b = tempBill.calculateBreakdown();

  const lines = selectedOrder.items
    .map(
      (i) =>
        `<div class="receipt-line"><span>${i.quantity}× ${i.menuItem.name} [${i.state.name}]</span><span>₹${i.lineTotal.toFixed(2)}</span></div>`
    )
    .join("");

  preview.innerHTML = `
    <div class="receipt-line"><strong>Table T${selectedOrder.reservation.table.tableNumber}</strong><span>${selectedOrder.reservation.customer.name}</span></div>
    <hr class="divider" />
    ${lines || `<p class="muted">No items ordered yet.</p>`}
    <hr class="divider" />
    <div class="receipt-line"><span>Subtotal</span><span>₹${b.subtotal.toFixed(2)}</span></div>
    <div class="receipt-line"><span>GST (${b.taxPercent}%)</span><span>+ ₹${b.taxAmount.toFixed(2)}</span></div>
    <div class="receipt-line"><span>Service Charge (${b.servicePercent}%)</span><span>+ ₹${b.serviceAmount.toFixed(2)}</span></div>
    <div class="receipt-line"><span>Discount</span><span>- ₹${b.discount.toFixed(2)}</span></div>
    <div class="receipt-line receipt-total"><span>Grand Total</span><span>₹${b.grandTotal.toFixed(2)}</span></div>
    <div class="split-highlight"><span>Split (${b.splitCount} ${b.splitCount > 1 ? "ways" : "way"})</span><span>₹${b.perPerson.toFixed(2)} / person</span></div>
  `;
}

function renderReports() {
  const totalRev = system.settledBills.reduce((acc, entry) => acc + entry.summary.grandTotal, 0);
  const totalTaxSvc = system.settledBills.reduce(
    (acc, entry) => acc + entry.summary.taxAmount + entry.summary.serviceAmount,
    0
  );

  const rankedDishes = [...system.menu]
    .filter((m) => m.totalOrdered > 0)
    .sort((a, b) => b.totalOrdered - a.totalOrdered);

  document.getElementById("kpiRevenue").textContent = `₹${totalRev.toFixed(2)}`;
  document.getElementById("kpiBillsCount").textContent = system.settledBills.length;
  document.getElementById("kpiTaxCollected").textContent = `₹${totalTaxSvc.toFixed(2)}`;
  document.getElementById("kpiTopDish").textContent = rankedDishes[0]
    ? `${rankedDishes[0].name} (${rankedDishes[0].totalOrdered})`
    : "—";

  const chart = document.getElementById("popularDishesChart");
  const maxQty = rankedDishes[0]?.totalOrdered || 1;
  chart.innerHTML = rankedDishes.length === 0
    ? `<p class="muted">No dishes ordered yet.</p>`
    : rankedDishes
        .map(
          (d) => `
        <div class="bar-row">
          <div class="bar-meta"><span>${d.name}</span><strong>${d.totalOrdered} sold (₹${d.totalOrdered * d.price})</strong></div>
          <div class="bar-track"><div class="bar-fill" style="width:${(d.totalOrdered / maxQty) * 100}%"></div></div>
        </div>`
        )
        .join("");

  const ledgerBody = document.getElementById("settledBillsBody");
  ledgerBody.innerHTML = system.settledBills
    .map(
      ({ bill, summary }) => `
      <tr>
        <td>${bill.billId}</td>
        <td>T${bill.order.reservation.table.tableNumber}</td>
        <td>${bill.order.reservation.customer.name}</td>
        <td>${summary.splitCount}× (₹${summary.perPerson.toFixed(0)} ea)</td>
        <td><strong>₹${summary.grandTotal.toFixed(2)}</strong></td>
      </tr>`
    )
    .join("");
}

function renderAll() {
  renderTablesAndReservations();
  renderOrdersAndMenu();
  renderBilling();
  renderReports();
}

initTabs();
initStaffSwitcher();
initReservationEvents();
initBillingEvents();
renderAll();
// Collapsible Left Sidebar Toggle
document.getElementById("sidebarToggle")?.addEventListener("click", () => {
  document.getElementById("sidebar")?.classList.toggle("collapsed");
});
