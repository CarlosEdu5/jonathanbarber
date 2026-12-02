(function () {
  "use strict";

  var whatsappNumber = "5511999999999";
  var services = [
    { name: "Corte", description: "Tesoura ou máquina, do seu jeito", price: 45, duration: 40 },
    { name: "Barba", description: "Toalha quente e navalha", price: 35, duration: 30 },
    { name: "Corte e barba", description: "O pacote completo", price: 70, duration: 70 },
    { name: "Degradê", description: "Transição limpa e bem feita", price: 50, duration: 45 },
    { name: "Sobrancelha", description: "Na navalha, sem exagero", price: 15, duration: 15 },
    { name: "Pezinho", description: "Acabamento para durar mais", price: 15, duration: 15 }
  ];
  var hours = [13, 14, 15, 16, 17, 18, 19];
  var weekdays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  var months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var state = { service: null, day: null, time: null };
  var get = function (id) { return document.getElementById(id); };

  function getBookedSlots() {
    try {
      return JSON.parse(localStorage.getItem("jb_bk") || "[]");
    } catch (error) {
      return [];
    }
  }

  function slotKey(day) {
    return day.getFullYear() + "-" + (day.getMonth() + 1) + "-" + day.getDate();
  }

  function formatDay(day) {
    return weekdays[day.getDay()] + ", " + day.getDate() + " de " + months[day.getMonth()];
  }

  function money(value) {
    return "R$ " + value;
  }

  var serviceList = get("services-list");
  services.forEach(function (service, index) {
    var item = document.createElement("li");
    var button = document.createElement("button");
    var content = document.createElement("div");
    var name = document.createElement("span");
    var description = document.createElement("small");
    var dots = document.createElement("span");
    var price = document.createElement("span");

    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    name.className = "n";
    name.textContent = service.name;
    description.textContent = service.description + " (" + service.duration + " min)";
    dots.className = "dots";
    dots.setAttribute("aria-hidden", "true");
    price.className = "p";
    price.textContent = money(service.price);
    content.appendChild(name);
    content.appendChild(description);
    button.appendChild(content);
    button.appendChild(dots);
    button.appendChild(price);

    button.addEventListener("click", function () {
      state.service = index;
      Array.prototype.forEach.call(serviceList.querySelectorAll("button"), function (element) {
        element.setAttribute("aria-pressed", "false");
      });
      button.setAttribute("aria-pressed", "true");
      get("selected-service").textContent = service.name + ", " + money(service.price);
      updateButton();
      get("agendar").scrollIntoView({ behavior: "smooth" });
    });

    item.appendChild(button);
    serviceList.appendChild(item);
  });

  var dayContainer = get("days");
  var now = new Date();
  var generatedDayCount = 0;
  var availableDays = [];

  for (var offset = 0; generatedDayCount < 9 && offset < 14; offset++) {
    var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    if (day.getDay() !== 0) {
      availableDays.push(day);
      generatedDayCount++;
    }
  }

  availableDays.forEach(function (day, index) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "day";
    button.setAttribute("aria-pressed", "false");

    var tooLate = day.toDateString() === now.toDateString() && now.getHours() >= 19;
    if (tooLate) button.disabled = true;

    var label = index === 0 && !tooLate ? "hoje" : weekdays[day.getDay()];
    var date = document.createElement("span");
    var number = document.createElement("b");
    var month = document.createElement("span");
    date.textContent = label;
    number.textContent = day.getDate();
    month.textContent = months[day.getMonth()];
    button.appendChild(date);
    button.appendChild(number);
    button.appendChild(month);

    button.addEventListener("click", function () {
      state.day = day;
      state.time = null;
      Array.prototype.forEach.call(dayContainer.children, function (element) {
        element.setAttribute("aria-pressed", "false");
      });
      button.setAttribute("aria-pressed", "true");
      renderTimes();
      updateButton();
    });
    dayContainer.appendChild(button);
  });

  function renderTimes() {
    var container = get("times");
    container.replaceChildren();
    var booked = getBookedSlots();
    var dayKey = slotKey(state.day);
    var isToday = state.day.toDateString() === now.toDateString();
    var free = 0;

    hours.forEach(function (hour) {
      var label = ("0" + hour).slice(-2) + ":00";
      var button = document.createElement("button");
      button.type = "button";
      button.className = "time";
      button.textContent = label;
      button.setAttribute("aria-pressed", "false");

      var taken = booked.indexOf(dayKey + "|" + label) !== -1 || (isToday && hour <= now.getHours());
      if (taken) button.disabled = true;
      else free++;

      button.addEventListener("click", function () {
        state.time = label;
        Array.prototype.forEach.call(container.children, function (element) {
          element.setAttribute("aria-pressed", "false");
        });
        button.setAttribute("aria-pressed", "true");
        updateButton();
      });
      container.appendChild(button);
    });

    get("times-message").textContent = free
      ? "Atendimento das 13h às 20h. Riscado = indisponível."
      : "Sem horários nesse dia. Tente o próximo.";
  }

  function updateButton() {
    var consent = get("consent").checked;
    var valid = state.service !== null &&
      state.day &&
      state.time &&
      get("name").value.trim().length > 1 &&
      get("phone").value.replace(/\D/g, "").length >= 10 &&
      get("address").value.trim().length > 5 &&
      consent;

    get("confirm").disabled = !valid;

    if (state.service !== null && state.day && state.time) {
      get("selected-service").textContent =
        services[state.service].name + ", " + formatDay(state.day) + " às " + state.time;
    }
  }

  ["name", "phone", "address", "consent"].forEach(function (id) {
    get(id).addEventListener("input", updateButton);
    get(id).addEventListener("change", updateButton);
  });

  get("booking-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var service = services[state.service];
    var name = get("name").value.trim();
    var phone = get("phone").value.trim();
    var address = get("address").value.trim();
    var reference = get("reference").value.trim();

    try {
      var booked = getBookedSlots();
      booked.push(slotKey(state.day) + "|" + state.time);
      localStorage.setItem("jb_bk", JSON.stringify(booked));
    } catch (error) {}

    var text = "Olá, Jonathan! Quero agendar:\n" +
      service.name + " (" + money(service.price) + ")" +
      "\n" + formatDay(state.day) + " às " + state.time +
      "\nNome: " + name +
      "\nWhatsApp: " + phone +
      "\nEndereço: " + address +
      (reference ? "\nReferência: " + reference : "");
    var url = "https://wa.me/" + whatsappNumber + "?text=" + encodeURIComponent(text);
    var result = get("booking-result");
    var firstName = name.split(" ")[0];
    result.replaceChildren(document.createTextNode("Pedido pronto, " + firstName + ". "));

    var link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    link.innerHTML = "<strong>Toque aqui para enviar pelo WhatsApp</strong>";
    result.appendChild(link);
    result.appendChild(document.createTextNode(". O horário só vale depois que o Jonathan responder."));
    result.classList.add("show");

    window.open(url, "_blank", "noopener");
    renderTimes();
    state.time = null;
    updateButton();
  });

  var bar = get("bar");
  var bookingSection = get("agendar");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      bar.classList.toggle("hide", entries[0].isIntersecting);
    }, { rootMargin: "0px 0px -40% 0px" }).observe(bookingSection);
  }
})();
