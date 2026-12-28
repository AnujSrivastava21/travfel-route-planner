// Smooth scrolling with Lenis, synced to GSAP ScrollTrigger
const lenis = new Lenis({ duration: 1.2, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

// Layer info shown in the side card, from outside in
const layers = [
  { id: 'skin', name: 'Skin', text: 'The outer barrier. It protects against water loss, germs and injury, and helps regulate temperature.' },
  { id: 'muscles', name: 'Muscles', text: 'Skeletal muscles attach to bones through tendons and produce movement by contracting.' },
  { id: 'skeleton', name: 'Skeleton', text: 'Bones give the body its shape, protect organs and store minerals. Adults have 206 bones.' },
  { id: 'organs', name: 'Organs', text: 'Heart, lungs, stomach and liver. Each organ is made of tissues working together in a system.' },
];

// Build the nav from the same list
const nav = document.getElementById('layerNav');
layers.forEach((l) => {
  const a = document.createElement('a');
  a.href = '#stage';
  a.textContent = l.name;
  a.dataset.layer = l.id;
  nav.appendChild(a);
});

const partName = document.getElementById('partName');
const partText = document.getElementById('partText');

// One scroll-scrubbed timeline: each layer fades out as the next one appears
const stageLayers = gsap.utils.toArray('.layer');
const tl = gsap.timeline({
  scrollTrigger: {
    trigger: '#stage',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.6,
    onUpdate: (self) => {
      const i = Math.min(layers.length - 1, Math.floor(self.progress * layers.length));
      partName.textContent = layers[i].name;
      partText.textContent = layers[i].text;
      document.querySelectorAll('.layer-nav a').forEach((a) =>
        a.classList.toggle('active', a.dataset.layer === layers[i].id));
    },
  },
});

// Skin is the outermost layer, so it peels away first, then muscles, then the skeleton
const order = ['skin', 'muscles', 'skeleton', 'organs'];
order.forEach((id, i) => {
  const el = document.querySelector(`.layer[data-layer="${id}"]`);
  if (i < order.length - 1) {
    tl.to(el, { opacity: 0, duration: 1 }, i);
  }
});
