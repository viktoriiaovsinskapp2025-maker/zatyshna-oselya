(() => {
  const DATA_URL = 'data/data.json';
  const SWIPER_SCRIPT_URL = 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js';
  const SWIPER_STYLES_URL = 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css';
  const FANCYBOX_SCRIPT_URL = 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.umd.js';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const currencyFormatter = new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency: 'UAH',
    maximumFractionDigits: 0
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('a[href*="#"]');
    if (!link) return;

    const linkUrl = new URL(link.href);
    const isHomePage = window.location.pathname === '/' || window.location.pathname.endsWith('/index.html');
    const isCurrentPage = linkUrl.origin === window.location.origin &&
      (linkUrl.pathname === window.location.pathname ||
        (isHomePage && linkUrl.pathname.endsWith('/index.html')));
    if (!isCurrentPage || !linkUrl.hash) return;

    const targetElement = document.getElementById(linkUrl.hash.slice(1));
    if (!targetElement) return;

    event.preventDefault();
    const room = linkUrl.searchParams.get('room');
    const roomSelect = document.querySelector('#room-select');
    if (room !== null && roomSelect) {
      roomSelect.value = room;
      roomSelect.dispatchEvent(new Event('change'));
    }
    window.history.replaceState(window.history.state, '', linkUrl.href);
    window.scrollTo({
      top: targetElement.getBoundingClientRect().top + window.scrollY - 88,
      behavior: 'smooth'
    });
  });

  function showLoadError(container) {
    container.replaceChildren();
    const message = document.createElement('p');
    message.className = 'rounded-lg bg-red-50 p-4 text-red-800 dark:bg-red-950 dark:text-red-100';
    message.setAttribute('role', 'alert');
    message.textContent = 'Не вдалося завантажити інформацію. Перевірте з’єднання та спробуйте оновити сторінку.';
    container.append(message);
  }

  function renderRooms(container, rooms) {
    container.replaceChildren();
    const cards = document.createDocumentFragment();

    rooms.slice(0, 3).forEach((room) => {
      const card = document.createElement('article');
      card.className = 'group overflow-hidden rounded-2xl border border-transparent bg-sand-100 shadow-sm dark:border-[#4A382E] dark:bg-dark-card';

      const imageFrame = document.createElement('div');
      imageFrame.className = 'overflow-hidden';
      const image = document.createElement('img');
      image.className = 'h-56 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110';
      image.width = 720;
      image.height = 427;
      image.src = room.image;
      image.alt = room.name;
      image.loading = 'lazy';
      image.decoding = 'async';
      imageFrame.append(image);

      const content = document.createElement('div');
      content.className = 'flex h-full flex-col p-5';

      const categoryBadge = document.createElement('span');
      categoryBadge.className = 'category-badge mb-3 inline-flex w-fit rounded-full bg-terracotta-600 px-3 py-1 text-xs font-semibold text-white dark:bg-terracotta-500 dark:text-dark-bg';
      categoryBadge.textContent = room.categoryLabel;

      const title = document.createElement('h3');
      title.className = 'text-xl font-semibold';
      title.textContent = room.name;

      const details = document.createElement('p');
      details.className = 'mt-2 text-sm opacity-80';
      details.textContent = `${room.area} м² · до ${room.maxGuests} гостей`;

      const description = document.createElement('p');
      description.className = 'mt-3';
      description.textContent = room.description;

      const amenities = document.createElement('ul');
      amenities.className = 'mt-3 list-disc space-y-1 pl-5 text-sm opacity-80';
      room.amenities.forEach((amenity) => {
        const item = document.createElement('li');
        item.textContent = amenity;
        amenities.append(item);
      });

      const price = document.createElement('p');
      price.className = 'mt-5 font-semibold';
      price.textContent = `${currencyFormatter.format(room.pricePerNight)} / ніч`;
      const breakfastHint = document.createElement('p');
      breakfastHint.className = 'mt-1 text-sm opacity-75';
      breakfastHint.textContent = 'Сніданок від шефа вже входить у базову вартість кожного номера.';

      const link = document.createElement('a');
      link.className = 'mt-4 inline-flex justify-center rounded-lg bg-terracotta-500 px-5 py-3 font-medium text-white transition-colors hover:bg-terracotta-600';
      link.href = `index.html?room=${encodeURIComponent(room.id)}#calculator-section`;
      link.textContent = 'Розрахувати вартість';

      content.append(categoryBadge, title, details, description, amenities, price, breakfastHint, link);
      card.append(imageFrame, content);
      cards.append(card);
    });

    container.append(cards);
  }

  function renderReviews(container, reviews) {
    container.replaceChildren();
    container.classList.add('swiper-wrapper');
    const slides = document.createDocumentFragment();

    reviews.forEach((review) => {
      const slide = document.createElement('div');
      slide.className = 'swiper-slide h-auto';

      const card = document.createElement('article');
      card.className = 'rounded-2xl border border-transparent bg-sand-100 p-6 sm:p-8 dark:border-[#4A382E] dark:bg-dark-card';

      const rating = document.createElement('p');
      rating.className = 'text-terracotta-600 dark:text-terracotta-500';
      rating.setAttribute('aria-label', `Оцінка: ${review.rating} з 5`);
      rating.textContent = '★'.repeat(review.rating);

      const text = document.createElement('blockquote');
      text.className = 'mt-3';
      text.textContent = `«${review.text}»`;

      const author = document.createElement('h3');
      author.className = 'mt-5 font-semibold';
      author.textContent = review.author;

      const details = document.createElement('p');
      details.className = 'mt-1 text-sm opacity-75';
      const reviewDate = new Date(`${review.date}T12:00:00`);
      const formattedDate = Number.isNaN(reviewDate.getTime())
        ? review.date
        : reviewDate.toLocaleDateString('uk-UA', { year: 'numeric', month: 'long' });
      details.textContent = `${review.city} · ${review.room} · ${formattedDate}`;

      card.append(rating, text, author, details);
      slide.append(card);
      slides.append(slide);
    });

    container.append(slides);
  }

  function loadSwiper() {
    if (!document.querySelector(`link[href="${SWIPER_STYLES_URL}"]`)) {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = SWIPER_STYLES_URL;
      document.head.append(stylesheet);
    }

    if (typeof window.Swiper === 'function') {
      return Promise.resolve(window.Swiper);
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SWIPER_SCRIPT_URL;
      script.async = true;
      script.onload = () => {
        if (typeof window.Swiper === 'function') {
          resolve(window.Swiper);
          return;
        }
        reject(new Error('Swiper завантажився, але його конструктор недоступний.'));
      };
      script.onerror = () => reject(new Error('Не вдалося завантажити бібліотеку Swiper.'));
      document.head.append(script);
    });
  }

  function enableOnDemandFancybox() {
    if (window.Fancybox || !document.querySelector('#territory-preview')) return;

    let fancyboxPromise;
    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a[data-fancybox]');
      if (!link || window.Fancybox) return;

      event.preventDefault();
      if (!fancyboxPromise) {
        fancyboxPromise = new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = FANCYBOX_SCRIPT_URL;
          script.async = true;
          script.onload = () => {
            if (window.Fancybox) {
              resolve(window.Fancybox);
              return;
            }
            reject(new Error('Fancybox завантажився, але його API недоступний.'));
          };
          script.onerror = () => reject(new Error('Не вдалося завантажити Fancybox.'));
          document.head.append(script);
        }).catch((error) => {
          fancyboxPromise = undefined;
          throw error;
        });
      }

      fancyboxPromise
        .then((Fancybox) => {
          Fancybox.bind('[data-fancybox]', {});
          link.click();
        })
        .catch((error) => {
          console.error('Помилка відкриття галереї:', error);
          window.location.assign(link.href);
        });
    });
  }

  function getOrCreateControl(container, selector, tagName, className, label) {
    let control = container.querySelector(selector);
    if (!control) {
      control = document.createElement(tagName);
      control.className = className;
      if (tagName === 'button') {
        control.type = 'button';
        control.setAttribute('aria-label', label);
      }
      container.append(control);
    }
    return control;
  }

  async function initializeReviews(container, reviews) {
    let slider = container.closest('.swiper');

    if (!slider) {
      slider = document.createElement('div');
      slider.className = 'swiper';
      container.parentElement.insertBefore(slider, container);
      slider.append(container);
    }

    slider.classList.add('swiper');
    const pagination = getOrCreateControl(
      slider,
      '.swiper-pagination',
      'div',
      'swiper-pagination',
      'Пагінація відгуків'
    );
    const navigationContainer = slider.closest('#reviews-section') || slider;
    const previousButton = getOrCreateControl(
      navigationContainer,
      '.swiper-button-prev',
      'button',
      'swiper-button-prev',
      'Попередній відгук'
    );
    const nextButton = getOrCreateControl(
      navigationContainer,
      '.swiper-button-next',
      'button',
      'swiper-button-next',
      'Наступний відгук'
    );
    if (!previousButton.textContent.trim()) previousButton.textContent = '←';
    if (!nextButton.textContent.trim()) nextButton.textContent = '→';

    try {
      const Swiper = await loadSwiper();
      new Swiper(slider, {
        slidesPerView: 1,
        autoHeight: true,
        spaceBetween: 24,
        loop: reviews.length > 1,
        autoplay: prefersReducedMotion ? false : {
          delay: 5000,
          disableOnInteraction: false
        },
        pagination: {
          el: pagination,
          clickable: true
        },
        navigation: {
          prevEl: previousButton,
          nextEl: nextButton
        },
        breakpoints: {
          768: { slidesPerView: 2 },
          1024: { slidesPerView: 3 }
        }
      });
    } catch (error) {
      console.error('Помилка ініціалізації слайдера відгуків:', error);
      const message = document.createElement('p');
      message.className = 'mt-4 text-sm text-red-800 dark:text-red-100';
      message.setAttribute('role', 'status');
      message.textContent = 'Відгуки завантажені, але слайдер тимчасово недоступний.';
      slider.after(message);
    }
  }

  function initializeReviewsWhenVisible(container, reviews) {
    const section = container.closest('#reviews-section');
    const initialize = () => {
      initializeReviews(container, reviews).catch((error) => {
        console.error('Помилка ініціалізації слайдера відгуків:', error);
      });
    };

    if (!section || !('IntersectionObserver' in window)) {
      initialize();
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      initialize();
    }, { rootMargin: '200px' });
    observer.observe(section);
  }

  async function loadHotelData() {
    const roomsContainer = document.querySelector('#featured-rooms');
    const reviewsContainer = document.querySelector('#reviews-wrapper');
    if (!roomsContainer && !reviewsContainer) {
      return;
    }

    try {
      const response = await fetch(DATA_URL);
      if (!response.ok) {
        throw new Error(`Помилка HTTP ${response.status} під час завантаження даних готелю.`);
      }

      const data = await response.json();
      if (!data || !Array.isArray(data.rooms) || !Array.isArray(data.reviews) ||
          data.rooms.some((room) => !room || typeof room.name !== 'string' ||
            typeof room.image !== 'string' || typeof room.description !== 'string' ||
            !Array.isArray(room.amenities)) ||
          data.reviews.some((review) => !review || typeof review.author !== 'string' ||
            typeof review.text !== 'string' || !Number.isInteger(review.rating) ||
            review.rating < 0 || review.rating > 5)) {
        throw new Error('Файл даних готелю має некоректну структуру.');
      }

      if (roomsContainer) {
        renderRooms(roomsContainer, data.rooms);
      }
      if (reviewsContainer) {
        renderReviews(reviewsContainer, data.reviews);
        initializeReviewsWhenVisible(reviewsContainer, data.reviews);
      }
    } catch (error) {
      console.error('Не вдалося завантажити дані готелю:', error);
      if (roomsContainer) {
        showLoadError(roomsContainer);
      }
      if (reviewsContainer) {
        showLoadError(reviewsContainer);
      }
    }
  }

  loadHotelData();
  enableOnDemandFancybox();

  if (window.Fancybox) {
    window.Fancybox.bind("[data-fancybox]", {});
  }
})();

