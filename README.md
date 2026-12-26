# GitHub Contribution Art & Daily Commit Generator

Son 1 yıl için **geçmiş tarihli (backdated) commit'lerden oluşan bir git geçmişi** üretir ve istersen bunu GitHub'da yeni bir repoya tek komutla push eder.

İki kullanım şekli vardır:

- **Varsayılan:** Her gün eşit sayıda (40) commit — katkı grafiği baştan sona aynı koyulukta yeşil olur.
- **İsteğe bağlı sanat modu:** `--word LOLOKO` ile 7×52'lik katkı ızgarasında piksel yazı çizer.

> [!NOTE]
> Bu araç yalnızca **kendi GitHub hesabında** kullanılmak üzere hazırlanmıştır. Geçmiş tarihli commit üretir; GitHub katkı grafiği commit tarihlerini dikkate alır.

## İçindekiler

- [Özellikler](#özellikler)
- [Gereksinimler](#gereksinimler)
- [Kurulum](#kurulum)
- [Hızlı Başlangıç](#hızlı-başlangıç)
- [Kullanım ve Argümanlar](#kullanım-ve-argümanlar)
- [Örnekler](#örnekler)
- [Nasıl Çalışır?](#nasıl-çalışır)
- [GitHub'a Push](#githuba-push)
- [Ekstra Script Ekleme](#ekstra-script-ekleme)
- [Proje Yapısı](#proje-yapısı)
- [Notlar ve Sınırlamalar](#notlar-ve-sınırlamalar)
- [SSS](#sss)
- [English Summary](#english-summary)

## Özellikler

- **Varsayılan olarak yazı yok:** 365 gün × 40 commit = **14.600 commit**, her gün aynı yoğunlukta.
- **Piksel sanat modu:** `--word LOLOKO` ile 5×7 font kullanarak 52 haftalık ızgarada ortalanmış yazı.
  - Zemin günleri: `--bg` kadar commit (varsayılan 40) → koyu yeşil.
  - Harf pikselleri: `--letter` kadar commit (varsayılan 4) → açık yeşil.
- **Çok hızlı:** Commit'ler tek tek `git commit` çağrısıyla değil, `git fast-import` ile üretilir. 11.576 commit'lik sanat modu testte ~4 saniyede, ~5.7 MB'lık bir repoda oluştu.
- **Gerçekçi içerik:** Rastgele bir "günlük geliştirici günlüğü" projesi üretir:
  - `README.md`, `package.json`, `src/journal.js`
  - `journal/YYYY-MM-DD.md` (her gün için günlük notları)
- **Geçmiş tarihli:** Author ve committer tarihleri, seçilen gün ve saat dilimine göre yazılır.
- **Tek komutla GitHub:** `--push` ile `gh` üzerinden yeni repo açar ve push eder.
- **Argüman dostu:** Tüm ayarlar komut satırından değiştirilebilir; PowerShell ve sh sarmalayıcıları vardır.
- **Genişletilebilir:** `scripts/` klasörüne kendi araçlarını ekleyebilirsin; örnek olarak `scripts/repo-stats.js` vardır.

## Gereksinimler

- **Node.js 18+** (harici npm paketi gerekmez)
- **Git**
- GitHub'a push edeceksen **GitHub CLI (`gh`)** ve `gh auth login` yapılmış olmalı

Kontrol:

```sh
node --version
git --version
gh auth status
```

## Kurulum

```sh
git clone https://github.com/akadirerdal/github-contribution-art.git
cd github-contribution-art
node github-art.js --help
```

İstersen doğrudan çalıştırılabilir de yapabilirsin (Linux/macOS):

```sh
chmod +x github-art.js scripts/repo-stats.js
./github-art.js --out ./dev-journal
```

## Hızlı Başlangıç

```sh
# 1) Sadece local repo üret: 365 gün boyunca her gün 40 commit, yazı yok
node github-art.js --out ./dev-journal

# 2) İsteğe bağlı: üretilen geçmişi kontrol et
node scripts/repo-stats.js --repo ./dev-journal --days 7

# 3) GitHub'da yeni bir public repoya push et
node github-art.js --out ./dev-journal --push --public --repo dev-journal
```

Push'tan sonra GitHub yeni reponun tüm geçmişini hesaplar; katkı grafiğin kısa süre içinde dolar.

## Kullanım ve Argümanlar

```text
node github-art.js [seçenekler]
```

| Argüman | Varsayılan | Açıklama |
|---|---|---|
| `--out <klasör>` | `./dev-journal` | Oluşturulacak git reposunun klasörü |
| `--word <KELİME>` | boş (yazı yok) | Piksel sanat modu. Örn: `LOLOKO` |
| `--bg <sayı>` | `40` | Normal (zemin) günlerdeki commit sayısı |
| `--letter <sayı>` | `4` | `--word` kullanıldığında harf piksellerindeki commit sayısı |
| `--days <sayı>` | `365` | Üretilecek gün sayısı |
| `--name <isim>` | `aerdal` | Git author/committer adı |
| `--email <e-posta>` | GitHub noreply | Git author/committer e-postası |
| `--tz-offset <dakika>` | `180` | Saat dilimi ofseti (`+03:00` için `180`) |
| `--push` | kapalı | `gh repo create` ile yeni repo oluşturup push eder |
| `--public` | açık | Push edilecek repo herkese açık olur |
| `--private` | kapalı | Push edilecek repo özel olur |
| `--repo <ad>` | klasör adı | GitHub repo adı (`owner/name` de olabilir) |
| `--force` | kapalı | Dolu `--out` klasörünün üzerine yazar |
| `--help`, `-h` | — | Yardımı gösterir |

### Varsayılanları değiştirmeden örnekler

```sh
# 365 gün × 100 commit = 36.500 commit
node github-art.js --out ./dev-journal --bg 100

# 180 gün × 20 commit
node github-art.js --out ./small-journal --days 180 --bg 20

# Farklı isim/e-posta ve saat dilimi
node github-art.js --out ./dev-journal --name "aerdal" --email "52461494+akadirerdal@users.noreply.github.com" --tz-offset 180

# Piksel sanat: LOLOKO
node github-art.js --out ./dev-journal --word LOLOKO --bg 40 --letter 4

# Sadece üret, sonra elle push et
node github-art.js --out ./dev-journal
cd dev-journal
gh repo create dev-journal --public --source . --remote origin --push
```

### Sarmalayıcılar (wrapper)

`examples/run.ps1` (Windows PowerShell) ve `examples/run.sh` (Linux/macOS) tüm argümanları `github-art.js`'e iletir. PowerShell sarmalayıcısı ayrıca isimlendirilmiş parametreler sunar:

```powershell
# Windows
.\examples\run.ps1 -Out .\dev-journal -Bg 40 -Days 365

# Piksel sanat + push
.\examples\run.ps1 -Out .\dev-journal -Word LOLOKO -Bg 40 -Letter 4 -Push -Public -Repo loloko-journal

# Private push
.\examples\run.ps1 -Out .\dev-journal -Push -Private -Repo dev-journal
```

```sh
# Linux / macOS
sh examples/run.sh --out ./dev-journal --bg 40 --days 365
```

## Nasıl Çalışır?

### 1. Tarih aralığı

- Bitiş tarihi: hedef saat dilimindeki **bugün**.
- Başlangıç: `bugün - (days - 1)`.
- Commit saatleri normal günlerde **08:00–20:00 (+03:00)** arasına dağıtılır; böylece UTC'ye dönüşümde gün kayması olmaz.
- Bugün için commit'ler, çalıştırma anından önceki saatlere yerleştirilir.

### 2. Piksel ızgara (isteğe bağlı)

`--word` verildiğinde:

- 52 hafta × 7 gün = 364 hücreli bir ızgara kullanılır.
- Izgara, bugüne en yakın cumartesi gününe göre hizalanır.
- 5×7 fontla kelime ortalanır.
- `LOLOKO` (6 harf) = 35 sütun genişlik, 52 sütun içinde 8 sütun sol / 9 sütun sağ kenar boşluğu.
- Harf pikseline denk gelen tarihlerde `--letter` (varsayılan 4), diğer günlerde `--bg` (varsayılan 40) commit üretilir.

Örnek çıktı (`--word LOLOKO`):

```text
........#......###..#......###..#...#..###..........
........#.....#...#.#.....#...#.#..#..#...#.........
........#.....#...#.#.....#...#.#.#...#...#.........
........#.....#...#.#.....#...#.##....#...#.........
........#.....#...#.#.....#...#.#.#...#...#.........
........#.....#...#.#.....#...#.#..#..#...#.........
........#####..###..#####..###..#...#..###..........
```

### 3. Proje içeriği

Üretilen repo rastgele bir **günlük geliştirici günlüğü** projesidir:

```text
dev-journal/
├── README.md
├── package.json
├── src/
│   └── journal.js
└── journal/
    ├── 2025-12-27.md
    ├── 2025-12-28.md
    └── ...
```

Her günün dosyasına o günkü commit sayısı kadar kısa not eklenir. İlk commit proje dosyalarını da içerir; sonraki commit'ler ilgili günün günlük dosyasını günceller.

### 4. `git fast-import`

Commit'ler tek tek `git commit` çalıştırılarak değil, tek bir `git fast-import` akışıyla oluşturulur. Bu yüzden 10.000+ commit saniyeler sürer.

## GitHub'a Push

`--push` kullanıldığında script şu komutu çalıştırır:

```sh
gh repo create <repo> --public --source <out> --remote origin --push
```

Önemli noktalar:

1. **Taze repo kullan.** GitHub yeni bir reponun ilk push'unda tüm geçmişi hesaplar. Eski tarihli commit'leri var olan bir repoya sonradan push etmek eski günleri her zaman güncellemez.
2. **Private repo** kullanacaksan GitHub → **Settings → Public profile → Contributions & Activity** altından **Include private contributions on my profile** seçeneğini açmalısın. Aksi halde yeşil kareler görünmez.
3. `gh auth login` yapılmış olmalıdır.
4. Repo adı zaten varsa `gh repo create` hata verir; yeni bir ad seç veya `--repo owner/name` kullan.
5. Push işlemi bittikten sonra grafiğin güncellenmesi birkaç dakika sürebilir.

## Ekstra Script Ekleme

Bu proje ek araçlar için `scripts/` klasörünü kullanır. Ana üretici `github-art.js`'tir; yardımcı script'ler onu değiştirmeden çalışabilir.

### Dahili örnek: `scripts/repo-stats.js`

Üretilen bir repodaki günlük commit sayılarını okur. Argüman alan bir script örneğidir:

```sh
node scripts/repo-stats.js --repo ./dev-journal --days 7
node scripts/repo-stats.js --repo ./dev-journal --days 30 --json
```

| Argüman | Varsayılan | Açıklama |
|---|---|---|
| `--repo <yol>` | `.` | İncelenecek git reposu |
| `--days <sayı>` | `7` | Son kaç günün listeleneceği |
| `--json` | kapalı | Çıktıyı JSON olarak verir |

Örnek çıktı:

```text
Repo: C:\...\dev-journal
Days with commits: 365
Total commits: 14600
Min / max per day: 40 / 40
First day: 2025-12-27   Last day: 2026-12-26

Last 7 day(s):
  2026-12-20   40 commit
  ...
```

### Kendi script'ini ekleme

1. `scripts/` altında yeni bir `.js` dosyası oluştur:

   ```js
   #!/usr/bin/env node
   'use strict';

   const args = process.argv.slice(2);
   const name = args[0] || 'world';
   console.log('Merhaba ' + name);
   ```

2. Argümanları `process.argv` ile oku (yukarıdaki gibi) veya `repo-stats.js` içindeki `--bayrak değer` ayrıştırıcısını örnek al.

3. Çalıştır:

   ```sh
   node scripts/yeni-script.js --ornek deger
   ```

4. Sık kullanılan komutları `package.json` içindeki `scripts` bölümüne ekle:

   ```json
   "scripts": {
     "stats": "node scripts/repo-stats.js --repo ./dev-journal --days 7",
     "kontrol": "node scripts/yeni-script.js"
   }
   ```

   Sonra `npm run kontrol` ile çalıştırılabilir (npm zorunlu değildir).

### Yeni harf / font ekleme

Piksel yazı fontu `github-art.js` içindeki `FONT` nesnesindedir. Her harf 7 satırlık, 5 karakterlik (`X` = dolu, `.` = boş) dizelerden oluşur:

```js
const FONT = {
  L: ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
  O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
  // A: [...], B: [...], ...
};
```

Yeni bir harf eklemek için aynı formatta 7 satır yazıp `FONT` nesnesine eklemen yeterli. Örneğin `--word MERHABA` gibi yeni kelimeler bu şekilde kullanılabilir.

### Yeni bir üretici / hook ekleme

Ana akışa dokunmadan farklı bir geçmiş üretmek istersen:

- Yeni script'i `scripts/` altına koy (ör. `scripts/weather-log.js`).
- İstersen `github-art.js` içindeki `buildStream`, `timesForDay`, `letterDatesFor` fonksiyonlarını referans al.
- Ürettiğin repoyu `gh repo create <ad> --public --source <klasör> --remote origin --push` ile yayınla.
- PowerShell/sh sarmalayıcılarına yeni parametre eklemek için `examples/run.ps1` / `examples/run.sh` dosyalarını düzenle.

## Proje Yapısı

```text
github-contribution-art/
├── github-art.js           # ana üretici (CLI)
├── scripts/
│   └── repo-stats.js       # örnek ekstra script (günlük commit istatistiği)
├── examples/
│   ├── run.ps1             # Windows PowerShell sarmalayıcısı
│   └── run.sh              # Linux/macOS sarmalayıcısı
├── package.json
├── LICENSE
├── README.md
├── .gitignore
└── .gitattributes
```

Üretilen repolar (`./dev-journal` gibi) `.gitignore` sayesinde bu repoya dahil edilmez.

## Notlar ve Sınırlamalar

- **GitHub katkı grafiği kayan 1 yıldır.** Yeni günler eklendikçe en eski günler grafikten düşer; piksel yazı kullanırsan yazı zamanla birkaç sütun kayabilir.
- **Sadece kendi hesabında kullan.** Başka hesaplar adına commit üretmek için tasarlanmamıştır.
- **Font:** Yerleşik fontta yalnızca `L`, `O`, `K` vardır. Başka harfler için `FONT` nesnesini genişlet.
- **Kelime genişliği:** 52 sütuna sığmalıdır (6 harfe kadar 5×7 fontla sığar; daha uzun kelimeler için hata verir).
- **Commit sayısı:** `--bg 100 --days 365` 36.500 commit üretir; `fast-import` hızlıdır ancak repo boyutu ve push süresi artar.
- **Private repo görünürlüğü:** Private katkıların profilde görünmesi için GitHub ayarının açık olması gerekir.
- **GitHub limitleri:** Çok büyük geçmişlerde push/limit sorunları yaşanabilir; makul sayılarla başla.

## SSS

**Sadece her gün 40 commit olsun, yazı olmasın istiyorum.**
Varsayılan davranış budur: `node github-art.js --out ./dev-journal`

**LOLOKO yazısını nasıl eklerim?**
`node github-art.js --out ./dev-journal --word LOLOKO --bg 40 --letter 4`

**100 commit/gün yapabilir miyim?**
`node github-art.js --out ./dev-journal --bg 100` → 365 × 100 = 36.500 commit.

**Grafikte neden hiçbir şey görünmüyor?**
Repo private olabilir (private katkı ayarı kapalı) veya eski tarihli commit'ler mevcut bir repoya push edilmiştir. Taze bir public repo ile deneyin.

**Kendi script'imi nasıl eklerim?**
`scripts/` altına koyup `node scripts/adin.js --arg deger` ile çalıştır. Ayrıntılar için [Ekstra Script Ekleme](#ekstra-script-ekleme).

## English Summary

`github-art.js` generates a year-long git history with backdated commits and optionally pushes it to a fresh GitHub repository via `gh`.

- Default: **40 commits every day × 365 days = 14,600 commits**, no pixel art.
- Optional pixel art: `--word LOLOKO --bg 40 --letter 4` draws the word in a 7×52 contribution grid (dark background, light letters).
- Uses `git fast-import`; 11.5k commits are generated in a few seconds.
- Generates a small daily journal project (`README.md`, `package.json`, `src/journal.js`, `journal/YYYY-MM-DD.md`).
- Extra tools live in `scripts/` (see `scripts/repo-stats.js`); wrappers are in `examples/`.

```sh
node github-art.js --out ./dev-journal
node github-art.js --out ./dev-journal --push --public --repo dev-journal
node github-art.js --out ./dev-journal --word LOLOKO --bg 40 --letter 4
```

Requires Node.js 18+, Git, and (for pushing) the GitHub CLI authenticated with `gh auth login`. Use only on your own GitHub account.

## License

[MIT](LICENSE)
