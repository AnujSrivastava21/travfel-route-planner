const FLIGHT_MS = 950;

/** A small card with the trip's name flies from the Search button into the Recent plans button. Returns the animation. */
export function flyInto(button, label) {
  const from = document.querySelector('.search-btn')?.getBoundingClientRect();
  const to = button.getBoundingClientRect();
  if (!from?.width || !to.width) return null; // one of them is not on screen
  const card = Object.assign(document.createElement('div'), { className: 'recent-fly', textContent: label });
  card.setAttribute('aria-hidden', 'true');
  button.closest('.app').append(card);
  const x = (box) => box.left + box.width / 2;
  const y = (box) => box.top + box.height / 2;
  const at = (px, py, scale) => `translate(${px}px, ${py}px) translate(-50%, -50%) scale(${scale})`;
  const flight = card.animate(
    [
      { transform: at(x(from), y(from), 0.7), opacity: 0 },
      { transform: at(x(from), y(from) - 26, 1.05), opacity: 1, offset: 0.3, easing: 'cubic-bezier(.5, 0, .8, .6)' },
      { transform: at(x(to), y(to) - 14, 0.45), opacity: 1, offset: 0.92 },
      { transform: at(x(to), y(to), 0.3), opacity: 0 },
    ],
    { duration: FLIGHT_MS, easing: 'ease-out' }
  );
  const remove = () => card.remove();
  flight.finished.then(remove, remove);
  return flight;
}
