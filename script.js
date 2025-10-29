/* =========================================================
   Полимер-Групп: улучшенный JS
   - Каталог из localStorage c админ-панели
   - Модальное окно, карусель, корзина
   - EmailJS: письмо администратору и клиенту ("заказ в работе")
   - Лёгкая анимация появления элементов
   ========================================================= */

/* --------- PRODUCTS: default + overrides from admin --------- */
const DEFAULT_PRODUCTS = [
  { id:'b1', category:'bottles', title:'PET бутылка 500 мл', price:18,
    images:[
      'https://avatars.mds.yandex.net/i?id=4d728ffc59416f0bf4058abbb420824d69993bcb-5101235-images-thumbs&n=13',
      'https://avatars.mds.yandex.net/i?id=deff08d944f952b72a49d6a814a19ca338c163c2-3524219-images-thumbs&n=13'
    ],
    desc:'Лёгкая прозрачная PET бутылка — подходит для воды и напитков.'
  },
  { id:'b2', category:'bottles', title:'PET бутылка 1 л', price:26,
    images:[
      'https://avatars.mds.yandex.net/i?id=2a9a14862006fe97b102b93c374b5606d8a5c2a5-10385077-images-thumbs&n=13',
      'https://avatars.mds.yandex.net/i?id=870e1082ded4b300be28d11d122984d187f67d66-5664298-images-thumbs&n=13'
    ],
    desc:'Удобная 1 литровая бутылка с устойчивой формой.'
  },
  { id:'p1', category:'preform', title:'Преформа 500 ml', price:9,
    images:['https://avatars.mds.yandex.net/i?id=6d0a15e72ecb4b409f8bf806aeda3c44a7d3bf44-3553023-images-thumbs&n=13'],
    desc:'Преформы высокого качества для современных линий розлива.'
  },
  { id:'p2', category:'preform', title:'Преформа 1 L', price:12,
    images:['https://avatars.mds.yandex.net/i?id=e44c71d0b68ea27caca45ef6a19111d207425ad9-4903597-images-thumbs&n=13'],
    desc:'Преформы для бутылок 1 литр.'
  },
  { id:'c1', category:'caps', title:'Крышка винтовая 28 мм', price:1.8,
    images:['https://avatars.mds.yandex.net/i?id=2713be97c82c2c6e7c3fa5e9908fb761ad1c84def15db530-11418334-images-thumbs&n=13'],
    desc:'Крышки ABS, герметичные, разных цветов.'
  },
  { id:'c2', category:'caps', title:'Пробка-дозатор', price:5.5,
    images:['https://avatars.mds.yandex.net/i?id=803ef75089c1355c2b9c56c64100d02f77639740-5234578-images-thumbs&n=13'],
    desc:'Крышки с дозатором для мыла и косметики.'
  },
];
const LS_PRODUCTS_KEY = 'pg_products';
function getProducts(){
  let overrides = [];
  try{ overrides = JSON.parse(localStorage.getItem(LS_PRODUCTS_KEY)) || []; }catch(e){}
  // merge by id (override defaults)
  const map = new Map(DEFAULT_PRODUCTS.map(p=>[p.id,p]));
  overrides.forEach(o=> map.set(o.id, {...map.get(o.id), ...o}));
  return Array.from(map.values());
}
function setProducts(arr){
  localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(arr));
}

/* --------- Nav --------- */
function toggleMenu(){
  const menu = document.getElementById('sideMenu');
  if(!menu) return;
  menu.classList.toggle('show');
  menu.setAttribute('aria-hidden', String(!menu.classList.contains('show')));
}

/* Greeting */
document.addEventListener('DOMContentLoaded', ()=>{
  const el = document.getElementById('greeting');
  if(el){
    const h = new Date().getHours();
    el.textContent = h < 10 ? 'Доброе утро — начните день с правильной упаковки!' :
                   (h < 18 ? 'Качество и надёжность — то, что вы искали!' :
                             'Поздний заказ? Мы готовы помочь и после работы!');
  }
  const preview = document.getElementById('previewCatalog');
  if(preview) renderPreview(preview);

  // Animations on scroll
  setupAppearAnimations();

  // restore cart count
  refreshCartUI();
});

/* --------- Catalog rendering --------- */
function renderCatalog(category){
  const catalogEl = document.getElementById('catalog') || document.getElementById('previewCatalog');
  if(!catalogEl) return;
  catalogEl.innerHTML = '';
  const items = getProducts().filter(p => p.category === category).slice(0, 48);
  items.forEach(p => {
    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('data-animate','');
    card.innerHTML = `
      <img src="${p.images[0]}" alt="${escapeHtml(p.title)}">
      <div class="body">
        <h3>${escapeHtml(p.title)}</h3>
        <div class="price">₽${formatPrice(p.price)}</div>
      </div>
    `;
    card.addEventListener('click', ()=> openProductModal(p.id));
    catalogEl.appendChild(card);
  });
  setupAppearAnimations();
}

