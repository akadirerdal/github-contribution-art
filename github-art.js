#!/usr/bin/env node
'use strict';

/*
 * github-art.js
 * ---------------------------------------------------------------------------
 * Builds a random year-long "daily journal" git history and optionally pushes
 * it to GitHub as a fresh repository.
 *
 * What it reproduces:
 *   - one commit per "entry", 40 commits on normal days and 4 commits on the
 *     days that form the word (default: LOLOKO) in a 7 x 52 contribution grid;
 *   - a 5x7 pixel font, centered in the 52-week grid;
 *   - backdated author + committer dates (fast-import, so ~12k commits take
 *     seconds instead of an hour of git-commit calls);
 *   - a small, valid Node.js project (README, package.json, src/journal.js,
 *     journal/YYYY-MM-DD.md).
 *
 * Usage:
 *   node github-art.js
 *   node github-art.js --out ./dev-journal --word LOLOKO --bg 40 --letter 4 --days 365
 *   node github-art.js --out ./dev-journal --bg 100 --letter 4 --push --public --repo dev-journal
 *
 * Notes:
 *   - A FRESH repository gets its full contribution graph calculated on the
 *     first push, including old commit dates. Pushing old-dated commits to an
 *     existing repo may only update recent days.
 *   - Private repositories only count if "Include private contributions on my
 *     profile" is enabled on GitHub.
 *   - Only run this against your own GitHub account.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const DAY = 86400000;
const HOUR = 3600;

// 5x7 pixel font. X = a letter pixel. Add more letters here if needed.
const FONT = {
  L: ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
  O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
};

const NOTES = [
  'Refactored the parser loop',
  'Fixed an edge case in the date helper',
  'Tidied up the CLI output',
  'Added a small validation check',
  'Documented a tricky function',
  'Improved the error message',
  'Cleaned up unused variables',
  'Tested the empty-input case',
  'Updated the README notes',
  'Simplified the sorting logic',
  'Added a defensive null check',
  'Tried a simpler data layout',
  'Spent the session debugging',
  'Wrote a few manual test cases',
  'Optimised the hot path a little',
  'Reworked the parser state',
  'Fixed a typo in the output',
  'Added an example to the docs',
  'Checked the edge cases again',
  'Split a long function in two',
  'Made the output easier to read',
  'Removed a duplicated branch',
  'Reviewed yesterday\'s changes',
  'Added a small helper',
  'Improved naming consistency',
];

function parseArgs(argv) {
  const cfg = {
    out: './dev-journal',
    word: '',
    bg: 40,
    letter: 4,
    days: 365,
    name: 'aerdal',
    email: '52461494+akadirerdal@users.noreply.github.com',
    tzOffset: 180,
    push: false,
    private: false,
    repo: '',
    force: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`);
      return argv[++i];
    };
    if (a === '--help' || a === '-h') cfg.help = true;
    else if (a === '--out') cfg.out = next();
    else if (a === '--word') cfg.word = next();
    else if (a === '--bg') cfg.bg = Number(next());
    else if (a === '--letter') cfg.letter = Number(next());
    else if (a === '--days') cfg.days = Number(next());
    else if (a === '--name') cfg.name = next();
    else if (a === '--email') cfg.email = next();
    else if (a === '--tz-offset') cfg.tzOffset = Number(next());
    else if (a === '--repo') cfg.repo = next();
    else if (a === '--push') cfg.push = true;
    else if (a === '--private') cfg.private = true;
    else if (a === '--public') cfg.private = false;
    else if (a === '--force') cfg.force = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return cfg;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function addDays(date, n) {
  const d = new Date(date.getTime());
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

function dateKey(date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function tzString(offsetMin) {
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  return `${sign}${pad(Math.floor(abs / 60))}${pad(abs % 60)}`;
}

function civilNow(offsetMin) {
  return new Date(Date.now() + offsetMin * 60000);
}

function letterDatesFor(word, gridStart) {
  const clean = word.toUpperCase();
  const width = clean.length * 5 + (clean.length - 1);
  if (width > 52) throw new Error('Word is too wide for the 52-week grid');
  const offset = Math.floor((52 - width) / 2);
  const set = new Set();
  for (let li = 0; li < clean.length; li++) {
    const glyph = FONT[clean[li]];
    if (!glyph) throw new Error(`No font glyph for "${clean[li]}" (available: ${Object.keys(FONT).join(', ')})`);
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] !== 'X') continue;
        const col = offset + li * 6 + c;
        set.add(dateKey(addDays(gridStart, col * 7 + r)));
      }
    }
  }
  return set;
}

function timesForDay(n, isToday, nowSec) {
  let start;
  let end;
  if (isToday) {
    end = Math.min(20 * HOUR, Math.max(60, nowSec - 30));
    start = end > 8 * HOUR ? 8 * HOUR : 0;
    if (end <= start) {
      start = 0;
      end = Math.max(60, nowSec - 1);
    }
  } else {
    start = 8 * HOUR;
    end = 20 * HOUR;
  }
  const span = Math.max(1, end - start);
  const step = span / n;
  const times = [];
  for (let i = 0; i < n; i++) {
    const jitter = (Math.random() * 2 - 1) * step * 0.3;
    const t = Math.max(start, Math.min(end, Math.floor(start + step * (i + 0.5) + jitter)));
    times.push(t);
  }
  times.sort((a, b) => a - b);
  return times;
}

function baseFiles(projectName, days) {
  const readme = `# ${projectName}

A tiny daily developer journal. Every day has a Markdown file in \`journal/\`
with short notes from that day.

## Usage

\`\`\`sh
node src/journal.js
node src/journal.js 2026-01-15
\`\`\`

## Layout

\`\`\`text
journal/YYYY-MM-DD.md  daily notes
src/journal.js         small CLI that reads the journal
\`\`\`

The entries in this repository cover ${days} days and were generated for a
personal history/art project.
`;
  const pkg = {
    name: projectName.toLowerCase().replace(/[^a-z0-9-_]+/g, '-'),
    version: '1.0.0',
    description: 'A tiny daily developer journal.',
    main: 'src/journal.js',
    scripts: { start: 'node src/journal.js' },
    private: true,
  };
  const journalJs = `#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'journal');
const wanted = process.argv[2];

function main() {
  if (!fs.existsSync(dir)) {
    console.log('No journal entries yet.');
    return;
  }
  const files = fs
    .readdirSync(dir)
    .filter((f) => /^\\d{4}-\\d{2}-\\d{2}\\.md$/.test(f))
    .sort();
  const show = wanted ? files.filter((f) => f === wanted + '.md') : files;
  if (show.length === 0) {
    console.log('No entries found.');
    return;
  }
  for (const file of show) {
    console.log('=== ' + file.replace(/\\.md$/, '') + ' ===');
    console.log(fs.readFileSync(path.join(dir, file), 'utf8').trim());
    console.log();
  }
}

main();
`;
  return [
    { path: 'README.md', content: readme },
    { path: 'package.json', content: JSON.stringify(pkg, null, 2) + '\n' },
    { path: 'src/journal.js', content: journalJs },
  ];
}

function appendFileCommand(parts, filePath, content) {
  const buf = Buffer.from(content, 'utf8');
  parts.push(Buffer.from(`M 100644 inline ${filePath}\n`, 'utf8'));
  parts.push(Buffer.from(`data ${buf.length}\n`, 'utf8'));
  parts.push(buf);
}

function commitBlock(parts, cfg, tz, unix, message, changes) {
  const msg = Buffer.from((message.endsWith('\n') ? message : message + '\n'), 'utf8');
  parts.push(Buffer.from('commit refs/heads/main\n', 'utf8'));
  parts.push(Buffer.from(`author ${cfg.name} <${cfg.email}> ${unix} ${tz}\n`, 'utf8'));
  parts.push(Buffer.from(`committer ${cfg.name} <${cfg.email}> ${unix} ${tz}\n`, 'utf8'));
  parts.push(Buffer.from(`data ${msg.length}\n`, 'utf8'));
  parts.push(msg);
  for (const change of changes) {
    appendFileCommand(parts, change.path, change.content);
  }
}

function buildStream(cfg, dates, letterDates, today, nowSec, projectName) {
  const tz = tzString(cfg.tzOffset);
  const parts = [];
  let total = 0;
  let first = true;

  for (const date of dates) {
    const key = dateKey(date);
    const isLetter = letterDates.has(key);
    const n = isLetter ? cfg.letter : cfg.bg;
    if (n < 1) continue;
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth() + 1;
    const d = date.getUTCDate();
    const isToday = key === dateKey(today);
    const times = timesForDay(n, isToday, nowSec);
    let content = `# ${key}\n\n`;
    const rel = `journal/${key}.md`;

    for (let i = 0; i < n; i++) {
      const sec = times[i];
      const hh = Math.floor(sec / 3600);
      const mm = Math.floor((sec % 3600) / 60);
      const note = NOTES[Math.floor(Math.random() * NOTES.length)];
      content += `- ${pad(hh)}:${pad(mm)} — ${note}\n`;
      const unix = Math.floor(Date.UTC(y, m - 1, d, 0, 0, 0) / 1000) + sec - cfg.tzOffset * 60;

      const changes = [];
      if (first) {
        for (const f of baseFiles(projectName, cfg.days)) changes.push(f);
        first = false;
      }
      changes.push({ path: rel, content });

      let message;
      if (total === 0) message = `Initial commit: ${projectName}`;
      else if (isLetter) message = `Journal note ${i + 1} for ${key}`;
      else message = `Log journal entry ${i + 1} for ${key}`;

      commitBlock(parts, cfg, tz, unix, message, changes);
      total++;
    }
  }

  parts.push(Buffer.from('done\n', 'utf8'));
  return { buffer: Buffer.concat(parts), total };
}

function main() {
  const cfg = parseArgs(process.argv);
  if (cfg.help) {
    console.log(`Usage: node github-art.js [options]

  --out <dir>        Output git repository (default: ./dev-journal)
  --word <WORD>      Optional pixel word in the contribution grid (default: none)
  --bg <n>           Commits on background days (default: 40)
  --letter <n>       Commits on word pixels (default: 4)
  --days <n>         Number of days to generate (default: 365)
  --name <name>      Git author/committer name (default: aerdal)
  --email <email>    Git author/committer email (default: GitHub noreply)
  --tz-offset <min>  Timezone offset in minutes (default: 180 = +03:00)
  --push             Create a GitHub repo with gh and push
  --public           Public repo when pushing (default)
  --private          Private repo when pushing
  --repo <name>      GitHub repo name (default: basename of --out)
  --force            Overwrite an existing non-empty output directory
  --help             Show this help
`);
    return;
  }
  if (!Number.isInteger(cfg.bg) || cfg.bg < 1) throw new Error('--bg must be a positive integer');
  if (!Number.isInteger(cfg.letter) || cfg.letter < 1) throw new Error('--letter must be a positive integer');
  if (!Number.isInteger(cfg.days) || cfg.days < 1) throw new Error('--days must be a positive integer');
  if (!Number.isFinite(cfg.tzOffset)) throw new Error('--tz-offset must be a number');
  if (!/^[^<>\n]+$/.test(cfg.name)) throw new Error('Invalid --name');
  if (!/^[^<>\n]+$/.test(cfg.email)) throw new Error('Invalid --email');

  const out = path.resolve(cfg.out);
  if (fs.existsSync(out) && fs.readdirSync(out).length > 0) {
    if (!cfg.force) throw new Error(`Output directory is not empty: ${out} (use --force to overwrite)`);
    fs.rmSync(out, { recursive: true, force: true });
  }
  fs.mkdirSync(out, { recursive: true });

  const nowTz = civilNow(cfg.tzOffset);
  const today = new Date(Date.UTC(nowTz.getUTCFullYear(), nowTz.getUTCMonth(), nowTz.getUTCDate()));
  const nowSec = nowTz.getUTCHours() * 3600 + nowTz.getUTCMinutes() * 60 + nowTz.getUTCSeconds();
  const start = addDays(today, -(cfg.days - 1));

  // 52-week grid ending on the most recent Saturday.
  const sinceSat = (today.getUTCDay() + 1) % 7;
  const lastSaturday = addDays(today, -sinceSat);
  const gridStart = addDays(lastSaturday, -363);
  const letterDates = cfg.word ? letterDatesFor(cfg.word, gridStart) : new Set();

  for (const k of letterDates) {
    const d = new Date(k + 'T00:00:00Z');
    if (d < start || d > today) {
      throw new Error(`Word pixel ${k} is outside the ${cfg.days}-day range; increase --days`);
    }
  }

  const dates = [];
  for (let d = new Date(start); d <= today; d = addDays(d, 1)) dates.push(new Date(d));

  if (!fs.existsSync(path.join(out, '.git'))) execFileSync('git', ['init', '-b', 'main'], { cwd: out, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', cfg.name], { cwd: out, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.email', cfg.email], { cwd: out, stdio: 'ignore' });
  execFileSync('git', ['config', 'core.autocrlf', 'false'], { cwd: out, stdio: 'ignore' });
  execFileSync('git', ['config', 'commit.gpgsign', 'false'], { cwd: out, stdio: 'ignore' });

  const projectName = path.basename(out);
  const { buffer, total } = buildStream(cfg, dates, letterDates, today, nowSec, projectName);
  console.log(`Importing ${total} commits (${letterDates.size} word pixels, bg=${cfg.bg}, letter=${cfg.letter})...`);
  execFileSync('git', ['fast-import', '--quiet'], { cwd: out, input: buffer, maxBuffer: 1024 * 1024 * 1024 });
  execFileSync('git', ['checkout', '-f', 'main'], { cwd: out, stdio: 'ignore' });

  const log = execFileSync('git', ['log', '--oneline'], { cwd: out, encoding: 'utf8' }).trim().split('\n');
  console.log(`Done: ${out}`);
  console.log(`Commits: ${log.length}`);
  console.log(`Range: ${dateKey(start)} .. ${dateKey(today)}`);
  console.log(`First: ${log[log.length - 1]}`);
  console.log(`Last:  ${log[0]}`);

  if (cfg.push) {
    const repo = cfg.repo || path.basename(out);
    execFileSync('gh', ['auth', 'status'], { stdio: 'ignore' });
    const args = ['repo', 'create', repo, cfg.private ? '--private' : '--public',
      '--source', out, '--remote', 'origin', '--push',
      '--description', 'Daily developer journal (generated history/art project)'];
    console.log(`Creating GitHub repo "${repo}" and pushing...`);
    execFileSync('gh', args, { stdio: 'inherit' });
    console.log('Pushed. Opening the repo in your browser is a good final check.');
  } else {
    console.log(`\nLocal only. To publish:`);
    console.log(`  cd "${out}"`);
    console.log(`  gh repo create ${cfg.repo || path.basename(out)} ${cfg.private ? '--private' : '--public'} --source . --remote origin --push`);
  }
}

try {
  main();
} catch (err) {
  console.error('Error: ' + (err && err.message ? err.message : String(err)));
  process.exit(1);
}
