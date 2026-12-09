(() => {
  const DATA_URL = 'data/data.json';
  const BOOKINGS_STORAGE_KEY = 'zatyshna_bookings';
  const EXTRA_GUEST_RATE = 450;
  const numberFormatter = new Intl.NumberFormat('uk-UA');
  const moneyFormatter = new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency: 'UAH',
    maximumFractionDigits: 0
  });

  const container = document.querySelector('#calculator-container');
  const roomSelect = document.querySelector('#room-select');
  const checkInInput = document.querySelector('#check-in');
  const nightsInput = document.querySelector('#nights');
  const adultsInput = document.querySelector('#adults');
  const childrenInput = document.querySelector('#children');
  const nightsHint = document.querySelector('#nights-hint');
  const servicesList = document.querySelector('#services-list');
  const guestWarning = document.querySelector('#guest-warning');
  const guestWarningText = document.querySelector('#guest-warning-text');
  const roomSuggestionButton = document.querySelector('#room-suggestion');
  const calculatorError = document.querySelector('#calculator-error');
  const discountRow = document.querySelector('#discount-row');
  const bookingToggle = document.querySelector('#booking-toggle');
  const bookingCapacityHint = document.querySelector('#booking-capacity-hint');
  const availabilityStatus = document.querySelector('#availability-status');
  const stayPeriod = document.querySelector('#stay-period');
  const bookingPanel = document.querySelector('#booking-panel');
  const bookingForm = document.querySelector('#booking-form');
  const confirmationBox = document.querySelector('#booking-confirmation');
  const savedBookingsSection = document.querySelector('#saved-bookings');
  const savedBookingsList = document.querySelector('#saved-bookings-list');
  const bookingStorageError = document.querySelector('#booking-storage-error');
  const phoneInput = document.querySelector('#guest-phone');
  const nameInput = document.querySelector('#guest-name');
  const emailInput = document.querySelector('#guest-email');

  if (!container) {
    return;
  }

  const requiredElements = [
    roomSelect, checkInInput, nightsInput, adultsInput, childrenInput, nightsHint,
    servicesList, guestWarning, guestWarningText, roomSuggestionButton,
    calculatorError, discountRow, bookingToggle, bookingCapacityHint,
    availabilityStatus, stayPeriod, bookingPanel, bookingForm, confirmationBox,
    savedBookingsSection, savedBookingsList, bookingStorageError, phoneInput,
    nameInput, emailInput, document.querySelector('#guest-comment'),
    document.querySelector('#booking-cancel')
  ];
  if (requiredElements.some((element) => !element)) {
    console.error('Калькулятор бронювання не містить усіх необхідних елементів.');
    return;
  }

  let rooms = [];
  let services = [];
  let currentQuote = null;
  let savedBookings = [];
  let savedBookingsReady = false;

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function isValidISODate(value) {
    return typeof value === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(`${value}T00:00:00Z`));
  }

  function setAmount(id, amount) {
    const element = document.querySelector(id);
    if (element) {
      element.textContent = moneyFormatter.format(amount);
    }
  }

  function formatCount(value, forms) {
    const lastTwoDigits = value % 100;
    const lastDigit = value % 10;
    const form = lastTwoDigits >= 11 && lastTwoDigits <= 14
      ? forms.many
      : lastDigit === 1
        ? forms.one
        : lastDigit >= 2 && lastDigit <= 4
          ? forms.few
          : forms.many;
    return `${numberFormatter.format(value)} ${form}`;
  }

  function showCalculatorError(message) {
    if (!calculatorError) return;
    calculatorError.textContent = message;
    calculatorError.classList.remove('hidden');
  }

  function clearCalculatorError() {
    if (!calculatorError) return;
    calculatorError.textContent = '';
    calculatorError.classList.add('hidden');
  }

  function renderRoomOptions() {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Оберіть номер';
    roomSelect.replaceChildren(placeholder);

    rooms.forEach((room) => {
      const option = document.createElement('option');
      option.value = room.id;
      option.textContent = `${room.name} — ${moneyFormatter.format(room.pricePerNight)} / ніч · до ${room.maxGuests} гостей`;
      roomSelect.append(option);
    });

    const requestedRoom = new URLSearchParams(window.location.search).get('room');
    const matchingRoom = rooms.find((room) => room.id === requestedRoom);
    roomSelect.value = matchingRoom ? matchingRoom.id : '';
    if (requestedRoom) {
      document.querySelector('#calculator-section').scrollIntoView({ behavior: 'auto' });
    }
  }

  function renderServices() {
    const fragment = document.createDocumentFragment();

    services.forEach((service) => {
      const label = document.createElement('label');
      label.className = 'min-w-0 border border-espresso/10 rounded-xl p-3 flex items-start gap-3 hover:bg-sand-50/50 transition bg-sand-50/10 dark:bg-dark-elevated dark:border-[#594438] dark:hover:bg-dark-elevated cursor-pointer';
      label.dataset.serviceCard = '';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'services';
      checkbox.value = service.id;
      checkbox.className = 'mt-1 h-4 w-4 accent-terracotta-500';
      checkbox.dataset.price = String(service.price);
      checkbox.dataset.priceType = service.priceType;
      checkbox.addEventListener('input', handleServiceChange);
      checkbox.addEventListener('change', handleServiceChange);

      const details = document.createElement('span');
      details.className = 'min-w-0 text-sm';
      const name = document.createElement('span');
      name.className = 'block font-semibold';
      name.textContent = service.name;
      const price = document.createElement('span');
      price.className = 'mt-1 block opacity-75';
      const priceLabel = {
        per_night: 'за ніч',
        per_guest: 'за гостя',
        per_guest_night: 'за гостя / ніч',
        per_stay: 'за весь заїзд'
      }[service.priceType];
      price.textContent = `${moneyFormatter.format(service.price)} ${priceLabel}`;
      const schedule = document.createElement('span');
      schedule.className = 'mt-2 block text-xs leading-relaxed opacity-70';
      schedule.textContent = service.scheduleInfo;
      details.append(name, price, schedule);
      label.append(checkbox, details);
      fragment.append(label);
    });

    servicesList.replaceChildren(fragment);
  }

  function handleServiceChange(event) {
    const checkbox = event.currentTarget;
    const card = checkbox.closest('[data-service-card]');
    const selected = checkbox.checked;
    card.classList.toggle('border-espresso/10', !selected);
    card.classList.toggle('dark:border-[#594438]', !selected);
    card.classList.toggle('bg-sand-50/10', !selected);
    card.classList.toggle('dark:bg-dark-elevated', !selected);
    card.classList.toggle('border-terracotta-500', selected);
    card.classList.toggle('bg-orange-50/30', selected);
    card.classList.toggle('dark:bg-dark-elevated', selected);
    updateQuote();
  }

  function getIntegerValue(input, fallback) {
    const value = Number(input.value);
    return Number.isInteger(value) ? value : fallback;
  }

  function updateQuote() {
    if (!calculatorError || !bookingToggle || !guestWarning) {
      return;
    }
    clearCalculatorError();

    const room = rooms.find((item) => item.id === roomSelect.value);
    const nights = getIntegerValue(nightsInput, 0);
    const adults = getIntegerValue(adultsInput, 0);
    const children = getIntegerValue(childrenInput, 0);
    const checkInDate = checkInInput.value;

    if (!room) {
      [
        '#accommodation-total',
        '#guest-total',
        '#services-total',
        '#discount-total',
        '#final-total',
        '#booking-deposit-total',
        '#booking-balance-total'
      ].forEach((id) => setAmount(id, 0));
      discountRow.classList.add('hidden');
      discountRow.classList.remove('flex');
    }

    if (!room || nights < 1 || nights > 30 || adults < 1 || adults > 4 || children < 0 || children > 3 || !checkInDate) {
      currentQuote = null;
      guestWarning.classList.add('hidden');
      guestWarningText.textContent = '';
      bookingCapacityHint.textContent = '';
      bookingCapacityHint.classList.add('hidden');
      renderAvailability();
      return;
    }

    const totalGuests = adults + children;
    const extraGuests = Math.max(0, totalGuests - room.maxGuests);
    const chargedExtraGuests = Math.min(extraGuests, 1);
    const exceedsCapacity = extraGuests > 1;
    if (!exceedsCapacity) {
      bookingCapacityHint.textContent = '';
      bookingCapacityHint.classList.add('hidden');
    }
    const accommodation = room.pricePerNight * nights;
    const guestCharge = chargedExtraGuests * EXTRA_GUEST_RATE * nights;

    const serviceTotal = Array.from(servicesList.querySelectorAll('input:checked'))
      .reduce((total, checkbox) => {
        const price = Number(checkbox.dataset.price);
        switch (checkbox.dataset.priceType) {
          case 'per_night':
            return total + price * nights;
          case 'per_guest':
            return total + price * totalGuests;
          case 'per_guest_night':
            return total + price * totalGuests * nights;
          case 'per_stay':
            return total + price;
          default:
            return total;
        }
      }, 0);

    const subtotal = accommodation + guestCharge + serviceTotal;
    const discount = nights >= 5 ? subtotal * 0.1 : 0;
    const finalTotal = subtotal - discount;
    const payableTotal = Math.round(finalTotal);
    const deposit = Math.round(payableTotal * 0.3);
    const balance = payableTotal - deposit;
    discountRow.classList.toggle('hidden', nights < 5);
    discountRow.classList.toggle('flex', nights >= 5);
    setAmount('#accommodation-total', accommodation);
    setAmount('#guest-total', guestCharge);
    setAmount('#services-total', serviceTotal);
    setAmount('#discount-total', -discount);
    setAmount('#final-total', finalTotal);
    setAmount('#booking-deposit-total', deposit);
    setAmount('#booking-balance-total', balance);

    guestWarning.classList.toggle('hidden', extraGuests === 0);
    guestWarningText.textContent = exceedsCapacity
      ? `У номері дозволено до ${room.maxGuests} гостей. Доплата покриває максимум одне додаткове місце (+${moneyFormatter.format(EXTRA_GUEST_RATE)} / ніч); для ${numberFormatter.format(totalGuests)} гостей оберіть просторіший номер.`
      : extraGuests === 1
        ? `Додано одного гостя понад місткість номера. Доплата: ${moneyFormatter.format(EXTRA_GUEST_RATE)} за ніч.`
        : '';

    currentQuote = {
      room,
      checkInDate,
      nights,
      adults,
      children,
      totalGuests,
      extraGuests,
      accommodation,
      guestCharge,
      serviceTotal,
      discount,
      finalTotal,
      payableTotal,
      deposit,
      balance,
      selectedServices: Array.from(servicesList.querySelectorAll('input:checked'))
        .map((checkbox) => services.find((service) => service.id === checkbox.value)?.name)
        .filter(Boolean),
      exceedsCapacity
    };
    renderAvailability();
  }

  function clampNumberInput(input, minimum, maximum, label) {
    const value = Number(input.value);
    if (!Number.isFinite(value) || input.value.trim() === '') {
      if (label === 'nights') {
        nightsHint.textContent = 'Введіть ціле число від 1 до 30.';
      }
      return;
    }

    const corrected = Math.min(maximum, Math.max(minimum, Math.trunc(value)));
    if (corrected !== value) {
      input.value = String(corrected);
      if (label === 'nights') {
        nightsHint.textContent = `Значення скориговано до ${formatCount(corrected, { one: 'ніч', few: 'ночі', many: 'ночей' })} (допустимо від 1 до 30).`;
      }
    } else if (label === 'nights') {
      nightsHint.textContent = 'Від 1 до 30 ночей.';
    }
  }

  function handleDateChange() {
    const today = localDateString(new Date());
    let dateWasAdjusted = false;
    if (checkInInput.value && checkInInput.value < today) {
      checkInInput.value = today;
      dateWasAdjusted = true;
    }
    updateQuote();
    if (dateWasAdjusted) {
      showCalculatorError('Дата заїзду не може бути в минулому. Встановлено сьогоднішню дату.');
    }
  }

  function updateBookingToggle() {
    if (!currentQuote) {
      showCalculatorError('Перевірте номер, дату та кількість гостей і ночей перед продовженням.');
      return;
    }

    if (isDuplicateBooking(currentQuote.room.id, currentQuote.checkInDate, currentQuote.nights)) {
      renderAvailability();
      return;
    }

    if (currentQuote.exceedsCapacity) {
      bookingCapacityHint.textContent = `Для ${numberFormatter.format(currentQuote.totalGuests)} гостей у цьому номері недостатньо місць. Оберіть підходящий номер у попередженні або зменште кількість гостей.`;
      bookingCapacityHint.classList.remove('hidden');
      return;
    }

    if (currentQuote.extraGuests === 1) {
      bookingCapacityHint.textContent = `У розрахунок включено доплату ${moneyFormatter.format(EXTRA_GUEST_RATE)} за ніч за одне додаткове місце. Щоб уникнути доплати, оберіть номер більшої місткості.`;
      bookingCapacityHint.classList.remove('hidden');
    } else {
      bookingCapacityHint.textContent = '';
      bookingCapacityHint.classList.add('hidden');
    }

    const isOpen = !bookingPanel.classList.contains('hidden');
    bookingPanel.classList.toggle('hidden', isOpen);
    bookingToggle.setAttribute('aria-expanded', String(!isOpen));
    if (!isOpen) {
      bookingPanel.scrollIntoView({ behavior: 'auto', block: 'center' });
      document.querySelector('#guest-name').focus({ preventScroll: true });
    }
  }

  function suggestRoomForGuests() {
    const adults = getIntegerValue(adultsInput, 0);
    const children = getIntegerValue(childrenInput, 0);
    const totalGuests = adults + children;
    const recommendedRoom = rooms
      .filter((room) => room.maxGuests >= totalGuests)
      .sort((first, second) => first.pricePerNight - second.pricePerNight)[0];

    if (!recommendedRoom) {
      const maxCapacity = Math.max(...rooms.map((room) => room.maxGuests));
      showCalculatorError(`Немає номера на ${numberFormatter.format(totalGuests)} гостей. Максимальна місткість — ${numberFormatter.format(maxCapacity)} гості. Зменште кількість гостей, щоб продовжити.`);
      return;
    }

    roomSelect.value = recommendedRoom.id;
    bookingCapacityHint.textContent = '';
    bookingCapacityHint.classList.add('hidden');
    updateQuote();
    roomSelect.focus();
  }

  function formatDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);
    return Number.isNaN(date.getTime())
      ? dateString
      : date.toLocaleDateString('uk-UA', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  function getCheckoutDate(checkInDate, nights) {
    const checkout = new Date(`${checkInDate}T12:00:00`);
    checkout.setDate(checkout.getDate() + nights);
    return localDateString(checkout);
  }

  function isDuplicateBooking(roomId, checkInDate, nights) {
    const checkOutDate = getCheckoutDate(checkInDate, nights);
    return savedBookings.some((booking) =>
      booking.roomId === roomId &&
      booking.checkInDate < checkOutDate &&
      booking.checkOutDate > checkInDate
    );
  }

  function formatShortDate(dateString) {
    const [year, month, day] = dateString.split('-');
    return `${day}.${month}.${year}`;
  }

  function renderAvailability() {
    if (!availabilityStatus || !stayPeriod) return;

    if (!currentQuote) {
      availabilityStatus.classList.add('hidden');
      availabilityStatus.textContent = '';
      stayPeriod.textContent = '';
      bookingToggle.disabled = false;
      bookingToggle.textContent = 'Забронювати номер';
      bookingPanel.classList.add('hidden');
      bookingToggle.setAttribute('aria-expanded', 'false');
      return;
    }

    const checkOutDate = getCheckoutDate(currentQuote.checkInDate, currentQuote.nights);
    stayPeriod.textContent = `${formatShortDate(currentQuote.checkInDate)} — ${formatShortDate(checkOutDate)} (${formatCount(currentQuote.nights, { one: 'ніч', few: 'ночі', many: 'ночей' })})`;

    const isDuplicate = isDuplicateBooking(currentQuote.room.id, currentQuote.checkInDate, currentQuote.nights);
    availabilityStatus.textContent = isDuplicate
      ? 'Ви вже оформили заявку на цей номер на обрані дати. Оберіть інші дати або інший варіант проживання'
      : '';
    availabilityStatus.classList.toggle('hidden', !isDuplicate);
    bookingToggle.disabled = isDuplicate;
    bookingToggle.textContent = isDuplicate ? 'Заявка вже оформлена' : 'Забронювати номер';
    if (isDuplicate) {
      bookingPanel.classList.add('hidden');
      bookingToggle.setAttribute('aria-expanded', 'false');
    }
  }

  function appendDetailRows(list, rows) {
    rows.forEach(([term, value]) => {
      const row = document.createElement('div');
      const title = document.createElement('dt');
      title.className = 'opacity-70';
      title.textContent = term;
      const description = document.createElement('dd');
      description.className = 'font-semibold';
      description.textContent = value;
      row.append(title, description);
      list.append(row);
    });
  }

  function isStoredBooking(booking) {
    return Boolean(booking) &&
      typeof booking.id === 'string' &&
      typeof booking.guestName === 'string' &&
      typeof booking.roomId === 'string' &&
      isValidISODate(booking.checkInDate) &&
      isValidISODate(booking.checkOutDate) &&
      typeof booking.roomName === 'string' &&
      Array.isArray(booking.services) &&
      Number.isInteger(booking.nights) &&
      Number.isInteger(booking.adults) &&
      Number.isInteger(booking.children) &&
      Number.isFinite(booking.total) &&
      Number.isFinite(booking.deposit) &&
      Number.isFinite(booking.balance);
  }

  function readSavedBookings() {
    const stored = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (stored === null) return [];

    const bookings = JSON.parse(stored);
    if (!Array.isArray(bookings) || bookings.some((booking) => !isStoredBooking(booking))) {
      throw new Error('Список збережених бронювань має некоректний формат.');
    }
    return bookings;
  }

  function writeSavedBookings(bookings) {
    window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
  }

  function showBookingStorageError(error, message) {
    console.error(message, error);
    if (!bookingStorageError) return;
    bookingStorageError.textContent = message;
    bookingStorageError.classList.remove('hidden');
  }

  function clearBookingStorageError() {
    if (!bookingStorageError) return;
    bookingStorageError.textContent = '';
    bookingStorageError.classList.add('hidden');
  }

  function removeSavedBooking(id) {
    const remainingBookings = savedBookings.filter((booking) => booking.id !== id);
    try {
      writeSavedBookings(remainingBookings);
    } catch (error) {
      showBookingStorageError(error, 'Не вдалося скасувати заявку у сховищі браузера. Спробуйте ще раз.');
      return;
    }

    savedBookings = remainingBookings;
    clearBookingStorageError();
    renderSavedBookings();
    updateQuote();
  }

  function renderSavedBookings() {
    const cards = document.createDocumentFragment();
    savedBookings.forEach((booking) => {
      const card = document.createElement('article');
      card.className = 'rounded-xl border border-espresso/10 bg-white p-5 dark:border-dark-text/10 dark:bg-dark-card';
      const title = document.createElement('h4');
      title.className = 'font-semibold text-terracotta-600 dark:text-terracotta-500';
      title.textContent = booking.id;

      const dates = document.createElement('p');
      dates.className = 'mt-2 text-sm';
      dates.textContent = `${formatDate(booking.checkInDate)} — ${formatDate(booking.checkOutDate)} · ${booking.roomName}`;

      const guests = document.createElement('p');
      guests.className = 'mt-1 text-sm opacity-75';
      guests.textContent = `${booking.guestName} · ${formatCount(booking.adults, { one: 'дорослий', few: 'дорослих', many: 'дорослих' })}, ${formatCount(booking.children, { one: 'дитина', few: 'дитини', many: 'дітей' })}`;

      const selectedServices = document.createElement('p');
      selectedServices.className = 'mt-2 text-sm';
      selectedServices.textContent = `Послуги: ${booking.services.length ? booking.services.join(', ') : 'Не обрано'}`;

      const amounts = document.createElement('p');
      amounts.className = 'mt-2 text-sm font-medium';
      amounts.textContent = `Повна сума: ${moneyFormatter.format(booking.total)} · Передоплата 30%: ${moneyFormatter.format(booking.deposit)}`;

      const cancelButton = document.createElement('button');
      cancelButton.type = 'button';
      cancelButton.className = 'mt-4 rounded-lg border border-espresso/20 px-4 py-2 text-sm font-semibold transition-colors hover:bg-sand-100 dark:border-dark-text/20 dark:hover:bg-dark-bg';
      cancelButton.textContent = 'Скасувати заявку';
      cancelButton.addEventListener('click', () => removeSavedBooking(booking.id));

      card.append(title, dates, guests, selectedServices, amounts, cancelButton);
      cards.append(card);
    });

    savedBookingsList.replaceChildren(cards);
    savedBookingsSection.classList.toggle('hidden', savedBookings.length === 0);
  }

  function initializeSavedBookings() {
    savedBookingsReady = false;
    try {
      savedBookings = readSavedBookings();
      savedBookingsReady = true;
      clearBookingStorageError();
      renderSavedBookings();
    } catch (error) {
      savedBookings = [];
      renderSavedBookings();
      showBookingStorageError(error, 'Не вдалося прочитати збережені бронювання. Перевірте сховище браузера.');
    }
  }

  function createBookingRecord(quote) {
    const createdAt = new Date();
    const datePart = localDateString(createdAt).replace(/-/g, '');
    let id;
    do {
      id = `ZO-${datePart}-${Math.floor(10000 + Math.random() * 90000)}`;
    } while (savedBookings.some((booking) => booking.id === id));

    return {
      id,
      createdAt: createdAt.toISOString(),
      guestName: nameInput.value.trim(),
      guestPhone: phoneInput.value,
      guestEmail: emailInput.value.trim(),
      comment: document.querySelector('#guest-comment').value,
      roomId: quote.room.id,
      roomName: quote.room.name,
      checkInDate: quote.checkInDate,
      checkOutDate: getCheckoutDate(quote.checkInDate, quote.nights),
      nights: quote.nights,
      adults: quote.adults,
      children: quote.children,
      services: quote.selectedServices,
      total: quote.payableTotal,
      deposit: quote.deposit,
      balance: quote.balance
    };
  }

  function renderConfirmation(booking) {
    const heading = document.createElement('h3');
    heading.className = 'text-2xl font-semibold text-terracotta-600 dark:text-terracotta-500';
    heading.textContent = 'Заявку на бронювання збережено!';

    const greeting = document.createElement('p');
    greeting.className = 'mt-2';
    greeting.textContent = `Дякуємо, ${booking.guestName}! Запис збережено в цьому браузері; це ще не є підтвердженим бронюванням.`;

    const details = document.createElement('dl');
    details.className = 'mt-5 grid gap-2 text-sm sm:grid-cols-2';
    const rows = [
      ['Номер заявки', booking.id],
      ['Номер', booking.roomName],
      ['Дати', `${formatDate(booking.checkInDate)} — ${formatDate(booking.checkOutDate)}`],
      ['Тривалість', formatCount(booking.nights, { one: 'ніч', few: 'ночі', many: 'ночей' })],
      ['Гості', `${formatCount(booking.adults, { one: 'дорослий', few: 'дорослих', many: 'дорослих' })}, ${formatCount(booking.children, { one: 'дитина', few: 'дитини', many: 'дітей' })}`],
      ['Послуги', booking.services.length ? booking.services.join(', ') : 'Не обрано'],
      ['Повна сума', moneyFormatter.format(booking.total)],
      ['Передоплата для бронювання (30%)', moneyFormatter.format(booking.deposit)],
      ['Залишок при заселенні (70%)', moneyFormatter.format(booking.balance)]
    ];
    appendDetailRows(details, rows);

    const paymentTerms = document.createElement('p');
    paymentTerms.className = 'mt-5 text-sm leading-relaxed opacity-80';
    paymentTerms.textContent = 'Бронь фіксується після внесення 30% передоплати за реквізитами IBAN або карткою, які менеджер надішле в месенджер після дзвінка.';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'mt-5 rounded-lg border border-espresso/20 px-5 py-2 font-semibold transition-colors hover:bg-sand-100 dark:border-dark-text/20 dark:hover:bg-dark-card';
    closeButton.textContent = 'Закрити повідомлення';
    closeButton.addEventListener('click', () => {
      confirmationBox.classList.add('hidden');
      confirmationBox.replaceChildren();
    });

    confirmationBox.replaceChildren(heading, greeting, details, paymentTerms, closeButton);
    confirmationBox.classList.remove('hidden');
  }

  function handlePhoneInput() {
    const digits = phoneInput.value.replace(/\D/g, '');
    if (!digits) {
      phoneInput.value = '';
      return;
    }

    let nationalDigits;
    if (digits.startsWith('380')) {
      nationalDigits = digits.slice(3);
    } else if (digits.startsWith('80')) {
      nationalDigits = digits.slice(2);
    } else if (digits.startsWith('0')) {
      nationalDigits = digits.slice(1);
    } else {
      nationalDigits = digits;
    }
    nationalDigits = nationalDigits.slice(0, 9);

    let formatted = '+380';
    if (nationalDigits.length) formatted += ` (${nationalDigits.slice(0, 2)}`;
    if (nationalDigits.length >= 2) formatted += ')';
    if (nationalDigits.length > 2) formatted += ` ${nationalDigits.slice(2, 5)}`;
    if (nationalDigits.length > 5) formatted += `-${nationalDigits.slice(5, 7)}`;
    if (nationalDigits.length > 7) formatted += `-${nationalDigits.slice(7, 9)}`;
    phoneInput.value = formatted;
  }

  function validateBookingField(input, errorElement, value, message) {
    const valid = Boolean(value);
    input.classList.toggle('border-red-500', !valid);
    input.setAttribute('aria-invalid', String(!valid));
    errorElement.classList.toggle('hidden', valid);
    errorElement.textContent = valid ? '' : message;
    return valid;
  }

  function validateName() {
    const value = nameInput.value.trim();
    let message = '';
    if (!value) {
      message = 'Поле обов’язкове.';
    } else if (value.length < 2) {
      message = 'Мінімум 2 символи.';
    } else if (!/^[\p{L}\s'-’ʼ]+$/u.test(value)) {
      message = 'Використовуйте лише літери, пробіли, дефіс або апостроф.';
    }
    return validateBookingField(nameInput, document.querySelector('#guest-name-error'), value && !message, message);
  }

  function validatePhone() {
    const digits = phoneInput.value.replace(/\D/g, '');
    const valid = digits.length === 12 && digits.startsWith('380') &&
      /^\+380 \(\d{2}\) \d{3}-\d{2}-\d{2}$/.test(phoneInput.value);
    const message = phoneInput.value.trim() ? 'Введіть коректний український номер.' : 'Поле обов’язкове.';
    phoneInput.classList.toggle('border-red-500', !valid);
    phoneInput.setAttribute('aria-invalid', String(!valid));
    const errorElement = document.querySelector('#guest-phone-error');
    errorElement.classList.toggle('hidden', valid);
    errorElement.textContent = valid ? '' : message;
    return valid;
  }

  function validateEmail() {
    const value = emailInput.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    const message = value ? 'Введіть коректну адресу email.' : 'Поле обов’язкове.';
    emailInput.classList.toggle('border-red-500', !valid);
    emailInput.setAttribute('aria-invalid', String(!valid));
    const errorElement = document.querySelector('#guest-email-error');
    errorElement.classList.toggle('hidden', valid);
    errorElement.textContent = valid ? '' : message;
    return valid;
  }

  async function loadCalculatorData() {
    try {
      const response = await fetch(DATA_URL);
      if (!response.ok) {
        throw new Error(`Помилка HTTP ${response.status} під час завантаження даних калькулятора.`);
      }

      const data = await response.json();
      if (!data || !Array.isArray(data.rooms) || !Array.isArray(data.services) ||
          data.rooms.some((room) => !room.id || !room.name || !Number.isFinite(room.pricePerNight) || !Number.isFinite(room.maxGuests) ||
            !Array.isArray(room.amenities)) ||
          data.services.some((service) => !service.id || !service.name || !Number.isFinite(service.price) ||
                !['per_night', 'per_guest', 'per_guest_night', 'per_stay'].includes(service.priceType) ||
                typeof service.scheduleInfo !== 'string' || !service.scheduleInfo.trim())) {
        throw new Error('Файл даних калькулятора має некоректну структуру.');
      }

      rooms = data.rooms;
      services = data.services;
      renderRoomOptions();
      renderServices();
      updateQuote();
    } catch (error) {
      console.error('Не вдалося завантажити дані калькулятора:', error);
      roomSelect.replaceChildren();
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Номери тимчасово недоступні';
      roomSelect.append(option);
      servicesList.textContent = 'Не вдалося завантажити додаткові послуги.';
      showCalculatorError('Не вдалося завантажити ціни та номери. Перевірте з’єднання та спробуйте оновити сторінку.');
    }
  }

  const today = localDateString(new Date());
  checkInInput.min = today;
  checkInInput.value = today;

  roomSelect.addEventListener('change', updateQuote);
  roomSelect.addEventListener('input', updateQuote);
  checkInInput.addEventListener('input', handleDateChange);
  checkInInput.addEventListener('change', handleDateChange);

  [nightsInput].forEach((input) => {
    input.addEventListener('input', () => {
      clampNumberInput(input, 1, 30, 'nights');
      updateQuote();
    });
    input.addEventListener('change', () => {
      clampNumberInput(input, 1, 30, 'nights');
      updateQuote();
    });
    input.addEventListener('blur', () => {
      if (input.value.trim() === '') {
        input.value = '1';
        nightsHint.textContent = `Порожнє значення замінено на ${formatCount(1, { one: 'ніч', few: 'ночі', many: 'ночей' })}.`;
        updateQuote();
      }
    });
  });
  adultsInput.addEventListener('change', updateQuote);
  childrenInput.addEventListener('change', updateQuote);

  bookingToggle.addEventListener('click', updateBookingToggle);
  roomSuggestionButton.addEventListener('click', suggestRoomForGuests);
  document.querySelector('#booking-cancel').addEventListener('click', () => {
    bookingPanel.classList.add('hidden');
    bookingToggle.setAttribute('aria-expanded', 'false');
    bookingToggle.focus();
  });
  nameInput.addEventListener('input', validateName);
  nameInput.addEventListener('blur', validateName);
  phoneInput.addEventListener('input', () => {
    handlePhoneInput();
    validatePhone();
  });
  phoneInput.addEventListener('blur', validatePhone);
  emailInput.addEventListener('input', validateEmail);
  emailInput.addEventListener('blur', validateEmail);

  const commentInput = document.querySelector('#guest-comment');
  document.querySelectorAll('[data-emoji]').forEach((button) => {
    button.addEventListener('click', () => {
      const start = commentInput.selectionStart;
      const end = commentInput.selectionEnd;
      commentInput.setRangeText(button.dataset.emoji, start, end, 'end');
      commentInput.focus();
      commentInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!currentQuote || currentQuote.exceedsCapacity) {
      return;
    }

    const validName = validateName();
    const validPhone = validatePhone();
    const validEmail = validateEmail();
    if (!validName || !validPhone || !validEmail) return;

    if (!savedBookingsReady) {
      showBookingStorageError(new Error('Сховище недоступне або містить некоректні дані.'), 'Заявку не збережено. Не вдалося прочитати сховище бронювань у цьому браузері.');
      return;
    }

    try {
      savedBookings = readSavedBookings();
      renderSavedBookings();
      clearBookingStorageError();
    } catch (error) {
      showBookingStorageError(error, 'Заявку не збережено. Не вдалося оновити список бронювань у цьому браузері.');
      return;
    }

    updateQuote();
    if (!currentQuote || currentQuote.exceedsCapacity ||
        isDuplicateBooking(currentQuote.room.id, currentQuote.checkInDate, currentQuote.nights)) {
      return;
    }

    const booking = createBookingRecord(currentQuote);
    const updatedBookings = [...savedBookings, booking];
    try {
      writeSavedBookings(updatedBookings);
    } catch (error) {
      showBookingStorageError(error, 'Не вдалося зберегти заявку в цьому браузері. Перевірте налаштування сховища та спробуйте ще раз.');
      return;
    }

    savedBookings = updatedBookings;
    clearBookingStorageError();
    renderSavedBookings();
    updateQuote();
    renderConfirmation(booking);
    bookingForm.reset();
    [nameInput, phoneInput, emailInput].forEach((input) => {
      input.classList.remove('border-red-500');
      input.removeAttribute('aria-invalid');
    });
    document.querySelectorAll('#guest-name-error, #guest-phone-error, #guest-email-error').forEach((error) => {
      error.textContent = '';
      error.classList.add('hidden');
    });
    bookingPanel.classList.add('hidden');
    bookingToggle.setAttribute('aria-expanded', 'false');
    confirmationBox.scrollIntoView({ behavior: 'auto', block: 'center' });
  });

  initializeSavedBookings();
  window.addEventListener('storage', (event) => {
    if (event.key !== BOOKINGS_STORAGE_KEY && event.key !== null) return;
    initializeSavedBookings();
    updateQuote();
  });
  loadCalculatorData();
})();
