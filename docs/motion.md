# Movement on the site

Small animations that show what a click did, without getting in the way of the data.

## Rules

- **Short.** Between 0.1 and 0.4 s. `ease-smooth` starts fast and brakes gently; `ease-spring` goes slightly past and comes back.
- **Never in the way.** A click works while something is still moving.
- **Charts and tables stay instant.** They are used all the time.
- **Off when the device asks.** `prefers-reduced-motion` switches all of it off (`index.css`).

## Where it is

| What happens | Where in the code |
|---|---|
| A button or card sinks when pressed | `index.css` (every `button`, plus the `press` class); `main.tsx` makes it work on iPhones |
| The highlight of a filter slides to the chosen option | `Segmented` in `components/ui.tsx` |
| Cards appear one after another | `rise` class with `riseAt(position)`: News, circuit gallery, season calendar (when scrolled to, `useSeen`) |
| A circuit card grows into its page | `pages/Circuits.tsx` (View Transitions API; other browsers just open the page) |
| The chart help grows out of its "i" button | `components/ChartCard.tsx` |
| The menu on a phone slides over a dimmed page | `components/Layout.tsx` |
| Bigger buttons on touch screens | `pointer-coarse:` classes |
| The next race and the championship leaders stand out | `season/NextUp.tsx`, `season/SeasonCalendar.tsx`, `pages/Home.tsx` (`Panel glow`) |
| A tick when a query finishes or an article ends | `DoneMark` in `components/ui.tsx` |

## Left out on purpose

Exaggeration, squash and stretch, anticipation and movement along curves: they suit a playful app, not a page of numbers.
