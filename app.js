const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s))
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const menu = $('.menu'),
  nav = $('nav'),
  sections = $$('section')
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v) => {
  v = clamp(v)
  return v * v * (3 - 2 * v)
}
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const bot = 'https://t.me/GetsGiftsRobot'
function external(a) {
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
}
$$('a[href^="https://"]').forEach(external)
function toggleMenu(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'))
document.addEventListener('click', (e) => {
  if (!e.target.closest('.menu')) toggleMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleMenu(false)
})
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('header')) toggleMenu(false)
})
let flight = 0
function stopFlight() {
  cancelAnimationFrame(flight)
  flight = 0
}
for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
  addEventListener(event, stopFlight, { passive: true })
function fly(target) {
  stopFlight()
  const start = scrollY,
    to = target.offsetTop,
    delta = to - start
  const duration = reduce.matches ? 0 : Math.min(2350, 930 + (Math.abs(delta) / innerHeight) * 350)
  const begin = performance.now()
  function step(t) {
    const k = duration ? clamp((t - begin) / duration) : 1
    scrollTo(0, start + delta * smooth(k))
    if (k < 1) flight = requestAnimationFrame(step)
    else {
      flight = 0
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.style.outline = 'none'
    }
  }
  flight = requestAnimationFrame(step)
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a')
  if (!a) return
  if (a.getAttribute('aria-disabled') === 'true') {
    e.preventDefault()
    return
  }
  if (a.hash && !a.host.match(/t\.me/) && document.getElementById(a.hash.slice(1))) {
    e.preventDefault()
    history.replaceState(null, '', a.hash)
    fly(document.getElementById(a.hash.slice(1)))
  }
})
const full = $('#full')
if (!document.fullscreenEnabled) full.hidden = true
full.onclick = async () => {
  try {
    document.fullscreenElement
      ? await document.exitFullscreen()
      : await document.documentElement.requestFullscreen()
  } catch {
    full.hidden = true
  }
}
document.onfullscreenchange = () => {
  const on = !!document.fullscreenElement
  full.setAttribute('aria-label', on ? 'Выйти из полноэкранного режима' : 'На весь экран')
  full
    .querySelector('path')
    .setAttribute(
      'd',
      on ? 'M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5' : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    )
}
let sound,
  volume,
  airGain,
  playing = false,
  suspend
function soundtrack() {
  sound = new AudioContext()
  volume = sound.createGain()
  volume.gain.value = 0
  volume.connect(sound.destination)
  const wet = sound.createConvolver(),
    len = sound.sampleRate * 4
  const impulse = sound.createBuffer(2, len, sound.sampleRate)
  for (let i = 0; i < 2; i++) {
    const data = impulse.getChannelData(i)
    for (let j = 0; j < len; j++) data[j] = (2 * Math.random() - 1) * (1 - j / len) ** 3
  }
  wet.buffer = impulse
  wet.connect(volume)
  // Slowly moving harmonics and a filtered breath of air.
  ;[55, 82.41, 110.12, 164.81, 220, 246.94, 329.63, 440.15, 659.25].forEach((freq, i) => {
    const voice = sound.createOscillator(),
      gain = sound.createGain(),
      lfo = sound.createOscillator(),
      amount = sound.createGain()
    voice.frequency.value = freq
    lfo.frequency.value = 0.018 + i * 0.0057
    gain.gain.value = amount.gain.value = 0.117 / (1 + i * 0.76)
    lfo.connect(amount).connect(gain.gain)
    voice.connect(gain)
    gain.connect(wet)
    gain.connect(volume)
    lfo.start()
    voice.start()
  })
  const noise = sound.createBufferSource(),
    buf = sound.createBuffer(1, len, sound.sampleRate),
    data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  noise.buffer = buf
  noise.loop = true
  const filter = sound.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 520
  airGain = sound.createGain()
  airGain.gain.value = 0.04
  noise.connect(filter).connect(airGain).connect(volume)
  noise.start()
}
const soundBtn = $('.sound')
if (!window.AudioContext) soundBtn.hidden = true
soundBtn.onclick = async () => {
  if (!sound) soundtrack()
  clearTimeout(suspend)
  playing = !playing
  soundBtn.setAttribute('aria-pressed', playing)
  soundBtn.setAttribute('aria-label', playing ? 'Выключить звук' : 'Включить звук')
  $('#soundtext').textContent = playing ? 'Звук вкл.' : 'Звук выкл.'
  if (playing) await sound.resume()
  volume.gain.setTargetAtTime(playing ? 0.33 : 0, sound.currentTime, playing ? 0.75 : 0.13)
  if (!playing) suspend = setTimeout(() => sound.suspend(), 850)
}
document.addEventListener('visibilitychange', () => {
  if (playing) document.hidden ? sound.suspend() : sound.resume()
})
const money = (n) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
    .format(n)
    .replace(/^(\d)(\d{3})(?=,|$)/, '$1 $2') + ' ₽'
