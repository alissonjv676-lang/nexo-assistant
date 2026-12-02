
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const {
  actionScript,
  normalizeResult,
  runBridge,
  searchUrl,
  createMediaController
} = require('./media');

test('action allowlist rejects command injection', () => {
  assert.throws(
    () => actionScript("pause'; Get-Process"),
    /não permitido/
  );

  assert.throws(() => actionScript({ action: 'pause' }));
  assert.match(actionScript('pause'), /^\$Action = 'pause'/);
});

test('bridge runs fixed script without shell or policy bypass', async () => {
  const result = await runBridge(
    'pause',
    (exe, args, opts, cb) => {
      assert.match(
        exe,
        /System32\\WindowsPowerShell\\v1\.0\\powershell\.exe$/i
      );

      assert.equal(opts.shell, false);
      assert.equal(opts.windowsHide, true);
      assert.equal(opts.timeout, 14000);

      assert.ok(!args.includes('-ExecutionPolicy'));

      assert.equal(
        Buffer.from(args.at(-1), 'base64').toString('utf16le'),
        actionScript('pause')
      );

      cb(null, JSON.stringify({
        connected: true,
        accepted: true,
        status: 'Paused',
        title: 'Música',
        artist: 'João',
        controls: {
          play: true
        }
      }));
    },
    'win32'
  );

  assert.equal(result.accepted, true);
  assert.equal(result.status, 'Paused');
  assert.equal(result.artist, 'João');
  assert.equal(result.controls.play, true);
  assert.equal(result.controls.next, false);
});

test('no Spotify session remains disconnected, never generic player', () => {
  assert.deepEqual(
    normalizeResult({
      connected: false,
      reason: 'not_found'
    }, 'status'),
    {
      connected: false,
      reason: 'not_found'
    }
  );
});

test('failed and uncertain actions not converted into success', () => {
  assert.equal(
    normalizeResult({
      connected: true,
      accepted: false
    }, 'next').accepted,
    false
  );

  assert.equal(
    normalizeResult({
      connected: true
    }, 'next').reason,
    'action_uncertain'
  );

  assert.equal(
    normalizeResult({
      connected: true,
      accepted: 'true'
    }, 'play').accepted,
    null
  );
});

test('normalize untrusted player metadata and control flags', () => {
  const x = normalizeResult({
    connected: true,
    title: 'A\u0000B' + 'x'.repeat(250),
    artist: 3,
    status: 'bogus',
    controls: {
      play: 'true',
      pause: true
    }
  }, 'status');

  assert.equal(x.title.length, 240);
  assert.ok(!x.title.includes('\u0000'));
  assert.equal(x.artist, '');
  assert.equal(x.status, 'Unknown');
  assert.equal(x.controls.play, false);
  assert.equal(x.controls.pause, true);
});

test('bridge malformed response rejected', async () => {
  await assert.rejects(
    runBridge(
      'status',
      (_e, _a, _o, cb) => cb(null, 'not json'),
      'win32'
    ),
    /resposta de mídia válida/
  );
});

test('bridge failures do not retry', async () => {
  let calls = 0;

  await assert.rejects(
    runBridge(
      'next',
      (_e, _a, _o, cb) => {
        calls++;
        cb(Error('timeout'));
      },
      'win32'
    ),
    /não será|será repetido/i
  );

  assert.equal(calls, 1);
});

test('non-Windows refuses actual control', async () => {
  await assert.rejects(
    runBridge(
      'status',
      () => assert.fail('must not launch'),
      'linux'
    ),
    /Windows/
  );
});

test('search fixed host and URL-encoded input', () => {
  assert.equal(
    searchUrl('João & Maria'),
    'https://open.spotify.com/search/Jo%C3%A3o%20%26%20Maria'
  );

  const url = new URL(
    searchUrl('https://evil.test/?q=x')
  );

  assert.equal(url.host, 'open.spotify.com');
  assert.ok(url.pathname.startsWith('/search/'));

  assert.throws(() => searchUrl('x\ny'));
  assert.throws(() => searchUrl('a'.repeat(121)));
  assert.throws(() => searchUrl('   '));
});

test('open tries Spotify protocol then known web URL', async () => {
  const urls = [];

  const m = createMediaController({
    openExternal: async u => {
      urls.push(u);

      if (u === 'spotify:') {
        throw Error('not installed');
      }
    }
  });

  assert.deepEqual(
    await m.open(),
    { destination: 'web' }
  );

  assert.deepEqual(urls, [
    'spotify:',
    'https://open.spotify.com/'
  ]);

  await m.search('Djavan');

  assert.equal(
    urls.at(-1),
    'https://open.spotify.com/search/Djavan'
  );
});

test('bridge serialized and rate limited', async () => {
  let finish;
  let time = 1000;
  let calls = 0;

  const m = createMediaController({
    now: () => time,

    bridge: () => {
      calls++;

      return new Promise(resolve => {
        finish = resolve;
      });
    }
  });

  const p = m.control('play');

  await assert.rejects(
    m.control('next'),
    /Aguarde/
  );

  finish({ connected: true });
  await p;

  await assert.rejects(
    m.control('status'),
    /Aguarde/
  );

  time += 1000;

  const q = m.control('status');

  finish({ connected: false });
  await q;

  assert.equal(calls, 2);
});

// Windows PowerShell validation.
// Uses a temporary script file to avoid ENAMETOOLONG.
// Parses the script without executing media actions.

test('Windows PowerShell bridge parses without executing actions', {
  skip: process.platform !== 'win32'
}, () => {

  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'nexo-media-')
  );

  const script = path.join(dir, 'media.ps1');

  try {
    fs.writeFileSync(
      script,
      '\uFEFF' + actionScript('status'),
      'utf8'
    );

    const check = `
      $ErrorActionPreference = 'Stop'

      $tokens = $null
      $errors = $null

      $null = [System.Management.Automation.Language.Parser]::ParseFile(
        $env:NEXO_TEST_SCRIPT,
        [ref]$tokens,
        [ref]$errors
      )

      if ($errors.Count -gt 0) {
        $errors | ForEach-Object {
          $_.Message
        }

        exit 1
      }

      exit 0
    `;

    const exe = path.win32.join(
      process.env.SystemRoot || 'C:\\Windows',
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe'
    );

    execFileSync(exe, [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-EncodedCommand',
      Buffer.from(check, 'utf16le').toString('base64')
    ], {
      windowsHide: true,
      timeout: 15000,
      shell: false,
      env: {
        ...process.env,
        NEXO_TEST_SCRIPT: script
      }
    });

  } finally {
    fs.rmSync(dir, {
      recursive: true,
      force: true
    });
  }
});