function renderPreview(container){
  const items = getProducts().filter(p => p.category === 'bottles').slice(0,3);
  items.forEach(p=>{
    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('data-animate','');
    card.innerHTML = `
      <img src="${p.images[0]}" alt="${escapeHtml(p.title)}">
      <div class="body">
        <h3>${escapeHtml(p.title)}</h3>
        <div class="price">₽${formatPrice(p.price)}</div>
      </div>
    `;
    card.addEventListener('click', ()=> openProductModal(p.id));
    container.appendChild(card);
  });
}

/* --------- Modal & carousel --------- */
let currentProduct = null;
let carouselIndex = 0;

function openProductModal(productId){
  const product = getProducts().find(p => p.id === productId);
  if(!product) return;
  currentProduct = product;
  carouselIndex = 0;

  document.getElementById('modalTitle').textContent = product.title;
  document.getElementById('modalPrice').textContent = `₽${formatPrice(product.price)}`;
  document.getElementById('modalDesc').textContent = product.desc || '';
  document.getElementById('modalQty').value = 1;

  setCarouselMain(product.images[carouselIndex]);
  const thumbs = document.getElementById('carouselThumbs');
  thumbs.innerHTML = '';
  product.images.forEach((src, i)=>{
    const img = document.createElement('img');
    img.src = src; img.alt = `${product.title} ${i+1}`;
    if(i===carouselIndex) img.classList.add('active');
    img.addEventListener('click', ()=>{ carouselIndex = i; updateCarouselUI(); });
    thumbs.appendChild(img);
  });

  const modal = document.getElementById('productModal');
  modal.classList.add('show');
  modal.setAttribute('aria-hidden','false');
  document.getElementById('modalQty').focus();
}
function closeModal(id){
  const m = document.getElementById(id);
  if(m){ m.classList.remove('show'); m.setAttribute('aria-hidden','true'); }
}
function setCarouselMain(src){ const main = document.getElementById('carouselMainImg'); if(main) main.src = src; }
function updateCarouselUI(){
  if(!currentProduct) return;
  const imgs = currentProduct.images;
  if(carouselIndex < 0) carouselIndex = imgs.length - 1;
  if(carouselIndex >= imgs.length) carouselIndex = 0;
  setCarouselMain(imgs[carouselIndex]);
  const thumbs = document.querySelectorAll('#carouselThumbs img');
  thumbs.forEach((t,i)=> t.classList.toggle('active', i===carouselIndex));
}
function carouselNext(){ carouselIndex++; updateCarouselUI(); }
function carouselPrev(){ carouselIndex--; updateCarouselUI(); }

/* --------- Cart --------- */
const CART_KEY = 'polymer_cart_v2';
function getCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch(e){ return []; } }
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

function addToCartFromModal(){
  if(!currentProduct) return;
  const qty = Math.max(1, parseInt(document.getElementById('modalQty').value || 1));
  const pack = document.getElementById('modalPackage')?.value || 'box';
  const cart = getCart();
  cart.push({ id: currentProduct.id, title: currentProduct.title, price: currentProduct.price, qty, pack });
  saveCart(cart);
  refreshCartUI();
  closeModal('productModal');
  toggleCart(true);
}
function removeCartItem(index){
  const cart = getCart();
  if(index >=0 && index < cart.length) cart.splice(index,1);
  saveCart(cart); refreshCartUI();
}
function refreshCartUI(){
  const cart = getCart();
  const itemsEl = document.getElementById('cartItems');
  if(itemsEl){
    itemsEl.innerHTML = '';
    cart.forEach((it, idx)=>{
      const item = document.createElement('div');
      item.className = 'cart-item';
      item.innerHTML = `
        <div class="meta">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>${escapeHtml(it.title)}</strong>
            <button onclick="removeCartItem(${idx})" style="background:transparent;border:0;color:#999;cursor:pointer">✕</button>
          </div>
          <div style="font-size:0.9rem;color:#556">${it.qty} упак. • ${escapeHtml(it.pack)}</div>
          <div style="margin-top:6px;color:var(--accent);font-weight:700">₽${formatPrice(it.price * it.qty)}</div>
        </div>
      `;
      itemsEl.appendChild(item);
    });
  }
  const total = cart.reduce((s,i)=> s + (i.price * i.qty), 0);
  const totalEl = document.getElementById('cartTotal'); if(totalEl) totalEl.textContent = `₽${formatPrice(total)}`;
  const countEl = document.getElementById('cartCount'); if(countEl) countEl.textContent = cart.length;
}
function toggleCart(forceOpen){
  const panel = document.getElementById('cartPanel'); if(!panel) return;
  if(forceOpen === true){ panel.style.display = 'flex'; } else {
    panel.style.display = (panel.style.display === 'flex') ? 'none' : 'flex';
  }
  refreshCartUI();
}