const gifts = [
  ['Plush Pepe', 1234, 1547600, 'plushpepe-1234'],
  ['Algorithm Cup', 1, 314400, 'algorithmcup-1'],
  ['Heart Locket', 22, 353900, 'heartlocket-22'],
  ['Intelligence Cup', 11, 301400, 'intelligencecup-11'],
  ['Resistance Dog', 11, 115700, 'resistancedog-11'],
  ['Durov’s Cap', 3340, 96000, 'durovscap-3340'],
  ['Scared Cat', 777, 63200, 'scaredcat-777'],
  ['Precious Peach', 11, 67300, 'preciouspeach-11'],
  ['Heroic Helmet', 21, 47100, 'heroichelmet-21'],
  ['Loot Bag', 500, 34200, 'lootbag-500'],
  ['Durov’s Glasses', 1, 37400, 'durovsglasses-1'],
  ['Nail Bracelet', 1, 33800, 'nailbracelet-1'],
  ['Astral Shard', 1, 34300, 'astralshard-1'],
  ['Mighty Arm', 1, 31200, 'mightyarm-1'],
  ['Westside Sign', 1, 35200, 'westsidesign-1'],
  ['Perfume Bottle', 1, 21100, 'perfumebottle-1'],
  ['Artisan Brick', 1, 19100, 'artisanbrick-1'],
  ['Ion Gem', 1, 21600, 'iongem-1'],
  ['Mini Oscar', 1, 18300, 'minioscar-1'],
  ['Low Rider', 1, 21300, 'lowrider-1'],
  ['Gem Signet', 1, 17500, 'gemsignet-1'],
  ['Magic Potion', 1, 17200, 'magicpotion-1'],
  ['Swiss Watch', 1, 16800, 'swisswatch-1'],
  ['Kissed Frog', 1, 12500, 'kissedfrog-1'],
  ['Sharp Tongue', 1, 13000, 'sharptongue-1'],
  ['Bonded Ring', 1, 11900, 'bondedring-1'],
  ['Vintage Cigar', 1, 11200, 'vintagecigar-1'],
  ['Neko Helmet', 1, 10300, 'nekohelmet-1'],
  ['Voodoo Doll', 1, 11100, 'voodoodoll-1'],
  ['Genie Lamp', 1, 9300, 'genielamp-1'],
  ['Diamond Ring', 1, 10100, 'diamondring-1'],
  ['Toy Bear', 11, 9700, 'toybear-11'],
  ['Signet Ring', 1, 9400, 'signetring-1'],
  ['Rare Bird', 1, 7300, 'rarebird-1'],
  ['Electric Skull', 1, 8200, 'electricskull-1'],
  ['Eternal Rose', 1, 7700, 'eternalrose-1'],
  ['Bling Binky', 1, 7300, 'blingbinky-1'],
  ['Khabib’s Papakha', 1, 7100, 'khabibspapakha-1'],
  ['Cupid Charm', 1, 6300, 'cupidcharm-1'],
  ['Sky Stilettos', 1, 5800, 'skystilettos-1'],
  ['Trapped Heart', 1, 4700, 'trappedheart-1'],
  ['UFC Strike', 1, 4900, 'ufcstrike-1'],
  ['Ionic Dryer', 1, 4300, 'ionicdryer-1'],
  ['Love Potion', 1, 4400, 'lovepotion-1'],
  ['Snoop Cigar', 1, 4300, 'snoopcigar-1'],
  ['Lucky Locket', 1, 3800, 'luckylocket-1'],
  ['Crystal Ball', 1, 3800, 'crystalball-1'],
  ['Mad Pumpkin', 1, 3100, 'madpumpkin-1'],
  ['Record Player', 11, 3400, 'recordplayer-11'],
  ['Valentine Box', 1, 3400, 'valentinebox-1'],
  ['Flying Broom', 1, 3400, 'flyingbroom-1'],
  ['Skull Flower', 1, 3200, 'skullflower-1'],
  ['Love Candle', 1, 3000, 'lovecandle-1'],
  ['Sakura Flower', 1, 2900, 'sakuraflower-1'],
  ['Myth Mask', 1, 2500, 'mythmask-1'],
  ['Top Hat', 1, 2700, 'tophat-1'],
  ['Hanging Star', 1, 2600, 'hangingstar-1'],
  ['Jingle Bells', 1, 2800, 'jinglebells-1'],
  ['Sleigh Bell', 1, 2500, 'sleighbell-1'],
  ['Berry Box', 1, 2500, 'berrybox-1'],
  ['Jelly Bunny', 1, 2500, 'jellybunny-1'],
  ['Bunny Muffin', 1, 2500, 'bunnymuffin-1'],
  ['Evil Eye', 1, 2500, 'evileye-1'],
  ['Fine Pen', 1, 2100, 'finepen-1'],
  ['Joyful Bundle', 1, 2300, 'joyfulbundle-1'],
  ['Snow Mittens', 1, 2200, 'snowmittens-1'],
  ['Jolly Chimp', 1, 2200, 'jollychimp-1'],
  ['Santa Hat', 1, 2100, 'santahat-1'],
  ['Snow Globe', 1, 2000, 'snowglobe-1'],
  ['Surge Board', 1, 1800, 'surgeboard-1'],
  ['Eternal Candle', 1, 1700, 'eternalcandle-1'],
  ['Spy Agaric', 1, 1900, 'spyagaric-1'],
  ['Input Key', 1, 1700, 'inputkey-1'],
  ['Light Sword', 1, 1800, 'lightsword-1'],
  ['Moon Pendant', 1, 1500, 'moonpendant-1'],
  ['Desk Calendar', 1, 1400, 'deskcalendar-1'],
  ['Faith Amulet', 1, 1600, 'faithamulet-1'],
  ['Lush Bouquet', 1, 1600, 'lushbouquet-1'],
  ['Snoop Dogg', 1, 1700, 'snoopdogg-1'],
  ['Swag Bag', 1, 1600, 'swagbag-1'],
  ['Witch Hat', 1, 1700, 'witchhat-1'],
  ['Bow Tie', 1, 1500, 'bowtie-1'],
  ['Cookie Heart', 1, 1500, 'cookieheart-1'],
  ['Liberty Figure', 1, 1700, 'libertyfigure-1'],
  ['Restless Jar', 1, 1400, 'restlessjar-1'],
  ['Spring Basket', 1, 1500, 'springbasket-1'],
  ['Clover Pin', 1, 1500, 'cloverpin-1'],
  ['Fresh Socks', 1, 1200, 'freshsocks-1'],
  ['Ginger Cookie', 1, 1500, 'gingercookie-1'],
  ['Homemade Cake', 1, 1400, 'homemadecake-1'],
  ['Money Pot', 1, 1300, 'moneypot-1'],
  ['Mousse Cake', 1, 1400, 'moussecake-1'],
  ['Party Sparkler', 1, 1500, 'partysparkler-1'],
  ['Pretty Posy', 1, 1400, 'prettyposy-1'],
  ['Stellar Rocket', 1, 1400, 'stellarrocket-1'],
  ['Winter Wreath', 1, 1300, 'winterwreath-1'],
  ['B-Day Candle', 1, 1300, 'bdaycandle-1'],
  ['Happy Brownie', 1, 1200, 'happybrownie-1'],
  ['Hex Pot', 4542, 1400, 'hexpot'],
  ['Holiday Drink', 1, 1300, 'holidaydrink-1'],
  ['Hypno Lollipop', 1, 1200, 'hypnolollipop-1'],
  ['Jack-in-the-Box', 11, 1300, 'jackinthebox-11'],
  ['Mood Pack', 1, 1300, 'moodpack-1'],
  ['Pet Snake', 1, 1300, 'petsnake-1'],
  ['Spiced Wine', 1, 1400, 'spicedwine-1'],
  ['Star Notepad', 1, 1300, 'starnotepad-1'],
  ['Timeless Book', 1, 1300, 'timelessbook-1'],
  ['Victory Medal', 1, 1300, 'victorymedal-1'],
  ['Easter Egg', 1, 1200, 'easteregg-1'],
  ['Ice Cream', 1, 1100, 'icecream-1'],
  ['Jester Hat', 1, 1200, 'jesterhat-1'],
  ['Lol Pop', 11, 1100, 'lolpop-11'],
  ['Tama Gadget', 1, 1300, 'tamagadget-1'],
  ['Big Year', 1, 1200, 'bigyear-1'],
  ['Candy Cane', 1, 1200, 'candycane-1'],
  ['Instant Ramen', 1, 1100, 'instantramen-1'],
  ['Lunar Snake', 1, 1200, 'lunarsnake-1'],
  ['Mirage Lamp', 123, 1200, 'miragelamp-123'],
  ['Pool Float', 1, 1200, 'poolfloat-1'],
  ['Snake Box', 1, 1200, 'snakebox-1'],
  ['Vice Cream', 1, 1200, 'vicecream-1'],
  ['Whip Cupcake', 1, 1200, 'whipcupcake-1'],
  ['Xmas Stocking', 22, 1100, 'xmasstocking-22'],
  ['Chill Flame', 1, 880, 'chillflame-1'],
]
const slug = (g) => g[0].replace(/[^a-z]/gi, '')
const aliases = {
  plushpepe: 'plushepepe',
  durovscap: 'durovscaps',
  scaredcat: 'scaredcats',
  preciouspeach: 'preciouspeaches',
  swisswatch: 'swisswatches',
  blingbinky: 'blingbinkies',
  jellybunny: 'jellybunni jellybunnies',
  prettyposy: 'prettyposies',
  jackinthebox: 'jacksinthebox',
  valentinebox: 'valentineboxes',
  berrybox: 'berryboxes',
  snakebox: 'snakeboxes',
}
function tab(name) {
  for (const btn of $$('.tabs button')) {
    const active = btn.dataset.tab === name
    btn.setAttribute('aria-pressed', active)
    document.getElementById(btn.dataset.tab).hidden = !active
  }
}
$$('.tabs button').forEach((b) => (b.onclick = () => tab(b.dataset.tab)))
const urlInput = $('#url'),
  quote = $('#quote'),
  next = $('#continue'),
  quoteNote = $('#link .fine')
