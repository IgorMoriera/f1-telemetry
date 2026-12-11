# Driver photos

Two sources, shown by `DriverAvatar` (`web/src/components/badges.tsx`), in this order.

1. **Official portrait.** The address OpenF1 publishes, hot-linked and never copied. The catalogue pairs these with drivers by
   three-letter code, so a retired driver could carry a namesake's picture (Jos Verstappen with Max's, Michael Schumacher with
   Mick's). `officialPhoto()` in `web/src/lib/drivers.ts` therefore keeps a portrait only when the name inside its address
   (`…/MAXVER01_Max_Verstappen/…`) agrees with the driver's name. The same function picks the right driver when a code is shared.
2. **Archive photo.** For drivers with no usable official portrait: a free-licensed picture from Wikimedia Commons, linked from
   there (never copied), shown **in black and white** so it reads as "from the past". The list is
   `web/src/data/driverPhotos.json`, a separate chunk of the build that is loaded only when an avatar needs it.
   Each entry is `[path, file name, author, licence]`. The author and licence are in the tooltip of the photo and in full on the About page
   (Archive portraits), which is what the licences ask for.
3. Otherwise the three-letter code on a coloured disc.

## Building the list

```powershell
python scripts/archive_photos.py web/src/data/driverPhotos.json
```

For each driver without a usable official portrait the script asks the Wikipedia API for the page of that name, keeps it only if
its short description says it is about a racing driver, and keeps the lead image only if it lives on Commons (so it has a free
licence) and the licence is known. About two thirds of the drivers end up with a picture; the rest have no free one.

- A second argument, the list from an earlier run, makes the script look up only drivers it has not seen and keep the rest.
- It sends one request a second and waits when the API answers 429. It uses a generic client name.
- Some of the pictures show the driver in the car, because that is the only free image of that person.
- To fix one wrong match, delete its entry from the file (or replace it by hand) and keep the file sorted; the script does not
  overwrite entries it is given as the earlier list.

Run it again when a new driver appears in the catalogue without an official portrait. It does not need to run for the current grid.