/* --------- EmailJS (client + admin) --------- */
/* Вставьте реальные ключи внизу (EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_ADMIN_TEMPLATE_ID, EMAILJS_CLIENT_TEMPLATE_ID) */
const EMAILJS_PUBLIC_KEY = "ВАШ_PUBLIC_KEY";
const EMAILJS_SERVICE_ID = "ВАШ_SERVICE_ID";
const EMAILJS_ADMIN_TEMPLATE_ID = "ШАБЛОН_АДМИНУ";
const EMAILJS_CLIENT_TEMPLATE_ID = "ШАБЛОН_КЛИЕНТУ";

function initEmailJs(){
  if(!window.emailjs) return;
  try{ emailjs.init(EMAILJS_PUBLIC_KEY); }catch(e){ console.warn('EmailJS init skipped', e); }
}
document.addEventListener('DOMContentLoaded', initEmailJs);

function checkout(){
  const cart = getCart();
  if(!cart.length){ alert('Корзина пуста. Добавьте товары.'); return; }
  const phone = document.getElementById('checkoutPhone')?.value.trim();
  const email = document.getElementById('checkoutEmail')?.value.trim();
  if(!phone || !email){ alert('Пожалуйста, укажите телефон и email для связи.'); return; }

  // Детали заказа (текст)
  let orderDetails = cart.map((it,i)=> `${i+1}. ${it.title} — ${it.qty} упак. (${it.pack}) — ₽${formatPrice(it.price*it.qty)}`).join('\n');
  const total = cart.reduce((s,i)=> s + i.price * i.qty, 0);
  orderDetails += `\n\nИтого: ₽${formatPrice(total)}`;

  // Отправка письма администратору
  const sendAdmin = window.emailjs ? emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_ADMIN_TEMPLATE_ID, {
    to_email: "atf21@mail.ru",
    client_email: email,
    client_phone: phone,
    order_details: orderDetails
  }) : Promise.resolve();

  // Письмо клиенту: сразу "заказ в работе"
  const sendClient = window.emailjs ? emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_CLIENT_TEMPLATE_ID, {
    to_email: email,
    client_phone: phone,
    order_details: orderDetails
  }) : Promise.resolve();

  Promise.allSettled([sendAdmin, sendClient]).then((res)=>{
    alert('Заказ оформлен! Подтверждение отправлено на вашу почту.');
    localStorage.removeItem(CART_KEY);
    refreshCartUI(); toggleCart(false);
  }).catch((err)=>{
    console.error(err);
    alert('Заказ оформлен, но отправка письма не удалась. Мы свяжемся с вами.');
  });
}

/* Контактная форма */
function sendContactForm(e){
  e.preventDefault();
  const name = document.getElementById('cfName')?.value.trim();
  const phone = document.getElementById('cfPhone')?.value.trim();
  const email = document.getElementById('cfEmail')?.value.trim();
  const message = document.getElementById('cfMessage')?.value.trim();
  if(!name || !phone || !email){ alert('Заполните имя, телефон и email'); return; }

  if(window.emailjs){
    emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_ADMIN_TEMPLATE_ID, {
      to_email: "atf21@mail.ru",
      client_email: email,
      client_phone: phone,
      from_name: name,
      order_details: message || "(сообщение с формы)"
    }).then(()=>{
      alert('Сообщение отправлено! Мы свяжемся с вами.');
      (e.target.reset && e.target.reset());
    }).catch(err=>{
      console.error(err); alert('Не удалось отправить. Попробуйте позже.');
    });
  } else {
    // Резерв: открываем почтовый клиент
    const subject = encodeURIComponent(`Сообщение с сайта от ${name}`);
    const body = encodeURIComponent(`Имя: ${name}\nТелефон: ${phone}\nEmail: ${email}\n\n${message}`);
    window.location.href = `mailto:atf21@mail.ru?subject=${subject}&body=${body}`;
  }
}

/* --------- Small helpers --------- */
function formatPrice(n){ return Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2,minimumFractionDigits: (Math.round(n)===n?0:2)}); }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, (m)=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

/* ESC closes */
document.addEventListener('keydown', (e)=>{
  if(e.key === 'Escape'){
    closeModal('productModal');
    const panel = document.getElementById('cartPanel');
    if(panel) panel.style.display = 'none';
  }
});

/* Export functions */
window.renderCatalog = renderCatalog;
window.openProductModal = openProductModal;
window.closeModal = closeModal;
window.carouselNext = carouselNext;
window.carouselPrev = carouselPrev;
window.addToCartFromModal = addToCartFromModal;
window.toggleCart = toggleCart;
window.checkout = checkout;
window.sendContactForm = sendContactForm;

/* --------- Appear-on-scroll animations --------- */
function setupAppearAnimations(){
  const els = Array.from(document.querySelectorAll('[data-animate]')).filter(el => !el.classList.contains('in'));
  if(!els.length) return;
  const io = new IntersectionObserver((entries, obs)=>{
    entries.forEach(en=>{
      if(en.isIntersecting){
        en.target.classList.add('in');
        obs.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });
  els.forEach(el=> io.observe(el));
}