const picture = (g) => '<img alt="" src="' + assets[g[3]] + '">'
function offer(g, serial) {
  const src = String(serial) === String(g[1])
    ? assets[g[3]]
    : 'https://nft.fragment.com/gift/' + slug(g).toLowerCase() + '-' + serial + '.webp'
  const line =
    '<div class="line">' +
    '<img alt="" referrerpolicy="no-referrer">' +
    '<span>' +
    g[0] +
    '<small>#' +
    serial +
    '</small></span><strong>' +
    money(g[2]) +
    '</strong></div>'
  quote.innerHTML = $('#selected').innerHTML = line
  for (const img of $$('#quote img, #selected img')) {
    img.onerror = () => {
      const link = document.createElement('a')
      link.href = 'https://t.me/nft/' + slug(g) + '-' + serial
      external(link)
      link.textContent = 'NFT ↗'
      link.title = 'Превью недоступно. Открыть подарок в Telegram'
      img.replaceWith(link)
    }
    img.src = src
  }
  next.href = '#payout'
  next.removeAttribute('target')
  next.setAttribute('aria-disabled', 'false')
  next.innerHTML = 'Выбрать выплату ' + icon('arrow')
  quoteNote.innerHTML =
    '<span>Пример цены. </span><a href="https://t.me/GetsGiftSup" target="_blank" rel="noopener noreferrer">Оценить вручную ↗</a>'
}
function message(text, note, action) {
  quote.innerHTML = '<div class="line">' + text + '</div>'
  quoteNote.textContent = note
  next.setAttribute('aria-disabled', !action)
  if (action === 'bot') {
    next.href = bot
    external(next)
    next.innerHTML = icon('plane') + 'Оценить в боте'
  } else {
    next.removeAttribute('href')
    next.textContent = 'Выбрать выплату'
  }
}
urlInput.oninput = () => message('Нажми стрелку для оценки', 'Пример ссылки — t.me/nft/HexPot-4542')
$('#estimate').onsubmit = (e) => {
  e.preventDefault()
  const match = urlInput.value
    .trim()
    .match(/^(?:https?:\/\/)?(?:www\.)?t\.me\/nft\/([a-z0-9]+)-([1-9]\d{0,11})\/?(?:\?[^\s]*)?$/i)
  if (!match) {
    message('Проверь ссылку на NFT-подарок', 'Пример ссылки — t.me/nft/HexPot-4542')
    urlInput.focus({ preventScroll: true })
    return
  }
  const found = gifts.find((g) => slug(g).toLowerCase() === match[1].toLowerCase())
  if (!found) {
    message('Этой коллекции нет в примерах', 'Отправь ссылку боту для оценки.', 'bot')
    return
  }
  offer(found, match[2])
}
for (const g of gifts) {
  const b = document.createElement('button')
  b.className = 'row'
  b.innerHTML = picture(g) + '<span>' + g[0] + '</span><b>' + money(g[2]) + '</b>'
  b.onclick = () => {
    urlInput.value = 't.me/nft/' + slug(g) + '-' + g[1]
    offer(g, g[1])
    tab('link')
    $('.tabs button').focus({ preventScroll: true })
  }
  $('.list').append(b)
}
const searchGift = $('#searchGift')
const priceRows = $$('.list .row')
function filterGifts() {
  const query = searchGift.value.toLowerCase().replace(/[^a-zа-яё0-9]/g, '')
  let total = 0
  gifts.forEach((g, index) => {
    const key = slug(g).toLowerCase()
    const visible = (key + 's').includes(query) || (aliases[key] || '').includes(query)
    priceRows[index].hidden = !visible
    if (visible) total++
  })
  $('.list').scrollTop = 0
  $('#matches').textContent = total
    ? total + ' из ' + gifts.length + ' · Цена за один подарок'
    : 'Ничего не найдено. Проверь название.'
}
searchGift.addEventListener('input', filterGifts)
filterGifts()
offer(
  gifts.find((g) => slug(g) === 'HexPot'),
  4542,
)
const count = $('#count')
function starsValue() {
  const raw = count.value.trim().replace(/[\s ]/g, ''),
    n = Number(raw)
  const ok = /^\d+$/.test(raw) && Number.isSafeInteger(n) && n >= 200 && n <= 999999999
  $('#total').textContent = ok ? money(n * 1.2) : '—'
  $('#hint').textContent = ok
    ? 'Пример по курсу 1 звезда = 1,2 ₽'
    : n > 999999999
      ? 'Для такой суммы обратись в поддержку'
      : 'Введи целое число от 200'
  $('#sellstars').setAttribute('aria-disabled', !ok)
  count.setAttribute('aria-invalid', !ok)
  $$('.choices button').forEach((b) =>
    b.setAttribute('aria-pressed', ok && n === Number(b.textContent.replace(' ', ''))),
  )
}
count.oninput = starsValue
$$('.choices button').forEach(
  (b) =>
    (b.onclick = () => {
      count.value = b.textContent.replace(' ', '')
      starsValue()
    }),
)
starsValue()
const methods = [
  [
    'Карта РФ',
    '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.7"><rect x="1.8" y="5" width="20.4" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></svg>',
    '#356bdb',
    'Перевод по номеру карты российского банка.',
  ],
  [
    'СБП',
    '<svg viewBox="0 0 24 24"><path fill="#83d441" d="M4 1 11 5v8L4 9Z"/><path fill="#2cb5fb" d="M4 1v22l4-4V5Z"/><path fill="#ffb431" d="M8 5 12 3 21 8 17 10Z"/><path fill="#ff4665" d="M8 11 17 6l4 2-9 5Z"/><path fill="#9f65fc" d="m8 11 13 7-4 2-9-5Z"/><path fill="#72cb47" d="m8 19 9-5 4 3-9 5Z"/></svg>',
    '#222638',
    'Перевод по номеру телефона через СБП.',
  ],
  ['USDT', '₮', '#159c82', 'Адрес кошелька и сеть укажешь в боте.'],
  [
    'TON',
    '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.1" stroke-linejoin="round"><path d="M4 5h16q2 .1 1 2L12 21 3 7Q2 5 4 5ZM12 5v16"/></svg>',
    '#1b9dec',
    'Для выплаты понадобится адрес TON-кошелька.',
  ],
  ['Звёзды', icon('star'), '#724b2e', 'Звёзды придут на твой аккаунт Telegram.'],
]
methods.forEach(([label, sign, bg, info]) => {
  const b = document.createElement('button')
  b.className = 'pay'
  b.innerHTML = '<b style="--color:' + bg + '">' + sign + '</b>' + label + icon('check')
  b.onclick = () => {
    $$('.pay').forEach((el) => el.setAttribute('aria-pressed', b === el))
    $('#payinfo').textContent = info
  }
  $('#methods').append(b)
})
$('.pay').click()
$$('details').forEach(
  (d) =>
    (d.ontoggle = () => {
      if (d.open)
        $$('details').forEach((el) => {
          if (el !== d) el.open = false
        })
    }),
)
// Scroll position is the common clock for typography, camera and sound.
let render = null
$('.universe').style.backgroundImage = 'url("' + assets.poster + '")'
try {
  render = voyage($('#space'), assets)
} catch (e) {
  console.warn(e)
}
let x = 0,
  y = 0,
  tx = 0,
  ty = 0,
  time = 0,
  last = 0,
  prev = 0,
  velocity = 0,
  quality = 3100000,
  slow = 0,
  hasFrame = false,
  dirty = true
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    tx = e.clientX / innerWidth - 0.5
    ty = 0.5 - e.clientY / innerHeight
  }
})
addEventListener('resize', () => (dirty = true))
addEventListener('scroll', () => (dirty = true), { passive: true })
reduce.onchange = () => (dirty = true)
const panels = sections.map((el) => el.querySelector('.scene'))
const h1 = $('h1'),
  header = $('header'),
  links = $$('nav a')
