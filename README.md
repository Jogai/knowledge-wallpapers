# Knowledge Wallpapers

**466 desktop wallpapers that teach you general knowledge while they sit in the background.**

Set them up as a rotating slideshow on a second screen and you'll learn flags, capitals, the elements, maths formulas and key dates in history along the way.

This is an adaptation of [**Knowledge Wallpapers** by dudechillapp](https://github.com/dudechillapp/knowledge-wallpapers). The facts and layouts come from that project. This repository has a rewritten generator in TypeScript, renders in 3:2 as JPEG XL, and uses a new glowing background.

## Categories

| Category | Wallpapers | What's on them |
| --- | ---: | --- |
| Countries | 195 | All UN members plus Vatican City and Palestine. Each has its flag, a globe and close-up map, capital, population, area, languages, currency and a fun fact |
| Elements | 123 | One card per element showing its place in the table, plus the full periodic table and how to read it |
| Maths | 17 | Speed, distance and time, area and volume, Pythagoras, SOH CAH TOA, percentages, statistics, the normal distribution |
| History | 16 | Two timelines of humanity, from the ancient world to the 21st century, plus key dates for Britain and Germany |
| Geography | 14 | Maps of continents and oceans and of the lines on the map, records, the compass, time zones, capitals people get wrong |
| People & ideas | 13 | Scientists, inventors, world religions, philosophers, and Greek, Roman, Norse and Egyptian myths |
| Culture | 10 | Painters, art movements, literature, classical and popular music, film |
| Weather & atmosphere | 9 | The layers of the atmosphere, what air is made of, clouds, fronts, the Beaufort scale, light in the sky |
| Science | 9 | Metric prefixes, speeds and temperatures, conversions, atoms, laws of nature, DNA, the pH scale |
| Space | 8 | The planets, seasons, Moon phases, eclipses, finding north at night |
| First aid & body | 8 | Emergency numbers, CPR, stroke signs (FAST), choking, burns and bleeding, body facts |
| Nature | 8 | Animal records, how life is classified, biomes, dinosaurs |
| World | 7 | The UN, the EU, global groups, types of government, economics |
| Language | 7 | Roman numerals, Latin abbreviations and phrases, words people mix up, figures of speech |
| Everyday | 7 | Days in each month, the year's turning points, sport, food |
| Phonetic alphabet | 6 | The NATO alphabet, numbers and words used on the radio, Mayday and Pan-pan |
| Technology | 5 | Binary, how computers and the internet work, staying safe online |
| Money & thinking | 4 | Compound interest, money basics, thinking traps and tools |

All the wallpapers are 3:2 JPEG XL files. Text stays away from the left edge, where desktop icons go, and from the bottom, where the taskbar goes.

## Building the wallpapers

The images aren't stored in this repository, so you generate them yourself. You need:

- [Node.js](https://nodejs.org/) 26 or newer. Node runs the TypeScript files directly, so there's no build step.
- `cjxl` from [libjxl](https://github.com/libjxl/libjxl), the JPEG XL encoder. Most Linux distributions package it as `libjxl` or `libjxl-tools`.

```sh
cd generator-ts
npm ci
node src/main.ts            # all 466 wallpapers into output/<category>/
```

Useful options:

| Option | Effect |
| --- | --- |
| `--countries NL,BR` | Only these countries, by ISO two-letter code |
| `--match "ph scale"` | Only wallpapers whose name contains this text |
| `--only card,map,element,country` | Only these kinds of wallpaper |
| `--size 3840x2160` | Output resolution. The layout is designed at 16:9 and centred vertically on taller screens |
| `--effort 5` | Faster JPEG XL encoding with about the same file size. The default is 7 |
| `--jobs 4` | Number of parallel workers. The default is one per CPU core |
| `--out DIR` | Output folder. The default is `output/` |

To make a 2×2 preview of four wallpapers, run `node src/preview.ts --out preview.jxl`. Add `--pick "Name,Name,Name,Name"` to choose others; `node src/main.ts --list` shows all the names.

To check the types, run `npm run check` (TypeScript 7).

### Changing content

The wallpaper text lives in `generator-ts/content/`:

- `cards.json` holds every topic card, in order. Each one has a title, a category and its items, rows or diagram.
- `country-facts.json` holds the "Did you know?" line for each country.
- `country-fixes.json` overrides country names and capitals.
- `elements.json` holds element name spellings and "Worth knowing" notes.

Country figures such as population, area and languages are read from `data/`.

## Using them as a slideshow

First check that your system can show JPEG XL files. macOS has supported them since Sonoma (14). Windows 11 needs the *JPEG XL Image Extension* from the Microsoft Store. On Linux, support depends on your desktop and image libraries.

- **Windows:** go to Settings → Personalisation → Background, choose **Slideshow** and pick the `output` folder. Turn on **Shuffle**, set the fit to **Fill**, and choose an interval (10–30 minutes works well).
- **macOS:** go to System Settings → Wallpaper → **Add Folder…**, pick `output`, then turn on **Auto-Rotate**.
- **Linux:** in your desktop's wallpaper settings, choose the `output` folder as a slideshow source.

Each category has its own folder. To rotate through every wallpaper, point the slideshow at `output`. To show just one subject, point it at that category's folder.

## Accuracy

The original project checked its facts in October 2026. Population figures are Natural Earth's 2019 estimates and are rounded, so some are now a little out of date. If you find a mistake, please open an issue.

## Credits

- Original project, facts and layouts: [dudechillapp/knowledge-wallpapers](https://github.com/dudechillapp/knowledge-wallpapers)
- Flags: [hampusborgos/country-flags](https://github.com/hampusborgos/country-flags), sourced from Wikimedia Commons
- Country shapes and population: [Natural Earth](https://www.naturalearthdata.com/)
- Capitals, languages, currencies, regions and areas: [mledoze/countries](https://github.com/mledoze/countries)
- Element data: [Bowserinator/Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON)
- Typeface: [Inter](https://rsms.me/inter/) by Rasmus Andersson

## Licence

- **Code** (`generator-ts/src/`): MIT. See [LICENSE.md](LICENSE.md).
- **Wallpapers and card content:** CC BY 4.0, adapted from the original project.
- **Bundled data and fonts:** each under its own licence.

[LICENSE-CONTENT.md](LICENSE-CONTENT.md) has the details for the last two.
