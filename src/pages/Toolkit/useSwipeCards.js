import { useEffect, useRef } from "react";

// On phones the package cards sit in one row that the artist swipes through.
// This keeps the row and the selection together: the card swiped to the middle
// gets selected, and a card selected another way (tap, arrow keys, saved draft)
// slides to the middle. On wider screens the row doesn't scroll, so nothing happens.
const SETTLE_MS = 120;

const swipes = (row) => row.scrollWidth > row.clientWidth + 1;

// How far the row must scroll for this card to sit in the middle.
const centreOf = (row, card) => card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2;

export default function useSwipeCards(ids, selected, onPick) {
  const rowRef = useRef(null);
  const timer = useRef(null);
  const touched = useRef(false); // only the artist's own scrolling selects a card
  const shown = useRef(false);

  useEffect(() => {
    const row = rowRef.current;
    const index = ids.indexOf(selected);
    const first = !shown.current;
    shown.current = true;
    if (!row || index < 0 || !swipes(row)) return;
    const card = row.children[index];
    const left = centreOf(row, card);
    if (Math.abs(row.scrollLeft - left) < 2) return;
    touched.current = false;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left, behavior: first || calm ? "auto" : "smooth" });
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => clearTimeout(timer.current), []);

  const startTouch = () => { touched.current = true; };

  const onScroll = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const row = rowRef.current;
      if (!row || !touched.current || !swipes(row)) return;
      const distances = Array.from(row.children, (card) => Math.abs(centreOf(row, card) - row.scrollLeft));
      onPick(ids[distances.indexOf(Math.min(...distances))]);
    }, SETTLE_MS);
  };

  return { ref: rowRef, onScroll, onTouchStart: startTouch, onPointerDown: startTouch, onWheel: startTouch };
}