function tick(now) {
  requestAnimationFrame(tick)
  const elapsed = now - last
  if (elapsed < 15 || document.hidden) return
  if (reduce.matches && hasFrame && !dirty) return
  last = now
  const dt = Math.min(120, elapsed) * 0.001
  const mid = scrollY + innerHeight / 2
  const centers = sections.map((el) => el.offsetTop + el.offsetHeight / 2)
  let s = 0
  for (let i = 1; i < centers.length; i++)
    s += clamp((mid - centers[i - 1]) / (centers[i] - centers[i - 1]))
  const raw = s
  if (!reduce.matches) {
    if (hasFrame && Math.abs(raw - prev) < 1.9 && Math.abs(raw - prev) > 0.00025)
      s = prev + (raw - prev) * (1 - Math.exp(-dt * 11))
    time += dt
    x += (tx - x) * (1 - Math.exp(-dt * 4))
    y += (ty - y) * (1 - Math.exp(-dt * 4))
    velocity +=
      (clamp((Math.abs(s - prev) / Math.max(0.01, dt)) * 0.65) - velocity) * (1 - Math.exp(-dt * 6))
  }
  if (dirty || s !== prev) {
    const hero = smooth((s - 0.03) / 0.49)
    h1.style.translate = reduce.matches
      ? 'none'
      : '0 ' + (Math.min(1, raw) * 100 - Math.min(1, s) * 23) + 'vh'
    $('.scroll').style.opacity = 1 - smooth(s / 0.23)
    $('.scroll').style.pointerEvents = s > 0.23 ? 'none' : 'auto'
    h1.style.setProperty('--hero', 1 - hero)
    h1.style.setProperty('--zoom', reduce.matches ? 1 : 1 + hero * 0.48)
    header.style.setProperty('--veil', smooth(s * 2))
    $('.shade').style.setProperty('--dim', smooth(s * 1.7) * (render ? 0.18 : 0.64))
    for (let i = 1; i < panels.length; i++) {
      const distance = clamp(i - s, -1, 1)
      const enter = i === 1 && s < 1
      const visible = enter
        ? smooth((s - 0.28) / 0.43)
        : 1 - smooth((Math.abs(distance) - 0.21) / 0.29)
      const node = panels[i]
      node.style.opacity = reduce.matches ? 1 : visible
      const natural = centers[i] - mid
      const over = Math.max(0, (sections[i].offsetHeight - innerHeight) / 2)
      const shift =
        clamp(natural, -over, over) -
        natural +
        distance *
          (enter
            ? 0.23 * innerHeight
            : clamp(innerHeight - node.offsetHeight - 164, 35, innerHeight * 0.35) * 0.7)
      node.style.transform =
        reduce.matches || visible === 0
          ? 'none'
          : 'translateY(' + shift + 'px) scale(' + (1 - distance * 0.16) + ')'
      node.style.pointerEvents = visible > 0.08 || reduce.matches ? 'auto' : 'none'
      node.style.visibility = visible > 0 || reduce.matches ? 'visible' : 'hidden'
    }
    links.forEach((a, i) => {
      if (i + 2 === Math.round(s)) a.setAttribute('aria-current', 'location')
      else a.removeAttribute('aria-current')
    })
    dirty = false
  }
  if (playing && Math.abs(velocity - (airGain.last || 0)) > 0.002) {
    airGain.last = velocity
    airGain.gain.setTargetAtTime(0.04 + velocity * 0.85, sound.currentTime, 0.17)
  }
  if (render) {
    if (hasFrame && elapsed > 42 && velocity > 0.05) {
      slow++
      if (slow >= 5 && quality > 800000) {
        quality = Math.max(800000, quality * 0.68)
        slow = 0
      }
    }
    try {
      hasFrame = render(s, time, x, y, velocity, quality)
    } catch (e) {
      console.warn(e)
      render = null
    }
  } else hasFrame = true
  prev = s
}
requestAnimationFrame(tick)
