As of December 2026, GitHub recognizes 869 languages and 1,520 file extensions, and one extension in eight belongs to more than one language. The most contested, `.inc`, is claimed by 12, from Assembly to PHP and SQL. This is the list GitHub itself uses to name the language of a file, color the bar on a repository's page and choose the syntax highlighting.

## What stands out

- **A familiar extension can mislead.** `.h` may be C, C++ or Objective-C; `.ts` may be TypeScript or XML; `.md` may be Markdown or a GCC machine description; `.m` has seven possible languages, MATLAB and Objective-C among them.
- **XML has 113 extensions, four times as many as any other language.** Roff, the old Unix page-layout language, is second with 28 and JavaScript third with 25.
- **Nearly a quarter of the languages don't count by default.** The 190 data languages and 18 prose ones, SQL, JSON and Markdown among them, are left out of a repository's language bar unless its owner asks for them.
- **Blue is the favorite color.** Of the 726 languages with a color, 198 have a shade of blue, more than one in four. Green comes second with 102.
- **Colors are not unique.** 47 colors are each used by more than one language, often relatives: Ruby and Gemfile.lock share one.

## Data

**`data/languages.csv`**: one row per language.

| Column | Meaning |
|---|---|
| `language` | Name, as GitHub shows it |
| `type` | `programming`, `markup`, `data` or `prose` |
| `color` | Color on GitHub, as `#RRGGBB`; empty if none |
| `color_family` | Our grouping of the color by hue (rule below) |
| `parent_language` | The language it is counted under in GitHub's statistics, if not its own name: TSX counts as TypeScript |
| `primary_extension` | The extension the source puts first |
| `extension_count` | How many extensions it has |
| `extensions` | All of them, separated by spaces |
| `language_id` | GitHub's own number for it |

**`data/extensions.csv`**: one row for each extension of each language, for looking up a file by its ending: `extension`, `language`, `is_primary` (is it that language's main extension?) and `languages_sharing` (how many languages list it).

**`data/most-shared-extensions.csv`**: the extensions with the most languages, up to 15 of them: `extension`, `language_count` and `languages`, separated by semicolons. The other shared ones are in `extensions.csv`, where `languages_sharing` is 2 or more.

**`data/language-colors.csv`**: the languages with a color, by `color_family` and from dark to light, with `language` and `color`. `stripe_start` and `stripe_end` place each one in the chart.

**`data/filenames.csv`**: whole file names that identify a language, such as `Dockerfile`: `filename` and `language`.

**`data/aliases.csv`**: other names that work for a language, for example to color a code block in Markdown: `alias` and `language`. The language's own name in lower case, with hyphens for spaces, works too and is not listed.

**How we grouped the colors.** By hue, in degrees around the color wheel: red 345 to 15, orange and brown 15 to 45, yellow 45 to 70, green 70 to 165, teal 165 to 195, blue 195 to 255, purple 255 to 290, pink 290 to 345. A color whose red, green and blue values (0 to 255) are all less than 30 apart counts as a shade of gray, near-black and near-white included. Other limits would move some languages between neighbors.

## Caveats

- **Not every language in the world.** A new language or extension is added only once it is [widely used in public GitHub repositories](https://github.com/github-linguist/linguist/blob/main/CONTRIBUTING.md#language-extension-and-filename-usage-requirements): for most extensions, at least 2,000 files in the past year. Many hobby and very new languages are missing.
- **The list says what is possible, not how common it is.** It has no figures on how much each language is used.
- **An extension is one clue among several, and upper or lower case makes no difference to it:** `FOO.PY` is read as `.py`. GitHub also looks at the file's name, its first line and its contents ([how it works](https://github.com/github-linguist/linguist/blob/main/docs/how-linguist-works.md)). Some extensions, such as `.url` and `.1` to `.9`, are [too common to trust on their own](https://github.com/github-linguist/linguist/blob/main/lib/linguist/generic.yml), and a `.h` file is taken as C unless its contents show otherwise.
- **Some shared extensions are shared only by close relatives.** In December 2026 that was 25 of the 181, 20 of them Roff and its own manual-page format. Without them, about one extension in ten is shared.
- **50 languages have no extension** and are recognized mainly by file name, or not automatically at all.
- **"Language" is meant loosely.** The list includes file formats such as JSON and Gemfile.lock, and dialects counted under a parent.
- **Left out:** the source's settings for text editors and highlighters, and the names of the programs that run each language.

## Source and licence

[GitHub Linguist](https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml), the open-source library GitHub uses to detect languages, release [9.8.2](https://github.com/github-linguist/linguist/releases/tag/v9.8.2) of 9 December 2026, copied on 26 December 2026. Copyright (c) 2017 GitHub, Inc.

Linguist is under the [MIT License](https://github.com/github-linguist/linguist/blob/main/LICENSE), which lets anyone use, copy, change and share it, provided this notice stays with the copy:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Upkeep

Updated weekly by a scheduled job, when Linguist has a new release that changes the list. Releases come every few months, on no fixed day; GitHub.com may take a little time to adopt one.
