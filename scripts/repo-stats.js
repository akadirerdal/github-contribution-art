#!/usr/bin/env node
'use strict';

/*
 * repo-stats.js — small example of an extra script.
 *
 * Reads the commit dates of a generated repository and prints how many
 * commits were made on each day.
 *
 * Usage:
 *   node scripts/repo-stats.js --repo ./dev-journal --days 7
 *   node scripts/repo-stats.js --repo ./dev-journal --days 30 --json
 */

const path = require('path');
const { execFileSync } = require('child_process');

function parseArgs(argv) {
  const cfg = { repo: '.', days: 7, json: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error('Missing value for ' + a);
      return argv[++i];
    };
    if (a === '--help' || a === '-h') cfg.help = true;
    else if (a === '--repo') cfg.repo = next();
    else if (a === '--days') cfg.days = Number(next());
    else if (a === '--json') cfg.json = true;
    else throw new Error('Unknown argument: ' + a);
  }
  return cfg;
}

function main() {
  const cfg = parseArgs(process.argv);
  if (cfg.help) {
    console.log('Usage: node scripts/repo-stats.js [--repo <path>] [--days <n>] [--json]');
    return;
  }
  if (!Number.isInteger(cfg.days) || cfg.days < 1) throw new Error('--days must be a positive integer');

  const repo = path.resolve(cfg.repo);
  let out;
  try {
    out = execFileSync('git', ['-C', repo, 'log', '--format=%ad', '--date=short'], { encoding: 'utf8' });
  } catch (err) {
    throw new Error('Not a git repository (or it has no commits): ' + repo);
  }

  const counts = new Map();
  for (const line of out.trim().split('\n')) {
    if (line) counts.set(line, (counts.get(line) || 0) + 1);
  }
  if (counts.size === 0) {
    console.log('No commits found.');
    return;
  }

  const dates = [...counts.keys()].sort();
  const values = [...counts.values()];
  const total = values.reduce((a, b) => a + b, 0);
  const last = dates.slice(-cfg.days).map((date) => ({ date, commits: counts.get(date) }));

  if (cfg.json) {
    console.log(JSON.stringify({
      repo,
      days: dates.length,
      totalCommits: total,
      minPerDay: Math.min(...values),
      maxPerDay: Math.max(...values),
      last,
    }, null, 2));
    return;
  }

  console.log('Repo: ' + repo);
  console.log('Days with commits: ' + dates.length);
  console.log('Total commits: ' + total);
  console.log('Min / max per day: ' + Math.min(...values) + ' / ' + Math.max(...values));
  console.log('First day: ' + dates[0] + '   Last day: ' + dates[dates.length - 1]);
  console.log('');
  console.log('Last ' + last.length + ' day(s):');
  for (const row of last) console.log('  ' + row.date + '  ' + String(row.commits).padStart(3) + ' commit');
}

try {
  main();
} catch (err) {
  console.error('Error: ' + err.message);
  process.exit(1);
}