(() => {
  const heading = document.querySelector('#hero-title');
  const phrase = document.querySelector('#hero-typewriter');
  if (!heading || !phrase) return;

  const fullText = ' у серці Карпат, де час сповільнюється';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    phrase.textContent = fullText;
    return;
  }
  const originalMinHeight = heading.style.minHeight;
  let isTyping = false;

  phrase.textContent = fullText;
  const fullHeight = heading.getBoundingClientRect().height;
  phrase.textContent = '';
  heading.style.minHeight = `${fullHeight}px`;

  function startTyping() {
    if (isTyping) return;
    isTyping = true;
    const text = document.createTextNode('');
    const cursor = document.createElement('span');
    cursor.className = 'ml-1 animate-pulse text-terracotta-500';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.textContent = '|';
    phrase.replaceChildren(text, cursor);

    let position = 0;
    const typeNextCharacter = () => {
      if (position < fullText.length) {
        text.appendData(fullText[position]);
        position += 1;
        window.setTimeout(typeNextCharacter, 65);
      } else {
        cursor.remove();
        heading.style.minHeight = originalMinHeight;
        isTyping = false;
      }
    };
    typeNextCharacter();
  }

  heading.addEventListener('mouseenter', startTyping);
  startTyping();
})();

(() => {
  const currencyFormatter = new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency: 'UAH',
    maximumFractionDigits: 0
  });

  async function getData() {
    const response = await fetch('data/data.json');
    if (!response.ok) throw new Error(`Помилка HTTP ${response.status}`);
    return response.json();
  }

  function showLoadError(container) {
    container.replaceChildren();
    const message = document.createElement('p');
    message.className = 'rounded-lg bg-red-50 p-4 text-red-800 dark:bg-red-950 dark:text-red-100';
    message.setAttribute('role', 'alert');
    message.textContent = 'Не вдалося завантажити дані. Перевірте з’єднання та оновіть сторінку.';
    container.append(message);
  }

  function initializeRooms(data) {
    const grid = document.querySelector('#all-rooms-grid');
    if (!grid) return;

    const categoryButtons = [...document.querySelectorAll('[data-category]')];
    const guestsFilter = document.querySelector('#guests-filter');
    const resultsCount = document.querySelector('#rooms-results-count');
    if (!guestsFilter || !resultsCount) {
      console.error('Фільтрам номерів бракує обов’язкових елементів керування.');
      return;
    }
    let category = 'all';

    const render = () => {
      const minimumGuests = Number(guestsFilter.value);
      const filtered = data.rooms.filter((room) =>
        (category === 'all' || room.category === category) &&
        room.maxGuests >= minimumGuests
      );
      resultsCount.textContent = `Знайдено номерів: ${filtered.length}.`;

      grid.replaceChildren();
      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'md:col-span-2 rounded-2xl border border-espresso/10 bg-sand-100 p-8 text-center dark:border-dark-text/10 dark:bg-dark-card';
        const text = document.createElement('p');
        text.className = 'text-lg font-semibold';
        text.textContent = 'За вибраними фільтрами номерів не знайдено.';
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.className = 'mt-5 rounded-lg bg-terracotta-500 px-5 py-3 font-semibold text-white hover:bg-terracotta-600';
        reset.textContent = 'Скинути фільтри';
        reset.addEventListener('click', () => {
          category = 'all';
          guestsFilter.value = '0';
          categoryButtons.forEach((button) => {
            const active = button.dataset.category === 'all';
            button.setAttribute('aria-pressed', String(active));
            button.className = active
              ? 'room-filter rounded-lg bg-terracotta-500 px-4 py-2 font-medium text-white'
              : 'room-filter rounded-lg border border-espresso/20 px-4 py-2 font-medium hover:bg-sand-50 dark:border-dark-text/20 dark:hover:bg-dark-bg';
          });
          render();
        });
        empty.append(text, reset);
        grid.append(empty);
        return;
      }

      filtered.forEach((room) => {
        const card = document.createElement('article');
        card.className = 'group overflow-hidden rounded-2xl border border-transparent bg-sand-100 shadow-sm dark:border-[#4A382E] dark:bg-dark-card';
        const link = document.createElement('a');
        link.href = room.image;
        link.dataset.fancybox = 'rooms-gallery';
        link.dataset.caption = room.name;
        link.setAttribute('aria-label', `Збільшити фото: ${room.name}`);
        link.className = 'block overflow-hidden';
        const image = document.createElement('img');
        image.className = 'h-64 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110';
        image.width = 720;
        image.height = 427;
        image.src = room.image;
        image.alt = room.name;
        image.loading = 'lazy';
        image.decoding = 'async';
        link.append(image);

        const content = document.createElement('div');
        content.className = 'p-6';
        const badges = document.createElement('div');
        badges.className = 'mb-3 flex flex-wrap gap-2';
        const categoryBadge = document.createElement('span');
        categoryBadge.className = 'category-badge inline-flex w-fit rounded-full bg-terracotta-600 px-3 py-1 text-xs font-semibold text-white dark:bg-terracotta-500 dark:text-dark-bg';
        categoryBadge.textContent = room.categoryLabel;
        badges.append(categoryBadge);
        const title = document.createElement('h3');
        title.className = 'text-2xl font-semibold';
        title.textContent = room.name;
        const details = document.createElement('p');
        details.className = 'mt-2 text-sm opacity-75';
        details.textContent = `${room.area} м² · до ${room.maxGuests} гостей`;
        const description = document.createElement('p');
        description.className = 'mt-4';
        description.textContent = room.description;
        const amenities = document.createElement('ul');
        amenities.className = 'mt-3 list-disc space-y-1 pl-5 text-sm opacity-80';
        room.amenities.forEach((amenity) => {
          const item = document.createElement('li');
          item.textContent = amenity;
          amenities.append(item);
        });
        const bottom = document.createElement('div');
        bottom.className = 'mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between';
        const pricing = document.createElement('div');
        const price = document.createElement('p');
        price.className = 'font-semibold';
        price.textContent = `${currencyFormatter.format(room.pricePerNight)} / ніч`;
        const breakfastHint = document.createElement('p');
        breakfastHint.className = 'text-sm opacity-75';
        breakfastHint.textContent = 'Сніданок від шефа вже входить у базову вартість кожного номера.';
        pricing.append(price, breakfastHint);
        const calculate = document.createElement('a');
        calculate.className = 'inline-flex justify-center rounded-lg bg-terracotta-500 px-5 py-3 font-medium text-white hover:bg-terracotta-600';
        calculate.href = `index.html?room=${encodeURIComponent(room.id)}#calculator-section`;
        calculate.textContent = 'Розрахувати вартість';
        bottom.append(pricing, calculate);
        content.append(badges, title, details, description, amenities, bottom);
        card.append(link, content);
        grid.append(card);
      });

      if (window.Fancybox) window.Fancybox.bind('[data-fancybox="rooms-gallery"]');
    };

    categoryButtons.forEach((button) => {
      button.addEventListener('click', () => {
        category = button.dataset.category;
        categoryButtons.forEach((item) => {
          const active = item === button;
          item.setAttribute('aria-pressed', String(active));
          item.className = active
            ? 'room-filter rounded-lg bg-terracotta-500 px-4 py-2 font-medium text-white'
            : 'room-filter rounded-lg border border-espresso/20 px-4 py-2 font-medium hover:bg-sand-50 dark:border-dark-text/20 dark:hover:bg-dark-bg';
        });
        render();
      });
    });
    guestsFilter.addEventListener('change', render);
    render();
  }

  function initializeServices(data) {
    const grid = document.querySelector('#services-grid');
    if (!grid) return;
    grid.replaceChildren();
    const formatLabels = {
      per_night: 'за ніч',
      per_guest: 'за гостя',
      per_guest_night: 'за гостя / ніч',
      per_stay: 'за заїзд'
    };

    data.services.forEach((service) => {
      const card = document.createElement('article');
      card.className = 'group overflow-hidden rounded-2xl border border-transparent bg-sand-100 shadow-sm dark:border-[#4A382E] dark:bg-dark-card';
      const imageFrame = document.createElement('div');
      imageFrame.className = 'overflow-hidden';
      const image = document.createElement('img');
      image.className = 'h-56 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110';
      image.width = 720;
      image.height = 427;
      image.src = service.image;
      image.alt = service.name;
      image.loading = 'lazy';
      image.decoding = 'async';
      imageFrame.append(image);
      const content = document.createElement('div');
      content.className = 'p-6';
      const title = document.createElement('h3');
      title.className = 'text-2xl font-semibold';
      title.textContent = service.name;
      const description = document.createElement('p');
      description.className = 'mt-3';
      description.textContent = service.description;
      const schedule = document.createElement('p');
      schedule.className = 'mt-2 text-sm leading-relaxed opacity-70';
      schedule.textContent = service.scheduleInfo;
      const price = document.createElement('p');
      price.className = 'mt-5 font-semibold text-terracotta-600 dark:text-terracotta-500';
      price.textContent = `${currencyFormatter.format(service.price)} · ${formatLabels[service.priceType] || 'за форматом'}`;
      const link = document.createElement('a');
      link.className = 'mt-5 inline-flex rounded-lg bg-terracotta-500 px-5 py-3 font-medium text-white hover:bg-terracotta-600';
      link.href = 'index.html#calculator-section';
      link.textContent = 'Додати до розрахунку';
      content.append(title, description, schedule, price, link);
      card.append(imageFrame, content);
      grid.append(card);
    });
  }

  function initializeContactForm() {
    const form = document.querySelector('#contact-form');
    if (!form) return;

    const phone = form.querySelector('#contact-phone');
    if (!phone) {
      console.error('Форма контактів не містить поля телефону.');
      return;
    }
    phone.addEventListener('focus', () => {
      if (!phone.value) phone.value = '+380';
    });

    const fields = {
      name: {
        input: form.querySelector('#contact-name'),
        error: form.querySelector('#contact-name-error'),
        regex: /^[А-Яа-яІіЇїЄєҐґA-Za-z\s'-]{2,40}$/,
        message: 'Введіть ім’я від 2 до 40 літер.'
      },
      phone: {
        input: phone,
        error: form.querySelector('#contact-phone-error'),
        regex: /^\+380\d{9}$/,
        message: 'Введіть телефон у форматі +380XXXXXXXXX.'
      },
      email: {
        input: form.querySelector('#contact-email'),
        error: form.querySelector('#contact-email-error'),
        regex: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
        message: 'Введіть коректну адресу email.'
      }
    };

    const validateField = (field) => {
      const valid = field.regex.test(field.input.value.trim());
      field.input.classList.toggle('border-red-500', !valid);
      field.input.setAttribute('aria-invalid', String(!valid));
      field.error.classList.toggle('hidden', valid);
      field.error.textContent = valid ? '' : field.message;
      return valid;
    };

    const messageInput = form.querySelector('#contact-message');
    const messageError = form.querySelector('#contact-message-error');
    const topicInput = form.querySelector('#contact-topic');
    const params = new URLSearchParams(window.location.search);
    if (params.get('topic') === 'waitlist') {
      topicInput.value = 'waitlist';
      const roomName = params.get('room');
      const checkInDate = params.get('checkIn');
      const nights = params.get('nights');
      if (roomName && checkInDate && nights) {
        messageInput.value = `Прошу додати мене до листа очікування: ${roomName}, заїзд ${checkInDate}, ${nights} ночі.`;
      }
    }
    const validateMessage = () => {
      const valid = messageInput.value.trim().length >= 10;
      messageInput.classList.toggle('border-red-500', !valid);
      messageInput.setAttribute('aria-invalid', String(!valid));
      messageError.classList.toggle('hidden', valid);
      messageError.textContent = valid ? '' : 'Повідомлення має містити мінімум 10 символів.';
      return valid;
    };

    Object.values(fields).forEach((field) => {
      field.input.addEventListener('blur', () => validateField(field));
      field.input.addEventListener('input', () => {
        if (!field.error.classList.contains('hidden')) validateField(field);
      });
    });
    messageInput.addEventListener('blur', validateMessage);
    messageInput.addEventListener('input', () => {
      if (!messageError.classList.contains('hidden')) validateMessage();
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const fieldsAreValid = Object.values(fields).map(validateField).every(Boolean);
      const messageIsValid = validateMessage();
      if (!fieldsAreValid || !messageIsValid) return;
      const success = form.querySelector('#contact-success');
      success.textContent = 'Дякуємо! Ваш запит успішно надіслано.';
      success.classList.remove('hidden');
      form.reset();
      phone.value = '+380';
      Object.values(fields).forEach((field) => {
        field.input.classList.remove('border-red-500');
        field.input.setAttribute('aria-invalid', 'false');
        field.error.classList.add('hidden');
      });
      messageInput.classList.remove('border-red-500');
      messageInput.setAttribute('aria-invalid', 'false');
      messageError.classList.add('hidden');
    });
  }

  getData()
    .then((data) => {
      initializeRooms(data);
      initializeServices(data);
    })
    .catch((error) => {
      console.error(error);
      const roomsGrid = document.querySelector('#all-rooms-grid');
      const servicesGrid = document.querySelector('#services-grid');
      if (roomsGrid) showLoadError(roomsGrid);
      if (servicesGrid) showLoadError(servicesGrid);
    });

  initializeContactForm();
})();